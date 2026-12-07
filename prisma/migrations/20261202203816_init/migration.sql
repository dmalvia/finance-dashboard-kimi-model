-- CreateTable
CREATE TABLE "SalesRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "month" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "sales" REAL NOT NULL,
    "target" REAL NOT NULL,
    "newCustomers" INTEGER NOT NULL
);
