import type { OrderCoupon } from "./couponRules";
export type PaymentMethod = "Cash" | "bKash" | "Nagad" | "Bank Transfer" | "BRAC Bank" | "Sonali Bank" | "Card";

export const PAYMENT_METHODS: PaymentMethod[] = ["Cash", "bKash", "Nagad", "Bank Transfer", "Card"];

export type Courier = "None" | "Pathao" | "Steadfast" | "Other";
export const COURIERS: Courier[] = ["None", "Pathao", "Steadfast", "Other"];

/** Percentage charges per payment channel / courier (editable in Settings). */
export interface ChargeRates {
  pay: Partial<Record<PaymentMethod, number>>; // shops saved before Nagad have no rate for it (0)
  courier: Record<Courier, number>;
}

export interface ManualCharge {
  id: string;
  label: string;
  amount: number;
}

/** Optional extra charges on a receipt. Rates are copied in when chosen, so old receipts never change. */
export interface Extras {
  enabled: boolean;
  payVia: PaymentMethod;
  payRate: number;
  courier: Courier;
  courierRate: number;
  courierName?: string; // for "Other"
  courierFixed?: number; // fixed BDT, for "Other"
  manual: ManualCharge[];
}

export interface Coupon {
  code: string;
  pct: number; // % of (subtotal - discount)
  amount: number; // fixed BDT
  freeDelivery?: boolean;
  validTo?: string; // yyyy-mm-dd, from the coupon sheet; printed in the reward note
  gift?: boolean; // given for the customer's next visit: nothing comes off this receipt (missing = used on it)
  invalid?: boolean; // the coupon sheet says it can't be used here (expired, used, someone else's): nothing comes off
}

export interface ChargeLine {
  label: string;
  amount: number;
  rate?: number; // percent, when the charge is a percentage
  fixed?: number; // fixed BDT added on top of the percentage
  on?: number; // the amount the percentage is taken on, when it isn't the full product total (after an advance)
}

export interface Shop {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  invoicePrefix: string;
  nextNumber: number;
  defaultDelivery: number;
  thankYou: string;
  terms: string;
  logo: string; // data URL (png/jpg) or ""
  watermark: boolean; // faint logo behind the receipt
  rates: ChargeRates;
  site?: SiteSettings; // the customer website (missing on shops saved before the website existed)
  messages?: Partial<Record<OrderMessageKey, string>>; // the shop's own WhatsApp wording per order situation (admin only)
}

/** The situations the shop sends a customer a WhatsApp message about (see src/lib/orderMessages.ts). */
export type OrderMessageKey = "received" | "checking" | "notFound" | "approved" | "processing" | "shipped" | "delivered" | "cancelled";

// ---------- customer website ----------

export type DeliveryArea = "inside" | "outside";
export const DELIVERY_AREAS: { id: DeliveryArea; label: string }[] = [
  { id: "inside", label: "Inside Dhaka" },
  { id: "outside", label: "Outside Dhaka" },
];

/** One way to deliver an order: an area (inside / outside Dhaka), a courier and its service, e.g. Steadfast Express. */
export interface DeliveryZone {
  id: string;
  name: string; // the service, e.g. "Express delivery" (older saved shops: a whole zone name like "Inside Dhaka")
  fee: number; // BDT, for parcels up to 1 kg
  area?: DeliveryArea; // missing on shops saved before couriers were listed
  courier?: string; // e.g. "Steadfast", "Pathao"
  eta?: string; // e.g. "Within 8 hours after dispatch"
  perKg?: number; // BDT added for every kg over the first
  quote?: boolean; // the charge depends on the location: the shop tells the customer after the order
  note?: string; // e.g. "Requires 100% product prepayment"
}

/** A product review: written by a customer on the website, or added by the shop. */
export interface Review {
  id: string;
  productId: string; // "" = about the shop in general
  productName?: string;
  name: string; // may be "" on an anonymous review
  anonymous?: boolean; // shown on the website as "Anonymous" (the shop still sees any name given)
  rating: number; // 1-5, or 0 = no stars (a review can be just words or just photos)
  text: string;
  photos?: string[]; // uploaded photo addresses (thumb() gives the small copy), at most REVIEW_PHOTOS
  approved: boolean; // shown on the website
  source: "customer" | "shop";
  createdAt: number;
  updatedAt?: number;
}

export interface Faq {
  q: string;
  a: string;
}

/** Settings for the public store, edited on the admin "Website" page. */
export interface BankAccount {
  bank: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  routing: string;
  swift?: string;
  qr?: string; // QR code customers can scan to pay (e.g. Sonali e-Wallet); "" = none
}

