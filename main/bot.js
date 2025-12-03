require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');

console.log('🔍 Starting bot initialization...');
console.log('📝 BOT_TOKEN loaded:', process.env.BOT_TOKEN ? 'Yes' : 'No');

const bot = new Telegraf(process.env.BOT_TOKEN);
console.log('✅ Bot instance created');

// Store user sessions in memory (for production, use a database)
const sessions = new Map();

// Helper function to format duration
function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  } else {
    return `${seconds}s`;
  }
}

// Initialize or get user session
function getSession(userId) {
  if (!sessions.has(userId)) {
    sessions.set(userId, {
      state: 'idle',
      workStartTime: null,
      breaks: [],
      currentBreakStart: null
    });
  }
  return sessions.get(userId);
}

// Keyboard layouts
const idleKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('▶️ Start Work', 'start_work')]
]);

const workingKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('☕ Break', 'start_break')],
  [Markup.button.callback('⏹️ End Work', 'end_work')]
]);

const breakKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('✅ End Break', 'end_break')]
]);

// Start command
bot.command('start', (ctx) => {
  const session = getSession(ctx.from.id);

  ctx.reply(
    '👋 *Welcome to Work Time Tracker*\n\n' +
    'Track your work hours, breaks, and productivity effortlessly.\n\n' +
    'Ready to start?',
    {
      parse_mode: 'Markdown',
      ...idleKeyboard
    }
  );
});

// Start work button
bot.action('start_work', (ctx) => {
  const session = getSession(ctx.from.id);

  if (session.state !== 'idle') {
    return ctx.answerCbQuery('⚠️ Work session already in progress');
  }

  session.state = 'working';
  session.workStartTime = Date.now();
  session.breaks = [];
  session.currentBreakStart = null;

  ctx.answerCbQuery('✅ Work started!');
  ctx.reply(
    '✅ *Work Started*\n\n' +
    `🕐 Started at: ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}\n\n` +
    'Focus on your tasks. Take breaks when needed.',
    {
      parse_mode: 'Markdown',
      ...workingKeyboard
    }
  );
});

// Start break button
bot.action('start_break', (ctx) => {
  const session = getSession(ctx.from.id);

  if (session.state !== 'working') {
    return ctx.answerCbQuery('⚠️ Start work first');
  }

  session.state = 'on_break';
  session.currentBreakStart = Date.now();

  ctx.answerCbQuery('☕ Break started');
  ctx.reply(
    '☕ *Break Time*\n\n' +
    `🕐 Break started at: ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}\n\n` +
    'Take your time to rest and recharge.',
    {
      parse_mode: 'Markdown',
      ...breakKeyboard
    }
  );
});

// End break button
bot.action('end_break', (ctx) => {
  const session = getSession(ctx.from.id);

  if (session.state !== 'on_break') {
    return ctx.answerCbQuery('⚠️ No active break');
  }

  const breakDuration = Date.now() - session.currentBreakStart;
  session.breaks.push({
    start: session.currentBreakStart,
    end: Date.now(),
    duration: breakDuration
  });

  session.state = 'working';
  session.currentBreakStart = null;

  ctx.answerCbQuery('✅ Break ended');
  ctx.reply(
    '✅ *Back to Work*\n\n' +
    `⏱️ Break duration: *${formatDuration(breakDuration)}*\n\n` +
    'Welcome back! Continue with your tasks.',
    {
      parse_mode: 'Markdown',
      ...workingKeyboard
    }
  );
});

// End work button
bot.action('end_work', (ctx) => {
  const session = getSession(ctx.from.id);

  if (session.state !== 'working') {
    return ctx.answerCbQuery('⚠️ No active work session');
  }

  const totalWorkTime = Date.now() - session.workStartTime;
  const totalBreakTime = session.breaks.reduce((sum, breakItem) => sum + breakItem.duration, 0);
  const productiveTime = totalWorkTime - totalBreakTime;

  // Calculate productivity percentage
  const productivityPercent = ((productiveTime / totalWorkTime) * 100).toFixed(1);

  session.state = 'idle';

  ctx.answerCbQuery('✅ Work ended');
  ctx.reply(
    '🎉 *Work Session Completed*\n\n' +
    '━━━━━━━━━━━━━━━━━━━━\n\n' +
    `⏱️ *Total Duration:* ${formatDuration(totalWorkTime)}\n` +
    `☕ *Break Time:* ${formatDuration(totalBreakTime)}\n` +
    `💪 *Productive Time:* ${formatDuration(productiveTime)}\n\n` +
    `📊 *Productivity:* ${productivityPercent}%\n` +
    `🔢 *Breaks Taken:* ${session.breaks.length}\n\n` +
    '━━━━━━━━━━━━━━━━━━━━\n\n' +
    'Great work! Ready for another session?',
    {
      parse_mode: 'Markdown',
      ...idleKeyboard
    }
  );
});

// Handle unknown callbacks
bot.on('callback_query', (ctx) => {
  ctx.answerCbQuery('Unknown action');
});

// Error handling
bot.catch((err, ctx) => {
  console.error('Error:', err);
  ctx.reply('⚠️ An error occurred. Please try again.');
});

// Start the bot
bot.launch().then(() => {
  console.log('✅ Bot is running...');
  console.log('Press Ctrl+C to stop');
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
