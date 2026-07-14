import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { CHALLENGE_META, ACHIEVEMENT_DEFS, CURATED_IMAGES } from '../src/utils/constants';

const prisma = new PrismaClient();

async function seedChallenges() {
  console.log(`Seeding ${CHALLENGE_META.length} challenge types...`);
  for (const meta of CHALLENGE_META) {
    const existing = await prisma.challenge.findFirst({ where: { type: meta.type, isDaily: false } });
    if (existing) {
      await prisma.challenge.update({
        where: { id: existing.id },
        data: { title: meta.title, description: meta.description },
      });
    } else {
      await prisma.challenge.create({
        data: {
          type: meta.type,
          title: meta.title,
          description: meta.description,
          isDaily: false,
          isActive: true,
          xpReward: 50,
          coinReward: 10,
        },
      });
    }
  }
}

async function seedImages() {
  console.log(`Seeding ${CURATED_IMAGES.length} curated images...`);
  for (const img of CURATED_IMAGES) {
    const existing = await prisma.image.findFirst({ where: { url: img.url } });
    if (!existing) {
      await prisma.image.create({
        data: {
          url: img.url,
          category: img.category,
          source: 'CURATED',
          isApproved: true,
        },
      });
    }
  }
}

async function seedAchievements() {
  console.log(`Seeding ${ACHIEVEMENT_DEFS.length} achievements...`);
  for (const def of ACHIEVEMENT_DEFS) {
    await prisma.achievement.upsert({
      where: { key: def.key },
      create: def,
      update: {
        name: def.name,
        description: def.description,
        icon: def.icon,
        xpReward: def.xpReward,
        criteria: def.criteria,
      },
    });
  }
}

async function main() {
  console.log('--- Spin & Snap: database seed ---');
  await seedChallenges();
  await seedImages();
  await seedAchievements();
  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
