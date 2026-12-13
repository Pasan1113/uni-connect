"use client";

import { useEffect, useState } from "react";
import {
  brand,
  languages,
  resolveLocale,
  translations,
  type Locale,
} from "@uc/config";
import { Icon } from "./ui";
import { Community } from "./community";
import { readTheme, type Theme } from "./settings-copy";

export default function Home() {
  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<Theme>("system");
  const [headerActions, setHeaderActions] = useState<HTMLDivElement | null>(
    null,
  );

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("uc.locale");
      setTheme(readTheme(localStorage.getItem("uc.theme")));
    } catch {
      /* Browser storage may be disabled. */
    }
    const initial = resolveLocale(saved ?? navigator.language);
    setLocale(initial);
    document.documentElement.lang = initial;
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function changeLocale(value: string) {
    const next = resolveLocale(value);
    setLocale(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("uc.locale", next);
    } catch {
      /* Keep preference for this visit. */
    }
  }

  function changeTheme(next: Theme) {
    setTheme(next);
    try {
      localStorage.setItem("uc.theme", next);
    } catch {
      /* Keep preference for this visit. */
    }
  }

  const text = translations[locale];
  return (
    <div className="site flex min-h-dvh w-full flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="bar flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold tracking-tight text-indigo-900 dark:text-indigo-100">
          <span>
            <Icon name="logo" size={26} />
          </span>
          {brand.name}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm">
            <span className="sr-only">{text.language}</span>
            <select
              className="min-h-11 rounded-lg border border-slate-400 px-3 dark:bg-slate-900"
              value={locale}
              onChange={(event) => changeLocale(event.target.value)}
            >
              {Object.entries(languages).map(([code, name]) => (
                <option key={code} value={code} lang={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div ref={setHeaderActions} />
        </div>
      </header>
      <main className="flex w-full flex-1 flex-col">
        <Community
          locale={locale}
          theme={theme}
          onThemeChange={changeTheme}
          headerActions={headerActions}
        />
      </main>
    </div>
  );
}
