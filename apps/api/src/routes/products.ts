import { Router } from 'express';
import { prisma } from '../utils/prisma.js';

export const productsRouter = Router();

productsRouter.get('/', async (req, res) => {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: true },
    orderBy: { createdAt: 'desc' }
  });
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  const storefront = await prisma.storefrontConfig.findFirst();
  res.json({ products, categories, storefront });
});
