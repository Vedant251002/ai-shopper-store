import Link from "next/link";
import { ProductForm } from "@/components/ProductForm";
import { saveProduct } from "../../actions";

export const metadata = { title: "New product" };

export default function NewProduct() {
  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/products" className="text-xs text-slate-400 hover:text-white">← Products</Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">New product</h1>
        <p className="text-sm text-slate-400">The AI shopper starts recommending it as soon as it is saved and in stock.</p>
      </div>
      <ProductForm save={saveProduct} />
    </div>
  );
}
