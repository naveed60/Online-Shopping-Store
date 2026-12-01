import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import bcrypt from "bcrypt";
import { prisma } from "./prisma";
import { z } from "zod";
import { clientAddress, consumeRateLimit, isRateLimited } from "@/lib/security/rate-limit";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

const authSecret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const normalizedEmail = parsed.data.email.toLowerCase();
        const [ipLimit, accountLimited] = await Promise.all([
          consumeRateLimit({ scope: "login-ip", identifier: clientAddress(request.headers ?? {}), limit: 25, windowSeconds: 15 * 60 }),
          isRateLimited({ scope: "login-fail-account", identifier: normalizedEmail, limit: 8, windowSeconds: 15 * 60 }),
        ]);
        if (!ipLimit.allowed || accountLimited) return null;

        // Prefer the exact legacy address, then allow normalized addresses
        // created by the registration flow without breaking older accounts.
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } })
          ?? await prisma.user.findUnique({ where: { email: normalizedEmail } });

        if (!user?.password) {
          return null;
        }

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.password,
        );

        if (!isValid) {
          await consumeRateLimit({ scope: "login-fail-account", identifier: normalizedEmail, limit: 8, windowSeconds: 15 * 60 });
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? "",
          image: user.image ?? undefined,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role as string;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? "USER";
      }
      return token;
    },
  },
  secret: authSecret,
};

export type ExtendedUser = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role?: string | null;
};
