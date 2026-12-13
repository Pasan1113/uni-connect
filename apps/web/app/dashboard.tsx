import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  authFeedback,
  community,
  sections,
  advertisements,
  translations,
  type Locale,
} from "@uc/config";
import type { ListingKind } from "@uc/types";
import { Icon, copy, Modal } from "./ui";
import { canCreate, type Listing } from "./listing-editor";
import { ListingPhotos } from "./listing-photos";
import type { connectAccount } from "@uc/api";
import type { Destination } from "./workspace-navigation";
import {
  words,
  campusDistance,
  isCurrent,
  radius,
  sriLankaTime,
  type CampusPoint,
} from "./discovery";
type Client = NonNullable<ReturnType<typeof connectAccount>>;
const groups = [
  "lost-found",
  "boarding",
  "job",
  "event",
  "food",
  "supplies",
] as const;
type Group = (typeof groups)[number];
function group(p: Listing): Group {
  return p.kind === "lost" || p.kind === "found" ? "lost-found" : p.kind;
}
function Events({
  events,
  locale,
  client,
  open,
  go,
}: {
  events: Listing[];
  locale: Locale;
  client: Client;
  open: (id: string) => void;
  go: () => void;
}) {
  const w = words[locale],
    s = sections[locale];
  const rail = useRef<HTMLDivElement>(null);
  const [paused, pause] = useState(false),
    [hover, setHover] = useState(false);
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setReduce(mq.matches);
    changed();
    mq.addEventListener("change", changed);
    return () => mq.removeEventListener("change", changed);
  }, []);
  function move(direction: number) {
    const node = rail.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const step = node.children[0].getBoundingClientRect().width + 16;
    const target =
      direction === 1 && node.scrollLeft >= max - 2
        ? 0
        : direction === -1 && node.scrollLeft <= 2
          ? max
          : node.scrollLeft + direction * step;
    node.scrollTo({ left: target, behavior: reduce ? "instant" : "smooth" });
  }
  useEffect(() => {
    if (paused || hover || reduce || events.length < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) move(1);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, hover, reduce, events.length]);
  return (
    <section
      className="events-strip"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="section-head">
        <h3>{w.upcoming}</h3>
        <button className="link" onClick={go}>
          {w.view}
          <Icon name="arrow" size={16} />
        </button>
      </div>
      <div
        className="rail"
        ref={rail}
        onFocus={() => pause(true)}
        onPointerDown={() => pause(true)}
      >
        {events.map((p) => (
          <button className="event-slide" key={p.id} onClick={() => open(p.id)}>
            <ListingPhotos
              cover
              client={client}
              photos={p.listing_images}
              title={p.title}
            />
            <span className="date-stamp">
              {new Date(p.event_date + "T00:00:00").toLocaleDateString(locale, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span className="event-cost">
              {p.price_lkr === 0
                ? s.free
                : "LKR " + Number(p.price_lkr).toLocaleString("en-LK")}
            </span>
            <strong>{p.title}</strong>
            <span>
              <Icon name="pin" size={16} />
              {p.venue || p.location}
            </span>
          </button>
        ))}
      </div>
      {events.length > 1 && (
        <div className="rail-buttons">
          <button
            className="secondary"
            aria-label={w.upcoming + " −1"}
            onClick={() => {
              pause(true);
              move(-1);
            }}
          >
            <Icon name="arrow" size={16} />
          </button>
          {!reduce && (
            <button className="secondary" onClick={() => pause(!paused)}>
              {paused ? w.play : w.stop}
            </button>
          )}
          <button
            className="secondary"
            aria-label={w.upcoming + " +1"}
            onClick={() => {
              pause(true);
              move(1);
            }}
          >
            <Icon name="arrow" size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
export function Dashboard({
  onSearch,
  posts,
  client,
  locale,
  campus,
  name,
  role,
  go,
  open,
  create,
  card,
  loading,
  error,
  now,
  hasMore,
  loadMore,
}: {
  onSearch: (value: string) => void;
  posts: Listing[];
  client: Client;
  locale: Locale;
  campus?: CampusPoint;
  name: string;
  role: string;
  go: (d: Destination) => void;
  open: (id: string) => void;
  create: (k: ListingKind) => void;
  card: (p: Listing) => ReactNode;
  loading: boolean;
  error: boolean;
  now: number;
  hasMore: boolean;
  loadMore: () => void;
}) {
  const w = words[locale],
    s = sections[locale],
    a = advertisements[locale],
    t = community[locale];
  const names = {
    "lost-found": t.feed,
    boarding: a.boarding,
    job: a.job,
    event: s.event,
    food: s.food,
    supplies: s.supplies,
  };
  const [query, search] = useState(""),
    [filter, choose] = useState<Group | "">(""),
    [scope, scopeTo] = useState<"all" | "campus" | "near">("all"),
    [take, show] = useState(6),
    [picking, pick] = useState(false);
  useEffect(() => {
    onSearch(query);
  }, [query, onSearch]);
  const { today, minutes } = sriLankaTime(now);
  const active = posts
    .filter((p) => isCurrent(p, now, today))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const q = query.trim().toLocaleLowerCase();
  const filtered = !!(q || filter || scope !== "all");
  const near = (p: Listing) =>
    p.kind === "boarding" && (campusDistance(campus, p) ?? Infinity) <= radius;
  const here = (p: Listing) => !campus || p.campus_id === campus.id;
  const results = active.filter(
    (p) =>
      (!filter || group(p) === filter) &&
      (scope === "all" || (scope === "campus" ? here(p) : near(p))) &&
      [
        p.title,
        p.category,
        p.description,
        p.location,
        p.venue,
        names[group(p)],
        p.kind === "lost" ? t.lost : p.kind === "found" ? t.found : "",
      ].some((v) => v?.toLocaleLowerCase().includes(q)),
  );
  const events = active
    .filter((p) => p.kind === "event" && p.event_date)
    .sort((x, y) => x.event_date!.localeCompare(y.event_date!))
    .slice(0, 8);
  const allowed = groups.filter((g) =>
    canCreate(role, g === "lost-found" ? "lost" : g),
  );
  function quick(ids: readonly Group[], compose = false) {
    return (
      <div className="quick">
        {ids.map((g) => (
          <button
            key={g}
            data-group={g}
            onClick={() => {
              if (compose) {
                pick(false);
                create(g === "lost-found" ? "lost" : g);
              } else go(g);
            }}
          >
            <span>
              <Icon name={g} size={24} />
            </span>
            {names[g]}
          </button>
        ))}
      </div>
    );
  }
  function clear() {
    search("");
    choose("");
    scopeTo("all");
    show(6);
  }
  function section(g: Group, title: string, items: Listing[]) {
    if (!items.length) return null;
    return (
      <section className="recommend" key={g}>
        <div className="section-head">
          <h3>{title}</h3>
          <button className="link" onClick={() => go(g)}>
            {w.view}
            <Icon name="arrow" size={16} />
          </button>
        </div>
        <div className="cards" role="list">
          {items.slice(0, 3).map(card)}
        </div>
      </section>
    );
  }
  return (
    <div className="discover">
      <div className="hero dash-hero">
        <div>
          <small>
            <Icon name="logo" size={19} />
            {campus?.label || translations[locale].network}
          </small>
          <h2>
            {minutes < 720 ? w.morning : minutes < 1020 ? w.day : w.night},{" "}
            {name.split(/\s+/)[0]}!
          </h2>
          <div className="dash-search">
            <label className="query">
              <Icon name="lost-found" />
              <input
                type="search"
                list="matches"
                placeholder={w.search}
                aria-label={w.search}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  show(6);
                }}
              />
            </label>
            <datalist id="matches">
              {q &&
                Array.from(new Set(results.map((p) => p.title)))
                  .slice(0, 6)
                  .map((title) => <option key={title} value={title} />)}
            </datalist>
            {!!allowed.length && (
              <button className="create" onClick={() => pick(true)}>
                <Icon name="plus" />
                {s.create}
              </button>
            )}
          </div>
        </div>
      </div>
      {picking && (
        <Modal
          title={w.choice}
          locale={locale}
          busy={false}
          onClose={() => pick(false)}
        >
          {quick(allowed, true)}
        </Modal>
      )}
      {quick(groups)}
      {!filtered && events.length > 0 && (
        <Events
          events={events}
          locale={locale}
          client={client}
          open={open}
          go={() => go("event")}
        />
      )}
      <section className="latest">
        <div className="section-head">
          <h3>{q ? w.results : w.latest}</h3>
          {filtered && (
            <button className="link" onClick={clear}>
              {copy[locale].clear}
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
        <div className="chips">
          <button
            aria-pressed={!filter && scope === "all"}
            onClick={() => {
              choose("");
              scopeTo("all");
              show(6);
            }}
          >
            {t.all}
          </button>
          {campus && (
            <>
              <button
                aria-pressed={scope === "campus"}
                onClick={() => {
                  scopeTo(scope === "campus" ? "all" : "campus");
                  show(6);
                }}
              >
                {a.myCampus}
              </button>
              <button
                aria-pressed={scope === "near"}
                onClick={() => {
                  scopeTo(scope === "near" ? "all" : "near");
                  choose("");
                  show(6);
                }}
              >
                <Icon name="pin" size={15} />
                {w.near} · {radius} km
              </button>
            </>
          )}
          {groups.map((g) => (
            <button
              key={g}
              aria-pressed={filter === g}
              onClick={() => {
                choose(filter === g ? "" : g);
                if (scope === "near") scopeTo("all");
                show(6);
              }}
            >
              {names[g]}
            </button>
          ))}
        </div>
        {scope === "near" && <p>{w.roomFilter}</p>}
        <div className="cards" role="list" aria-busy={loading}>
          {results.slice(0, take).map(card)}
          {loading &&
            [0, 1, 2].map((n) => (
              <div
                key={n}
                className="skeleton"
                aria-label={authFeedback[locale].loading}
              />
            ))}
        </div>
        {!results.length && !loading && !error && (
          <div className="empty">
            <Icon name="lost-found" size={38} />
            {filtered ? copy[locale].empty : t.empty}
            {filtered && (
              <button className="secondary" onClick={clear}>
                {copy[locale].clear}
              </button>
            )}
          </div>
        )}
        {(results.length > take || hasMore) && (
          <button
            disabled={loading}
            className="secondary more"
            onClick={() => {
              if (results.length <= take) loadMore();
              show(take + 6);
            }}
          >
            {w.more}
          </button>
        )}
      </section>
      {!filtered && (
        <>
          {section(
            "boarding",
            campus ? w.rooms : a.boarding,
            active
              .filter((p) => (campus ? near(p) : p.kind === "boarding"))
              .sort(
                (a, b) =>
                  (campusDistance(campus, a) ?? 0) -
                  (campusDistance(campus, b) ?? 0),
              ),
          )}
          {section(
            "job",
            w.jobs,
            active.filter((p) => p.kind === "job"),
          )}
          {section(
            "food",
            campus ? w.food : s.food,
            active.filter((p) => p.kind === "food" && here(p)),
          )}
          {section(
            "supplies",
            w.shops,
            active.filter((p) => p.kind === "supplies" && here(p)),
          )}
          {section(
            "lost-found",
            t.feed,
            active.filter((p) => group(p) === "lost-found"),
          )}
        </>
      )}
    </div>
  );
}
