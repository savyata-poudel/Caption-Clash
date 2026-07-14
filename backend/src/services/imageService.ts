import { ImageCategory } from '@prisma/client';
import { prisma } from '../config/prisma';
import { paginate, buildMeta } from '../utils/pagination';
import { ApiError } from '../utils/apiResponse';

export async function getRandom(category?: ImageCategory, exclude: string[] = []) {
  const where = {
    isApproved: true,
    ...(category ? { category } : {}),
    ...(exclude.length ? { id: { notIn: exclude } } : {}),
  };

  const count = await prisma.image.count({ where });
  if (count === 0) {
    // fall back to ignoring the exclude list rather than dead-ending gameplay
    const fallbackWhere = { isApproved: true, ...(category ? { category } : {}) };
    const fallbackCount = await prisma.image.count({ where: fallbackWhere });
    if (fallbackCount === 0) throw ApiError.notFound('No images available for this category');
    const skip = Math.floor(Math.random() * fallbackCount);
    const [image] = await prisma.image.findMany({ where: fallbackWhere, skip, take: 1 });
    await prisma.image.update({ where: { id: image.id }, data: { usageCount: { increment: 1 } } });
    return image;
  }

  const skip = Math.floor(Math.random() * count);
  const [image] = await prisma.image.findMany({ where, skip, take: 1 });
  await prisma.image.update({ where: { id: image.id }, data: { usageCount: { increment: 1 } } });
  return image;
}

export async function createCommunityUpload(
  uploaderId: string,
  url: string,
  category: ImageCategory,
) {
  return prisma.image.create({
    data: {
      url,
      category,
      source: 'COMMUNITY',
      uploadedBy: uploaderId,
      isApproved: false,
    },
  });
}

export async function listImages(query: Record<string, unknown>) {
  const { page, limit, skip, take } = paginate(query);
  const category = query.category as ImageCategory | undefined;
  const source = query.source as 'COMMUNITY' | 'CURATED' | 'AI_GENERATED' | undefined;
  const approvedOnly = query.approved === 'true' ? true : query.approved === 'false' ? false : undefined;

  const where = {
    ...(category ? { category } : {}),
    ...(source ? { source } : {}),
    ...(approvedOnly !== undefined ? { isApproved: approvedOnly } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.image.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.image.count({ where }),
  ]);

  return { items, meta: buildMeta(page, limit, total) };
}
