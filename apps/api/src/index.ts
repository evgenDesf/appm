import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './utils/env.js';
import { productsRouter } from './routes/products.js';
import { ordersRouter } from './routes/orders.js';
import { adminRouter } from './routes/admin.js';
import { webhookRouter } from './routes/webhooks.js';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(cors({ origin: [env.WEB_PUBLIC_URL], credentials: true }));
app.use(helmet());
app.use(morgan('dev'));

app.get('/', (_, res) => res.json({ ok: true, name: "Desert-Fantasy API" }));

app.use('/products', productsRouter);
app.use('/orders', ordersRouter);
app.use('/admin', adminRouter);
app.use('/webhook', webhookRouter);

app.listen(env.API_PORT, () => {
  console.log(`API listening on http://localhost:${env.API_PORT}`);
});