export interface SiteSettings {
  settingsVersion?: number; // see siteSettings(): older saved settings get one-time fixes
  open: boolean; // taking orders on the website
  announcement: string; // notice / news headlines scrolling above the store header, one per line ("" = none)
  openingHours: string; // e.g. "7:00 AM to 7:00 PM Daily", one line per row
  whatsapp: string; // WhatsApp number customers message
  facebook: string; // Facebook page link
  bkash: { number: string; type: "Personal" | "Merchant" | "Agent"; qr?: string; nagadQr?: string }; // qr / nagadQr: photos of the bKash / Nagad QR codes
  bank: BankAccount; // BRAC Bank
  sonali: BankAccount; // Sonali Bank (its e-Wallet QR starts as public/pay/sonali-qr.webp)
  payOff: OrderPayMethod[]; // payment methods switched off: customers see "not available at this moment" instead of the details
  zones: DeliveryZone[];
  freeDeliveryOver: number; // order subtotal from which delivery is free (0 = never)
  address: string; // where the shop is, as the website shows it
  deliveryNote: string; // how orders reach customers, shown on product pages and Contact us
  about: string; // About us page text (blank lines start a new paragraph)
  faq: Faq[];
  featuredCategories: string[]; // shown as medium tiles on the store's home page (any number)
  featuredVersion?: number; // bumped when the shop's category list is replaced once (see siteSettings)
  categoryIcons: Record<string, string>; // icon per featured category: lower-case name -> CATEGORY_ICONS key
  home: HomeSettings;
  autoApproveReviews: boolean; // customer reviews go live straight away (off = the shop approves each one)
}

/** The parts of the store's home page, in the order the shop shows them. */
export type HomeSectionId = "steps" | "shop" | "categories" | "products" | "brands" | "partners" | "experience" | "reviews" | "aquarium" | "about";
/** A place in the home page order: a built-in section, or one of the shop's own text boxes ("block:<id>"). */
export type HomeSectionKey = HomeSectionId | `block:${string}`;

/** How a text box looks: red notice, teal announcement, festive greeting, update card or a plain box. */
export type HomeBlockStyle = "notice" | "announcement" | "greeting" | "update" | "plain";

/** A text box the shop adds to the home page (notice, announcement, greeting, update…). */
export interface HomeBlock {
  id: string;
  style: HomeBlockStyle;
  title: string;
  text: string; // line breaks are kept
  image?: string; // optional photo beside the text
  button?: string; // button label ("" = no button)
  link?: string; // where the button goes: a store path like /products, or a full https:// address
}

/** A partner, or a place the shop has worked, shown with its logo on the home page. */
export interface LogoItem {
  id: string;
  name: string;
  logo: string; // "" = no logo yet (the name is shown instead)
  note?: string; // short line under the name, e.g. "Aquascape setup · 2024"
  link?: string; // their website (optional)
}

/** The store home page, edited on the admin "Website" page. */
/** What the photos beside the home page's big title show. */
export type ShowcaseSource = "featured" | "sale" | "new" | "category";
export interface HeroShowcase {
  source: ShowcaseSource;
  category: string; // the category, for "category"
  title: string; // shown above the photos; "" = the source's own name ("Featured products", the category…)
}

export interface HomeSettings {
  eyebrow: string; // small line above the big title
  title1: string; // big title, first line
  titleHighlight: string; // big title, teal italic line
  title2: string; // big title, last line
  intro: string; // paragraph under the title
  search: boolean; // search box in the hero
  shopTitle: string; // the Shop button block
  shopText: string;
  showcase: HeroShowcase; // the three product photos beside the big title, and their title
  blocks: HomeBlock[]; // text boxes; each has a "block:<id>" entry in sections
  partnersTitle: string;
  partners: LogoItem[];
  experienceTitle: string;
  experience: LogoItem[];
  sections: { id: HomeSectionKey; on: boolean }[];
  layoutVersion?: number; // see homeSettings(): older saved orders get one-time moves
}

export type OrderStatus = "placed" | "confirmed" | "shipped" | "delivered" | "cancelled";
/**
 * Internet banking (bKash, Nagad: send money, same number) or bank transfer (BRAC Bank, Sonali Bank).
 * "Bank Transfer" is from older orders, before the bank was chosen: it was the BRAC Bank account.
 */
export type OrderPayMethod = "bKash" | "Nagad" | "BRAC Bank" | "Sonali Bank" | "Bank Transfer";
export const ORDER_PAY_METHODS: OrderPayMethod[] = ["bKash", "Nagad", "BRAC Bank", "Sonali Bank", "Bank Transfer"];
export const WALLET_METHODS = ["bKash", "Nagad"] as const satisfies OrderPayMethod[];
export const BANK_METHODS = ["BRAC Bank", "Sonali Bank"] as const satisfies OrderPayMethod[];
/** bKash or Nagad: paid by send money, with a TrxID. */
export const isWallet = (m: string) => m === "bKash" || m === "Nagad";

