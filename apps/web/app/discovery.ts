import type { Listing } from "./listing-editor";
import type { Locale } from "@uc/config";

export type CampusPoint = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
};
export const radius = 5;
export const words = {
  en: {
    morning: "Good morning",
    day: "Good afternoon",
    night: "Good evening",
    latest: "Latest listings",
    upcoming: "Upcoming events",
    view: "View all",
    near: "Nearby",
    rooms: "Boarding near campus",
    jobs: "Latest opportunities",
    food: "Campus food spots",
    shops: "Stationery & books",
    open: "Open now",
    closed: "Closed",
    search: "Search all listings, places and categories",
    distance: "from campus",
    stop: "Pause",
    play: "Play",
    results: "Search results",
    roomFilter: "Boarding within 5 km of campus",
    hours: "Daily hours, e.g. 08:00–18:00",
    until: "Closes",
    more: "More listings",
    choice: "What would you like to post?",
  },
  si: {
    morning: "සුබ උදෑසනක්",
    day: "සුබ දවසක්",
    night: "සුබ සන්ධ්‍යාවක්",
    latest: "අලුත්ම දැන්වීම්",
    upcoming: "ළඟදීම තියෙන ඉවෙන්ට්",
    view: "ඔක්කොම බලන්න",
    near: "ළඟපාත",
    rooms: "කැම්පස් එක ළඟ බෝඩිං",
    jobs: "අලුත්ම රැකියා අවස්ථා",
    food: "කැම්පස් එක ළඟ කෑම තැන්",
    shops: "පොත් සහ ලිපි ද්‍රව්‍ය",
    open: "දැන් ඇරලා",
    closed: "දැන් වහලා",
    search: "දැන්වීම්, තැන් හෝ වර්ග හොයන්න",
    distance: "කැම්පස් එකේ ඉඳන්",
    stop: "නවත්වන්න",
    play: "ආයෙත් පටන් ගන්න",
    results: "හොයපු දේට ගැළපෙන දැන්වීම්",
    roomFilter: "කැම්පස් එකේ ඉඳන් කි.මී. 5ක් ඇතුළත බෝඩිං",
    hours: "හැමදාම ඇරලා තියෙන වෙලාව, උදා. 08:00–18:00",
    until: "අවසන් දිනය",
    more: "තව දැන්වීම් බලන්න",
    choice: "ඔයාට මොන වගේ දැන්වීමක්ද දාන්න ඕනේ?",
  },
  ta: {
    morning: "காலை வணக்கம்",
    day: "மதிய வணக்கம்",
    night: "மாலை வணக்கம்",
    latest: "புதிய பதிவுகள்",
    upcoming: "வரவிருக்கும் நிகழ்வுகள்",
    view: "எல்லாம் பாருங்க",
    near: "அருகில்",
    rooms: "கேம்பஸ் அருகே தங்குமிடங்கள்",
    jobs: "புதிய வேலை வாய்ப்புகள்",
    food: "கேம்பஸ் அருகே சாப்பிடும் இடங்கள்",
    shops: "புத்தகங்களும் எழுதுபொருட்களும்",
    open: "இப்போ திறந்திருக்கு",
    closed: "இப்போ மூடியிருக்கு",
    search: "பதிவுகள், இடங்கள், வகைகளைத் தேடுங்க",
    distance: "கேம்பஸிலிருந்து",
    stop: "நிறுத்துங்க",
    play: "தொடருங்க",
    results: "தேடல் முடிவுகள்",
    roomFilter: "கேம்பஸிலிருந்து 5 கி.மீ.க்குள் தங்குமிடங்கள்",
    hours: "தினமும் திறந்திருக்கும் நேரம், எ.கா. 08:00–18:00",
    until: "கடைசி நாள்",
    more: "மேலும் பதிவுகள்",
    choice: "என்ன பதிவு போட விரும்புறீங்க?",
  },
} satisfies Record<Locale, Record<string, string>>;

export function campusDistance(campus: CampusPoint | undefined, post: Listing) {
  if (
    !campus ||
    post.latitude == null ||
    post.longitude == null ||
    campus.latitude == null ||
    campus.longitude == null
  )
    return null;
  const rad = Math.PI / 180;
  const a =
    Math.sin(((post.latitude - campus.latitude) * rad) / 2) ** 2 +
    Math.cos(campus.latitude * rad) *
      Math.cos(post.latitude * rad) *
      Math.sin(((post.longitude - campus.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}
export function sriLankaTime(now: number) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (key: string) => parts.find((p) => p.type === key)!.value;
  return {
    today: [get("year"), get("month"), get("day")].join("-"),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}
export function isOpen(hours: string | null, minutes: number) {
  const value = hours?.trim().toLowerCase();
  if (!value) return null;
  if (value === "24/7") return true;
  const match = value.match(
    /^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?$/,
  );
  if (!match || !!match[3] !== !!match[6]) return null;
  function convert(h: string, m: string, suffix: string) {
    const hour = Number(h);
    if (suffix ? hour < 1 || hour > 12 : hour > 23) return NaN;
    return (
      (suffix ? (hour % 12) + (suffix === "pm" ? 12 : 0) : hour) * 60 +
      Number(m || 0)
    );
  }
  const start = convert(match[1], match[2], match[3]),
    end = convert(match[4], match[5], match[6]);
  if (
    !Number.isFinite(start + end) ||
    start === end ||
    (!match[3] && (!match[2] || !match[5]))
  )
    return null;
  return start < end
    ? minutes >= start && minutes < end
    : minutes >= start || minutes < end;
}
export function isCurrent(p: Listing, now: number, today: string) {
  return (
    p.status === "published" &&
    p.available !== false &&
    (!p.expires_at || Date.parse(p.expires_at) > now) &&
    (!p.event_date || p.event_date >= today)
  );
}
