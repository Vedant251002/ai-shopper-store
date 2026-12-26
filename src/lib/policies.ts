// The store's policies. The AI shopper answers policy questions from this text.

export const POLICIES = [
  {
    id: "shipping",
    title: "Shipping",
    keywords: ["ship", "shipping", "delivery", "deliver", "arrive", "postage", "dispatch", "international", "canada"],
    text: "Standard shipping in the United States is $5.95 and takes 3–5 business days. Orders over $50 ship free. Orders placed before 2pm Eastern on a business day leave our warehouse the same day. We currently ship within the United States only.",
  },
  {
    id: "returns",
    title: "Returns & refunds",
    keywords: ["return", "returns", "refund", "exchange", "send back", "money back", "change my mind"],
    text: "You can return unused items within 30 days of delivery for a full refund. Start a return by replying to your order email. Refunds go back to the original payment method within 5 business days of the return arriving.",
  },
  {
    id: "warranty",
    title: "Lifetime warranty",
    keywords: ["warranty", "guarantee", "broken", "dent", "defect", "lifetime", "faulty", "stopped working"],
    text: "Every insulated bottle and tumbler has a lifetime warranty against manufacturing defects, including loss of insulation. Lids and accessories are covered for one year. Normal dents and scratches are not covered.",
  },
  {
    id: "care",
    title: "Care",
    keywords: ["clean", "wash", "care", "smell", "dishwasher", "hand wash"],
    text: "Most of our bottles and lids are dishwasher safe; each product page says so in its specs. For hand-wash items, use warm soapy water and a bottle brush. Our cleaning tablets remove coffee and odour build-up.",
  },
  {
    id: "personalisation",
    title: "Engraving & personalisation",
    keywords: ["engrav", "personali", "custom name", "monogram", "print my", "logo on"],
    text: "We don't offer engraving or personalised printing yet. For large company or team orders with a logo, email help@trailhead.example and we'll send a quote.",
  },
  {
    id: "contact",
    title: "Contact",
    keywords: ["contact", "phone", "email", "talk to", "human", "support", "help desk", "agent"],
    text: "Our support team answers emails at help@trailhead.example within one business day, Monday to Friday.",
  },
] as const;
