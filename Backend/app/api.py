from flask import Blueprint, jsonify, request, current_app
from itsdangerous import BadSignature, URLSafeTimedSerializer

api_bp = Blueprint("api", __name__)

# Demo-only in-memory store. Serverless instances reset on cold start —
# replace with a real database before launch. Passwords must be hashed then.
_USERS: dict[str, dict] = {}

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
        return jsonify({"error": "An account with that email already exists."}), 409

    _USERS[email] = {"name": name, "password": password}
    return (
        jsonify({"token": _issue_token(email), "name": name, "email": email}),
        201,
    )


@api_bp.post("/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    problem = _validate(None, email, password)
    if problem:
        return jsonify({"error": problem}), 400

    user = _USERS.get(email)
    if not user or user["password"] != password:
        return jsonify({"error": "Email or password is incorrect."}), 401

    return jsonify({"token": _issue_token(email), "name": user["name"], "email": email})


@api_bp.get("/auth/me")
def me():
    user = _current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    return jsonify(user)
