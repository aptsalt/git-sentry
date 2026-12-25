"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/live", label: "Live Review" },
  { href: "/reviews", label: "History" },
  { type: "divider" as const },
  { href: "/guide", label: "Guide" },
  { href: "/guide/cicd", label: "CI/CD" },
  { href: "/guide/agents", label: "Agents" },
  { href: "/guide/smart-ci", label: "Smart CI" },
  { href: "/guide/demo", label: "Demo Playbook" },
  { type: "divider" as const },
  { href: "/settings", label: "Settings" },
];

export function SidebarNav() {
  const pathname = usePathname();
  const [ollama, setOllama] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    fetch("/api/ollama")
      .then((r) => r.json())
      .then((data: { online: boolean }) => setOllama(data.online ? "online" : "offline"))
      .catch(() => setOllama("offline"));
  }, []);

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col sticky top-0 h-screen">
      {/* Brand */}
      <div className="px-5 py-5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>
        <div>
          <div className="font-semibold text-sm text-gray-900">git-sentry</div>
          <div className="text-[11px] text-gray-400">AI Code Guardian</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2">
        {NAV.map((item, i) => {
          if ("type" in item && item.type === "divider") {
            return <div key={i} className="my-2 border-t border-gray-100" />;
          }
          const link = item as { href: string; label: string };
          const isActive =
            link.href === "/" ? pathname === "/" : pathname === link.href;

          return (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors mb-0.5"
              style={{
                background: isActive ? "var(--gray-100)" : "transparent",
                color: isActive ? "var(--gray-900)" : "var(--gray-500)",
                fontWeight: isActive ? 600 : 400,
              }}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* Status */}
      <div className="px-5 py-4 border-t border-gray-100 text-[11px] text-gray-400">
        <div className="flex items-center gap-1.5 mb-1">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: ollama === "online" ? "#22c55e" : ollama === "offline" ? "#ef4444" : "#d4d4d4",
            }}
          ></span>
          <span role="status">
            {ollama === "online" ? "Ollama online" : ollama === "offline" ? "Ollama offline" : "Checking Ollama"}
          </span>
        </div>
        <div>qwen2.5-coder:14b</div>
      </div>
    </aside>
  );
}
