from datetime import datetime, timezone
import hashlib
import json
import os
import re
import secrets
import sys
import time
from flask import Blueprint, jsonify, request, current_app
from itsdangerous import BadSignature, URLSafeTimedSerializer
from uuid import uuid4

api_bp = Blueprint("api", __name__)

# In-memory stores. Serverless instances reset on cold start — swap for a
# managed Postgres (Neon/Supabase) before heavy production traffic.
_USERS: dict[str, dict] = {}
_QUESTIONS: dict[str, list[dict]] = {}

TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days
PBKDF2_ITERATIONS = 260_000
_RATE_WINDOW_SECONDS = 60
_RATE_MAX_REQUESTS = 20  # per token per minute on write endpoints
_RATE_HITS: dict[str, list[float]] = {}
FREE_DAILY_LIMIT = 5


def _client_ip() -> str:
    forwarded = request.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.remote_addr or "unknown"


def _audit(event: str, **fields) -> None:
    """Structured security log to stdout — captured by Vercel logs."""
    record = {
        "event": event,
        "ts": datetime.now(timezone.utc).isoformat(),
        "ip": _client_ip(),
        **fields,
    }
    print(json.dumps(record), file=sys.stdout, flush=True)


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="auth-token")


def _issue_token(email: str) -> str:
    return _serializer().dumps({"email": email})


def _read_token(token: str) -> dict | None:
    try:
        payload = _serializer().loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
        return payload if isinstance(payload, dict) else None
    except BadSignature:
        return None


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), PBKDF2_ITERATIONS
    )
    return f"pbkdf2${PBKDF2_ITERATIONS}${salt}${digest.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    if stored.startswith("pbkdf2$"):
        try:
            _, iterations, salt, expected = stored.split("$", 3)
            digest = hashlib.pbkdf2_hmac(
                "sha256", password.encode(), bytes.fromhex(salt), int(iterations)
            )
            return secrets.compare_digest(digest.hex(), expected)
        except (ValueError, TypeError):
            return False
    # Legacy plaintext rows (pre-production data, wiped on cold start anyway)
    return secrets.compare_digest(stored, password)


def _is_admin(email: str) -> bool:
    admin_email = os.environ.get("ADMIN_EMAIL", "").strip().lower()
    return bool(admin_email) and email == admin_email


def _current_user() -> dict | None:
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    payload = _read_token(header[7:].strip())
    if not payload:
        return None
    email = payload.get("email", "")
    user = _USERS.get(email)
    if not user:
        return None
    return {
        "email": email,
        "name": user["name"],
        "is_admin": bool(user.get("is_admin")) or _is_admin(email),
    }


def _require_admin() -> dict | None:
    user = _current_user()
    if not user or not user.get("is_admin"):
        return None
    return user


def _rate_limit(scope: str) -> str | None:
    """Sliding-window limiter keyed by auth token. Returns error or None."""
    header = request.headers.get("Authorization", "")
    key = f"{scope}:{header[-24:] or request.remote_addr or 'anon'}"
    now = time.monotonic()
    hits = [t for t in _RATE_HITS.get(key, []) if now - t < _RATE_WINDOW_SECONDS]
    if len(hits) >= _RATE_MAX_REQUESTS:
        _RATE_HITS[key] = hits
        return "Slow down — try again in a minute."
    hits.append(now)
    _RATE_HITS[key] = hits
    if len(_RATE_HITS) > 5000:  # bound memory on long-lived instances
        _RATE_HITS.clear()
    return None


def _validate(name: str | None, email: str, password: str) -> str | None:
    if name is not None and len(name.strip()) < 2:
        return "Enter your name."
    if "@" not in email or "." not in email.split("@")[-1]:
        return "Enter a valid email address."
    if len(password) < 8:
        return "Password must be at least 8 characters."
    return None


@api_bp.get("/health")
def health():
    return jsonify({"status": "ok", "time": datetime.now(timezone.utc).isoformat()})


@api_bp.post("/echo")
def echo():
    data = request.get_json(silent=True) or {}
    return jsonify({"received": data})


