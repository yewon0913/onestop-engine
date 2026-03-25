import { z } from "zod";
import { eq, and, sql } from "drizzle-orm";
import { router, publicProcedure } from "../trpc/init";
import { db } from "../db";
import { fundLimitMatrix } from "../db/schema";

// ── 업종 → CHUNK 매핑 ──
const CHUNK_MAP: Record<string, string> = {
  도소매: "CHUNK1",
  서비스: "CHUNK1",
  숙박: "CHUNK1",
  음식점: "CHUNK1",
  제조: "CHUNK2",
  IT: "CHUNK2",
  OEM: "CHUNK2",
};

// ── 연매출(만원) → 매출구간 매핑 ──
function getRevenueBracket(revenue: number, chunk: string): string {
  if (revenue < 5000) return "0-5000만";
  if (revenue < 10000) return "5000만-1억";
  if (revenue < 30000) return "1억-3억";
  if (revenue < 50000) return "3억-5억";
  if (revenue < 100000) return "5억-10억";
  if (chunk === "CHUNK2") {
    if (revenue < 300000) return "10억-30억";
    return "30억이상";
  }
  return "10억이상";
}

export const fundLimitRouter = router({
  // 전체 매트릭스 조회
  getMatrix: publicProcedure
    .input(
      z.object({
        chunk: z.string().optional(),
        lCode: z.string().optional(),
        revenueBracket: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const conditions = [];
      if (input.chunk) conditions.push(eq(fundLimitMatrix.chunk, input.chunk));
      if (input.lCode) conditions.push(eq(fundLimitMatrix.lCode, input.lCode));
      if (input.revenueBracket)
        conditions.push(
          eq(fundLimitMatrix.revenueBracket, input.revenueBracket),
        );

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const rows = await db
        .select()
        .from(fundLimitMatrix)
        .where(where)
        .orderBy(fundLimitMatrix.chunk, fundLimitMatrix.lCode);

      return rows;
    }),

  // 한도 계산 엔진
  calculate: publicProcedure
    .input(
      z.object({
        industryCategory: z.string(),
        annualRevenue: z.number(),
        existingLoans: z
          .array(
            z.object({
              agency: z.string(),
              amount: z.number(),
            }),
          )
          .optional(),
      }),
    )
    .query(async ({ input }) => {
      // 1. 업종 → chunk
      const chunk = CHUNK_MAP[input.industryCategory];
      if (!chunk) {
        throw new Error(
          `지원하지 않는 업종입니다: ${input.industryCategory}`,
        );
      }

      // 2. 연매출 → 매출구간
      const revenueBracket = getRevenueBracket(input.annualRevenue, chunk);

      // 3. 매트릭스 조회
      const rows = await db
        .select()
        .from(fundLimitMatrix)
        .where(
          and(
            eq(fundLimitMatrix.chunk, chunk),
            eq(fundLimitMatrix.revenueBracket, revenueBracket),
            eq(fundLimitMatrix.industryCategory, input.industryCategory),
          ),
        )
        .orderBy(sql`${fundLimitMatrix.priority} desc`);

      // 4. 공유한도 그룹별 기존 대출 합산
      const existingLoans = input.existingLoans ?? [];
      const sharedGroupUsed: Record<string, number> = {};

      for (const loan of existingLoans) {
        // 기관명으로 매칭되는 행의 sharedGroup 찾기
        const matchedRow = rows.find(
          (r) => r.agency === loan.agency && r.sharedGroup,
        );
        if (matchedRow?.sharedGroup) {
          sharedGroupUsed[matchedRow.sharedGroup] =
            (sharedGroupUsed[matchedRow.sharedGroup] ?? 0) + loan.amount;
        }
      }

      // 5. 결과 조립
      const availableFunds = rows.map((row) => {
        let adjustedMax = row.maxAmount;

        if (row.sharedGroup && row.maxSharedAmount) {
          const used = sharedGroupUsed[row.sharedGroup] ?? 0;
          const remaining = Math.max(0, row.maxSharedAmount - used);
          adjustedMax = Math.min(row.maxAmount, remaining);
        }

        return {
          lCode: row.lCode,
          lCodeName: row.lCodeName,
          agency: row.agency,
          minAmount: row.minAmount,
          maxAmount: row.maxAmount,
          adjustedMax: row.isBlocked ? 0 : adjustedMax,
          interestRateMin: row.interestRateMin,
          interestRateMax: row.interestRateMax,
          isBlocked: row.isBlocked,
          blockReason: row.blockReason,
          sharedGroup: row.sharedGroup,
          priority: row.priority ?? 0,
        };
      });

      const totalAvailableMax = availableFunds
        .filter((f) => !f.isBlocked)
        .reduce((sum, f) => sum + f.adjustedMax, 0);

      // 6. 공유한도 상태
      const sharedGroupStatus = Object.entries(
        rows.reduce(
          (acc, row) => {
            if (row.sharedGroup && row.maxSharedAmount && !acc[row.sharedGroup]) {
              acc[row.sharedGroup] = row.maxSharedAmount;
            }
            return acc;
          },
          {} as Record<string, number>,
        ),
      ).map(([group, maxShared]) => ({
        group,
        used: sharedGroupUsed[group] ?? 0,
        remaining: Math.max(0, maxShared - (sharedGroupUsed[group] ?? 0)),
        maxShared,
      }));

      return {
        chunk,
        revenueBracket,
        availableFunds,
        totalAvailableMax,
        sharedGroupStatus,
      };
    }),
});
