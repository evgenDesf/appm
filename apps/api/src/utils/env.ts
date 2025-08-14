import 'dotenv/config';

export const env = {
  DATABASE_URL: process.env.DATABASE_URL!,
  API_PORT: parseInt(process.env.API_PORT || '4000'),
  API_PUBLIC_URL: process.env.API_PUBLIC_URL || 'http://localhost:4000',
  WEB_PUBLIC_URL: process.env.WEB_PUBLIC_URL || 'http://localhost:3000',
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',
  TELEGRAM_ADMIN_IDS: (process.env.TELEGRAM_ADMIN_IDS || '').split(',').map(s => s.trim()).filter(Boolean),
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || '',

  YOOKASSA: {
    SHOP_ID: process.env.YOOKASSA_SHOP_ID || '',
    SECRET_KEY: process.env.YOOKASSA_SECRET_KEY || '',
    API_URL: process.env.YOOKASSA_API_URL || 'https://api.yookassa.ru/v3'
  },

  SBER: {
    USERNAME: process.env.SBER_USERNAME || '',
    PASSWORD: process.env.SBER_PASSWORD || '',
    API_URL: process.env.SBER_API_URL || 'https://securepayments.sberbank.ru/payment/rest'
  },

  TINKOFF: {
    TERMINAL_KEY: process.env.TINKOFF_TERMINAL_KEY || '',
    SECRET_KEY: process.env.TINKOFF_SECRET_KEY || '',
    API_URL: process.env.TINKOFF_API_URL || 'https://securepay.tinkoff.ru/v2'
  },

  WEBHOOKS: {
    BASE: process.env.WEBHOOK_BASE || 'http://localhost:4000',
    YOOKASSA: process.env.YOOKASSA_WEBHOOK_PATH || '/webhook/yookassa',
    SBER: process.env.SBER_WEBHOOK_PATH || '/webhook/sber',
    TINKOFF: process.env.TINKOFF_WEBHOOK_PATH || '/webhook/tinkoff'
  }
};
