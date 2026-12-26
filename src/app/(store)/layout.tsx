import { ChatWidget } from "@/components/ChatWidget";
import { CompareBar } from "@/components/CompareBar";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getCurrentCustomer } from "@/lib/auth";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentCustomer();
  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-gradient-to-r from-emerald-500/15 via-cyan-500/15 to-emerald-500/15 py-1.5 text-center text-xs text-emerald-100">
        Free US shipping over $50 · Use code <span className="font-semibold">WELCOME10</span> for 10% off your first order
      </div>
      <Header customerName={me?.name ?? null} />
      <main className="flex-1">{children}</main>
      <Footer />
      <CompareBar />
      <ChatWidget />
    </div>
  );
}
