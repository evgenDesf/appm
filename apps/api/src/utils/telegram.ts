import crypto from 'crypto';
import axios from 'axios';
import { env } from './env.js';

export function verifyTelegramInitData(initData: string) {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash') || '';
  urlParams.delete('hash');
  const dataCheckString = Array.from(urlParams.entries())
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(env.TELEGRAM_BOT_TOKEN).digest();
  const _hash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  return _hash === hash;
}

export async function sendTelegramMessage(chatId: string | number, text: string, extra: any = {}) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
  await axios.post(url, { chat_id: chatId, text, parse_mode: 'HTML', ...extra });
}
