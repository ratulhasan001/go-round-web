import type { Metadata } from "next";
import { PolicyView } from "@/components/store/PolicyView";
import { pageMetadata } from "@/lib/server/seo";

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({ path: "/payment-policy", title: "Payment policy", description: "How to pay for Go Round orders: full advance payment by bKash, Nagad or bank transfer (BRAC Bank, Sonali Bank), the 2% bKash / Nagad charge, and how payments are confirmed." });

export default function Page() {
  return <PolicyView slug="payment-policy" />;
}
