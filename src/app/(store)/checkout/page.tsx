import { CheckoutView } from "@/components/CheckoutView";
import { getCurrentCustomer } from "@/lib/auth";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const me = await getCurrentCustomer();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Checkout</h1>
      <CheckoutView prefill={{ email: me?.email, name: me?.name }} signedIn={!!me} />
    </div>
  );
}
