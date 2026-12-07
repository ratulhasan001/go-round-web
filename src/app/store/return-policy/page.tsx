import type { Metadata } from "next";
import { PolicyView } from "@/components/store/PolicyView";
import { pageMetadata } from "@/lib/server/seo";

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({ path: "/return-policy", title: "Return and cancellation policy", description: "Go Round return and cancellation policy: no returns or refunds, except a significant mismatch with the product description reported within 48 hours with photos; how to cancel an order." });

export default function Page() {
  return <PolicyView slug="return-policy" />;
}
