"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dict } from "@/lib/i18n";

type Tab = { href: string; key: string; label: string; icon: string };

// Four side tabs + a raised centre action (Inspiratie / "deel een reel").
const LEFT: Tab[] = [
  { href: "/", key: "home", label: dict.nav.home, icon: "M3 11l9-8 9 8M5 10v10h14V10" },
  { href: "/dates", key: "dates", label: dict.nav.dates, icon: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6" },
];
const RIGHT: Tab[] = [
  { href: "/her", key: "her", label: dict.nav.her, icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0" },
  { href: "/settings", key: "settings", label: dict.nav.settings, icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0M19 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" },
];

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav className="sticky bottom-0 z-20 mx-auto w-full max-w-app border-t border-hair bg-bg/90 backdrop-blur-xl">
      <ul className="flex items-start justify-between px-6 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
        {LEFT.map((tab) => (
          <NavItem key={tab.key} tab={tab} active={isActive(tab.href)} />
        ))}

        <li className="flex-1">
          <Link
            href="/inspiration"
            aria-label={dict.nav.inspiration}
            className="mx-auto -mt-2 flex h-[54px] w-[54px] items-center justify-center rounded-[17px] bg-gradient-to-br from-terracotta-light to-terracotta text-white shadow-[0_12px_26px_rgba(217,121,79,0.5)] transition active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </li>

        {RIGHT.map((tab) => (
          <NavItem key={tab.key} tab={tab} active={isActive(tab.href)} />
        ))}
      </ul>
    </nav>
  );
}

function NavItem({ tab, active }: { tab: Tab; active: boolean }) {
  return (
    <li className="flex-1">
      <Link
        href={tab.href}
        className={`tap flex flex-col items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.05em] transition ${
          active ? "text-blue-light" : "text-faint"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
          <path d={tab.icon} />
        </svg>
        {tab.label}
      </Link>
    </li>
  );
}
