import { z } from "zod";
import { eq, and, like, sql, desc } from "drizzle-orm";
import { router, publicProcedure } from "../trpc/init";
import { db } from "../db";
import { bizinfoAnnouncements } from "../db/schema";
import { syncBizinfoData } from "@/lib/bizinfo-sync";

export const bizinfoRouter = router({
  // 공고 목록 조회 (필터 지원)
  list: publicProcedure
    .input(
      z.object({
        hashtag: z.string().optional(),
        areaNm: z.string().optional(),
        keyword: z.string().optional(),
        isActive: z.boolean().optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      }),
    )
    .query(async ({ input }) => {
      const conditions = [];

      if (input.hashtag) {
        conditions.push(
          like(bizinfoAnnouncements.hashtag, `%${input.hashtag}%`),
        );
      }
      if (input.areaNm) {
        conditions.push(eq(bizinfoAnnouncements.areaNm, input.areaNm));
      }
      if (input.keyword) {
        conditions.push(
          like(bizinfoAnnouncements.pblancNm, `%${input.keyword}%`),
        );
      }
      if (input.isActive !== undefined) {
        conditions.push(eq(bizinfoAnnouncements.isActive, input.isActive));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [items, [countRow]] = await Promise.all([
        db
          .select()
          .from(bizinfoAnnouncements)
          .where(where)
          .orderBy(desc(bizinfoAnnouncements.createdAt))
          .limit(input.limit)
          .offset(input.offset),
        db
          .select({ count: sql<number>`count(*)` })
          .from(bizinfoAnnouncements)
          .where(where),
      ]);

      return {
        items,
        total: Number(countRow.count),
        limit: input.limit,
        offset: input.offset,
      };
    }),

  // 공고 상세 조회
  getById: publicProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const [item] = await db
        .select()
        .from(bizinfoAnnouncements)
        .where(eq(bizinfoAnnouncements.id, input.id))
        .limit(1);

      if (!item) throw new Error("공고를 찾을 수 없습니다.");
      return item;
    }),

  // 수동 동기화 트리거
  sync: publicProcedure.mutation(async () => {
    const result = await syncBizinfoData();
    return result;
  }),

  // 통계
  stats: publicProcedure.query(async () => {
    const [overall] = await db
      .select({
        total: sql<number>`count(*)`,
        active: sql<number>`count(*) filter (where ${bizinfoAnnouncements.isActive} = true)`,
        inactive: sql<number>`count(*) filter (where ${bizinfoAnnouncements.isActive} = false)`,
      })
      .from(bizinfoAnnouncements);

    const byHashtag = await db
      .select({
        hashtag: bizinfoAnnouncements.hashtag,
        count: sql<number>`count(*)`,
      })
      .from(bizinfoAnnouncements)
      .groupBy(bizinfoAnnouncements.hashtag)
      .orderBy(sql`count(*) desc`);

    return {
      total: Number(overall.total),
      active: Number(overall.active),
      inactive: Number(overall.inactive),
      byHashtag: byHashtag.map((r) => ({
        hashtag: r.hashtag,
        count: Number(r.count),
      })),
    };
  }),
});
