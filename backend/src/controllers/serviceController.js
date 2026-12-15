
const { z } = require("zod");
const prisma = require("../config/prisma");

async function getServices(req, res) {
  try {
    const { category, q } = req.query;

    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        category: {
          isActive: true,
          ...(category ? { name: { equals: category, mode: "insensitive" } } : {}),
        },
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json({ count: services.length, services });
  } catch (error) {
    console.error("Get services error:", error);
    res.status(500).json({ message: "Unable to fetch services" });
  }
}

async function getAdminServices(req, res) {
  try {
    const services = await prisma.service.findMany({
      include: {
        category: {
          select: { id: true, name: true, isActive: true },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json({ count: services.length, services });
  } catch (error) {
    console.error("Get admin services error:", error);
    res.status(500).json({ message: "Unable to fetch services" });
  }
}

async function getCategories(req, res) {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });

    res.json({ categories });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch categories" });
  }
}

async function createCategory(req, res) {
  const schema = z.object({
    name: z.string().trim().min(2).max(50),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid category name" });
  }

  try {
    const category = await prisma.category.create({
      data: parsed.data,
    });

    res.status(201).json({ message: "Category created", category });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "Category already exists" });
    }
    res.status(500).json({ message: "Unable to create category" });
  }
}

async function createService(req, res) {
  const schema = z.object({
    categoryId: z.string().uuid(),
    name: z.string().trim().min(2).max(100),
    description: z.string().max(500).optional(),
    price: z.number().positive(),
    durationMins: z.number().int().positive(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid service details",
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, isActive: true },
    });

    if (!category) {
      return res.status(404).json({ message: "Active category not found" });
    }

    const service = await prisma.service.create({
      data: parsed.data,
      include: { category: true },
    });

    res.status(201).json({ message: "Service created", service });
  } catch (error) {
    res.status(500).json({ message: "Unable to create service" });
  }
}

async function updateService(req, res) {
  const schema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().max(500).nullable().optional(),
    price: z.number().positive().optional(),
    durationMins: z.number().int().positive().optional(),
    isActive: z.boolean().optional(),
  }).refine((data) => Object.keys(data).length > 0);

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid service update" });
  }

  try {
    const service = await prisma.service.update({
      where: { id: req.params.id },
      data: parsed.data,
    });

    res.json({ message: "Service updated", service });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Service not found" });
    }
    res.status(500).json({ message: "Unable to update service" });
  }
}

module.exports = {
  getServices,
  getAdminServices,
  getCategories,
  createCategory,
  createService,
  updateService,
};
