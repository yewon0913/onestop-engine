"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Lock, Trash2, Plus, Calculator } from "lucide-react";

const INDUSTRIES = ["도소매", "서비스", "숙박", "음식점", "제조", "IT", "OEM"];
const L_CODES: Record<string, string> = {
  L1: "소상공인시장진흥공단",
  L2: "시중은행",
  L3: "신용보증기금",
  L4: "기술보증기금",
  L5: "지역신용보증재단",
  L6: "중소벤처기업부",
};

interface Loan {
  agency: string;
  amount: number;
}

type CalcResult = Awaited<ReturnType<typeof trpc.fundLimit.calculate.query>>;

export default function CalculatorPage() {
  const [industry, setIndustry] = useState("음식점");
  const [revenue, setRevenue] = useState(8000);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [result, setResult] = useState<CalcResult | null>(null);
  const [loading, setLoading] = useState(false);

  const addLoan = () => setLoans([...loans, { agency: "소상공인시장진흥공단", amount: 0 }]);
  const removeLoan = (i: number) => setLoans(loans.filter((_, idx) => idx !== i));

  async function calculate() {
    setLoading(true);
    try {
      const data = await trpc.fundLimit.calculate.query({
        industryCategory: industry,
        annualRevenue: revenue,
        existingLoans: loans.filter((l) => l.amount > 0),
      });
      setResult(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  function fmt(n: number) {
    if (n >= 10000) return `${(n / 10000).toFixed(1)}억`;
    return `${n.toLocaleString()}만`;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">한도 계산기</h1>
      <p className="mt-1 text-sm text-slate-400">
        업종과 매출을 입력하면 기관별 가용 한도를 계산합니다.
      </p>

      {/* 입력 폼 */}
      <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="grid gap-6 sm:grid-cols-2">
          {/* 업종 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              업종
            </label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none"
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </div>

          {/* 연매출 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              연매출 (만원)
            </label>
            <input
              type="number"
              value={revenue}
              onChange={(e) => setRevenue(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white focus:border-orange-500 focus:outline-none"
            />
            <input
              type="range"
              min={0}
              max={500000}
              step={1000}
              value={revenue}
              onChange={(e) => setRevenue(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>0</span>
              <span>{fmt(revenue)}</span>
              <span>50억</span>
            </div>
          </div>
        </div>

        {/* 기존 대출 */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-300">
              기존 대출 (선택)
            </label>
            <button
              onClick={addLoan}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400 transition-colors hover:border-orange-500 hover:text-orange-400"
            >
              <Plus size={14} /> 추가
            </button>
          </div>
          {loans.map((loan, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <select
                value={loan.agency}
                onChange={(e) => {
                  const next = [...loans];
                  next[i].agency = e.target.value;
                  setLoans(next);
                }}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white"
              >
                {Object.entries(L_CODES).map(([code, agency]) => (
                  <option key={code} value={agency}>
                    {code}: {agency}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="금액(만원)"
                value={loan.amount || ""}
                onChange={(e) => {
                  const next = [...loans];
                  next[i].amount = Number(e.target.value);
                  setLoans(next);
                }}
                className="w-32 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-white"
              />
              <button
                onClick={() => removeLoan(i)}
                className="text-slate-500 hover:text-red-400"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={calculate}
          disabled={loading}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-orange-500 px-6 font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
        >
          <Calculator size={18} />
          {loading ? "계산 중..." : "한도 계산"}
        </button>
      </div>

      {/* 결과 */}
      {result && (
        <div className="mt-8 space-y-6">
          {/* 요약 */}
          <div className="rounded-2xl border border-orange-500/30 bg-orange-500/5 p-6 text-center">
            <p className="text-sm text-slate-400">총 가용 한도</p>
            <p className="mt-1 text-4xl font-extrabold text-orange-400">
              {fmt(result.totalAvailableMax)}원
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
                {result.chunk}
              </span>
              <span className="rounded-full bg-slate-700 px-3 py-1 text-xs font-medium text-slate-300">
                {result.revenueBracket}
              </span>
            </div>
          </div>

          {/* 기관별 카드 */}
          <div className="grid gap-4 sm:grid-cols-2">
            {result.availableFunds.map((f) => (
              <div
                key={f.lCode}
                className={`rounded-xl border p-4 ${
                  f.isBlocked
                    ? "border-red-500/30 bg-red-500/5"
                    : "border-slate-800 bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">{f.lCodeName}</h3>
                  {f.isBlocked ? (
                    <Lock size={16} className="text-red-400" />
                  ) : (
                    <span className="text-xs text-green-400">이용가능</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-400">{f.agency}</p>

                {f.isBlocked ? (
                  <p className="mt-3 text-sm text-red-400">{f.blockReason}</p>
                ) : (
                  <>
                    <p className="mt-3 text-sm text-slate-300">
                      한도: {fmt(f.minAmount)} ~ {fmt(f.maxAmount)}원
                    </p>
                    <p className="text-sm font-medium text-orange-400">
                      조정한도: {fmt(f.adjustedMax)}원
                    </p>
                    {f.interestRateMin && (
                      <p className="text-xs text-slate-500">
                        금리: {f.interestRateMin} ~ {f.interestRateMax}
                      </p>
                    )}

                    {/* 프로그레스 바 */}
                    {f.adjustedMax > 0 && (
                      <div className="mt-2">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">
                          <div
                            className="h-2 rounded-full bg-orange-500 transition-all"
                            style={{
                              width: `${Math.min(100, (f.adjustedMax / f.maxAmount) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {f.sharedGroup && (
                      <p className="mt-2 text-xs text-slate-500">
                        공유한도: {f.sharedGroup}
                      </p>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          {/* 공유한도 상태 */}
          {result.sharedGroupStatus.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h3 className="mb-3 font-bold text-white">공유한도 현황</h3>
              {result.sharedGroupStatus.map((sg) => (
                <div key={sg.group} className="mb-3 last:mb-0">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-300">{sg.group}</span>
                    <span className="text-slate-400">
                      {fmt(sg.used)} / {fmt(sg.maxShared)} 사용
                    </span>
                  </div>
                  <div className="mt-1 h-3 w-full overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-3 rounded-full bg-blue-500 transition-all"
                      style={{
                        width: `${sg.maxShared > 0 ? (sg.used / sg.maxShared) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    잔여: {fmt(sg.remaining)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
