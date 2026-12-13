export const themes = ["system","light","dark"] as const;
export type Theme = typeof themes[number];

export const settingsCopy = {
  en:{ theme:"Theme", system:"Use device setting", light:"Light", dark:"Dark", saved:"Display name updated." },
  si:{ theme:"පෙනුම", system:"Device එකේ පෙනුම", light:"ලා පැහැය", dark:"අඳුරු පැහැය", saved:"ඔයාගේ පෙන්වන නම වෙනස් කළා." },
  ta:{ theme:"தோற்றம்", system:"சாதனத்தின் அமைப்பு", light:"வெளிச்சம்", dark:"இருள்", saved:"உங்க காட்சிப் பெயர் புதுப்பிக்கப்பட்டது." },
} as const;

export function readTheme(value:string|null):Theme {
  return value === "light" || value === "dark" ? value : "system";
}
