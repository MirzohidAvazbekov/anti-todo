import hashlib
import hmac
import json
import logging
import time
from dataclasses import dataclass
from typing import Annotated
from urllib.parse import parse_qsl

from fastapi import Depends, Header, HTTPException, status

from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class TelegramUser:
    id: int
    username: str | None = None
    first_name: str | None = None
    language_code: str | None = None


def _extract_bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization header",
        )

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header must be Bearer initData",
        )

    return token.strip()


def _parse_init_data(init_data: str) -> dict[str, str]:
    parsed = dict(parse_qsl(init_data, keep_blank_values=True, strict_parsing=True))
    if "hash" not in parsed:
        raise ValueError("hash is missing")
    if "auth_date" not in parsed:
        raise ValueError("auth_date is missing")
    if "user" not in parsed:
        raise ValueError("user is missing")
    return parsed


def _validate_signature(parsed: dict[str, str]) -> bool:
    received_hash = parsed["hash"]
    data_check_string = "\n".join(
        f"{key}={value}" for key, value in sorted(parsed.items()) if key != "hash"
    )
    secret_key = hmac.new(
        b"WebAppData",
        settings.bot_token.encode("utf-8"),
        hashlib.sha256,
    ).digest()
    calculated_hash = hmac.new(
        secret_key,
        data_check_string.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(calculated_hash, received_hash)


def _validate_freshness(parsed: dict[str, str]) -> None:
    try:
        auth_date = int(parsed["auth_date"])
    except ValueError as exc:
        raise ValueError("auth_date is not an integer") from exc

    age_seconds = int(time.time()) - auth_date
    if age_seconds < 0:
        raise ValueError("auth_date is in the future")
    if age_seconds > settings.telegram_init_data_ttl_seconds:
        raise ValueError("initData expired")


def _parse_user(parsed: dict[str, str]) -> TelegramUser:
    try:
        raw_user = json.loads(parsed["user"])
    except json.JSONDecodeError as exc:
        raise ValueError("user is not valid JSON") from exc

    user_id = raw_user.get("id")
    if not isinstance(user_id, int):
        raise ValueError("user.id is missing or invalid")

    return TelegramUser(
        id=user_id,
        username=raw_user.get("username"),
        first_name=raw_user.get("first_name"),
        language_code=raw_user.get("language_code"),
    )


async def verify_telegram_auth(
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> TelegramUser:
    if settings.telegram_auth_bypass:
        logger.warning(
            "Telegram auth bypass enabled; using dev user id=%s",
            settings.dev_telegram_user_id,
        )
        return TelegramUser(
            id=settings.dev_telegram_user_id,
            username="dev",
            first_name="Development",
            language_code="en",
        )

    try:
        init_data = _extract_bearer_token(authorization)
        parsed = _parse_init_data(init_data)
        signature_valid = _validate_signature(parsed)
        logger.info("Telegram initData signature valid=%s", signature_valid)

        if not signature_valid:
            raise ValueError("signature mismatch")

        _validate_freshness(parsed)
        return _parse_user(parsed)
    except HTTPException:
        raise
    except ValueError as exc:
        logger.warning("Telegram initData rejected: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid Telegram authentication",
        ) from exc


CurrentTelegramUser = Annotated[TelegramUser, Depends(verify_telegram_auth)]
