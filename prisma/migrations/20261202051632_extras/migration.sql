-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Dish" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "groupId" INTEGER,
    "category" TEXT NOT NULL,
    "cookTime" INTEGER NOT NULL,
    "season" TEXT NOT NULL DEFAULT 'hamma',
    "forBreakfast" BOOLEAN NOT NULL DEFAULT false,
    "forLunch" BOOLEAN NOT NULL DEFAULT false,
    "forDinner" BOOLEAN NOT NULL DEFAULT false,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "servings" INTEGER NOT NULL DEFAULT 4,
    "priceLevel" INTEGER NOT NULL DEFAULT 2,
    "emoji" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Dish_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Dish" ("category", "cookTime", "createdAt", "forBreakfast", "forDinner", "forLunch", "groupId", "id", "isFavorite", "isHidden", "isVerified", "name", "priceLevel", "season", "servings", "updatedAt") SELECT "category", "cookTime", "createdAt", "forBreakfast", "forDinner", "forLunch", "groupId", "id", "isFavorite", "isHidden", "isVerified", "name", "priceLevel", "season", "servings", "updatedAt" FROM "Dish";
DROP TABLE "Dish";
ALTER TABLE "new_Dish" RENAME TO "Dish";
CREATE UNIQUE INDEX "Dish_groupId_name_key" ON "Dish"("groupId", "name");
CREATE TABLE "new_Plan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "groupId" INTEGER NOT NULL,
    "date" TEXT NOT NULL,
    "meal" TEXT NOT NULL,
    "dishId" INTEGER,
    "dishName" TEXT NOT NULL,
    "drinkId" INTEGER,
    "fruitId" INTEGER,
    "dessertId" INTEGER,
    "setById" INTEGER,
    "cookId" INTEGER,
    "people" INTEGER NOT NULL DEFAULT 4,
    "status" TEXT NOT NULL DEFAULT 'rejada',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Plan_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Plan_dishId_fkey" FOREIGN KEY ("dishId") REFERENCES "Dish" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Plan_drinkId_fkey" FOREIGN KEY ("drinkId") REFERENCES "Dish" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Plan_fruitId_fkey" FOREIGN KEY ("fruitId") REFERENCES "Dish" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Plan_dessertId_fkey" FOREIGN KEY ("dessertId") REFERENCES "Dish" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Plan_setById_fkey" FOREIGN KEY ("setById") REFERENCES "Member" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Plan_cookId_fkey" FOREIGN KEY ("cookId") REFERENCES "Member" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Plan" ("cookId", "createdAt", "date", "dishId", "dishName", "groupId", "id", "meal", "people", "setById", "status", "updatedAt") SELECT "cookId", "createdAt", "date", "dishId", "dishName", "groupId", "id", "meal", "people", "setById", "status", "updatedAt" FROM "Plan";
DROP TABLE "Plan";
ALTER TABLE "new_Plan" RENAME TO "Plan";
CREATE INDEX "Plan_groupId_date_idx" ON "Plan"("groupId", "date");
CREATE UNIQUE INDEX "Plan_groupId_date_meal_key" ON "Plan"("groupId", "date", "meal");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