export interface OrderItem {
  productId: string;
  variantId?: string; // the variant ordered, for a product sold in variants (its stock is the one that moves)
  name: string; // with the variant, e.g. "APT Zero - 500 ml"
  unit?: string;
  price: number;
  qty: number;
  image?: string;
}

/** An order placed on the customer website. Stored like everything else (kind "order"). */
export interface Order {
  id: string;
  code: string; // what the customer tracks it with, e.g. GR7K3F9Q
  status: OrderStatus;
  history: { status: OrderStatus; at: number }[];
  customer: { name: string; phone: string; email?: string; address: string }; // address ends with ", P.S.: <police station>"
  accountId?: string; // placed while logged in to a customer account
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  zone: string; // how it is delivered, e.g. "Inside Dhaka · Steadfast Express delivery"
  weight?: number; // kg, from the products' weights (when they have one)
  deliveryQuote?: boolean; // the delivery charge depends on the location and isn't in the total yet
  coupon?: OrderCoupon; // a coupon the customer used at checkout (already taken off the total)
  payCharge?: number; // bKash / Nagad charge (2% of the rest of the total), already in the total
  total: number;
  payment: {
    method: OrderPayMethod;
    trxId?: string; // bKash / Nagad transaction id or bank reference the customer typed
    sender?: string; // bKash / Nagad number or account name it was paid from
    submittedAt?: number; // when the customer gave the payment details
    verified?: boolean; // the shop has checked the money arrived
    verifiedAt?: number;
    rejectedAt?: number; // the shop couldn't find this payment; a newer submittedAt means the customer sent it again
    checkingAt?: number; // the shop marked the payment as being checked (e.g. it was sent on WhatsApp, not on the website)
  };
  note?: string; // from the customer
  adminNote?: string; // private, only in the admin panel
  processingAt?: number; // the shop marked an approved order as being processed (packed); cleared to go back to Approved
  tracking?: string; // courier / tracking info shown to the customer
  invoiceId?: string; // receipt made from this order
  invoiceNumber?: string;
  seen?: boolean; // opened in the admin panel
  createdAt: number;
  updatedAt: number;
}

export interface Product {
  id: string;
  name: string;
  price: number; // what the customer pays (the discounted price when there is a discount)
  regularPrice?: number; // the price before the discount, shown crossed out ("" / missing = no discount)
  purchasePrice?: number; // what the shop paid - admin only, never on the website
  purchasePriceMax?: number; // top of a purchase price range (e.g. 1200 - 1500); missing = a single purchase price
  unit?: string; // what the price is for, e.g. "pcs", "bottle", "pack"; missing on older saved products
  inStock?: boolean; // missing (older saved products) means in stock
  updatedAt?: number; // ms timestamp of the last edit; missing on older saved products
  // customer website (all optional, so older saved products keep working)
  images?: string[]; // photo addresses (PHOTO_BASE<id> on R2, older /api/img/<id>, or data URLs without a database); none = placeholder
  description?: string;
  category?: string;
  subcategory?: string; // within the category, e.g. Filter › Filter media
  subsubcategory?: string; // within the subcategory
  brand?: string;
  sku?: string;
  specification?: string; // HTML, like the description
  stock?: number; // quantity in stock (missing = not counted)
  stockAt?: number; // when stock was last set (admin edit or a website order) - the newer count wins when copies meet
  sold?: number; // units sold, shown on the website and the admin panel: website orders and receipts add to it, the admin can set it (missing = 0)
  soldAt?: number; // when sold last changed - the newer count wins when copies meet, like stockAt
  weight?: number; // kg, for the delivery charge
  warranty?: string; // "" / missing = no warranty, otherwise the seller's warranty, e.g. "6 months"
  onSite?: boolean; // missing means shown on the website
  featured?: boolean; // shown on the store's home page
  group?: ProductGroup; // admin only: listed under Plants or Accessories (missing = guessed from the category, see productGroup.ts)
  // Sizes or amounts the product is sold in, each with its own price and stock (see variants.ts). Missing / empty =
  // sold as one thing. With variants, price / regularPrice / inStock above follow the cheapest variant for lists and
  // sorting, and stock, weight and the purchase price are kept on each variant instead.
  variants?: ProductVariant[];
}

/** The two halves of the admin's product list. */
export type ProductGroup = "plant" | "accessory";

/** Kilogram, millilitre, gram, litre, piece, pot, size (small / medium / large), a full bag, 10 stem, a pack, a pad, or a name the admin types. */
export type VariantKind = "kg" | "ml" | "gm" | "l" | "piece" | "pot" | "size" | "bag" | "stem" | "pack" | "pad" | "custom";
export type VariantSize = "small" | "medium" | "large";

