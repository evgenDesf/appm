import 'dotenv/config';
import { Telegraf, Markup } from 'telegraf';
import axios from 'axios';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const WEBAPP_URL = process.env.TELEGRAM_WEBAPP_URL || "http://localhost:3000";
const ADMIN_IDS = (process.env.TELEGRAM_ADMIN_IDS || '').split(',').map(s=>s.trim()).filter(Boolean);

if (!BOT_TOKEN) {
  console.error('TELEGRAM_BOT_TOKEN is missing');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

bot.start(async (ctx) => {
  await ctx.reply('Добро пожаловать в Desert-Fantasy!', Markup.keyboard([
    Markup.button.webApp('🍨 Сделать заказ', `${WEBAPP_URL}`)
  ]).resize());
});

bot.command('admin', async (ctx) => {
  if (!ADMIN_IDS.includes(String(ctx.from?.id))) return;
  await ctx.reply('Админ-панель:', Markup.inlineKeyboard([
    Markup.button.webApp('Открыть админку', `${WEBAPP_URL}/admin`)
  ]));
});

bot.launch().then(() => {
  console.log('Bot started');
});

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
