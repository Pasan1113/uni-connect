import { useEffect, useRef, type ReactNode } from "react";
import type { Locale } from "@uc/config";

export const copy = {
  en: {
    mine: "My posts",
    details: "View details",
    clear: "Clear filters",
    close: "Close",
    confirm:
      "This item will leave the active feed. You can still find it in My posts.",
    more: "Show more",
    newest: "Newest first",
    oldest: "Oldest first",
    personal: "Personal",
    welcome: "Welcome back",
    account: "Set up your profile",
    retry: "Try again",
    unavailable: "Unavailable",
    active: "Active",
    low: "Lowest price",
    high: "Highest price",
    other: "Other",
    resolved: "Marked as resolved",
    empty: "No matches. Try another search or clear the filters.",
  },
  si: {
    mine: "මගේ දැන්වීම්",
    details: "විස්තර බලන්න",
    clear: "ෆිල්ටර් අයින් කරන්න",
    close: "වහන්න",
    confirm: "මේක තවදුරටත් මුල් පිටුවේ පේන්නේ නැහැ. මගේ දැන්වීම් යටතේ ආයෙත් බලන්න පුළුවන්.",
    more: "තව බලන්න",
    newest: "අලුත්ම ඒවා මුලින්",
    oldest: "පරණ ඒවා මුලින්",
    personal: "මගේ ගිණුම",
    welcome: "ආයුබෝවන්!",
    account: "ඔයාගේ ප්‍රොෆයිල් එක හදාගමු",
    retry: "ආයෙත් උත්සාහ කරන්න",
    unavailable: "දැනට ඉඩ නැහැ",
    active: "දැනට තියෙන",
    low: "අඩු මිල මුලින්",
    high: "වැඩි මිල මුලින්",
    other: "වෙනත්",
    resolved: "විසඳුණා කියලා සලකුණු කළා",
    empty: "ගැළපෙන දැන්වීම් නැහැ. වෙන වචනයක් දාලා බලන්න.",
  },
  ta: {
    mine: "என் பதிவுகள்",
    details: "விவரம் பாருங்க",
    clear: "வடிகட்டிகளை நீக்குங்க",
    close: "மூடுங்க",
    confirm: "இந்தப் பதிவு முகப்பிலிருந்து நீங்கும். என் பதிவுகளில் திரும்பப் பார்க்கலாம்.",
    more: "மேலும் பாருங்க",
    newest: "புதியவை முதலில்",
    oldest: "பழையவை முதலில்",
    personal: "என் கணக்கு",
    welcome: "வணக்கம்!",
    account: "உங்க சுயவிவரத்தை அமைக்கலாம்",
    retry: "மீண்டும் முயற்சி செய்யுங்க",
    unavailable: "இடமில்லை",
    active: "செயலில்",
    low: "குறைந்த விலை முதலில்",
    high: "அதிக விலை முதலில்",
    other: "மற்றவை",
    resolved: "தீர்ந்ததாகக் குறிக்கப்பட்டது",
    empty: "பொருத்தமான பதிவுகள் இல்லை. வேறு வார்த்தையில் தேடிப் பாருங்க.",
  },
};

const paths = {
  logo: "M1 9 12 3l11 6-11 6z M5 12v5q7 6 14 0v-5 M22 10v7",
  explore: "M3 10 12 3l9 7v11h-7v-7h-4v7H3z",
  "lost-found": "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  boarding:
    "M3 5v15m18 0v-7q0-3-3-3h-6v6M3 16h18M9 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  job: "M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3",
  event: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2",
  food: "M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 3-5 11h5",
  supplies: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  saved: "M5 3h14v18l-7-5-7 5z",
  mine: "M5 4h14v17H5zM9 8h6m-6 4h6m-6 4h3",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  moderation: "M12 2 3 6q0 12 9 16 9-4 9-16zM8 12l3 3 5-6",
  pin: "M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  check: "M4 12l5 5L20 6",
  plus: "M5 12h14M12 5v14",
  close: "M5 5l14 14M5 19 19 5",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  exit: "M10 4H3v16h7m-1-8h12m-5-5 5 5-5 5",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  panel: "M3 4h18v16H3zM9 4v16",
  menu: "M3 6h18M3 12h18M3 18h18",
  sort: "M3 6h12M3 12h8M3 18h5M18 10v11m-4-4 4 4 4-4",
};
export type SymbolName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: SymbolName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Modal({
  title,
  locale,
  children,
  onClose,
  busy,
}: {
  title: string;
  locale: Locale;
  children: ReactNode;
  onClose: () => void;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button
          className="round"
          disabled={busy}
          aria-label={copy[locale].close}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
