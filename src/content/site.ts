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

export const site = {
  name: "Kaivo Clinic",
  shortName: "Kaivo",
  tagline: "Family medicine, specialists and diagnostics",
  city: "Lisbon",
  coordinates: "38°43′N — 9°08′W",
  established: "Est. 2011",

  nav: [
    { label: "About", href: "#about" },
    { label: "Services", href: "#services" },
    { label: "Your visit", href: "#process" },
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

  contact: {
    heading: "Ready when you are",
    body: "Most new patients are seen within the week.",
    phone: "+351 210 000 000",
    email: "hello@kaivo.clinic",
    address: "Rua do Exemplo 12, 1200-000 Lisbon",
  },
} as const;

export type Site = typeof site;
