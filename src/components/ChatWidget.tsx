"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChatPanel } from "./ChatPanel";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("tb:open-chat", onOpen);
    return () => window.removeEventListener("tb:open-chat", onOpen);
  }, []);
  if (path.startsWith("/assistant") || path.startsWith("/checkout")) return null;
  return (
    <>
      {open && (
        <div className="card fixed inset-x-2 bottom-2 top-16 z-50 flex animate-rise flex-col overflow-hidden !bg-[#0a1020]/95 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[640px] sm:max-h-[calc(100vh-8rem)] sm:w-[420px]">
          <ChatPanel variant="widget" onClose={() => setOpen(false)} />
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        className={`group fixed bottom-5 right-5 z-50 ${open ? "max-sm:hidden" : ""} flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 pl-4 pr-5 font-semibold text-slate-950 shadow-[0_0_40px_-6px] shadow-emerald-400/80 transition hover:scale-105 sm:right-6`}
        aria-label={open ? "Close AI shopper" : "Open AI shopper"}
      >
        <span className="text-lg">{open ? "✕" : "✦"}</span>
        <span className="text-sm">{open ? "Close" : "Ask the AI shopper"}</span>
      </button>
    </>
  );
}

/** A button anywhere on the page that opens the chat panel. */
export function OpenChatButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent("tb:open-chat"))}>
      {children}
    </button>
  );
}
