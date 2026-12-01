import { Role, PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || Buffer.byteLength(password, "utf8") < 16 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("SEED_ADMIN_PASSWORD must be 16–72 UTF-8 bytes.");
  }

  const admin = await prisma.user.findUnique({
    where: { email: "admin@nextshop.dev" },
    select: { id: true, role: true },
  });
  if (!admin || admin.role !== Role.ADMIN) {
    throw new Error("The seed admin account does not exist or is not an administrator.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await prisma.user.update({ where: { id: admin.id }, data: { password: hashedPassword } });
  console.info("Seed admin password rotated successfully.");
}

main()
  .catch((error) => {
    console.error("Unable to rotate seed admin password.", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
