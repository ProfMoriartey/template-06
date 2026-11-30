/**
 * Every word and media slot on the page lives here.
 * Swap this file per client; components read from it and nothing else.
 */

export type Media =
  | { type: "scene"; hue: number } // built-in gradient scene, no asset needed
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster?: string; label: string };

export type ProcessStep = {
  key: string;
  label: string;
  title: string;
  body: string;
  tags: string[];
  media: Media;
};

export type Service = {
  /** Also the page URL: /services/<key> */
  key: string;
  name: string;
  summary: string;
  items: string[];
  cta: { label: string; href: string };
  media: Media;
};

export const site = {
  name: "VidaKai Clinic",
  shortName: "VidaKai",
  tagline: "Family medicine, specialists and diagnostics",
  city: "Lisbon",
  coordinates: "38°43′N — 9°08′W",
  established: "Est. 2011",

  nav: [
    { label: "Services", href: "/#services" },
    { label: "Costs", href: "/#costs" },
    { label: "Your visit", href: "/#process" },
    { label: "Contact", href: "#contact" },
  ],
  primaryCta: { label: "Book a visit", href: "#contact" },

  hours: [
    { days: "Mon–Fri", time: "08:00–20:00" },
    { days: "Sat", time: "09:00–14:00" },
  ],
  walkIns: "Walk-ins until 18:00",

  preloader: { word: "Preparing" },

  hero: {
    eyebrow: "Open today",
    headline: "Care that starts with listening",
    body: "General practice, specialists and same-week diagnostics under one roof, with one team that knows your history.",
    cta: { label: "Book a visit", href: "#contact" },
    card: {
      label: "Inside the clinic",
      media: { type: "scene", hue: 172 } as Media,
    },
  },

  stats: {
    label: "In numbers",
    footnote: "Figures for 2025.",
    items: [
      { value: "14,000+", caption: "patients cared for last year" },
      { value: "9 in 10", caption: "new patients seen within the week" },
      { value: "32", caption: "specialists under one roof" },
      { value: "4.9", caption: "average rating from 2,300 Google reviews" },
    ],
  },

  services: {
    label: "Services",
    statement: "Everything your family needs, under one roof and one shared record.",
    note: "Most departments take same-week bookings.",
    list: [
      {
        key: "general-practice",
        name: "General practice",
        summary: "Everyday care for every age, from yearly check-ups to long-term conditions. One doctor who knows your history.",
        items: ["Annual check-ups", "Chronic care", "Vaccinations", "Child health", "Travel medicine"],
        cta: { label: "Book a GP visit", href: "#contact" },
        media: { type: "scene", hue: 172 },
      },
      {
        key: "specialist-clinics",
        name: "Specialist clinics",
        summary: "Consultants in-house, so a referral is a corridor away. Your GP and specialist share one plan.",
        items: ["Cardiology", "Dermatology", "Endocrinology", "ENT", "Gastroenterology"],
        cta: { label: "See specialists", href: "#contact" },
        media: { type: "scene", hue: 196 },
      },
      {
        key: "diagnostics",
        name: "Diagnostics and imaging",
        summary: "Tests on site, usually the same day. Results arrive in your patient app with a note from your doctor.",
        items: ["Blood tests", "Ultrasound", "X-ray", "ECG", "Results in 48 hours"],
        cta: { label: "Book a test", href: "#contact" },
        media: { type: "scene", hue: 212 },
      },
      {
        key: "womens-health",
        name: "Women's health",
        summary: "Care through every stage of life, with time to talk things through and a team you see again.",
        items: ["Prenatal care", "Gynaecology", "Menopause clinic", "Breast screening", "Contraception"],
        cta: { label: "Book an appointment", href: "#contact" },
        media: { type: "scene", hue: 184 },
      },
      {
        key: "physiotherapy",
        name: "Physiotherapy and rehab",
        summary: "Hands-on treatment and a plan you can follow at home, whether you're recovering from surgery or a long run.",
        items: ["Sports injuries", "Post-surgery rehab", "Back and neck pain", "Home exercise plans"],
        cta: { label: "Book a session", href: "#contact" },
        media: { type: "scene", hue: 158 },
      },
    ] satisfies Service[],
  },

  // Price guide. Every amount is a [low, high] range in the clinic's currency.
  estimator: {
    label: "Cost estimate",
    heading: "What will my visit cost?",
    intro: "A guide before you book. We confirm the exact price when you book, so there are no surprises at the desk.",
    currency: "EUR",
    locale: "en-IE",
    visits: [
      { key: "gp", name: "GP appointment", price: [60, 60] },
      { key: "specialist", name: "Specialist consultation", price: [90, 130] },
      { key: "physio", name: "Physiotherapy session", price: [45, 55] },
      { key: "womens", name: "Women's health visit", price: [80, 95] },
    ],
    maxVisits: 10,
    extras: [
      { key: "blood", name: "Blood panel", price: [35, 60] },
      { key: "ecg", name: "ECG", price: [40, 40] },
      { key: "xray", name: "X-ray", price: [55, 75] },
      { key: "ultrasound", name: "Ultrasound", price: [70, 95] },
    ],
    insurance: {
      share: 0.2,
      note: "Most insured patients pay around a 20% share. Your exact share depends on your plan.",
    },
    footnote: "Prices are a guide for 2026 and may change.",
  },

  // Demo quotes. Replace with real, permissioned patient reviews per client.
  testimonials: {
    label: "Patients say",
    heading: "In their words",
    source: "Google reviews",
    items: [
      {
        quote: "My GP actually remembered what we talked about last year. I didn't have to start from scratch, and I left with a plan I understood.",
        name: "Marta S.",
        detail: "General practice",
        rating: 5,
      },
      {
        quote: "Blood test in the morning, results in the app that evening with a note explaining them. No chasing anyone for once.",
        name: "João P.",
        detail: "Diagnostics",
        rating: 5,
      },
      {
        quote: "They saw my son the same day he hurt his wrist. The physio plan was simple enough that he actually did the exercises.",
        name: "Ana R.",
        detail: "Physiotherapy",
        rating: 5,
      },
      {
        quote: "I was nervous about my first prenatal appointment. Nobody rushed me, and I saw the same midwife every time after.",
        name: "Inês C.",
        detail: "Women's health",
        rating: 5,
      },
      {
        quote: "Referral to the cardiologist was down the corridor, not a three-month wait. Both doctors were on the same page.",
        name: "Rui M.",
        detail: "Specialist clinics",
        rating: 4,
      },
    ],
  },

  faq: {
    label: "Questions",
    heading: "Before your first visit",
    help: "Can't find what you need? Our reception team can help.",
    items: [
      {
        q: "Do you accept my insurance?",
        a: "We bill most major insurers directly. Bring your insurance card and ID, and we'll confirm your cover when you book so there are no surprises at the desk.",
      },
      {
        q: "How quickly can I be seen?",
        a: "Most new patients are seen within the week. We keep same-day slots each morning for urgent problems, and walk-ins are welcome until 18:00 on weekdays.",
      },
      {
        q: "What should I bring to my first appointment?",
        a: "Your ID, insurance card, a list of any medicines you take, and recent test results or letters from other doctors. Arrive ten minutes early to register.",
      },
      {
        q: "Can I book for my children or family?",
        a: "Yes. You can manage appointments for the whole family from one account. Children under 16 should come with a parent or guardian.",
      },
      {
        q: "How do I get my test results?",
        a: "Results appear in the patient app, usually within 48 hours, with a short note from your doctor. If you don't use the app, we'll call you instead.",
      },
      {
        q: "What if I need to cancel or move an appointment?",
        a: "Change it in the app or call us up to 24 hours before. There's no charge, and it frees the slot for someone else.",
      },
      {
        q: "Is the clinic accessible, and is there parking?",
        a: "The entrance is step-free and there's a lift to every floor. We have 12 parking spaces behind the building, and the metro stop is a two-minute walk.",
      },
    ],
  },

  process: {
    title: "Your visit",
    steps: [
      {
        key: "book",
        label: "Book",
        title: "Pick a time that suits you",
        body: "Book online or by phone in under two minutes. Tell us what's going on and we'll match you with the right clinician from the start.",
        tags: ["Online booking", "Same-week slots", "Reminders by SMS", "Insurance check"],
        media: { type: "scene", hue: 178 },
      },
      {
        key: "consult",
        label: "Consult",
        title: "Time to be heard properly",
        body: "Your first appointment runs long enough to cover the full picture. You leave with a clear plan and know exactly what happens next.",
        tags: ["30-minute first visit", "Full history", "Shared care plan", "Specialist referral"],
        media: { type: "scene", hue: 198 },
      },
      {
        key: "treatment",
        label: "Treatment",
        title: "Care that follows the plan",
        body: "Tests, treatment and follow-ups happen here, on schedule. Results land in your patient app with a note from your doctor, not just numbers.",
        tags: ["On-site diagnostics", "Results in the app", "Same doctor each time", "Pharmacy liaison"],
        media: { type: "scene", hue: 158 },
      },
      {
        key: "aftercare",
        label: "Aftercare",
        title: "We check in after you leave",
        body: "Recovery doesn't stop at the door. We follow up, adjust the plan when needed and stay one message away for questions.",
        tags: ["Follow-up calls", "Home-care guidance", "Message your doctor", "Annual review"],
        media: { type: "scene", hue: 212 },
      },
    ] satisfies ProcessStep[],
  },

  // Where every "book" button ends up. Point this at the client's booking system.
  booking: { label: "Book online", href: "https://booking.example.com" },

  cta: {
    label: "Book a visit",
    // {mark} is replaced by the clinic symbol, so it can stand in for a letter
    heading: "Ready when y{mark}u are",
    body: "Most new patients are seen within the week. Booking takes about two minutes.",
    steps: [
      { title: "Book online", text: "Pick a time and tell us what's going on." },
      { title: "We confirm", text: "You get an SMS with the details and what to bring." },
      { title: "See your doctor", text: "Arrive ten minutes early. We take it from there." },
    ],
    media: { type: "scene", hue: 176 } as Media,
  },

  timezone: "Europe/Lisbon",

  contact: {
    phone: "+351 210 000 000",
    email: "hello@vidakai.clinic",
    address: "Rua do Exemplo 12, 1200-000 Lisbon",
  },
} as const;

export type Site = typeof site;
