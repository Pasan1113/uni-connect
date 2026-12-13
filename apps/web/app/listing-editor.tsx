import { words } from "./discovery";
import { useEffect, useState, type FormEventHandler } from "react";
import { advertisements, community, sections, type Locale } from "@uc/config";
import type { ListingKind } from "@uc/types";
import { communityListingInput } from "@uc/validation";

export type Listing = {
  created_at: string;
  id: string;
  owner_id: string;
  status: string;
  kind: ListingKind;
  campus_id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  item_date: string | null;
  audience: "all" | "institution" | "campus";
  monthly_rent: number | null;
  deposit: number | null;
  facilities: string[] | null;
  preferences: string | null;
  available: boolean | null;
  latitude: number | null;
  longitude: number | null;
  salary: string | null;
  working_hours: string | null;
  work_mode: "remote" | "onsite" | "hybrid" | null;
  expires_at: string | null;
  contact_phone: string | null;
  capacity: number | null;
  takes_key_money: boolean | null;
  event_date: string | null;
  venue: string | null;
  price_lkr: number | null;
  open_hours: string | null;
  listing_images?: { object_path: string; position: number }[];
};
export const listingColumns =
  "created_at,id,owner_id,status,kind,campus_id,title,description,category,location,item_date,audience,monthly_rent,deposit,facilities,preferences,available,latitude,longitude,salary,working_hours,work_mode,expires_at,contact_phone,capacity,takes_key_money,event_date,venue,price_lkr,open_hours,listing_images(object_path,position)";

export function canCreate(role: string, kind: ListingKind) {
  return (
    role === "student" ||
    (role === "boarding_owner" && kind === "boarding") ||
    (role === "employer" && kind === "job") ||
    (role === "event_organizer" && kind === "event") ||
    (role === "shop_owner" && (kind === "food" || kind === "supplies"))
  );
}

