import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { verifyTelegramInitData, sendTelegramMessage } from '../utils/telegram.js';
import { env } from '../utils/env.js';
import axios from 'axios';
import crypto from 'crypto';

export const ordersRouter = Router();

const OrderItemSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive()
});

const CreateOrderSchema = z.object({
  initData: z.string(),
  isLegalEntity: z.boolean(),
  paymentProvider: z.enum(['YOOKASSA','SBER','TINKOFF']),
  items: z.array(OrderItemSchema).min(1),
  legal: z.object({
    companyName: z.string().optional(),
    inn: z.string().optional(),
    kpp: z.string().optional(),
    legalAddr: z.string().optional()
  }).optional(),
  individual: z.object({
    recipientName: z.string().optional(),
    phone: z.string().optional()
  }).optional()
});

ordersRouter.get('/me', async (req, res) => {
  const initData = (req.query.initData as string) || '';
  if (!verifyTelegramInitData(initData)) return res.status(401).json({ error: 'invalid initData'});
  const urlParams = new URLSearchParams(initData);
  const userTG = JSON.parse(urlParams.get('user') || '{}');
  const tgId = String(userTG.id);
  const user = await prisma.user.upsert({
    where: { telegramId: tgId },
    update: { username: userTG.username || null, name: userTG.first_name || null },
    create: { telegramId: tgId, username: userTG.username || null, name: userTG.first_name || null }
  });

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ orders });
});

ordersRouter.post('/', async (req, res) => {
  const parsed = CreateOrderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());
  const { initData, isLegalEntity, items, legal, individual, paymentProvider } = parsed.data;
  if (!verifyTelegramInitData(initData)) return res.status(401).json({ error: 'invalid initData'});

  const urlParams = new URLSearchParams(initData);
  const userTG = JSON.parse(urlParams.get('user') || '{}');
  const tgId = String(userTG.id);
  const user = await prisma.user.upsert({
    where: { telegramId: tgId },
    update: { username: userTG.username || null, name: userTG.first_name || null },
    create: { telegramId: tgId, username: userTG.username || null, name: userTG.first_name || null }
  });

  // compute total and create order
  const products = await prisma.product.findMany({ where: { id: { in: items.map(i => i.productId) } } });
  const cartLines = items.map(it => {
    const p = products.find(pp => pp.id === it.productId);
    if (!p || !p.isActive) throw new Error('Product not available');
    return { product: p, quantity: it.quantity, price: p.price };
  });
  const total = cartLines.reduce((s, l) => s + l.price * l.quantity, 0);

  const order = await prisma.order.create({
    data: {
      userId: user.id,
      status: 'AWAITING_PAYMENT',
      totalAmount: total,
      isLegalEntity,
      companyName: legal?.companyName,
      inn: legal?.inn,
      kpp: legal?.kpp,
      legalAddr: legal?.legalAddr,
      recipientName: individual?.recipientName,
      phone: individual?.phone,
      items: { create: cartLines.map(l => ({ productId: l.product.id, quantity: l.quantity, price: l.price })) },
      paymentProvider
    },
    include: { items: true }
  });

  // Create payment at selected provider
  let paymentUrl: string | null = null;
  if (paymentProvider === 'YOOKASSA') {
    const idempotenceKey = crypto.randomUUID();
    const auth = Buffer.from(`${env.YOOKASSA.SHOP_ID}:${env.YOOKASSA.SECRET_KEY}`).toString('base64');
    const payload = {
      amount: { value: (order.totalAmount / 100).toFixed(2), currency: 'RUB' },
      capture: true,
      description: `Order ${order.id}`,
      confirmation: {
        type: "redirect",
        return_url: `${env.WEB_PUBLIC_URL}/account?order=${order.id}`
      },
      metadata: { orderId: order.id }
    };
    const r = await axios.post(`${env.YOOKASSA.API_URL}/payments`, payload, {
      headers: {
        'Idempotence-Key': idempotenceKey,
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json'
      }
    });
    order.externalPaymentId = r.data.id;
    paymentUrl = r.data.confirmation?.confirmation_url || null;
    await prisma.order.update({ where: { id: order.id }, data: { externalPaymentId: order.externalPaymentId } });
  } else if (paymentProvider === 'SBER') {
    const r = await axios.get(`${env.SBER.API_URL}/register.do`, {
      params: {
        amount: order.totalAmount,
        orderNumber: order.id,
        returnUrl: `${env.WEB_PUBLIC_URL}/account?order=${order.id}`,
        username: env.SBER.USERNAME,
        password: env.SBER.PASSWORD,
        description: `Order ${order.id}`
      }
    });
    paymentUrl = r.data?.formUrl || null;
    order.externalPaymentId = r.data?.orderId || null;
    await prisma.order.update({ where: { id: order.id }, data: { externalPaymentId: order.externalPaymentId } });
  } else if (paymentProvider === 'TINKOFF') {
    // T‑Bank (Tinkoff) Init
    const payload = {
      TerminalKey: env.TINKOFF.TERMINAL_KEY,
      Amount: order.totalAmount,
      OrderId: order.id,
      Description: `Order ${order.id}`,
      NotificationURL: `${env.WEBHOOKS.BASE}${env.WEBHOOKS.TINKOFF}`,
      SuccessURL: `${env.WEB_PUBLIC_URL}/account?order=${order.id}`,
      FailURL: `${env.WEB_PUBLIC_URL}/account?order=${order.id}`,
      Receipt: {
        Email: "customer@example.com",
        Phone: individual?.phone || "",
        Taxation: "usn_income_outcome",
        Items: (await Promise.all(order.items.map(async it => {
          const p = await prisma.product.findUnique({ where: { id: it.productId } });
          return {
            Name: p?.title || "Товар",
            Price: it.price,
            Quantity: it.quantity,
            Amount: it.price * it.quantity,
            Tax: "none"
          };
        })))
      }
    };
    const token = genTinkoffToken(payload, env.TINKOFF.SECRET_KEY);
    const r = await axios.post(`${env.TINKOFF.API_URL}/Init`, { ...payload, Token: token });
    paymentUrl = r.data?.PaymentURL || null;
    order.externalPaymentId = r.data?.PaymentId || null;
    await prisma.order.update({ where: { id: order.id }, data: { externalPaymentId: order.externalPaymentId } });
  }

  // notify user
  await sendTelegramMessage(tgId, `🧁 Заказ <b>${order.id}</b> создан на сумму <b>${(order.totalAmount/100).toFixed(2)} ₽</b>. Перейдите к оплате.`);

  res.json({ orderId: order.id, paymentUrl });
});

function genTinkoffToken(obj: Record<string, any>, secret: string) {
  const flat = flatten(obj);
  const keys = Object.keys(flat).filter(k => flat[k] !== null && flat[k] !== undefined).sort((a,b)=>a.localeCompare(b));
  const str = keys.map(k => String(flat[k])).join('') + secret;
  return crypto.createHash('sha256').update(str).digest('hex');
}
function flatten(obj: any, prefix = ''): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v, key));
    } else if (Array.isArray(v)) {
      // arrays are ignored for token calc in this simple sample (adjust per provider docs)
      out[key] = JSON.stringify(v);
    } else {
      out[key] = v;
    }
  }
  return out;
}
