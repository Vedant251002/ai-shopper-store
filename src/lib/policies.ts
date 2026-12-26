// The store's policies. The AI shopper answers policy questions from this text.
import { STORE } from "./catalog-config";

export const POLICIES = [
  {
    id: "shipping",
    title: "Shipping",
    keywords: ["ship", "shipping", "delivery", "deliver", "arrive", "postage", "dispatch", "international", "canada", "how long"],
    text: "Standard shipping in the United States is $5.95 and takes 3–5 business days. Orders over $50 ship free. Orders placed before 2pm Eastern on a business day leave our warehouse the same day. We currently ship within the United States only.",
  },
  {
    id: "returns",
    title: "Returns & refunds",
    keywords: ["return", "returns", "refund", "exchange", "send back", "money back", "change my mind", "doesn't fit", "wrong size"],
    text: "You can return unused items in their original packaging within 30 days of delivery for a full refund, and clothing and shoes can be exchanged for another size for free. Start a return by replying to your order email. Refunds go back to the original payment method within 5 business days of the return arriving. For hygiene reasons, opened beauty products can only be returned if faulty.",
  },
  {
    id: "warranty",
    title: "Warranty",
    keywords: ["warranty", "guarantee", "broken", "defect", "faulty", "stopped working", "repair"],
    text: "Every product is covered against manufacturing defects. Electronics and appliances carry the warranty shown on their product page (usually 1–3 years), and products marked \"Lifetime\" are covered for as long as you own them. Normal wear and accidental damage are not covered. Email us with your order number and we'll arrange a repair or replacement.",
  },
  {
    id: "sizing",
    title: "Sizing",
    keywords: ["size guide", "sizing", "true to size", "what size", "measurements", "size chart"],
    text: "Our clothing and shoes run true to US sizing unless the product page says otherwise. Each product's specifications list its fit (for example Regular, Relaxed or Tailored). If you are between sizes, we suggest the larger size for outerwear, and exchanges for another size are free.",
  },
  {
    id: "care",
    title: "Care",
    keywords: ["clean", "wash", "care", "dishwasher", "hand wash", "look after"],
    text: "Each product page lists how to care for it, including whether it is dishwasher safe or machine washable. For hand-wash items, use warm soapy water and dry them fully before storing.",
  },
  {
    id: "personalisation",
    title: "Gift wrap & personalisation",
    keywords: ["engrav", "personali", "custom name", "monogram", "gift wrap", "wrap it", "gift message", "logo on"],
    text: `We offer free gift wrapping and a handwritten gift message at checkout on request: just add a note to your order email. We don't offer engraving or personalised printing yet. For company or team orders, email ${STORE.email} and we'll send a quote.`,
  },
  {
    id: "contact",
    title: "Contact",
    keywords: ["contact", "phone", "email", "talk to", "human", "support", "help desk", "agent"],
    text: `Our support team answers emails at ${STORE.email} within one business day, Monday to Friday.`,
  },
] as const;