/** One way a product is sold, e.g. 500 ml or Large, with its own price, stock and photo. */
export interface ProductVariant {
  id: string; // never changes: cart lines and orders point at it (a product merged into another keeps its id here)
  kind: VariantKind;
  amount?: number; // how many kg / ml / gm / l / pieces / pots
  size?: VariantSize; // kind "size"
  name?: string; // kind "custom": what the admin calls it, e.g. "Red" or "Pack of 3"
  price: number; // what the customer pays (the discounted price when there is a discount)
  regularPrice?: number; // crossed out while discounted
  purchasePrice?: number; // admin only
  purchasePriceMax?: number;
  inStock?: boolean; // missing = in stock
  stock?: number; // missing = not counted
  stockAt?: number;
  weight?: number; // kg, for the delivery charge
  sku?: string;
  image?: string; // one of the product's photos, shown when a customer picks this variant
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  email?: string; // from the website (checkout or account)
  updatedAt?: number; // ms timestamp of the last change; missing on older saved customers
}

/** A staff record. Only kept for the shop's reference - an employee can't log in. */
export interface Employee {
  id: string;
  name: string;
  phone: string;
  role: string; // e.g. Packing, Delivery, Sales
  joined: string; // yyyy-mm-dd, "" = not set
  salary?: number; // monthly, BDT - no longer asked for; kept on older saved records
  head?: boolean; // team head: gets a photo on their ID card and verification page (attendants don't)
  photo?: string; // team head's photo (PHOTO_BASE<id> on R2, older /api/img/<id>, or a data URL without a database)
  notes: string;
  active?: boolean; // missing means still working here
  code: string; // random, unguessable: the address of their public verification page (what their QR code opens)
  updatedAt?: number;
}

/** A coupon from the coupon sheet. The offer comes from the code's ending (a = 1% … e = 5%, fd = free delivery). */
export interface CouponCode {
  id: string;
  code: string; // e.g. GR00-00-00-01a
  pct: number; // percent off (0 for free delivery)
  freeDelivery: boolean;
  name: string; // customer it was given to ("" = not given yet)
  phone: string;
  validFrom: string; // yyyy-mm-dd, "" = no start
  validTo: string; // yyyy-mm-dd, "" = never expires
  usedOn: string; // yyyy-mm-dd, "" = not used yet
  usedInvoice?: string; // receipt number it was used on (for display)
  usedInvoiceId?: string; // id of that receipt; missing on coupons marked used before ids were kept
  usedOrderId?: string; // a website order that took it at checkout (the order's receipt then takes it over)
  usedOrder?: string; // that order's code (for display)
  givenInvoice?: string; // receipt number it was given away on as a gift (for display)
  givenInvoiceId?: string; // id of that receipt
  updatedAt?: number;
}

export interface LineItem {
  id: string;
  description: string;
  price: number;
  qty: number;
}

export interface Payment {
  id: string;
  date: string; // yyyy-mm-dd
  method: PaymentMethod;
  amount: number;
  note: string;
  advance?: boolean; // paid before delivery: the courier % is charged only on the product amount still to collect
  fromOrder?: string; // id of the website order whose approved payment this is (taken off again if approval is undone)
}

export interface Invoice {
  id: string;
  number: string;
  date: string; // yyyy-mm-dd
  customer: { name: string; phone: string; address: string };
  items: LineItem[];
  delivery: number;
  discount: number; // fixed BDT discount
  discountPct?: number; // % of subtotal
  discountFreeDelivery?: boolean;
  coupon?: Coupon;
  extras?: Extras;
  payments: Payment[];
  notes: string;
  orderId?: string; // the website order this receipt was made from
  createdAt: number;
  updatedAt: number;
}

export type Status = "PAID" | "PARTIAL" | "UNPAID";

export interface Totals {
  subtotal: number;
  discountTotal: number;
  discountLabel: string;
  couponTotal: number;
  couponLabel: string;
  base: number; // subtotal + delivery - discount - coupon (before additional charges)
  charges: ChargeLine[];
  chargesTotal: number;
  grandTotal: number;
  paid: number;
  due: number;
  status: Status;
  lastPayment: string | null;
}

/** A letter written on the shop letterhead. Every text field may be left empty. */
export interface Letter {
  id: string;
  ref: string; // GR-0001, GR-0002… (filled in automatically)
  date: string; // yyyy-mm-dd, "" = no date printed
  to: string; // recipient, one line per row
  subject: string;
  body: string; // HTML from the formatting editor (read with parseRich)
  signed: boolean; // CEO signature and company seal under the letter
  createdAt?: number;
  updatedAt?: number;
}
