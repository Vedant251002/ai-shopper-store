import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10 bg-black/20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4 md:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm text-slate-400">Insulated bottles and gear for every trail, desk and school run. Lifetime warranty on every bottle.</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-medium">Shop</p>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link className="hover:text-white" href="/shop?category=bottles">Insulated bottles</Link></li>
            <li><Link className="hover:text-white" href="/shop?category=tumblers">Tumblers & mugs</Link></li>
            <li><Link className="hover:text-white" href="/shop?category=kids">Kids bottles</Link></li>
            <li><Link className="hover:text-white" href="/shop?category=accessories">Accessories</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-medium">Help</p>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link className="hover:text-white" href="/assistant">Ask the AI shopper</Link></li>
            <li><Link className="hover:text-white" href="/help#shipping">Shipping</Link></li>
            <li><Link className="hover:text-white" href="/help#returns">Returns & refunds</Link></li>
            <li><Link className="hover:text-white" href="/help#warranty">Warranty</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-medium">Account</p>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link className="hover:text-white" href="/account">Order history</Link></li>
            <li><Link className="hover:text-white" href="/account/signup">Create an account</Link></li>
            <li><Link className="hover:text-white" href="/admin">Store owner area</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/5 py-5 text-center text-xs text-slate-500">Trailhead Bottles & Gear is a demo store. No real payments are taken.</p>
    </footer>
  );
}
