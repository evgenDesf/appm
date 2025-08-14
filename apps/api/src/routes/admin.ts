import { Router } from 'express';
import { prisma } from '../utils/prisma.js';
import { env } from '../utils/env.js';
import { z } from 'zod';
import { sendTelegramMessage } from '../utils/telegram.js';

export const adminRouter = Router();

adminRouter.use((req, res, next) => {
  const token = req.header('x-admin-token');
  if (token !== env.ADMIN_TOKEN) return res.status(401).json({ error: 'unauthorized' });
  next();
});

// Products CRUD
adminRouter.get('/products', async (_, res) => {
  const products = await prisma.product.findMany({ include: { category: true } });
  res.json({ products });
});
adminRouter.post('/products', async (req, res) => {
  const data = z.object({
    title: z.string(),
    price: z.number().int().positive(),
    imageUrl: z.string().url().optional(),
    description: z.string().optional(),
    categoryId: z.string().optional(),
    stock: z.number().int().nonnegative().default(0),
    isActive: z.boolean().default(true)
  }).parse(req.body);
  const p = await prisma.product.create({ data });
  res.json({ product: p });
});
adminRouter.put('/products/:id', async (req, res) => {
  const id = req.params.id;
  const data = z.object({
    title: z.string().optional(),
    price: z.number().int().positive().optional(),
    imageUrl: z.string().url().optional().nullable(),
    description: z.string().optional().nullable(),
    categoryId: z.string().optional().nullable(),
    stock: z.number().int().nonnegative().optional(),
    isActive: z.boolean().optional()
  }).parse(req.body);
  const p = await prisma.product.update({ where: { id }, data });
  res.json({ product: p });
});
adminRouter.delete('/products/:id', async (req, res) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Categories CRUD
adminRouter.get('/categories', async (_, res) => {
  const categories = await prisma.category.findMany();
  res.json({ categories });
});
adminRouter.post('/categories', async (req, res) => {
  const data = z.object({ name: z.string(), slug: z.string() }).parse(req.body);
  const c = await prisma.category.create({ data });
  res.json({ category: c });
});

// Orders list / update status
adminRouter.get('/orders', async (_, res) => {
  const orders = await prisma.order.findMany({ include: { items: { include: { product: true } }, user: true }, orderBy: { createdAt: 'desc' } });
  res.json({ orders });
});
adminRouter.put('/orders/:id/status', async (req, res) => {
  const id = req.params.id;
  const { status } = z.object({ status: z.enum(['PENDING', 'AWAITING_PAYMENT', 'PAID', 'CANCELLED', 'FULFILLED']) }).parse(req.body);
  const order = await prisma.order.update({ where: { id }, data: { status } });
  // notify user
  const user = await prisma.user.findUnique({ where: { id: order.userId } });
  if (user) await sendTelegramMessage(user.telegramId, `Статус вашего заказа <b>${order.id}</b> обновлён: <b>${status}</b>`);
  res.json({ order });
});

// Storefront config
adminRouter.get('/storefront', async (_, res) => {
  const s = await prisma.storefrontConfig.findFirst();
  res.json({ storefront: s });
});
adminRouter.put('/storefront', async (req, res) => {
  const data = z.object({ data: z.any() }).parse(req.body);
  const existing = await prisma.storefrontConfig.findFirst();
  const s = existing
    ? await prisma.storefrontConfig.update({ where: { id: existing.id }, data: { data: data.data } })
    : await prisma.storefrontConfig.create({ data: { data: data.data } });
  res.json({ storefront: s });
});

// Channels (for auto-posting)
adminRouter.get('/channels', async (_, res) => {
  const channels = await prisma.channel.findMany();
  res.json({ channels });
});
adminRouter.post('/channels', async (req, res) => {
  const data = z.object({ chatId: z.string(), title: z.string().optional(), enabled: z.boolean().optional() }).parse(req.body);
  const c = await prisma.channel.upsert({
    where: { chatId: data.chatId },
    update: { title: data.title ?? undefined, enabled: data.enabled ?? undefined },
    create: { chatId: data.chatId, title: data.title, enabled: data.enabled ?? true }
  });
  res.json({ channel: c });
});

// Broadcast to channels
adminRouter.post('/broadcast', async (req, res) => {
  const data = z.object({ text: z.string(), channelIds: z.array(z.string()).optional() }).parse(req.body);
  const targets = data.channelIds?.length
    ? await prisma.channel.findMany({ where: { id: { in: data.channelIds }, enabled: true } })
    : await prisma.channel.findMany({ where: { enabled: true } });
  for (const ch of targets) {
    await sendTelegramMessage(ch.chatId, data.text);
  }
  res.json({ sent: targets.map(t => t.chatId) });
});
