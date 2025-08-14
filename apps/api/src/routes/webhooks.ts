import { Router } from 'express';
import { prisma } from '../utils/prisma.js';
import { env } from '../utils/env.js';
import { sendTelegramMessage } from '../utils/telegram.js';

export const webhookRouter = Router();

// YooKassa webhook
webhookRouter.post('/yookassa', async (req, res) => {
  const event = req.body;
  try {
    if (event && event.object && event.object.metadata?.orderId) {
      const orderId = event.object.metadata.orderId as string;
      if (event.event === 'payment.succeeded') {
        const order = await prisma.order.update({ where: { id: orderId }, data: { status: 'PAID' } });
        const user = await prisma.user.findUnique({ where: { id: order.userId } });
        if (user) await sendTelegramMessage(user.telegramId, `✅ Оплата получена. Заказ <b>${order.id}</b> принят в работу.`);
      }
    }
  } catch (e) {
    console.error(e);
  }
  res.json({ ok: true });
});

// Sber webhook
webhookRouter.post('/sber', async (req, res) => {
  const body = req.body;
  try {
    const orderId = body?.orderNumber || body?.orderId;
    const success = body?.operation === 'deposited' || body?.orderStatus === 2;
    if (orderId && success) {
      const order = await prisma.order.update({ where: { id: orderId }, data: { status: 'PAID' } });
      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      if (user) await sendTelegramMessage(user.telegramId, `✅ Оплата получена. Заказ <b>${order.id}</b> принят в работу.`);
    }
  } catch (e) {
    console.error(e);
  }
  res.json({ ok: true });
});

// Tinkoff webhook
webhookRouter.post('/tinkoff', async (req, res) => {
  try {
    const body = req.body;
    const success = body?.Status === 'CONFIRMED';
    const orderId = body?.OrderId;
    if (success && orderId) {
      const order = await prisma.order.update({ where: { id: orderId }, data: { status: 'PAID' } });
      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      if (user) await sendTelegramMessage(user.telegramId, `✅ Оплата получена. Заказ <b>${order.id}</b> принят в работу.`);
    }
  } catch (e) {
    console.error(e);
  }
  res.json({ ok: true });
});
