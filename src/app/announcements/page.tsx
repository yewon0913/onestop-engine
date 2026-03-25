"use client";

import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Search, ExternalLink } from "lucide-react";

const HASHTAGS = ["전체", "금융", "기술", "인력", "수출", "내수", "창업", "경영", "기타"];

type ListResult = Awaited<ReturnType<typeof trpc.bizinfo.list.query>>;
type StatsResult = Awaited<ReturnType<typeof trpc.bizinfo.stats.query>>;

export default function AnnouncementsPage() {
  const [hashtag, setHashtag] = useState("전체");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<ListResult | null>(null);
  const [stats, setStats] = useState<StatsResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    trpc.bizinfo.stats.query().then(setStats).catch(console.error);
  }, []);

  useEffect(() => {
    setPage(0);
  }, [hashtag, statusFilter, keyword]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      trpc.bizinfo.list
        .query({
          hashtag: hashtag === "전체" ? undefined : hashtag,
          keyword: keyword || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter === "active",
          limit: 10,
          offset: page * 10,
        })
        .then((res) => {
          if (!cancelled) setData(res);
        })
        .catch(console.error)
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hashtag, statusFilter, keyword, page]);

  function dDay(endDate: string | null) {
    if (!endDate) return null;
    const clean = endDate.replace(/[^0-9]/g, "");
    if (clean.length < 8) return null;
    const y = clean.slice(0, 4);
    const m = clean.slice(4, 6);
    const d = clean.slice(6, 8);
    const end = new Date(`${y}-${m}-${d}`);
    const diff = Math.ceil((end.getTime() - Date.now()) / 86400000);
    return diff;
  }

  const totalPages = data ? Math.ceil(data.total / 10) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">정책자금 공고</h1>

      {/* 통계 바 */}
      {stats && (
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-400">
          <span>총 <b className="text-white">{stats.total}</b>건</span>
          <span>모집중 <b className="text-green-400">{stats.active}</b>건</span>
          <span>마감 <b className="text-slate-500">{stats.inactive}</b>건</span>
        </div>
      )}

      {/* 필터 */}
      <div className="mt-6 space-y-4">
        {/* 해시태그 탭 */}
        <div className="flex flex-wrap gap-2">
          {HASHTAGS.map((h) => (
            <button
              key={h}
              onClick={() => setHashtag(h)}
              className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                hashtag === h
                  ? "bg-orange-500 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              {h}
            </button>
          ))}
        </div>

        {/* 상태 + 검색 */}
        <div className="flex gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="all">전체</option>
            <option value="active">모집중</option>
            <option value="inactive">마감</option>
          </select>
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="검색..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 공고 리스트 */}
      <div className="mt-6 space-y-3">
        {loading && !data && (
          <p className="text-center text-sm text-slate-500">불러오는 중...</p>
        )}
        {data?.items.map((item) => {
          const dd = dDay(item.rceptEndDe);
          const expired = dd !== null && dd < 0;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-4 transition-colors ${
                expired
                  ? "border-slate-800/50 bg-slate-900/50 opacity-60"
                  : "border-slate-800 bg-slate-900 hover:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {item.hashtag && (
                    <span className="mb-1 inline-block rounded bg-blue-500/10 px-2 py-0.5 text-xs text-blue-400">
                      {item.hashtag}
                    </span>
                  )}
                  <h3 className="font-semibold text-white line-clamp-2">
                    {item.pblancNm}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
                    {item.jrsdInsttNm && <span>소관: {item.jrsdInsttNm}</span>}
                    {item.excInsttNm && <span>수행: {item.excInsttNm}</span>}
                  </div>
                  {(item.rceptBeginDe || item.rceptEndDe) && (
                    <p className="mt-1 text-xs text-slate-500">
                      기간: {item.rceptBeginDe || "?"} ~ {item.rceptEndDe || "?"}
                    </p>
                  )}
                  {item.areaNm && (
                    <span className="mt-1 inline-block text-xs text-slate-500">
                      #{item.areaNm}
                    </span>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  {dd !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        expired
                          ? "bg-slate-700 text-slate-500"
                          : dd <= 7
                            ? "bg-red-500/10 text-red-400"
                            : "bg-green-500/10 text-green-400"
                      }`}
                    >
                      {expired ? "마감" : `D-${dd}`}
                    </span>
                  )}
                  {item.pblancUrl && (
                    <a
                      href={item.pblancUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300"
                    >
                      상세보기 <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {data && data.items.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-500">
            조건에 맞는 공고가 없습니다.
          </p>
        )}
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-400 disabled:opacity-30"
          >
            이전
          </button>
          <span className="text-sm text-slate-400">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-400 disabled:opacity-30"
          >
            다음
          </button>
        </div>
      )}
    </div>
  );
}
