# Quick Start Guide - Intelligent TODO Telegram Mini App

## One-Command Startup

### Option 1: Using npm package.json script (Recommended)

```bash
# From root directory
npm run start:all
```

This runs both backend and frontend concurrently.

### Option 2: Manual Startup

**Terminal 1 - Backend:**

```bash
cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 - Frontend:**

```bash
npm --prefix frontend run dev -- --host 0.0.0.0 --port 5173
```

## Access Points

- **Frontend (UI):** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

## Environment Files

Both `.env` files are configured and ready for local development:

**Backend (.env):**

- Uses SQLite for ease of local development
- Telegram auth bypass enabled
- CORS enabled for development

**Frontend (.env):**

- API base URL pointing to local backend
- No special configuration needed

## Key Features Working

✅ Task CRUD operations (Create, Read, Update, Delete)  
✅ Subtask management  
✅ Task status tracking (TODO, IN_PROGRESS, DONE)  
✅ Priority levels (LOW, MEDIUM, HIGH)  
✅ Due date scheduling  
✅ Local caching with offline support  
✅ Telegram authentication (bypass in dev mode)  
✅ Responsive UI with Telegram theme  
✅ Error handling and retry logic  
✅ Form validation and haptic feedback

## Troubleshooting

### "Can't reach this page" Error

- Ensure backend is running: `python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`
- Verify .env files have correct API_BASE_URL

### Database Issues

- Delete `todo_app.db` to reset database
- Database auto-initializes on first run

### Port Already in Use

- Backend: Change port 8000 to available port in .env and command
- Frontend: Change port 5173 to available port in dev command

## Development Notes

- Hot reload enabled on both backend and frontend
- Changes take effect immediately without restart
- Check VS Code "Problems" panel for errors
- Browser DevTools available at http://localhost:5173

## Next Steps

1. ✅ Core infrastructure working
2. 📝 Add more task features (categories, tags, etc.)
3. 🔔 Implement push notifications
4. 📊 Add task analytics dashboard
5. 🎨 Enhance UI/UX further
6. 📱 Mobile optimization
7. 🚀 Deploy to production
