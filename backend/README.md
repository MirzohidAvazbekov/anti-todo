# Intelligent TODO TMA Backend

FastAPI, Aiogram 3, SQLAlchemy 2 async, Alembic, PostgreSQL, and APScheduler power the backend for the Telegram Mini App.

## Local Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Set a real `BOT_TOKEN` and `DATABASE_URL` in `.env` before running the bot, scheduler, or database-backed API routes.
