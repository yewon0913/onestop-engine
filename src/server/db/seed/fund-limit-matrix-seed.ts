import "dotenv/config";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { fundLimitMatrix } from "../schema";

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

// ── 매출 구간 정의 ──
const CHUNK1_BRACKETS = [
  "0-5000만",
  "5000만-1억",
  "1억-3억",
  "3억-5억",
  "5억-10억",
  "10억이상",
] as const;

const CHUNK2_BRACKETS = [
  "0-5000만",
  "5000만-1억",
  "1억-3억",
  "3억-5억",
  "5억-10억",
  "10억-30억",
  "30억이상",
] as const;

const CHUNK1_INDUSTRIES = ["도소매", "서비스", "숙박", "음식점"];
const CHUNK2_INDUSTRIES = ["제조", "IT", "OEM"];

type Row = typeof fundLimitMatrix.$inferInsert;

function buildRows(): Row[] {
  const rows: Row[] = [];

  // ════════════════════════════════════
  // CHUNK1 — 도소매 / 서비스 / 숙박 / 음식점
  // ════════════════════════════════════
  for (const ind of CHUNK1_INDUSTRIES) {
    // L1: 소진공 직접대출
    const l1Limits: Record<string, [number, number] | "blocked"> = {
      "0-5000만": [500, 3000],
      "5000만-1억": [1000, 5000],
      "1억-3억": [2000, 7000],
      "3억-5억": [3000, 10000],
      "5억-10억": [5000, 10000],
      "10억이상": "blocked",
    };
    for (const bracket of CHUNK1_BRACKETS) {
      const v = l1Limits[bracket];
      if (v === "blocked") {
        rows.push({
          chunk: "CHUNK1",
          industryCategory: ind,
          revenueBracket: bracket,
          lCode: "L1",
          lCodeName: "L1:소진공 직접대출",
          agency: "소상공인시장진흥공단",
          minAmount: 0,
          maxAmount: 0,
          interestRateMin: "2.0%",
          interestRateMax: "3.5%",
          isBlocked: true,
          blockReason: "매출초과",
          sharedGroup: "SG1:소진공+신보 통합한도",
          maxSharedAmount: 15000,
          priority: 5,
        });
      } else {
        rows.push({
          chunk: "CHUNK1",
          industryCategory: ind,
          revenueBracket: bracket,
          lCode: "L1",
          lCodeName: "L1:소진공 직접대출",
          agency: "소상공인시장진흥공단",
          minAmount: v[0],
          maxAmount: v[1],
          interestRateMin: "2.0%",
          interestRateMax: "3.5%",
          isBlocked: false,
          sharedGroup: "SG1:소진공+신보 통합한도",
          maxSharedAmount: 15000,
          priority: 5,
        });
      }
    }

    // L2: 시중은행 대리대출
    const l2Limits: Record<string, [number, number]> = {
      "0-5000만": [1000, 5000],
      "5000만-1억": [2000, 10000],
      "1억-3억": [3000, 20000],
      "3억-5억": [5000, 30000],
      "5억-10억": [5000, 50000],
      "10억이상": [10000, 70000],
    };
    for (const bracket of CHUNK1_BRACKETS) {
      const v = l2Limits[bracket];
      rows.push({
        chunk: "CHUNK1",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L2",
        lCodeName: "L2:시중은행 대리대출",
        agency: "시중은행",
        minAmount: v[0],
        maxAmount: v[1],
        interestRateMin: "3.0%",
        interestRateMax: "5.0%",
        isBlocked: false,
        priority: 4,
      });
    }

    // L3: 신용보증기금 — CHUNK1 차단
    for (const bracket of CHUNK1_BRACKETS) {
      rows.push({
        chunk: "CHUNK1",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L3",
        lCodeName: "L3:신용보증기금",
        agency: "신용보증기금",
        minAmount: 0,
        maxAmount: 0,
        isBlocked: true,
        blockReason: "CHUNK1 업종은 L3 이용 불가",
        priority: 0,
      });
    }

    // L4: 기술보증기금 — 전 구간 동일
    for (const bracket of CHUNK1_BRACKETS) {
      rows.push({
        chunk: "CHUNK1",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L4",
        lCodeName: "L4:기술보증기금",
        agency: "기술보증기금",
        minAmount: 2000,
        maxAmount: 30000,
        interestRateMin: "2.5%",
        interestRateMax: "4.0%",
        isBlocked: false,
        priority: 3,
      });
    }

    // L5: 지역신보 — 전 구간 동일
    for (const bracket of CHUNK1_BRACKETS) {
      rows.push({
        chunk: "CHUNK1",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L5",
        lCodeName: "L5:지역신보",
        agency: "지역신용보증재단",
        minAmount: 500,
        maxAmount: 8000,
        interestRateMin: "2.0%",
        interestRateMax: "3.0%",
        isBlocked: false,
        sharedGroup: "SG1:소진공+신보 통합한도",
        maxSharedAmount: 15000,
        priority: 2,
      });
    }

    // L6: 정책자금 특별 — 전 구간 동일
    for (const bracket of CHUNK1_BRACKETS) {
      rows.push({
        chunk: "CHUNK1",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L6",
        lCodeName: "L6:정책자금 특별",
        agency: "중소벤처기업부",
        minAmount: 1000,
        maxAmount: 10000,
        interestRateMin: "1.5%",
        interestRateMax: "3.0%",
        isBlocked: false,
        priority: 1,
      });
    }
  }

  // ════════════════════════════════════
  // CHUNK2 — 제조 / IT / OEM
  // ════════════════════════════════════
  for (const ind of CHUNK2_INDUSTRIES) {
    // L1: 소진공 직접대출 (CHUNK1과 동일 한도, 매출구간은 CHUNK2용)
    const l1Limits: Record<string, [number, number] | "blocked"> = {
      "0-5000만": [500, 3000],
      "5000만-1억": [1000, 5000],
      "1억-3억": [2000, 7000],
      "3억-5억": [3000, 10000],
      "5억-10억": [5000, 10000],
      "10억-30억": "blocked",
      "30억이상": "blocked",
    };
    for (const bracket of CHUNK2_BRACKETS) {
      const v = l1Limits[bracket];
      if (v === "blocked") {
        rows.push({
          chunk: "CHUNK2",
          industryCategory: ind,
          revenueBracket: bracket,
          lCode: "L1",
          lCodeName: "L1:소진공 직접대출",
          agency: "소상공인시장진흥공단",
          minAmount: 0,
          maxAmount: 0,
          interestRateMin: "2.0%",
          interestRateMax: "3.5%",
          isBlocked: true,
          blockReason: "매출초과",
          sharedGroup: "SG1:소진공+신보 통합한도",
          maxSharedAmount: 15000,
          priority: 5,
        });
      } else {
        rows.push({
          chunk: "CHUNK2",
          industryCategory: ind,
          revenueBracket: bracket,
          lCode: "L1",
          lCodeName: "L1:소진공 직접대출",
          agency: "소상공인시장진흥공단",
          minAmount: v[0],
          maxAmount: v[1],
          interestRateMin: "2.0%",
          interestRateMax: "3.5%",
          isBlocked: false,
          sharedGroup: "SG1:소진공+신보 통합한도",
          maxSharedAmount: 15000,
          priority: 5,
        });
      }
    }

    // L2: 시중은행 대리대출 — CHUNK2 차단
    for (const bracket of CHUNK2_BRACKETS) {
      rows.push({
        chunk: "CHUNK2",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L2",
        lCodeName: "L2:시중은행 대리대출",
        agency: "시중은행",
        minAmount: 0,
        maxAmount: 0,
        isBlocked: true,
        blockReason: "CHUNK2 업종은 L2 이용 불가 — 신보 직접 이용",
        priority: 0,
      });
    }

    // L3: 신용보증기금 — 매출 구간별 한도
    const l3Limits: Record<string, [number, number]> = {
      "0-5000만": [2000, 10000],
      "5000만-1억": [3000, 20000],
      "1억-3억": [5000, 50000],
      "3억-5억": [10000, 80000],
      "5억-10억": [10000, 100000],
      "10억-30억": [20000, 150000],
      "30억이상": [30000, 200000],
    };
    for (const bracket of CHUNK2_BRACKETS) {
      const v = l3Limits[bracket];
      rows.push({
        chunk: "CHUNK2",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L3",
        lCodeName: "L3:신용보증기금",
        agency: "신용보증기금",
        minAmount: v[0],
        maxAmount: v[1],
        interestRateMin: "2.5%",
        interestRateMax: "4.5%",
        isBlocked: false,
        sharedGroup: "SG2:신보+기보 통합한도",
        maxSharedAmount: 80000,
        priority: 5,
      });
    }

    // L4: 기술보증기금 — 전 구간 동일
    for (const bracket of CHUNK2_BRACKETS) {
      rows.push({
        chunk: "CHUNK2",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L4",
        lCodeName: "L4:기술보증기금",
        agency: "기술보증기금",
        minAmount: 3000,
        maxAmount: 50000,
        interestRateMin: "2.5%",
        interestRateMax: "4.0%",
        isBlocked: false,
        sharedGroup: "SG2:신보+기보 통합한도",
        maxSharedAmount: 80000,
        priority: 4,
      });
    }

    // L5: 지역신보 — 전 구간 동일
    for (const bracket of CHUNK2_BRACKETS) {
      rows.push({
        chunk: "CHUNK2",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L5",
        lCodeName: "L5:지역신보",
        agency: "지역신용보증재단",
        minAmount: 1000,
        maxAmount: 15000,
        interestRateMin: "2.0%",
        interestRateMax: "3.0%",
        isBlocked: false,
        sharedGroup: "SG1:소진공+신보 통합한도",
        maxSharedAmount: 15000,
        priority: 2,
      });
    }

    // L6: 정책자금 특별 — 전 구간 동일
    for (const bracket of CHUNK2_BRACKETS) {
      rows.push({
        chunk: "CHUNK2",
        industryCategory: ind,
        revenueBracket: bracket,
        lCode: "L6",
        lCodeName: "L6:정책자금 특별",
        agency: "중소벤처기업부",
        minAmount: 2000,
        maxAmount: 20000,
        interestRateMin: "1.5%",
        interestRateMax: "3.0%",
        isBlocked: false,
        priority: 1,
      });
    }
  }

  return rows;
}

async function seed() {
  console.log("🌱 시드 데이터 삽입 시작...");

  const rows = buildRows();
  console.log(`총 ${rows.length}개 행 생성됨`);

  // 기존 데이터 삭제 후 삽입
  const { sql } = await import("drizzle-orm");
  await db.delete(fundLimitMatrix);
  console.log("기존 fund_limit_matrix 데이터 삭제 완료");

  // 배치 삽입 (100개씩)
  const BATCH = 100;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    await db.insert(fundLimitMatrix).values(batch);
    console.log(`  삽입 완료: ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
  }

  console.log("✅ 시드 데이터 삽입 완료!");
  await client.end();
}

seed().catch((err) => {
  console.error("❌ 시드 실패:", err);
  process.exit(1);
});
