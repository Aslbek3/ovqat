-- CreateTable
CREATE TABLE "RecipeIngredient" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dishId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "amount" REAL,
    "unit" TEXT NOT NULL,
    CONSTRAINT "RecipeIngredient_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecipeStep" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dishId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "minutes" INTEGER,
    CONSTRAINT "RecipeStep_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Dish" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "cookTime" INTEGER NOT NULL,
    "season" TEXT NOT NULL DEFAULT 'hamma',
    "forBreakfast" BOOLEAN NOT NULL DEFAULT false,
    "forLunch" BOOLEAN NOT NULL DEFAULT false,
    "forDinner" BOOLEAN NOT NULL DEFAULT false,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "servings" INTEGER NOT NULL DEFAULT 4,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Dish" ("category", "cookTime", "createdAt", "forBreakfast", "forDinner", "forLunch", "id", "isFavorite", "isHidden", "name", "season", "updatedAt") SELECT "category", "cookTime", "createdAt", "forBreakfast", "forDinner", "forLunch", "id", "isFavorite", "isHidden", "name", "season", "updatedAt" FROM "Dish";
DROP TABLE "Dish";
ALTER TABLE "new_Dish" RENAME TO "Dish";
CREATE UNIQUE INDEX "Dish_name_key" ON "Dish"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "RecipeIngredient_dishId_position_idx" ON "RecipeIngredient"("dishId", "position");

-- CreateIndex
CREATE INDEX "RecipeStep_dishId_position_idx" ON "RecipeStep"("dishId", "position");
