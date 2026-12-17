import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // PENTING: Auth.js v5 TIDAK membaca GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET
  // secara otomatis (yang dibaca otomatis hanya AUTH_GOOGLE_ID/SECRET),
  // jadi kredensial diteruskan eksplisit dari env GOOGLE_*.
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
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
