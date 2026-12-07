// The shop's policies, as the website shows them (Privacy, Terms and conditions, Return and cancellation).
// {name}, {phone} and {email} are filled in from the shop settings.
import { PAY_CHARGE_PCT } from "./site";

export interface Policy {
  slug: "privacy-policy" | "terms-and-conditions" | "return-policy" | "payment-policy";
  title: string;
  short: string; // for links, e.g. "Privacy policy"
  intro: string[];
  sections: { h: string; p: string[] }[];
  effective?: string; // when this policy last changed (missing = POLICY_EFFECTIVE)
}

export const POLICY_EFFECTIVE = "12 November 2026";

export const POLICIES: Policy[] = [
  {
    slug: "privacy-policy",
    title: "Privacy Policy for {name}",
    short: "Privacy policy",
    intro: [
      'Welcome to {name} ("we," "us," or "our"). This document outlines our practices concerning the collection, utilization, and disclosure of Personal Information gathered from visitors to the site. Your Personal Information is collected exclusively to operate and enhance our site. By accessing and using the site, you consent to the gathering and use of your information as detailed in this policy.',
    ],
    sections: [
      {
        h: "Collection and Use of Personal Information",
        p: ['To enable us to contact you while you navigate our site, we may request certain personally identifiable details. This "Personal Information" can include, without limitation, details such as your full name, phone number, mailing address, and email address.'],
      },
      {
        h: "Log Data",
        p: ['As with most web platforms, we automatically gather details transmitted by your web browser upon visiting our website ("Log Data"). This data encompasses metrics including your device\'s Internet Protocol address, browser specifications and release version, specific pages accessed, timestamps of your session, duration spent across pages, alongside related analytical usage metrics.'],
      },
      {
        h: "Cookies",
        p: [
          "Cookies are files with small amounts of data, which may include an anonymous unique identifier. Cookies are sent to your browser from a website and stored on your computer's hard drive.",
          'Like many sites, we use "cookies" to collect information. You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you do not accept cookies, you may not be able to use some portions of our site.',
          "In practice our website only uses the cookies it needs to work - the one that keeps you logged in to your account - and keeps your cart in your browser. We do not use advertising or tracking cookies. The first time you visit, a banner lets you accept or decline cookies; declining keeps only the ones the website needs to work.",
          "We also count how many people visit the website each day, for our own use. This count keeps no cookie and no internet address or anything else that could tell you apart from another visitor: your browser only remembers the day and time of your last visit, so that you are counted once a day.",
        ],
      },
      {
        h: "Security",
        p: ["The security of your Personal Information is important to us, but remember that no method of transmission over the Internet, or method of electronic storage, is 100% secure. While we strive to use commercially acceptable means to protect your Personal Information, we cannot guarantee its absolute security."],
      },
      {
        h: "Changes to This Privacy Policy",
        p: [
          `This Privacy Policy is effective as of ${POLICY_EFFECTIVE} and will remain in effect except concerning any changes in its provisions in the future, which will be in effect immediately after being posted on this page.`,
          "We reserve the right to update or change our Privacy Policy at any time, and you should check this Privacy Policy periodically. Your continued use of the service after we post any modifications to the Privacy Policy on this page will constitute your acknowledgment of the modifications and your consent to abide by and be bound by the modified Privacy Policy.",
          "If we make any material changes to this Privacy Policy, we will notify you either through the email address you have provided us or by placing a prominent notice on our website.",
        ],
      },
      { h: "Contact Us", p: ["If you have any questions about this Privacy Policy, please contact us at {phone} or {email}."] },
    ],
  },
  {
    slug: "terms-and-conditions",
    title: "Terms and Conditions for {name}",
    short: "Terms and conditions",
    effective: "8 December 2026",
    intro: ['Please read these Terms and Conditions ("Terms", "Terms and Conditions") carefully before using the website (the "Service") operated by {name} ("us", "we", or "our").'],
    sections: [
      { h: "1. Acceptance of Terms", p: ["By accessing or using the Service, you agree to be bound by these Terms. If you disagree with any part of the terms, then you may not access the Service."] },
      { h: "2. Accounts", p: ["When you create an account with us, you must provide accurate and complete information. You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account."] },
      {
        h: "3. Product Information",
        p: [
          "We strive to provide accurate descriptions and images of our products. However, please note that:",
          "Chinese Origin: All products offered on our website are sourced from China.",
          "No Warranty: We do not provide any warranty, express or implied, on any of the products sold through our website. This includes, but is not limited to, warranties of merchantability, fitness for a particular purpose, or non-infringement.",
          "Variations: There may be slight variations in color, size, and appearance between the product images on our website and the actual products due to manufacturing processes and differences in display settings.",
        ],
      },
      {
        h: "4. Pricing and Payment",
        p: [
          "All prices are listed in Bangladeshi Taka (BDT) and are subject to change without notice.",
          "You are responsible for paying the total order amount, including the product price and any applicable shipping fees, as displayed at the time of checkout.",
          "We accept payments through the methods indicated on our website.",
          "We reserve the right to refuse or cancel any order at our discretion.",
        ],
      },
      {
        h: "5. Shipping and Delivery",
        p: [
          "We will arrange for the shipping of the products you order to the shipping address you provide during checkout.",
          "No Liability for Courier Damage: {name} is not responsible for any damage to products that occurs during shipping by the courier service. Any claims for damage during transit must be taken up directly with the respective courier company by the customer. The only exception is an accessory that arrives defective or broken, which we handle as described in section 6 and our Return Policy.",
          "Shipping times are estimates and may vary depending on your location and the courier service. We are not responsible for delays caused by the courier service or other factors beyond our control.",
        ],
      },
      {
        h: "6. Returns and Refunds",
        p: [
          "No Returns or Refunds: Due to the nature of our products (being sourced from China and without warranty) and our policy of not being liable for courier damage, we do not accept returns or offer refunds unless there is a significant discrepancy between the product you received and the product description on our website at the time of purchase (excluding minor variations as described in section 3).",
          "Damaged Accessories: An accessory (not a plant) that arrives defective or broken may be returned within 48 hours of receiving it, with clear photographs of the damage. We pay the courier for the return, and replace the item or refund it.",
          "Discrepancy Claims: If you believe there is a significant discrepancy with your order, you must notify us within 48 hours of receiving the product, providing clear photographic evidence of the issue. We will review such claims on a case-by-case basis.",
          "Our Discretion: Any decision to offer a refund or exchange in cases of significant discrepancy will be at the sole discretion of {name}. See our Return Policy for full details.",
        ],
      },
      {
        h: "7. Limitation of Liability",
        p: [
          "To the fullest extent permitted by applicable law in Bangladesh:",
          "{name} shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or in connection with your use of our website or the products purchased from us, even if we have been advised of the possibility of such damages.",
          "Our total liability to you for any claim arising out of or in connection with these Terms or your purchase of products from us shall not exceed the total amount you paid for the products in the relevant order.",
          "We are not responsible for any losses or damages resulting from the inherent risks associated with aquarium products or their use.",
        ],
      },
      { h: "8. Intellectual Property", p: ["The Service and its original content, features, and functionality are and will remain the exclusive property of {name} and its licensors."] },
      { h: "9. Links to Other Websites", p: ["Our Service may contain links to third-party websites or services that are not owned or controlled by {name}. {name} has no control over and assumes no responsibility for the content, privacy policies, or practices of any third-party websites or services."] },
      { h: "10. Governing Law", p: ["These Terms shall be governed and construed in accordance with the laws of Bangladesh, without regard to its conflict of law provisions."] },
      { h: "11. Changes", p: ["We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, we will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion."] },
      { h: "Contact Us", p: ["If you have any questions about these Terms and Conditions, please contact us at {phone} or {email}."] },
    ],
  },
  {
    slug: "return-policy",
    title: "Return and Cancellation Policy for {name}",
    short: "Return and refund policy",
    effective: "8 December 2026",
    intro: ["Thank you for shopping at {name}. Please read this policy carefully before you order."],
    sections: [
      {
        h: "1. Returns and Refunds",
        p: [
          "No Returns or Refunds: Due to the nature of our products (being sourced from China and without warranty) and our policy of not being liable for courier damage (see Terms and Conditions, section 5), we do not accept returns or offer refunds unless an accessory arrives defective or broken (section 2) or there is a significant discrepancy between the product you received and the product description on our website at the time of purchase (section 3). Minor variations, such as in colour, size or appearance (see Terms and Conditions, section 3), do not count as a significant discrepancy.",
          "Change of mind: we do not accept returns of products you no longer want, including live plants.",
        ],
      },
      {
        h: "2. Damaged Accessories",
        p: [
          "If an accessory (any product that is not a plant) arrives defective or broken, you may return it. Contact us within 48 hours of receiving it at {phone} or {email}, with clear photographs of the damage and of the parcel.",
          "We will tell you how to send it back. We pay the courier charge for the return.",
          "Once we receive the item and confirm the damage, we will send you a replacement or refund it to the original payment method, at our discretion.",
          "Plants cannot be returned, including plants that arrive damaged.",
        ],
      },
      {
        h: "3. Discrepancy Claims",
        p: [
          "If you believe there is a significant discrepancy with your order, you must notify us within 48 hours of receiving the product at {phone} or {email}, with clear photographs showing the issue. We will review such claims on a case-by-case basis.",
          "Our Discretion: Any decision to offer a refund or exchange in cases of significant discrepancy will be at the sole discretion of {name}. Refunds are made to the original payment method.",
        ],
      },
      {
        h: "4. Cancellation Policy",
        p: ["You may cancel an order as soon as possible, provided that the order has not already been processed or shipped. To cancel an order, please contact our customer service team immediately at {phone} or {email}. Once an order has been processed or shipped, it can no longer be cancelled."],
      },
      {
        h: "Contact Us",
        p: ["If you have any questions about our Refund, Return, and Cancellation Policy, please contact us at {phone} or {email}. We are here to assist you and ensure your shopping experience with us is positive and satisfying."],
      },
    ],
  },
  {
    slug: "payment-policy",
    title: "Payment Policy for {name}",
    short: "Payment policy",
    effective: "8 December 2026",
    intro: ["This policy explains how to pay for orders placed with {name}. All prices are in Bangladeshi Taka (BDT)."],
    sections: [
      {
        h: "1. Advance Payment",
        p: [
          "Orders are confirmed only through advance payment. Please pay the full order total shown at checkout - the products, delivery and any payment charge - before we prepare your order.",
          "Website orders cannot be paid by cash on delivery.",
          "For Pathao Instant and Express delivery, the delivery charge depends on your location: we tell you the amount after you order, and it is paid in advance too.",
        ],
      },
      {
        h: "2. Payment Methods",
        p: [
          "bKash and Nagad: use Send Money to the number shown at checkout.",
          "Bank transfer: to our BRAC Bank or Sonali Bank account (including the Sonali e-Wallet QR code), with the details shown at checkout - or, if checkout does not show them, the details we send you after you order.",
          "A method may be unavailable for a while; checkout then says so. Only pay to the numbers and accounts shown on our website, or sent to you from our own phone number {phone} or email {email}.",
        ],
      },
      {
        h: "3. Payment Charge",
        p: [`Payments by bKash or Nagad carry a charge of ${PAY_CHARGE_PCT}% of the order total, added at checkout and shown before you order. Bank transfers carry no charge from us.`],
      },
      {
        h: "4. Confirming Your Payment",
        p: [
          "After you send the payment, type its transaction ID (TrxID) or reference at checkout. We check every payment by hand and approve your order as soon as it reaches us. You can follow your order on the Order status page.",
          "If we cannot find a payment, or the amount is different from the order total, we will contact you. An order whose payment does not reach us may be cancelled.",
          "Once your payment is approved, you can download your receipt as a PDF from the Order status page or My account.",
        ],
      },
      {
        h: "5. Refunds",
        p: ["Refunds are made only as described in our Return Policy, to the original payment method."],
      },
      {
        h: "6. Your Safety",
        p: ["We will never ask for your bKash or Nagad PIN, a one-time code (OTP) or your card or online banking password. Do not share them with anyone, including someone who says they are from {name}."],
      },
      {
        h: "Contact Us",
        p: ["If you have any questions about paying for an order, please contact us at {phone} or {email}."],
      },
    ],
  },
];

export const policy = (slug: Policy["slug"]) => POLICIES.find((p) => p.slug === slug)!;

export const fillPolicy = (text: string, shop: { name: string; phone: string; email: string }) =>
  text.replace(/\{name\}/g, shop.name).replace(/\{phone\}/g, shop.phone).replace(/\{email\}/g, shop.email);
