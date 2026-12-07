import type { Metadata } from "next";
import { PolicyView } from "@/components/store/PolicyView";
import { pageMetadata } from "@/lib/server/seo";

export const generateMetadata = (): Promise<Metadata> =>
  pageMetadata({ path: "/return-policy", title: "Return and cancellation policy", description: "Go Round return and cancellation policy: accessories that arrive defective or broken can be returned free within 48 hours for a replacement or refund; plants can't be returned; how to cancel an order." });

export default function Page() {
  return <PolicyView slug="return-policy" />;
}
