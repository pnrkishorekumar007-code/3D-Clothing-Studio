import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

type PrismaGlobal = typeof globalThis & { __clothingStudioPrisma?: PrismaClient };

const globalForPrisma = globalThis as PrismaGlobal;

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to the database.");
  }

  const adapterPreference = process.env.DATABASE_ADAPTER;
  let hostname = "";
  try {
    hostname = new URL(connectionString).hostname;
  } catch {
    hostname = "";
  }
  const useNeon =
    adapterPreference === "neon" ||
    (adapterPreference !== "pg" && (hostname === "neon.tech" || hostname.endsWith(".neon.tech")));

  // Prisma 7 talks to PostgreSQL through a driver adapter: Neon's serverless driver on
  // Vercel/Neon and node-postgres for local PostgreSQL and other Postgres hosts.
  const adapter = useNeon
    ? new PrismaNeon({ connectionString })
    : new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export function getPrisma(): PrismaClient {
  globalForPrisma.__clothingStudioPrisma ??= createPrismaClient();
  return globalForPrisma.__clothingStudioPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  const existing = globalForPrisma.__clothingStudioPrisma;
  globalForPrisma.__clothingStudioPrisma = undefined;
  if (existing) {
    await existing.$disconnect();
  }
}
