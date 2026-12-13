import type { FormEventHandler } from "react";
import { advertisements, community, type Locale } from "@uc/config";

const input = "block w-full rounded border p-2 dark:bg-slate-900";

export function AdvertisementForm({ locale, kind, campuses, busy, onSubmit }: {
  locale: Locale;
  kind: "boarding" | "job";
  campuses: { id: string; label: string }[];
  busy: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
}) {
  const t = community[locale];
  const a = advertisements[locale];
  return <form className="grid gap-3" onSubmit={onSubmit}>
    <h3 className="text-lg font-bold">{a[kind]}</h3>
    {(["title", "category", "location"] as const).map(field => <label key={field}>{t[field]}<input className={input} name={field} required /></label>)}
    <label>{t.description}<textarea className={input} name="description" required maxLength={4000} /></label>
    <label>{t.campus}<select className={input} name="campus_id" required>
      <option value="">—</option>
      {campuses.map(campus => <option key={campus.id} value={campus.id}>{campus.label}</option>)}
    </select></label>
    {kind === "boarding" ? <>
      {(["rent", "deposit", "latitude", "longitude"] as const).map(field => <label key={field}>{a[field]}<input className={input} name={field} type="number" step={field === "rent" || field === "deposit" ? "0.01" : "0.000001"} required /></label>)}
      <label>{a.facilities}<input className={input} name="facilities" maxLength={1200} /></label>
      <label>{a.preferences}<input className={input} name="preferences" maxLength={500} /></label>
      <label><input name="available" type="checkbox" defaultChecked /> {a.available}</label>
    </> : <>
      <label>{a.salary}<input className={input} name="salary" maxLength={120} required /></label>
      <label>{a.hours}<input className={input} name="hours" maxLength={120} required /></label>
      <label>{a.mode}<select className={input} name="work_mode">{(["remote","onsite","hybrid"] as const).map(mode => <option key={mode} value={mode}>{a[mode]}</option>)}</select></label>
      <label>{a.expires}<input className={input} name="expires" type="datetime-local" required /></label>
    </>}
    <button className="rounded bg-indigo-700 p-2 text-white disabled:opacity-60" disabled={busy}>{t.post}</button>
  </form>;
}
