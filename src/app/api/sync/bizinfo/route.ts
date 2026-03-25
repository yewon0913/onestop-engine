import { NextRequest, NextResponse } from "next/server";
import { syncBizinfoData } from "@/lib/bizinfo-sync";
import { db } from "@/server/db";
import { bizinfoAnnouncements } from "@/server/db/schema";
import { desc, sql } from "drizzle-orm";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.SYNC_SECRET;
  if (!secret) return true;

  // Bearer token 또는 query param
  const auth = req.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;

  const paramSecret = req.nextUrl.searchParams.get("secret");
  if (paramSecret === secret) return true;

  return false;
}

// POST: 수동 동기화 실행
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncBizinfoData();
    return NextResponse.json({ success: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    );
  }
}

// GET: 상태 조회 또는 cron 동기화 트리거
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Vercel cron은 GET으로 호출 — secret 파라미터가 있으면 동기화 실행
  const triggerSync = req.nextUrl.searchParams.get("sync") === "true";
  if (triggerSync) {
    try {
      const result = await syncBizinfoData();
      return NextResponse.json({ success: true, result });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      return NextResponse.json(
        { success: false, error: message },
        { status: 500 },
      );
    }
  }

  // 기본: 마지막 동기화 상태 조회
  const [lastSynced] = await db
    .select({
      syncedAt: bizinfoAnnouncements.syncedAt,
    })
    .from(bizinfoAnnouncements)
    .orderBy(desc(bizinfoAnnouncements.syncedAt))
    .limit(1);

  const [counts] = await db
    .select({
      total: sql<number>`count(*)`,
      active: sql<number>`count(*) filter (where ${bizinfoAnnouncements.isActive} = true)`,
      inactive: sql<number>`count(*) filter (where ${bizinfoAnnouncements.isActive} = false)`,
    })
    .from(bizinfoAnnouncements);

  return NextResponse.json({
    lastSyncedAt: lastSynced?.syncedAt ?? null,
    total: Number(counts.total),
    active: Number(counts.active),
    inactive: Number(counts.inactive),
  });
}
