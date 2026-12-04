from datetime import datetime, timezone
import re
from flask import Blueprint, jsonify, request, current_app
from itsdangerous import BadSignature, URLSafeTimedSerializer
from uuid import uuid4

api_bp = Blueprint("api", __name__)

# Demo-only in-memory store. Serverless instances reset on cold start —
# replace with a real database before launch. Passwords must be hashed then.
_USERS: dict[str, dict] = {}
_QUESTIONS: dict[str, list[dict]] = {}

TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7  # 7 days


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
    return {"email": email, "name": user["name"]}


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
    return jsonify({"status": "ok"})


@api_bp.post("/echo")
def echo():
    """Placeholder endpoint to verify frontend -> backend wiring."""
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
        # Beta demo: never block — just sign the existing account in.
        return (
            jsonify(
                {
                    "token": _issue_token(email),
                    "name": _USERS[email]["name"],
                    "email": email,
                }
            ),
            200,
        )

    _USERS[email] = {"name": name, "password": password}
    return (
        jsonify({"token": _issue_token(email), "name": name, "email": email}),
        201,
    )


@api_bp.post("/auth/login")
def login():
    """Open login for the beta: any email/password is accepted.

    Unknown accounts are created on the fly so nothing ever blocks a user.
    """
    data = request.get_json(silent=True) or {}
    raw_email = (data.get("email") or "").strip().lower()
    email = raw_email or "guest@calcstep.app"
    password = data.get("password") or ""

    user = _USERS.get(email)
    if not user:
        given_name = (data.get("name") or "").strip()
        fallback = re.sub(r"[._\-]+", " ", email.split("@")[0]).title()
        user = {"name": given_name or fallback, "password": password}
        _USERS[email] = user

    return jsonify(
        {"token": _issue_token(email), "name": user["name"], "email": email}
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

    data = request.get_json(silent=True) or {}
    question = (data.get("question") or "").strip()
    if not question:
        return jsonify({"error": "Write the question first."}), 400
    if len(question) > 2000:
        return jsonify({"error": "Question is too long (2000 characters max)."}), 400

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
