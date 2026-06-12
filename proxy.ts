import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(req: NextRequest) {
  // Temporarily disable all auth verification to allow the app to run
  // Re-enable this once Firebase is properly configured
  return NextResponse.next();
}

export const proxyConfig = {
  matcher: ["/admin/:path*", "/driver/:path*", "/user/:path*", "/franchising/:path*", "/cttmo/:path*", "/operator/:path*", "/police/:path*", "/login"],
};
