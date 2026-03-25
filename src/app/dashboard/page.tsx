"use client";

import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { BarChart3, FileText, Grid3x3, RefreshCw, Calculator } from "lucide-react";

const INDUSTRIES = ["도소매", "서비스", "숙박", "음식점", "제조", "IT", "OEM"];

type StatsResult = Awaited<ReturnType<typeof trpc.bizinfo.stats.query>>;
type ListResult = Awaited<ReturnType<typeof trpc.bizinfo.list.query>>;
type CalcResult = Awaited<ReturnType<typeof trpc.fundLimit.calculate.query>>;

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResult | null>(null);
  const [recent, setRecent] = useState<ListResult | null>(null);
  const [matrixCount, setMatrixCount] = useState(0);

  // 빠른 계산
  const [qIndustry, setQIndustry] = useState("음식점");
  const [qRevenue, setQRevenue] = useState(8000);
  const [qResult, setQResult] = useState<CalcResult | null>(null);
  const [qLoading, setQLoading] = useState(false);

  useEffect(() => {
    trpc.bizinfo.stats.query().then(setStats).catch(console.error);
    trpc.bizinfo.list.query({ limit: 5, offset: 0 }).then(setRecent).catch(console.error);
    trpc.fundLimit.getMatrix.query({}).then((r) => setMatrixCount(r.length)).catch(console.error);
  }, []);

  async function quickCalc() {
    setQLoading(true);
    try {
      const r = await trpc.fundLimit.calculate.query({
        industryCategory: qIndustry,
        annualRevenue: qRevenue,
      });
      setQResult(r);
    } catch (err) {
      console.error(err);
    }
    setQLoading(false);
  }

  function fmt(n: number) {
    if (n >= 10000) return `${(n / 10000).toFixed(1)}억`;
    return `${n.toLocaleString()}만`;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">대시보드</h1>

      {/* 통계 카드 */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<FileText size={20} />}
          label="총 공고 수"
          value={stats?.total ?? "-"}
          color="orange"
        />
        <StatCard
          icon={<BarChart3 size={20} />}
          label="모집중"
          value={stats?.active ?? "-"}
          color="green"
        />
        <StatCard
          icon={<Grid3x3 size={20} />}
          label="한도 매트릭스"
          value={`${matrixCount}항목`}
          color="blue"
        />
        <StatCard
          icon={<RefreshCw size={20} />}
          label="마감 공고"
          value={stats?.inactive ?? "-"}
          color="slate"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* 분야별 분포 */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 font-bold text-white">분야별 공고 분포</h2>
          {stats?.byHashtag.map((h) => {
            const maxCount = Math.max(...(stats.byHashtag.map((x) => x.count) || [1]));
            const pct = maxCount > 0 ? (h.count / maxCount) * 100 : 0;
            return (
              <div key={h.hashtag} className="mb-3 last:mb-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{h.hashtag || "기타"}</span>
                  <span className="text-slate-500">{h.count}건</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-700">
                  <div
                    className="h-2.5 rounded-full bg-orange-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          {!stats && (
            <p className="text-sm text-slate-500">불러오는 중...</p>
          )}
        </div>

        {/* 빠른 한도 계산 */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 font-bold text-white">빠른 한도 계산</h2>
          <div className="space-y-3">
            <select
              value={qIndustry}
              onChange={(e) => setQIndustry(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
            <input
              type="number"
              value={qRevenue}
              onChange={(e) => setQRevenue(Number(e.target.value))}
              placeholder="연매출 (만원)"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <button
              onClick={quickCalc}
              disabled={qLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              <Calculator size={16} />
              {qLoading ? "계산 중..." : "계산"}
            </button>
            {qResult && (
              <div className="mt-2 rounded-lg bg-orange-500/5 border border-orange-500/20 p-3 text-center">
                <p className="text-xs text-slate-400">총 가용 한도</p>
                <p className="text-2xl font-bold text-orange-400">
                  {fmt(qResult.totalAvailableMax)}원
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {qResult.chunk} &middot; {qResult.revenueBracket}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 최근 공고 */}
      <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="mb-4 font-bold text-white">최근 등록 공고</h2>
        <div className="space-y-2">
          {recent?.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg bg-slate-800/50 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {item.pblancNm}
                </p>
                <p className="text-xs text-slate-500">
                  {item.jrsdInsttNm} {item.rceptEndDe ? `| ~${item.rceptEndDe}` : ""}
                </p>
              </div>
              {item.hashtag && (
                <span className="ml-2 shrink-0 rounded bg-blue-500/10 px-2 py-0.5 text-xs text-blue-400">
                  {item.hashtag}
                </span>
              )}
            </div>
          ))}
          {!recent && (
            <p className="text-sm text-slate-500">불러오는 중...</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  const colors: Record<string, string> = {
    orange: "bg-orange-500/10 text-orange-400",
    green: "bg-green-500/10 text-green-400",
    blue: "bg-blue-500/10 text-blue-400",
    slate: "bg-slate-700/50 text-slate-400",
  };
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <div className={`mb-3 inline-flex rounded-lg p-2 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
