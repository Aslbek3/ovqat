// Seed CLI: npm run db:seed   (hammasini qayta yozish: npm run db:seed -- --force-recipes — faqat ASOSIY retseptlar)
// Mantiq prisma/seed-lib.ts da: mavjud taomlarning narx, vaqt, retsept va boshqa maydonlariga TEGMAYDI.
import { PrismaClient } from "@prisma/client";
import { seedCatalog } from "./seed-lib";
import { seedExtras } from "./seed-extras";

const prisma = new PrismaClient();
const force = process.argv.includes("--force-recipes");

seedCatalog(prisma, { forceRecipes: force })
  .then((s) =>
    console.log(
      `✓ Seed: ${s.created} ta yangi taom, ${s.filled} ta taomning bo'sh maydonlari to'ldirildi, ${s.recipes} ta retsept yozildi${force ? " (majburan)" : ""}. ` +
        `Masalliq: ${s.ingredients}. Bazada jami: ${s.total} ovqat.`,
    ),
  )
  .then(async () => {
    const x = await seedExtras(prisma);
    console.log(`✓ Qo'shimchalar (ichimlik/meva/desert): ${x.created} ta yangi. Katalogda jami: ${x.total}.`);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
