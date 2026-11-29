import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const databaseUrl = new URL(process.env.DATABASE_URL ?? "");
// Prisma accepts `schema` in DATABASE_URL, but PostgreSQL's startup options do not.
databaseUrl.searchParams.delete("schema");

const adapter = new PrismaPg({ connectionString: databaseUrl.toString() });

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
