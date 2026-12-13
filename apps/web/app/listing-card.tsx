import { advertisements, community, sections, type Locale } from "@uc/config";
import type { connectAccount } from "@uc/api";
import type { Listing } from "./listing-editor";
import { ListingPhotos } from "./listing-photos";
import { words, isOpen } from "./discovery";
import { copy, Icon } from "./ui";

export function ListingCard({
  post: p,
  distance,
  minutes,
  title,
  client,
  locale,
  owner,
  saved,
  busy,
  open,
  save,
  edit,
  resolve,
}: {
  post: Listing;
  distance: number | null;
  minutes: number;
  title: string;
  client: NonNullable<ReturnType<typeof connectAccount>>;
  locale: Locale;
  owner: boolean;
  saved: boolean;
  busy: boolean;
  open: () => void;
  save: () => void;
  edit: () => void;
  resolve: () => void;
}) {
  const ad = advertisements[locale],
    text = community[locale],
    labels = sections[locale],
    t = copy[locale];
  const w = words[locale],
    openNow = isOpen(p.open_hours, minutes);
  const item = p.kind === "lost" || p.kind === "found";
  const date = p.item_date || p.event_date;
  const price = p.monthly_rent ?? p.price_lkr;
  const amount =
    price == null
      ? null
      : price === 0 && p.kind === "event"
        ? labels.free
        : "LKR " + Number(price).toLocaleString("en-LK");
  const canAct = owner && ["published", "pending"].includes(p.status);
  const state =
    p.status === "resolved"
      ? ad.resolved
      : p.status === "pending"
        ? text.pending
        : p.status !== "published"
          ? p.status
          : p.available === false
            ? t.unavailable
            : null;
  return (
    <article role="listitem" className="post" data-kind={p.kind}>
      <div className="cover">
        <button onClick={open} aria-label={p.title} className="picture">
          <Icon
            name={
              p.kind === "lost" || p.kind === "found" ? "lost-found" : p.kind
            }
            size={60}
          />
          <ListingPhotos
            cover
            client={client}
            photos={p.listing_images}
            title={p.title}
          />
        </button>
        <span className="badge">{state || title}</span>
        {(p.status === "published" || saved) && (
          <button
            className="bookmark round"
            aria-label={saved ? ad.unsave : ad.save}
            title={saved ? ad.unsave : ad.save}
            aria-pressed={saved}
            disabled={busy}
            onClick={save}
          >
            <Icon name="saved" />
          </button>
        )}
        {(p.listing_images?.length ?? 0) > 1 && (
          <span className="count">1 / {p.listing_images?.length}</span>
        )}
      </div>
      <div className="summary">
        <small>{p.category}</small>
        <h3>
          <button onClick={open}>{p.title}</button>
        </h3>
        <p>
          <Icon name="pin" size={16} />
          {p.location}
        </p>
        {date && (
          <p>
            <Icon name="event" size={16} />
            {new Date(date + "T00:00:00").toLocaleDateString(locale, {
              dateStyle: "medium",
            })}
          </p>
        )}
        {distance !== null && (
          <p>
            {distance.toFixed(1)} km · {w.distance}
          </p>
        )}
        {p.kind === "boarding" && p.capacity != null && (
          <p>
            {labels.guests} · {p.capacity}
          </p>
        )}
        {p.kind === "job" && p.expires_at && (
          <p>
            {w.until} ·{" "}
            {new Date(p.expires_at).toLocaleDateString(locale, {
              timeZone: "Asia/Colombo",
            })}
          </p>
        )}
        {p.open_hours && (
          <p>
            {openNow !== null && (
              <b className={openNow ? "shop-open" : "shop-closed"}>
                {openNow ? w.open : w.closed} ·{" "}
              </b>
            )}
            {p.open_hours}
          </p>
        )}
        {p.work_mode && (
          <p>
            {ad[p.work_mode]} · {p.working_hours}
          </p>
        )}
        {(amount || p.salary) && <strong>{amount || p.salary}</strong>}
      </div>
      <footer>
        <button className="link" onClick={open}>
          {t.details}
          <Icon name="arrow" size={16} />
        </button>
        {canAct && item && (
          <button className="resolve" disabled={busy} onClick={resolve}>
            <Icon name="check" size={17} />
            {text.resolve}
          </button>
        )}
        {canAct && p.kind === "boarding" && (
          <button className="secondary" disabled={busy} onClick={edit}>
            <Icon name="edit" size={16} />
            {labels.edit}
          </button>
        )}
      </footer>
    </article>
  );
}
