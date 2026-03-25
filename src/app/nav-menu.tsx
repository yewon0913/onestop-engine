"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/calculator", label: "한도 계산기" },
  { href: "/announcements", label: "정책자금 공고" },
  { href: "/dashboard", label: "대시보드" },
];

export function NavMenu() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop */}
      <nav className="hidden gap-6 sm:flex">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="text-sm font-medium text-slate-300 transition-colors hover:text-orange-400"
          >
            {l.label}
          </Link>
        ))}
      </nav>

      {/* Mobile toggle */}
      <button
        className="sm:hidden text-slate-300"
        onClick={() => setOpen(!open)}
        aria-label="메뉴"
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile menu */}
      {open && (
        <div className="absolute left-0 top-16 w-full border-b border-slate-800 bg-slate-900 sm:hidden">
          <nav className="flex flex-col gap-1 p-4">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-orange-400"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
