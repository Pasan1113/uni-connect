export const languages = { si: "සිංහල", ta: "தமிழ்", en: "English" } as const;
export type Locale = keyof typeof languages;

export function resolveLocale(value?: string | null): Locale {
  const code = value?.toLowerCase().split(/[-_]/)[0];
  return code === "si" || code === "ta" ? code : "en";
}

export const translations = {
  en: { language: "Choose your language", tagline: "Your campus. Your community.", network: "Sri Lanka · Student network", soon: "Campus listings are coming soon." },
  si: { language: "ඔයාගේ භාෂාව තෝරන්න", tagline: "ඔයාගේ කැම්පස් එක. ඔයාගේම එකතුව.", network: "ශ්‍රී ලංකාවේ සිසුන්ට", soon: "කැම්පස් දැන්වීම් ළඟදීම බලන්න පුළුවන්." },
  ta: { language: "உங்க மொழியைத் தேர்வு செய்யுங்க", tagline: "உங்க கேம்பஸ். உங்க சமூகம்.", network: "இலங்கை மாணவர்களுக்காக", soon: "கேம்பஸ் விளம்பரங்களை சீக்கிரமே பார்க்கலாம்." },
} satisfies Record<Locale, Record<string, string>>;
