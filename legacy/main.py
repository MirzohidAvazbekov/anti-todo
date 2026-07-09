import telebot
from telebot import types
import threading
import time
from datetime import datetime
import os

TOKEN = os.getenv("BOT_TOKEN", "")
if not TOKEN:
    raise RuntimeError("BOT_TOKEN environment variable is required.")

bot = telebot.TeleBot(TOKEN)

# Ma'lumotlar: {user_id: [{"task": "...", "time": "14:30", "reminded": False}]}
user_tasks = {}

def check_reminders():
    """Fon rejimida vaqtni tekshirib turuvchi funksiya"""
    while True:
        now = datetime.now().strftime("%H:%M")
        for user_id, tasks in user_tasks.items():
            for task in tasks:
                if task['time'] == now and not task['reminded']:
                    bot.send_message(user_id, f"🔔 **ESLATMA!**\n\n📍 Vazifa: {task['task']}\n⏰ Vaqt bo'ldi!")
                    task['reminded'] = True # Bir marta eslatish uchun
        time.sleep(30) # Har 30 soniyada tekshirish

# Eslatmalar tekshirgichini alohida oqimda ishga tushirish
threading.Thread(target=check_reminders, daemon=True).start()

def main_menu():
    markup = types.ReplyKeyboardMarkup(resize_keyboard=True)
    markup.add("➕ Yangi vazifa", "📜 Ro'yxat", "ℹ️ Yordam")
    return markup

@bot.message_handler(commands=['start'])
def start(message):
    guide = (
        f"👋 Salom, {message.from_user.first_name}!\n\n"
        "Men aqlli menejer botman. Vazifa qo'shing va vaqtini belgilang, "
        "men esa vaqti kelganda sizga eslataman. 🔔"
    )
    bot.send_message(message.chat.id, guide, reply_markup=main_menu())

@bot.message_handler(func=lambda m: m.text == "➕ Yangi vazifa")
def add_task_start(message):
    msg = bot.send_message(message.chat.id, "📝 Vazifa matnini kiriting:")
    bot.register_next_step_handler(msg, get_task_text)

def get_task_text(message):
    task_text = message.text
    msg = bot.send_message(message.chat.id, "⏰ Eslatish vaqtini kiriting (masalan, 15:30 yoki 09:00):")
    bot.register_next_step_handler(msg, get_task_time, task_text)

def get_task_time(message, task_text):
    user_time = message.text
    try:
        # Vaqt formatini tekshirish
        datetime.strptime(user_time, "%H:%M")
        user_id = message.chat.id
        
        if user_id not in user_tasks:
            user_tasks[user_id] = []
        
        user_tasks[user_id].append({
            "task": task_text,
            "time": user_time,
            "reminded": False
        })
        
        bot.send_message(user_id, f"✅ Saqlandi!\n📍 {task_text}\n⏰ Soat {user_time}da eslataman.", reply_markup=main_menu())
    except ValueError:
        msg = bot.send_message(message.chat.id, "❌ Noto'g'ri vaqt formati! Iltimos, HH:MM ko'rinishida yozing (masalan, 21:45):")
        bot.register_next_step_handler(msg, get_task_time, task_text)

@bot.message_handler(func=lambda m: m.text == "📜 Ro'yxat")
def show_list(message):
    user_id = message.chat.id
    if user_id in user_tasks and user_tasks[user_id]:
        report = "📋 **Sizning rejalaringiz:**\n\n"
        for i, t in enumerate(user_tasks[user_id]):
            status = "✅" if t['reminded'] else "⏳"
            report += f"{i+1}. {t['time']} - {t['task']} {status}\n"
        bot.send_message(user_id, report, parse_mode="Markdown")
    else:
        bot.send_message(user_id, "📭 Ro'yxat bo'sh.")

bot.polling(none_stop=True)
