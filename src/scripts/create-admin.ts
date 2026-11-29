import "dotenv/config";
import { createInitialAdmin } from "../services/auth.service.js";
import { prisma } from "../db/prisma.js";
import { credentialsSchema } from "../auth/schemas.js";

async function main() {
  const email = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set INITIAL_ADMIN_EMAIL and an INITIAL_ADMIN_PASSWORD of at least 12 characters.");
  }
  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) throw new Error("The initial admin email or password is invalid.");
  const user = await createInitialAdmin(parsed.data.email, parsed.data.password);
  console.log(`Created initial ADMIN account: ${user.email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Unable to create initial admin.");
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
