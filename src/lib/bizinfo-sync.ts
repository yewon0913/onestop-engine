import { eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { bizinfoAnnouncements } from "@/server/db/schema";
import { fetchAllBizinfo, type BizinfoItem } from "./bizinfo-api";

export interface SyncResult {
  total: number;
  inserted: number;
  updated: number;
  deactivated: number;
  errors: number;
}

export async function syncBizinfoData(): Promise<SyncResult> {
  const result: SyncResult = {
    total: 0,
    inserted: 0,
    updated: 0,
    deactivated: 0,
    errors: 0,
  };

  console.log("[sync] 기업마당 공고 동기화 시작...");

  // 1. API에서 전체 공고 수집
  let items: BizinfoItem[];
  try {
    items = await fetchAllBizinfo();
  } catch (err) {
    console.error("[sync] API 수집 실패:", err);
    throw err;
  }
  result.total = items.length;

  // 2. pblancId 기준 upsert
  const now = new Date();
  for (const item of items) {
    try {
      const existing = await db
        .select({ id: bizinfoAnnouncements.id })
        .from(bizinfoAnnouncements)
        .where(eq(bizinfoAnnouncements.pblancId, item.pblancId))
        .limit(1);

      if (existing.length > 0) {
        await db
          .update(bizinfoAnnouncements)
          .set({
            pblancNm: item.pblancNm,
            jrsdInsttNm: item.jrsdInsttNm,
            excInsttNm: item.excInsttNm,
            rcptInsttNm: item.rcptInsttNm,
            bsnsSumryCn: item.bsnsSumryCn,
            rceptBeginDe: item.rceptBeginDe,
            rceptEndDe: item.rceptEndDe,
            pblancUrl: item.pblancUrl,
            hashtag: item.hashtag,
            areaNm: item.areaNm,
            creatPnttm: item.creatPnttm,
            isActive: true,
            syncedAt: now,
            updatedAt: now,
          })
          .where(eq(bizinfoAnnouncements.pblancId, item.pblancId));
        result.updated++;
      } else {
        await db.insert(bizinfoAnnouncements).values({
          pblancId: item.pblancId,
          pblancNm: item.pblancNm,
          jrsdInsttNm: item.jrsdInsttNm,
          excInsttNm: item.excInsttNm,
          rcptInsttNm: item.rcptInsttNm,
          bsnsSumryCn: item.bsnsSumryCn,
          rceptBeginDe: item.rceptBeginDe,
          rceptEndDe: item.rceptEndDe,
          pblancUrl: item.pblancUrl,
          hashtag: item.hashtag,
          areaNm: item.areaNm,
          creatPnttm: item.creatPnttm,
          isActive: true,
          syncedAt: now,
        });
        result.inserted++;
      }
    } catch (err) {
      console.error(`[sync] 공고 처리 실패 (${item.pblancId}):`, err);
      result.errors++;
    }
  }

  // 3. 접수종료일이 지난 공고 비활성화
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  try {
    const deactivated = await db
      .update(bizinfoAnnouncements)
      .set({ isActive: false, updatedAt: now })
      .where(
        sql`${bizinfoAnnouncements.isActive} = true
            AND ${bizinfoAnnouncements.rceptEndDe} IS NOT NULL
            AND REPLACE(${bizinfoAnnouncements.rceptEndDe}, '-', '') < ${today}`,
      );
    result.deactivated = deactivated.length ?? 0;
  } catch (err) {
    console.error("[sync] 비활성화 처리 실패:", err);
  }

  console.log("[sync] 동기화 완료:", result);
  return result;
}
