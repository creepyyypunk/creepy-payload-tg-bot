# Work Time Tracker Bot

A minimalist Telegram bot for tracking work time, breaks, and productivity.

## Features

- ⏱️ Start and end work shifts
- ☕ Track breaks during work
- 📊 Get detailed statistics at the end of each shift

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example` and add your bot token:
```bash
cp .env.example .env
```

3. Get your bot token from [@BotFather](https://t.me/botfather) and add it to `.env`

4. Start the bot:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## Usage

1. Start the bot with `/start`
2. Click "▶️ Start Work" to begin tracking
3. Use "☕ Break" to start a break
4. Click "✅ End Break" when you return
5. Click "⏹️ End Work" to finish and see statistics
