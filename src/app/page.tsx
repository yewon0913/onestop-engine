import Link from "next/link";
import { Calculator, FileText, Bot } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 via-transparent to-blue-500/10" />
        <div className="relative mx-auto max-w-4xl px-4 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            소상공인 정책자금,
            <br />
            <span className="text-orange-400">AI가 찾아드립니다</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
            업종과 매출만 입력하면 받을 수 있는 정책자금을 자동 계산합니다.
            6개 기관, 업종별 맞춤 한도를 한눈에 확인하세요.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/calculator"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-8 text-base font-semibold text-white transition-colors hover:bg-orange-600"
            >
              <Calculator size={20} />
              한도 계산하기
            </Link>
            <Link
              href="/announcements"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-slate-600 px-8 text-base font-semibold text-slate-200 transition-colors hover:border-orange-500 hover:text-orange-400"
            >
              <FileText size={20} />
              공고 보기
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-5xl px-4 pb-24">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
              <Calculator size={24} />
            </div>
            <h3 className="text-lg font-bold text-white">한도 매트릭스</h3>
            <p className="mt-2 text-sm text-slate-400">
              6개 기관, 업종별 맞춤 한도 자동 계산. 공유한도까지 반영한 실제 가용 금액을 확인하세요.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <FileText size={24} />
            </div>
            <h3 className="text-lg font-bold text-white">실시간 공고</h3>
            <p className="mt-2 text-sm text-slate-400">
              기업마당 공고 자동 수집. 1,100건 이상의 정책자금 공고를 분야별로 검색하세요.
            </p>
          </div>
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <span className="absolute right-4 top-4 rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-400">
              Coming Soon
            </span>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
              <Bot size={24} />
            </div>
            <h3 className="text-lg font-bold text-white">AI 컨설팅</h3>
            <p className="mt-2 text-sm text-slate-400">
              슈가AI를 뛰어넘는 정밀 분석. 15대 심사항목 기반 승인 확률 예측.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
