import { Icon, copy } from "./ui";
import { useRef } from "react";
import {
  advertisements,
  brand,
  community,
  navigationCopy,
  sections,
  type Locale,
} from "@uc/config";

export type Destination =
  | "mine"
  | "explore"
  | "saved"
  | "settings"
  | "moderation"
  | "lost-found"
  | "boarding"
  | "job"
  | "event"
  | "food"
  | "supplies";

export function WorkspaceNavigation({
  locale,
  destination,
  admin,
  collapsed,
  onCollapse,
  onChange,
}: {
  locale: Locale;
  destination: Destination;
  admin: boolean;
  collapsed: boolean;
  onCollapse: () => void;
  onChange: (destination: Destination) => void;
}) {
  const t = navigationCopy[locale];
  const ad = advertisements[locale];
  const s = sections[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const entries: [Destination, string][] = [
    ["explore", s.home],
    ["lost-found", community[locale].feed],
    ["boarding", ad.boarding],
    ["job", ad.job],
    ["event", s.event],
    ["food", s.food],
    ["supplies", s.supplies],
    ["mine", copy[locale].mine],
    ["saved", t.saved],
    ["settings", t.settings],
  ];
  if (admin) entries.push(["moderation", t.moderation]);

  function links(compact = false) {
    return (
      <nav aria-label={t.menu} className="grid gap-1">
        {entries.map(([id, title]) => (
          <button
            data-nav={id}
            key={id}
            type="button"
            title={compact ? title : undefined}
            aria-label={title}
            aria-current={destination === id ? "page" : undefined}
            onClick={() => {
              window.scrollTo(0, 0);
              onChange(id);
              dialog.current?.close();
            }}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start ${compact ? "justify-center" : ""} ${
              destination === id
                ? "bg-indigo-100 font-semibold text-indigo-900 dark:bg-indigo-900 dark:text-indigo-50"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Icon name={id} />
            {!compact && <span>{title}</span>}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <>
      <aside className="hidden border-e border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 max-h-dvh overflow-y-auto p-2">
          <button
            type="button"
            aria-label={collapsed ? s.expand : s.collapse}
            title={collapsed ? s.expand : s.collapse}
            aria-expanded={!collapsed}
            className="mb-2 w-full rounded-lg border border-slate-300 px-2 py-2 text-center dark:border-slate-700"
            onClick={onCollapse}
          >
            <Icon name="panel" />
            {!collapsed && t.menu}
          </button>
          {links(collapsed)}
        </div>
      </aside>
      <div className="mobile-nav lg:hidden">
        {(["explore", "saved", "mine"] as const).map((key) => (
          <button
            key={key}
            aria-current={key === destination ? "page" : undefined}
            onClick={() => onChange(key)}
          >
            <Icon name={key} />
            {entries.find((e) => e[0] === key)?.[1]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="rounded-xl border border-slate-400 px-4 py-2 font-semibold"
        >
          <Icon name="menu" />
          {t.menu}
        </button>
        <dialog
          ref={dialog}
          aria-label={t.menu}
          className="fixed inset-y-0 start-0 m-0 max-h-dvh h-dvh w-72 max-w-[88vw] overflow-y-auto border-e border-slate-200 bg-white p-4 text-slate-900 backdrop:bg-slate-950/60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <div className="mb-6 flex items-center justify-between gap-2">
            <p className="font-bold">{brand.name}</p>
            <button
              type="button"
              aria-label={t.close}
              className="min-h-11 min-w-11 rounded-lg border"
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
          {links()}
        </dialog>
      </div>
    </>
  );
}
