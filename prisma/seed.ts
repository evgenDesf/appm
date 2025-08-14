import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const desserts = await prisma.category.upsert({
    where: { slug: "desserts" },
    update: {},
    create: { name: "Десерты", slug: "desserts" }
  });

  const items = [
    { title: "Эклер ванильный", price: 29000, imageUrl: "https://picsum.photos/seed/eclair/640/480" },
    { title: "Мороженое пломбир", price: 19000, imageUrl: "https://picsum.photos/seed/icecream/640/480" },
    { title: "Чизкейк Нью-Йорк", price: 35000, imageUrl: "https://picsum.photos/seed/cheesecake/640/480" }
  ];
  for (const it of items) {
    await prisma.product.upsert({
      where: { title: it.title },
      update: {},
      create: {
        title: it.title,
        price: it.price,
        imageUrl: it.imageUrl,
        categoryId: desserts.id,
        stock: 100
      }
    });
  }

  const sf = await prisma.storefrontConfig.findFirst();
  if (!sf) {
    await prisma.storefrontConfig.create({
      data: {
        data: {
          heroTitle: "Desert-Fantasy",
          heroSubtitle: "Замороженные десерты с доставкой",
          bannerUrl: "https://picsum.photos/seed/banner/1200/400"
        }
      }
    });
  }

  console.log("Seed complete");
}

main().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