export function parseListing(
  form: FormData,
  kind: ListingKind,
  campusId?: string | null,
) {
  const values = Object.fromEntries(form);
  const type = kind === "lost" ? values.kind : kind;
  return communityListingInput.parse({
    ...values,
    kind: type,
    campus_id: campusId || values.campus_id,
    takes_key_money: values.takes_key_money === "yes",
    deposit: values.takes_key_money === "yes" ? values.deposit : 0,
    price_lkr:
      kind === "event" && values.payment === "free" ? 0 : values.price_lkr,
    available: form.has("available"),
    expires_at:
      kind === "job"
        ? new Date(String(values.expires_at)).toISOString()
        : undefined,
    facilities: String(values.facilities ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    contact_phone: String(values.contact_phone ?? "").replace(/[ ()-]/g, ""),
  });
}

const input =
  "block w-full rounded-lg border border-slate-400 p-2 dark:bg-slate-900";
export function ListingEditor({
  locale,
  kind,
  campuses,
  campusId,
  current,
  busy,
  onSubmit,
}: {
  locale: Locale;
  kind: ListingKind;
  campuses: { id: string; label: string }[];
  campusId?: string | null;
  current?: Listing;
  busy: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
}) {
  const t = community[locale];
  const a = advertisements[locale];
  const s = sections[locale];
  const [keyMoney, setKeyMoney] = useState(current?.takes_key_money === true);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  const [paid, setPaid] = useState(false);
  const lostFound = kind === "lost" || kind === "found";
  const shop = kind === "food" || kind === "supplies";
  const allowPhotos = kind !== "job";
  const typeLabels = {
    lost: t.lost,
    found: t.found,
    boarding: a.boarding,
    job: a.job,
    event: s.event,
    food: s.food,
    supplies: s.supplies,
  };
  return (
    <form className="editor" onSubmit={onSubmit}>
      <h3 className="font-bold">
        {current ? s.edit : lostFound ? t.feed : typeLabels[kind]}
      </h3>
      {lostFound && (
        <label>
          {t.filter}
          <select className={input} name="kind" defaultValue={kind}>
            <option value="lost">{t.lost}</option>
            <option value="found">{t.found}</option>
          </select>
        </label>
      )}
      {!campusId && !current && (
        <label>
          {t.campus}
          <select className={input} name="campus_id" required>
            <option value="">—</option>
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {shop ? s.shop : t.title}
        <input
          className={input}
          name="title"
          minLength={3}
          maxLength={120}
          defaultValue={current?.title}
          required
        />
      </label>
      <label>
        {kind === "food"
          ? s.foodType
          : kind === "supplies"
            ? s.suppliesType
            : t.category}
        <input
          className={input}
          name="category"
          maxLength={60}
          defaultValue={current?.category}
          required
        />
      </label>
      <label>
        {t.location}
        <input
          className={input}
          name="location"
          maxLength={200}
          defaultValue={current?.location}
          required
        />
      </label>
      <label>
        {t.description}
        <textarea
          className={input}
          name="description"
          minLength={5}
          maxLength={4000}
          defaultValue={current?.description}
          required
        />
      </label>
      {(lostFound || kind === "event") && (
        <label>
          {s.audience}
          <select className={input} name="audience">
            <option value="all">{s.all}</option>
            <option value={lostFound ? "institution" : "campus"}>
              {lostFound ? s.institution : s.campus}
            </option>
          </select>
        </label>
      )}
      {lostFound && (
        <label>
          {t.date}
          <input className={input} name="item_date" type="date" required />
        </label>
      )}
      {(kind === "boarding" || kind === "job") && (
        <>
          <label>
            {s.phone}
            <input
              className={input}
              name="contact_phone"
              type="tel"
              maxLength={22}
              defaultValue={current?.contact_phone ?? undefined}
              aria-describedby="listing-phone-hint"
              required
            />
          </label>
          <p
            id="listing-phone-hint"
            className="text-sm text-slate-600 dark:text-slate-300"
          >
            {s.phoneHint}
          </p>
          <label>
            {kind === "boarding" ? s.guests : s.openings}
            <input
              className={input}
              name="capacity"
              type="number"
              min={1}
              max={50000}
              defaultValue={current?.capacity ?? undefined}
              required
            />
          </label>
        </>
      )}
      {kind === "boarding" && (
        <>
          <label>
            {a.rent}
            <input
              className={input}
              name="monthly_rent"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={current?.monthly_rent ?? undefined}
              required
            />
          </label>
          <label>
            {s.keyMoney}
            <select
              className={input}
              name="takes_key_money"
              value={keyMoney ? "yes" : "no"}
              onChange={(event) => setKeyMoney(event.target.value === "yes")}
            >
              <option value="no">{s.no}</option>
              <option value="yes">{s.yes}</option>
            </select>
          </label>
          {keyMoney && (
            <label>
              {a.deposit}
              <input
                className={input}
                name="deposit"
                type="number"
                min="0"
                step="0.01"
                defaultValue={current?.deposit ?? undefined}
                required
              />
            </label>
          )}
          {(["latitude", "longitude"] as const).map((field) => (
            <label key={field}>
              {a[field]}
              <input
                className={input}
                name={field}
                type="number"
                step="any"
                min={field === "latitude" ? -90 : -180}
                max={field === "latitude" ? 90 : 180}
                defaultValue={current?.[field] ?? undefined}
                required
              />
            </label>
          ))}
          <label>
            {a.facilities}
            <input
              className={input}
              name="facilities"
              defaultValue={current?.facilities?.join(", ")}
            />
          </label>
          <label>
            {a.preferences}
            <input
              className={input}
              name="preferences"
              maxLength={500}
              defaultValue={current?.preferences ?? undefined}
            />
          </label>
          <label>
            <input
              type="checkbox"
              name="available"
              defaultChecked={current?.available ?? true}
            />{" "}
            {a.available}
          </label>
        </>
      )}
      {kind === "job" && (
        <>
          <label>
            {a.salary}
            <input className={input} name="salary" maxLength={120} required />
          </label>
          <label>
            {a.hours}
            <input
              className={input}
              name="working_hours"
              maxLength={120}
              required
            />
          </label>
          <label>
            {a.mode}
            <select className={input} name="work_mode">
              {(["remote", "onsite", "hybrid"] as const).map((mode) => (
                <option key={mode} value={mode}>
                  {a[mode]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {a.expires}
            <input
              className={input}
              name="expires_at"
              type="datetime-local"
              required
            />
          </label>
        </>
      )}
      {kind === "event" && (
        <>
          <label>
            {s.venue}
            <input className={input} name="venue" maxLength={200} required />
          </label>
          <label>
            {s.eventDate}
            <input className={input} name="event_date" type="date" required />
          </label>
          <label>
            {s.payFilter}
            <select
              className={input}
              name="payment"
              value={paid ? "paid" : "free"}
              onChange={(event) => setPaid(event.target.value === "paid")}
            >
              <option value="free">{s.free}</option>
              <option value="paid">{s.paid}</option>
            </select>
          </label>
        </>
      )}
      {(shop || (kind === "event" && paid)) && (
        <label>
          {s.price}
          <input
            className={input}
            name="price_lkr"
            type="number"
            min={shop ? "0" : "0.01"}
            step="0.01"
            required
          />
        </label>
      )}
      {shop && (
        <label>
          {s.hours}
          <input
            className={input}
            placeholder={words[locale].hours}
            name="open_hours"
            maxLength={120}
            required
          />
        </label>
      )}
      {allowPhotos && (current?.listing_images?.length ?? 0) < 6 && (
        <label>
          {kind === "event" ? s.banner : s.images}
          <input
            type="file"
            className={input}
            name="photos"
            onChange={(e) => {
              const selected = Array.from(e.currentTarget.files ?? []);
              const invalid =
                selected.length + (current?.listing_images?.length ?? 0) > 6 ||
                selected.some(
                  (f) =>
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      f.type,
                    ) || f.size > 5 * 1024 * 1024,
                );
              e.currentTarget.setCustomValidity(invalid ? s.imageHelp : "");
              setFiles(invalid ? [] : selected);
              if (invalid) e.currentTarget.reportValidity();
            }}
            accept="image/jpeg,image/png,image/webp"
            multiple={lostFound || kind === "boarding"}
            required={kind === "event" || shop}
          />
          <span className="block text-sm">{s.imageHelp}</span>
        </label>
      )}
      {previews.length > 0 && (
        <div className="previews">
          {previews.map((url, i) => (
            <img key={url} alt={files[i]?.name ?? ""} src={url} />
          ))}
        </div>
      )}
      <button
        className="rounded-lg bg-indigo-700 p-3 font-semibold text-white"
        disabled={busy}
      >
        {current ? s.saveChanges : s.publish}
      </button>
    </form>
  );
}
