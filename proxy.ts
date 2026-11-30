import { NextResponse, type NextRequest } from "next/server";
import { getRateLimiter } from "@/lib/rateLimit";

export async function proxy(request: NextRequest) {
  const clientIp = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  if (!clientIp && process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { message: "요청 정보를 확인할 수 없습니다." },
      { status: 503 },
    );
  }

  try {
    const rateLimiter = getRateLimiter();

    if (!rateLimiter) {
      return NextResponse.json(
        { message: "요청 제한 서비스를 사용할 수 없습니다." },
        { status: 503 },
      );
    }

    const identifier = clientIp || "local-dev";
    const { success, reset } = await rateLimiter.limit(identifier);

    if (!success) {
      const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
      return NextResponse.json(
        { message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "Cache-Control": "no-store",
          },
        },
      );
    }
    return NextResponse.next();
  } catch {
    return NextResponse.json(
      { message: "요청 제한 서비스를 확인할 수 없습니다." },
      { status: 503 },
    );
  }
}

export const config = {
  matcher: ["/api/restaurants", "/api/restaurant-search", "/api/place-details"],
};
