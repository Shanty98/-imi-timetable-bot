const express = require('express');
const cors = require('cors');
const { Telegraf } = require('telegraf');
const cron = require('node-cron');
const moment = require('moment-timezone');
const path = require('path');
require('dotenv').config();

const app = express();
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN || '');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Store users in memory (resets on restart)
const users = new Map();
const userCodes = new Map();

// Import timetable data
const timetableData = require('./timetable-data.json');

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Routes
app.post('/api/register', async (req, res) => {
    try {
        const { userCode, selectedCourses } = req.body;
        const user = {
            userCode,
            selectedCourses,
            chatId: null,
            registeredAt: new Date(),
            notifications: true
        };
        users.set(userCode, user);
        userCodes.set(userCode, user);
        res.json({ success: true, message: 'Registration successful' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Telegram Bot Commands
bot.start((ctx) => {
    ctx.reply(
        '🎓 Welcome to IMI Delhi Timetable Bot!\\n\\n' +
        'To get started:\\n' +
        '1. Visit our website and select your courses\\n' +
        '2. Get your unique code\\n' +
        '3. Send me: /register YOUR_CODE'
    );
});

bot.command('register', async (ctx) => {
    const code = ctx.message.text.split(' ')[1];
    if (!code) {
        return ctx.reply('Please provide your code: /register YOUR_CODE');
    }
    
    const user = userCodes.get(code);
    if (!user) {
        return ctx.reply('❌ Invalid code. Please check and try again.');
    }
    
    user.chatId = ctx.chat.id;
    users.set(code, user);
    
    ctx.reply('✅ Registration successful! You will now receive class reminders.');
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Start bot
if (process.env.TELEGRAM_BOT_TOKEN) {
    bot.launch();
}

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
