export { auth as proxy } from "@/auth";

export const config = {
  matcher: [
    "/((?!api/auth|login|_next/static|_next/image|favicon.ico|favicon.svg|logo.svg|icon.svg|apple-touch-icon.png|robots.txt|sitemap.xml).*)",
  ],
};