@api_bp.post("/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    problem = _validate(name, email, password)
    if problem:
        return jsonify({"error": problem}), 400
    if email in _USERS:
        token = _issue_token(email)
        _audit("register_existing_login", user=email)
        return (
            jsonify(
                {
                    "token": token,
                    "name": _USERS[email]["name"],
                    "email": email,
                    "is_admin": bool(_USERS[email].get("is_admin")),
                }
            ),
            200,
        )

    first_user = not _USERS
    _USERS[email] = {
        "name": name,
        "password": _hash_password(password),
        "is_admin": first_user or _is_admin(email),
        "created": datetime.now(timezone.utc).isoformat(),
    }
    _audit("register", user=email, admin=_USERS[email]["is_admin"])
    return (
        jsonify(
            {
                "token": _issue_token(email),
                "name": name,
                "email": email,
                "is_admin": _USERS[email]["is_admin"],
            }
        ),
        201,
    )


@api_bp.post("/auth/login")
def login():
    """Login: existing accounts must match their password; unknown emails are
    auto-provisioned (open beta onboarding)."""
    data = request.get_json(silent=True) or {}
    raw_email = (data.get("email") or "").strip().lower()
    email = raw_email or "guest@calcstep.app"
    password = data.get("password") or ""

    user = _USERS.get(email)
    if user:
        stored = user.get("password", "")
        if stored and not _verify_password(password, stored):
            _audit("login_failed", user=email)
            return jsonify({"error": "Email or password is incorrect."}), 401
    else:
        given_name = (data.get("name") or "").strip()
        fallback = re.sub(r"[._\-]+", " ", email.split("@")[0]).title()
        user = {
            "name": given_name or fallback,
            "password": _hash_password(password) if password else "",
            "is_admin": not _USERS or _is_admin(email),
            "created": datetime.now(timezone.utc).isoformat(),
        }
        _USERS[email] = user
        _audit("login_auto_provision", user=email, admin=user["is_admin"])

    _audit("login", user=email)
    return jsonify(
        {
            "token": _issue_token(email),
            "name": user["name"],
            "email": email,
            "is_admin": bool(user.get("is_admin")) or _is_admin(email),
        }
    )


@api_bp.get("/auth/me")
def me():
    user = _current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    return jsonify(user)


@api_bp.post("/questions")
def add_question():
    user = _current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    limited = _rate_limit("questions")
    if limited:
        _audit("rate_limited", scope="questions", user=user["email"])
        return jsonify({"error": limited}), 429

    data = request.get_json(silent=True) or {}
    question = (data.get("question") or "").strip()
    if not question:
        return jsonify({"error": "Write the question first."}), 400
    if len(question) > 2000:
        return jsonify({"error": "Question is too long (2000 characters max)."}), 400

    if not user.get("is_admin"):
        today = datetime.now(timezone.utc).date().isoformat()
        used = sum(
            1
            for q in _QUESTIONS.get(user["email"], [])
            if q["created"][:10] == today
        )
        if used >= FREE_DAILY_LIMIT:
            _audit("daily_limit_hit", user=user["email"], used=used)
            return (
                jsonify(
                    {
                        "error": f"Daily limit of {FREE_DAILY_LIMIT} reached. Upgrade to Pro for unlimited."
                    }
                ),
                403,
            )

    item = {
        "id": uuid4().hex[:12],
        "question": question,
        "created": datetime.now(timezone.utc).isoformat(),
    }
    bucket = _QUESTIONS.setdefault(user["email"], [])
    bucket.insert(0, item)
    _QUESTIONS[user["email"]] = bucket[:50]
    return jsonify(item), 201


@api_bp.get("/questions")
def list_questions():
    user = _current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    return jsonify({"questions": _QUESTIONS.get(user["email"], [])})


@api_bp.get("/admin/stats")
def admin_stats():
    user = _require_admin()
    if not user:
        _audit("admin_denied", path=request.path)
        return jsonify({"error": "Forbidden"}), 403
    _audit("admin_access", user=user["email"], path=request.path)
    today = datetime.now(timezone.utc).date().isoformat()
    all_questions = [q for qs in _QUESTIONS.values() for q in qs]
    return jsonify(
        {
            "users": len(_USERS),
            "admins": sum(1 for u in _USERS.values() if u.get("is_admin")),
            "questions_total": len(all_questions),
            "questions_today": sum(
                1 for q in all_questions if q["created"][:10] == today
            ),
            "active_users": len(_QUESTIONS),
        }
    )


@api_bp.get("/admin/users")
def admin_users():
    if not _require_admin():
        return jsonify({"error": "Forbidden"}), 403
    rows = [
        {
            "email": email,
            "name": user.get("name", ""),
            "is_admin": bool(user.get("is_admin")) or _is_admin(email),
            "created": user.get("created", ""),
            "questions": len(_QUESTIONS.get(email, [])),
        }
        for email, user in sorted(
            _USERS.items(), key=lambda kv: kv[1].get("created", ""), reverse=True
        )
    ]
    return jsonify({"users": rows})
