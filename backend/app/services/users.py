from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import TelegramUser
from app.models import User


async def upsert_user(session: AsyncSession, telegram_user: TelegramUser) -> User:
    user = await session.get(User, telegram_user.id)
    if user is None:
        user = User(id=telegram_user.id)
        session.add(user)

    user.username = telegram_user.username
    user.first_name = telegram_user.first_name
    user.language_code = telegram_user.language_code
    await session.flush()
    return user
