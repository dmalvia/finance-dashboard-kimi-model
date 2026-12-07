import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

// Demo user: demo@example.com / demo1234
const DEMO_USER = {
  id: "1",
  name: "Demo User",
  email: "demo@example.com",
  // bcrypt hash of "demo1234"
  passwordHash: "$2b$10$BDG6Ew53NFaiLJ61WRvM8ufYTbEoJYx208guBsbLLgWpU5d7YJzzO",
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (
          typeof credentials?.email !== "string" ||
          typeof credentials?.password !== "string"
        ) {
          return null;
        }
        if (credentials.email !== DEMO_USER.email) return null;

        const valid = await bcrypt.compare(
          credentials.password,
          DEMO_USER.passwordHash,
        );
        if (!valid) return null;

        return {
          id: DEMO_USER.id,
          name: DEMO_USER.name,
          email: DEMO_USER.email,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
});
