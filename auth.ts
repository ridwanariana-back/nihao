import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    // Dipakai proxy.ts: semua halaman belajar wajib login.
    // /login dan /api/auth sudah dikecualikan di matcher proxy.
    authorized({ auth }) {
      return !!auth;
    },
    async jwt({ token, account, profile }) {
      // google-sub dipakai sebagai kunci file progres di Blob
      if (account?.provider === "google" && profile) {
        const p = profile as { sub?: string };
        if (p.sub) token.sub = p.sub;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as { id?: string }).id = token.sub;
      }
      return session;
    },
  },
});
