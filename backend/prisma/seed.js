
require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("@prisma/client");

const db = new prisma.PrismaClient();

async function main() {
  // Create demo accounts
  const accounts = [
    {
      name: "Demo Customer",
      email: "demo.customer@servease.demo",
      password: "Customer@123",
      role: "CUSTOMER",
      status: "ACTIVE",
    },
    {
      name: "Demo Provider",
      email: "demo.provider@servease.demo",
      password: "Provider@123",
      role: "PROVIDER",
      status: "ACTIVE",
    },
    {
      name: "ServEase Admin",
      email: "admin@servease.demo",
      password: "Admin@123",
      role: "ADMIN",
      status: "ACTIVE",
    },
  ];

  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);

    await db.user.upsert({
      where: { email: account.email },
      update: {
        name: account.name,
        role: account.role,
        status: account.status,
      },
      create: {
        name: account.name,
        email: account.email,
        passwordHash,
        role: account.role,
        status: account.status,
      },
    });
  }

  // Create categories and services
  const catalog = [
    {
      name: "Cleaning",
      services: [
        { name: "Full Home Cleaning", description: "Complete home cleaning", price: 1499, durationMins: 180 },
        { name: "Bathroom Cleaning", description: "Deep bathroom cleaning", price: 499, durationMins: 60 },
        { name: "Kitchen Cleaning", description: "Kitchen deep cleaning", price: 799, durationMins: 90 },
      ],
    },
    {
      name: "Plumbing",
      services: [
        { name: "Tap Repair", description: "Repair leaking or damaged taps", price: 299, durationMins: 45 },
        { name: "Pipe Leakage Repair", description: "Inspection and pipe leakage repair", price: 599, durationMins: 60 },
      ],
    },
    {
      name: "Electrical",
      services: [
        { name: "Fan Installation", description: "Ceiling fan installation", price: 399, durationMins: 45 },
        { name: "Switch Repair", description: "Repair or replace electrical switches", price: 249, durationMins: 30 },
      ],
    },
    {
      name: "Appliance Repair",
      services: [
        { name: "Washing Machine Inspection", description: "Washing machine inspection and diagnosis", price: 399, durationMins: 45 },
        { name: "Refrigerator Repair", description: "Refrigerator inspection and repair", price: 599, durationMins: 60 },
      ],
    },
  ];

  for (const item of catalog) {
    const category = await db.category.upsert({
      where: { name: item.name },
      update: { isActive: true },
      create: { name: item.name },
    });

    for (const service of item.services) {
      const existing = await db.service.findFirst({
        where: {
          categoryId: category.id,
          name: service.name,
        },
      });

      if (existing) {
        await db.service.update({
          where: { id: existing.id },
          data: { ...service, isActive: true },
        });
      } else {
        await db.service.create({
          data: {
            ...service,
            categoryId: category.id,
          },
        });
      }
    }
  }

  console.log("ServEase database seeded successfully!");
  console.log("Demo accounts:");
  console.log("Customer: demo.customer@servease.demo / Customer@123");
  console.log("Provider: demo.provider@servease.demo / Provider@123");
  console.log("Admin: admin@servease.demo / Admin@123");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
