"use client";

import { translations } from "@uc/config";
import { copy, Icon, Modal } from "./ui";
import { Dashboard } from "./dashboard";
import { type CampusPoint, campusDistance, sriLankaTime } from "./discovery";
import { ListingCard } from "./listing-card";
import { createPortal } from "react-dom";
import { settingsCopy, themes, type Theme } from "./settings-copy";
import { useEffect, useState, type FormEvent } from "react";
import { connectAccount } from "@uc/api";
import {
  advertisements,
  navigationCopy,
  authFeedback,
  authFeedbackKey,
  community,
  sections,
  type Locale,
} from "@uc/config";
import { WorkspaceNavigation, type Destination } from "./workspace-navigation";
import { Moderation } from "./moderation";
import {
  canCreate,
  ListingEditor,
  listingColumns,
  parseListing,
  type Listing,
} from "./listing-editor";
import { ListingPhotos, preparePhotos, uploadPhotos } from "./listing-photos";
import { registrationRole } from "@uc/validation";
import { registrationRoles, type ListingKind } from "@uc/types";

const client = connectAccount(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
type Profile = { campus_id: string | null; role: string; display_name: string };
const listingGroups = [
  ["lost", "found"],
  ["boarding"],
  ["job"],
  ["event"],
  ["food"],
  ["supplies"],
] as const;

export function Community({
  locale,
  theme,
  onThemeChange,
  headerActions,
}: {
  locale: Locale;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  headerActions: HTMLDivElement | null;
}) {
  const t = copy[locale];
  const [selected, select] = useState<string | null>(null);
  const [confirm, ask] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [sort, setSort] = useState("new");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);
  const [reload, refresh] = useState(0);
  const [profileLoading, setProfileLoading] = useState(true);
  const [homeSearch, setHomeSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [extraMatches, setExtraMatches] = useState<Listing[]>([]);
  const [searchMore, setSearchMore] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [homeVersion, setHomeVersion] = useState(0);
  const [homeKind, setHomeKind] = useState<ListingKind | null>(null);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [limit, setLimit] = useState(50);
  function resetFilters() {
    setHomeSearch("");
    setKind("");
    setOnlyCampus(false);
    setPayment("");
    setAudience("");
    setStatus("");
    setSearch("");
    setSort("new");
  }
  function close() {
    select(null);
    ask(false);
    setEditing(null);
    setFormOpen(false);
    setMessage(null);
  }
  const text = { ...community[locale], ...authFeedback[locale] };
  const ad = advertisements[locale];
  const labels = sections[locale];
  const settings = settingsCopy[locale];
  const [nameSaved, setNameSaved] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [payment, setPayment] = useState("");
  const [audience, setAudience] = useState("");
  const [notice, setNotice] = useState<"posted" | "imageError" | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [destination, setDestination] = useState<Destination>("explore");
  const [onlyCampus, setOnlyCampus] = useState(false);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [campuses, setCampuses] = useState<CampusPoint[]>([]);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [posts, setPosts] = useState<Listing[]>([]);
  const [mode, setMode] = useState<"login" | "signup" | "reset" | "update">(
    "login",
  );
  const [message, setMessage] = useState<
    ReturnType<typeof authFeedbackKey> | "sent" | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      setUser(session?.user.id ?? null);
      if (event === "PASSWORD_RECOVERY") setMode("update");
      if (event === "SIGNED_OUT") setMode("login");
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!client) return;
    const db = client;
    let active = true;
    setProfile(null);
    setProfileLoading(true);
    setLoading(true);
    select(null);
    ask(false);
    setResolved(false);
    resetFilters();
    setPosts([]);
    setSavedIds([]);
    setReportedIds([]);
    setDestination("explore");
    setEditing(null);
    setFormOpen(false);
    setNotice(null);
    if (user) {
      void db
        .from("saved_posts")
        .select("listing_id")
        .eq("user_id", user)
        .then(({ data, error }) => {
          if (active && data) setSavedIds(data.map((row) => row.listing_id));
          if (active && error) setMessage("error");
        });
      void db
        .from("reports")
        .select("listing_id")
        .eq("reporter_id", user)
        .then(({ data, error }) => {
          if (active && data) setReportedIds(data.map((row) => row.listing_id));
          if (active && error) setMessage("error");
        });
      void db
        .from("profiles")
        .select("campus_id,role,display_name")
        .eq("id", user)
        .maybeSingle()
        .then(({ data, error }) => {
          if (active) {
            if (error) setMessage("error");
            else {
              setProfile(data);
              setProfileLoading(false);
            }
          }
        });
      void db
        .from("campuses")
        .select("id,name,latitude,longitude,institutions(name)")
        .order("name")
        .returns<
          {
            id: string;
            name: string;
            latitude: number;
            longitude: number;
            institutions: { name: string } | null;
          }[]
        >()
        .then(({ data, error }) => {
          if (active && data)
            setCampuses(
              data.map((row) => ({
                id: row.id,
                latitude: row.latitude,
                longitude: row.longitude,
                label: [row.institutions?.name, row.name]
                  .filter(Boolean)
                  .join(" · "),
              })),
            );
          if (active && error) setMessage("error");
        });
    }
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!client || !user || !profile) return;
    const db = client;
    let active = true;
    setLoading(true);
    setFetchError(false);
    void Promise.all(
      listingGroups.map((group) =>
        db
          .from("listings")
          .select(listingColumns)
          .in("kind", group)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(limit)
          .returns<Listing[]>(),
      ),
    )
      .then((results) => {
        if (!active) return;
        setFetchError(results.some((result) => result.error));
        setPosts(results.flatMap((result) => result.data ?? []));
      })
      .catch(() => {
        if (active) setFetchError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, profile, reload, limit]);

  const hasMore = listingGroups.some(
    (group) =>
      posts.filter((p) => group.some((k) => k === p.kind)).length >= limit,
  );
  // Keep PostgREST operators out of user input. The dashboard also checks the exact phrase locally.
  const term = homeSearch
    .trim()
    .slice(0, 80)
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, "*")
    .replace(/^\*|\*$/g, "");
  useEffect(() => {
    setSearchFailed(false);
    setExtraMatches([]);
    setSearchMore(false);
    if (
      !client ||
      !user ||
      !profile ||
      destination !== "explore" ||
      !term ||
      !hasMore
    ) {
      setSearching(false);
      return;
    }
    const db = client;
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const fields = [
          "title",
          "category",
          "description",
          "location",
          "venue",
        ];
        const { data, error } = await db
          .from("listings")
          .select(listingColumns)
          .eq("status", "published")
          .or(fields.map((field) => field + ".ilike.*" + term + "*").join(","))
          .order("created_at", { ascending: false })
          .order("id")
          .limit(limit)
          .abortSignal(controller.signal)
          .returns<Listing[]>();
        if (controller.signal.aborted) return;
        if (error) throw error;
        setExtraMatches(data);
        setSearchMore(data.length >= limit);
      } catch {
        if (!controller.signal.aborted) setSearchFailed(true);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, profile, destination, term, hasMore, limit, reload]);
  const combined =
    destination === "explore" && term && extraMatches.length
      ? Array.from(
          new Map([...extraMatches, ...posts].map((p) => [p.id, p])).values(),
        )
      : posts;
  function updateListing(change: (items: Listing[]) => Listing[]) {
    setPosts(change);
    setExtraMatches(change);
  }

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await operation();
    } catch (error) {
      setMessage(authFeedbackKey(error));
    } finally {
      setBusy(false);
    }
  }

  function submit(handler: (form: FormData) => Promise<void>) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => handler(form));
    };
  }

  if (!client)
    return (
      <p className="m-4 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        {text.config}
      </p>
    );
  const db = client;
  const query = search.trim().toLocaleLowerCase();
  const typeLabels = {
    lost: text.lost,
    found: text.found,
    boarding: ad.boarding,
    job: ad.job,
    event: labels.event,
    food: labels.food,
    supplies: labels.supplies,
  };
  const listingSection =
    destination !== "settings" && destination !== "moderation";
  const creationKind: ListingKind | null =
    destination === "explore"
      ? homeKind
      : destination === "lost-found"
        ? "lost"
        : destination === "boarding" ||
            destination === "job" ||
            destination === "event" ||
            destination === "food" ||
            destination === "supplies"
          ? destination
          : null;
  const destinationMatches = (post: Listing) => {
    if (destination === "mine") return post.owner_id === user;
    if (destination === "lost-found") {
      return post.kind === "lost" || post.kind === "found";
    }
    if (destination === "saved") return savedIds.includes(post.id);
    return post.kind === destination;
  };
  const visible = posts.filter(
    (post) =>
      destinationMatches(post) &&
      (!kind || post.kind === kind) &&
      (!status || post.status === status) &&
      (!onlyCampus || post.campus_id === profile?.campus_id) &&
      (!audience || post.audience === audience) &&
      (!payment ||
        (post.price_lkr !== null &&
          (payment === "free" ? post.price_lkr === 0 : post.price_lkr > 0))) &&
      [
        post.title,
        post.description,
        post.category,
        post.location,
        post.venue ?? "",
      ].some((value) => value.toLocaleLowerCase().includes(query)),
  );
  const cost = (p: Listing) => Number(p.monthly_rent ?? p.price_lkr ?? 0);
  visible.sort((a, b) =>
    sort === "low"
      ? cost(a) - cost(b)
      : sort === "high"
        ? cost(b) - cost(a)
        : (sort === "old" ? 1 : -1) * a.created_at.localeCompare(b.created_at),
  );
  const filtered = !!(
    query ||
    onlyCampus ||
    kind ||
    payment ||
    audience ||
    status
  );
  const post = combined.find((p) => p.id === selected);
  const heading =
    destination === "mine"
      ? t.mine
      : destination === "saved"
        ? ad.saved
        : creationKind && creationKind !== "lost"
          ? typeLabels[creationKind]
          : text.feed;
  function save(post: Listing) {
    if (!user) return;
    void run(async () => {
      const wasSaved = savedIds.includes(post.id);
      const { error } = wasSaved
        ? await db
            .from("saved_posts")
            .delete()
            .eq("user_id", user)
            .eq("listing_id", post.id)
        : await db
            .from("saved_posts")
            .insert({ user_id: user, listing_id: post.id });
      if (error) throw error;
      setSavedIds((ids) =>
        wasSaved ? ids.filter((id) => id !== post.id) : [...ids, post.id],
      );
    });
  }
  const isAuthForm = !user || mode === "update";

  function navigate(value: Destination) {
    close();
    setDestination(value);
    resetFilters();
    setResolved(false);
    setNotice(null);
    setNameSaved(false);
    window.scrollTo(0, 0);
  }
  const campus = campuses.find((c) => c.id === profile?.campus_id);
  const { minutes } = sriLankaTime(now);
  const card = (item: Listing) => (
    <ListingCard
      key={item.id}
      post={item}
      distance={campusDistance(campus, item)}
      minutes={minutes}
      title={typeLabels[item.kind]}
      client={db}
      locale={locale}
      owner={item.owner_id === user}
      busy={busy}
      saved={savedIds.includes(item.id)}
      save={() => save(item)}
      open={() => {
        select(item.id);
        setMessage(null);
      }}
      edit={() => {
        select(item.id);
        setEditing(item.id);
        setMessage(null);
      }}
      resolve={() => {
        select(item.id);
        ask(true);
        setMessage(null);
      }}
    />
  );
  const inWorkspace = Boolean(profile && !isAuthForm);
  return (
    <div
      className={
        inWorkspace
          ? collapsed
            ? "grid w-full flex-1 content-start lg:grid-cols-[4rem_minmax(0,1fr)] lg:content-stretch"
            : "grid w-full flex-1 content-start lg:grid-cols-[15rem_minmax(0,1fr)] lg:content-stretch"
          : "gate"
      }
    >
      {ready &&
        user &&
        headerActions &&
        createPortal(
          <button
            type="button"
            disabled={busy}
            className="logout"
            aria-label={text.logout}
            title={text.logout}
            onClick={() =>
              void run(async () => {
                const { error } = await db.auth.signOut();
                if (error) throw error;
              })
            }
          >
            <Icon name="exit" />
            <span>{text.logout}</span>
          </button>,
          headerActions,
        )}
      {profile && !isAuthForm && (
        <WorkspaceNavigation
          locale={locale}
          destination={destination}
          admin={profile.role === "admin"}
          collapsed={collapsed}
          onCollapse={() => setCollapsed((value) => !value)}
          onChange={navigate}
        />
      )}
      {!inWorkspace && (
        <div className="welcome">
          <small>{translations[locale].network}</small>
          <h2>{translations[locale].tagline}</h2>
        </div>
      )}
      <section
        className={
          inWorkspace
            ? "workspace grid min-w-0 content-start gap-4 px-3 py-4 wrap-anywhere sm:px-6 lg:px-8"
            : "account grid min-w-0 gap-4 rounded-2xl border border-slate-200 bg-white p-4 wrap-anywhere sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        }
      >
        {notice && (
          <p
            role="status"
            className="rounded-lg bg-indigo-50 p-3 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-50"
          >
            {labels[notice]}
          </p>
        )}
        {!ready && <p role="status">{text.loading}</p>}
        {message && (
          <p
            role="status"
            className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100"
          >
            {text[message]}
          </p>
        )}
        {ready && isAuthForm && (
          <>
            <h2>{mode === "login" ? t.welcome : text[mode]}</h2>
            <form
              className="grid gap-3"
              onSubmit={submit(async (form) => {
                const email = String(form.get("email") ?? "");
                const password = String(form.get("password") ?? "");
                const redirect = window.location.origin;
                const response =
                  mode === "login"
                    ? await db.auth.signInWithPassword({ email, password })
                    : mode === "signup"
                      ? await db.auth.signUp({
                          email,
                          password,
                          options: { emailRedirectTo: redirect },
                        })
                      : mode === "reset"
                        ? await db.auth.resetPasswordForEmail(email, {
                            redirectTo: redirect,
                          })
                        : await db.auth.updateUser({ password });
                if (response.error) throw response.error;
                if (mode === "signup" || mode === "reset") setMessage("sent");
                if (mode === "update") setMode("login");
              })}
            >
              {mode !== "update" && (
                <label>
                  {text.email}
                  <input
                    className="block w-full rounded border p-2"
                    name="email"
                    type="email"
                    required
                  />
                </label>
              )}
              {mode !== "reset" && (
                <label>
                  {text.password}
                  <input
                    className="block w-full rounded border p-2"
                    name="password"
                    type="password"
                    minLength={mode === "login" ? 1 : 8}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                  />
                </label>
              )}
              <button
                className="rounded bg-indigo-700 p-2 text-white"
                disabled={busy}
              >
                {text[mode]}
              </button>
            </form>
            {mode !== "update" && (
              <div className="flex flex-wrap gap-3">
                {(["login", "signup", "reset"] as const)
                  .filter((item) => item !== mode)
                  .map((item) => (
                    <button
                      className="underline"
                      key={item}
                      type="button"
                      onClick={() => {
                        setMode(item);
                        setMessage(null);
                      }}
                    >
                      {text[item]}
                    </button>
                  ))}
              </div>
            )}
          </>
        )}
        {ready && user && !isAuthForm && (
          <>
            {!profile && profileLoading && (
              <p>
                {message ? (
                  <button
                    className="secondary"
                    onClick={() => window.location.reload()}
                  >
                    {t.retry}
                  </button>
                ) : (
                  text.loading
                )}
              </p>
            )}
            {!profile && !profileLoading && <h2>{t.account}</h2>}
            {!profile && !profileLoading && (
              <form
                className="grid gap-3"
                onSubmit={submit(async (form) => {
                  const role = registrationRole.parse(form.get("role"));
                  const display_name = String(form.get("name")).trim();
                  const campus_id = String(form.get("campus") || "") || null;
                  const { data, error } = await db
                    .from("profiles")
                    .insert({ id: user, role, campus_id, display_name })
                    .select("campus_id,role,display_name")
                    .single();
                  if (error) throw error;
                  setProfile(data);
                })}
              >
                <label>
                  {text.name}
                  <input
                    className="block w-full rounded border p-2"
                    name="name"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>
                <label>
                  {text.role}
                  <select
                    className="block w-full rounded border p-2 dark:bg-slate-900"
                    name="role"
                  >
                    {registrationRoles.map((role) => (
                      <option key={role} value={role}>
                        {role === "event_organizer"
                          ? labels.organizer
                          : role === "shop_owner"
                            ? labels.shopOwner
                            : text[role]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {text.campus}
                  <select
                    className="block w-full rounded border p-2 dark:bg-slate-900"
                    name="campus"
                  >
                    <option value="">—</option>
                    {campuses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="rounded bg-indigo-700 p-2 text-white"
                  disabled={busy}
                >
                  {text.profile}
                </button>
              </form>
            )}
            {destination === "moderation" && profile?.role === "admin" && (
              <Moderation
                client={db}
                locale={locale}
                onChange={(id, status) =>
                  setPosts((current) =>
                    current.map((item) =>
                      item.id === id ? { ...item, status } : item,
                    ),
                  )
                }
              />
            )}
            {profile && destination === "settings" && (
              <section className="preferences grid gap-4">
                <div className="person">
                  <span>{profile.display_name.slice(0, 1)}</span>
                  <div>
                    <h3>{profile.display_name}</h3>
                    {campuses.find((c) => c.id === profile.campus_id)?.label}
                  </div>
                </div>
                <h2 className="text-2xl font-bold">
                  {navigationCopy[locale].settings}
                </h2>
                <label className="grid gap-2 rounded-xl border border-slate-300 bg-white p-4 font-semibold dark:border-slate-700 dark:bg-slate-900">
                  {settings.theme}
                  <select
                    value={theme}
                    onChange={(event) =>
                      onThemeChange(event.target.value as Theme)
                    }
                    className="w-full rounded-lg border border-slate-400 p-2 font-normal sm:max-w-sm dark:bg-slate-900"
                  >
                    {themes.map((value) => (
                      <option key={value} value={value}>
                        {settings[value]}
                      </option>
                    ))}
                  </select>
                </label>
                <form
                  className="grid gap-3 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                  onSubmit={submit(async (form) => {
                    setNameSaved(false);
                    const name = String(form.get("display_name") ?? "").trim();
                    if (name.length < 2 || name.length > 80)
                      throw new Error("Invalid display name");
                    const { data, error } = await db
                      .from("profiles")
                      .update({ display_name: name })
                      .eq("id", user)
                      .select("display_name")
                      .single();
                    if (error) throw error;
                    setProfile((value) =>
                      value
                        ? { ...value, display_name: data.display_name }
                        : value,
                    );
                    setNameSaved(true);
                  })}
                >
                  <label className="grid gap-2 font-semibold">
                    {text.name}
                    <input
                      className="w-full rounded-lg border border-slate-400 p-2 font-normal sm:max-w-sm"
                      name="display_name"
                      required
                      minLength={2}
                      maxLength={80}
                      defaultValue={profile.display_name}
                      onChange={() => setNameSaved(false)}
                    />
                  </label>
                  <button
                    type="submit"
                    className="justify-self-start rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white"
                    disabled={busy}
                  >
                    {text.profile}
                  </button>
                  {nameSaved && (
                    <p
                      role="status"
                      className="text-emerald-800 dark:text-emerald-200"
                    >
                      {settings.saved}
                    </p>
                  )}
                </form>
              </section>
            )}
            {profile && listingSection && (
              <>
                {resolved && (
                  <p className="success" role="status">
                    <Icon name="check" />
                    {t.resolved}
                    <button
                      onClick={() => {
                        setDestination("mine");
                        resetFilters();
                        setStatus("resolved");
                        setResolved(false);
                      }}
                    >
                      {t.mine}
                    </button>
                  </p>
                )}
                {(fetchError || searchFailed) && (
                  <p role="alert">
                    {text.error}{" "}
                    <button
                      className="secondary"
                      onClick={() => refresh((v) => v + 1)}
                    >
                      {t.retry}
                    </button>
                  </p>
                )}
                {destination === "explore" ? (
                  <Dashboard
                    key={homeVersion}
                    posts={combined}
                    onSearch={setHomeSearch}
                    client={db}
                    locale={locale}
                    campus={campus}
                    name={profile.display_name}
                    role={profile.role}
                    go={navigate}
                    open={(id) => {
                      select(id);
                      setMessage(null);
                    }}
                    create={(k) => {
                      setHomeKind(k);
                      setFormOpen(true);
                      setMessage(null);
                      setNotice(null);
                      setResolved(false);
                    }}
                    card={card}
                    loading={loading || searching}
                    error={fetchError || searchFailed}
                    now={now}
                    hasMore={term ? searchMore || hasMore : hasMore}
                    loadMore={() => setLimit((v) => v + 50)}
                  />
                ) : (
                  <>
                    <div className="hero">
                      <div>
                        <small>{translations[locale].network}</small>
                        <h2>{heading}</h2>
                        {creationKind &&
                          canCreate(profile.role, creationKind) && (
                            <button
                              className="create"
                              onClick={() => {
                                setFormOpen(true);
                                setResolved(false);
                                setMessage(null);
                                setNotice(null);
                              }}
                            >
                              <Icon name="plus" />
                              {labels.create}
                            </button>
                          )}
                      </div>
                    </div>
                    <div className="tools">
                      <label className="query">
                        <Icon name="lost-found" />
                        <input
                          aria-label={text.search}
                          placeholder={text.search}
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                      </label>
                      <label className="sorting">
                        <Icon name="sort" />
                        <select
                          aria-label={
                            sort === "new"
                              ? t.newest
                              : sort === "old"
                                ? t.oldest
                                : sort === "low"
                                  ? t.low
                                  : t.high
                          }
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          <option value="new">{t.newest}</option>
                          <option value="old">{t.oldest}</option>
                          {["boarding", "event", "food", "supplies"].includes(
                            destination,
                          ) && (
                            <>
                              <option value="low">{t.low}</option>
                              <option value="high">{t.high}</option>
                            </>
                          )}
                        </select>
                      </label>
                      <div className="chips">
                        {creationKind === "lost" &&
                          [
                            ["", text.all],
                            ["lost", text.lost],
                            ["found", text.found],
                          ].map(([value, title]) => (
                            <button
                              key={value}
                              aria-pressed={kind === value}
                              onClick={() => setKind(value)}
                            >
                              {title}
                            </button>
                          ))}
                        {destination === "mine" &&
                          [
                            ["", text.all],
                            ["published", t.active],
                            ["resolved", ad.resolved],
                          ].map(([value, title]) => (
                            <button
                              key={value}
                              aria-pressed={status === value}
                              onClick={() => setStatus(value)}
                            >
                              {title}
                            </button>
                          ))}
                        {profile.campus_id && (
                          <button
                            aria-pressed={onlyCampus}
                            onClick={() => setOnlyCampus(!onlyCampus)}
                          >
                            <Icon name="logo" size={18} />
                            {ad.myCampus}
                          </button>
                        )}
                        {filtered && (
                          <button className="clear" onClick={resetFilters}>
                            <Icon name="close" size={16} />
                            {t.clear}
                          </button>
                        )}
                      </div>
                    </div>
                    {destination === "event" && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label>
                          {labels.payFilter}
                          <select
                            value={payment}
                            onChange={(event) => setPayment(event.target.value)}
                            className="block w-full rounded border p-2 dark:bg-slate-900"
                          >
                            <option value="">{text.all}</option>
                            <option value="free">{labels.free}</option>
                            <option value="paid">{labels.paid}</option>
                          </select>
                        </label>
                        <label>
                          {labels.scope}
                          <select
                            value={audience}
                            onChange={(event) =>
                              setAudience(event.target.value)
                            }
                            className="block w-full rounded border p-2 dark:bg-slate-900"
                          >
                            <option value="">{text.all}</option>
                            <option value="campus">{labels.campus}</option>
                            <option value="all">{labels.all}</option>
                          </select>
                        </label>
                      </div>
                    )}

                    {!loading && !fetchError && !visible.length && (
                      <div className="empty">
                        <Icon name={destination} size={42} />
                        <h3>{filtered ? t.empty : text.empty}</h3>
                        {filtered && (
                          <button className="secondary" onClick={resetFilters}>
                            {t.clear}
                          </button>
                        )}
                      </div>
                    )}
                    <div role="list" className="cards" aria-busy={loading}>
                      {visible.map(card)}
                      {loading &&
                        Array.from({ length: 4 }, (_, i) => (
                          <div
                            className="skeleton"
                            key={i}
                            aria-label={text.loading}
                          />
                        ))}
                    </div>
                    {hasMore && (
                      <button
                        className="secondary justify-self-center"
                        disabled={loading || busy}
                        onClick={() => setLimit(limit + 50)}
                      >
                        {t.more}
                      </button>
                    )}
                  </>
                )}
                {formOpen &&
                  creationKind &&
                  canCreate(profile.role, creationKind) && (
                    <Modal
                      title={labels.create}
                      locale={locale}
                      onClose={close}
                      busy={busy}
                    >
                      <ListingEditor
                        key={creationKind}
                        locale={locale}
                        kind={
                          creationKind === "lost" && kind === "found"
                            ? "found"
                            : creationKind
                        }
                        campuses={campuses}
                        campusId={
                          profile.role === "student" ? profile.campus_id : null
                        }
                        busy={busy}
                        onSubmit={submit(async (form) => {
                          const images = await preparePhotos(form);
                          const input = parseListing(
                            form,
                            creationKind,
                            profile.role === "student"
                              ? profile.campus_id
                              : null,
                          );
                          const result = await db
                            .from("listings")
                            .insert({ ...input, owner_id: user })
                            .select(listingColumns)
                            .single()
                            .returns<Listing>();
                          if (result.error) throw result.error;
                          const failed = await uploadPhotos(
                            db,
                            result.data.id,
                            images,
                          );
                          setPosts((items) => [result.data, ...items]);
                          tick(Date.now());
                          if (destination === "explore")
                            setHomeVersion((v) => v + 1);
                          resetFilters();
                          setFormOpen(false);
                          window.scrollTo(0, 0);
                          setNotice(failed ? "imageError" : "posted");
                          const refreshed = await db
                            .from("listings")
                            .select(listingColumns)
                            .eq("id", result.data.id)
                            .single()
                            .returns<Listing>();
                          if (refreshed.data)
                            updateListing((items) =>
                              items.map((item) =>
                                item.id === refreshed.data.id
                                  ? refreshed.data
                                  : item,
                              ),
                            );
                        })}
                      />

                      {message && (
                        <p className="problem" role="alert">
                          {text[message]}
                        </p>
                      )}
                    </Modal>
                  )}
                {post && (
                  <Modal
                    title={
                      confirm
                        ? text.resolve
                        : editing
                          ? labels.edit
                          : post.title
                    }
                    locale={locale}
                    onClose={close}
                    busy={busy}
                  >
                    {confirm ? (
                      <div className="detail">
                        <h3>{post.title}</h3>
                        <p>{t.confirm}</p>
                        <div className="actions">
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={close}
                          >
                            {labels.cancel}
                          </button>
                          <button
                            className="resolve"
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                const { data, error } = await db.rpc(
                                  "resolve_lost_found",
                                  { post_id: post.id },
                                );
                                if (error || !data)
                                  throw (
                                    error ??
                                    new Error("Post could not be resolved")
                                  );
                                updateListing((items) =>
                                  items.map((item) =>
                                    item.id === post.id
                                      ? { ...item, status: "resolved" }
                                      : item,
                                  ),
                                );

                                close();
                                setNotice(null);
                                setResolved(true);
                                window.scrollTo(0, 0);
                              })
                            }
                          >
                            <Icon name="check" />
                            {text.resolve}
                          </button>
                        </div>
                      </div>
                    ) : editing ? (
                      <>
                        {editing === post.id && (
                          <ListingEditor
                            key={post.id}
                            locale={locale}
                            kind="boarding"
                            campuses={campuses}
                            campusId={post.campus_id}
                            current={post}
                            busy={busy}
                            onSubmit={submit(async (form) => {
                              const images = await preparePhotos(form);
                              const occupied =
                                post.listing_images?.map(
                                  (image) => image.position,
                                ) ?? [];
                              if (images.length + occupied.length > 6)
                                throw new Error("Too many photos");
                              const input = parseListing(
                                form,
                                "boarding",
                                post.campus_id,
                              );
                              if (input.kind !== "boarding")
                                throw new Error("Invalid listing type");
                              const {
                                kind: _kind,
                                campus_id: _campus,
                                ...changes
                              } = input;
                              const { data, error } = await db
                                .from("listings")
                                .update(changes)
                                .eq("id", post.id)
                                .select(listingColumns)
                                .single()
                                .returns<Listing>();
                              if (error) throw error;
                              updateListing((items) =>
                                items.map((item) =>
                                  item.id === data.id ? data : item,
                                ),
                              );
                              const failed = await uploadPhotos(
                                db,
                                post.id,
                                images,
                                occupied,
                              );
                              close();
                              window.scrollTo(0, 0);
                              setNotice(failed ? "imageError" : "posted");
                              if (images.length > 0) {
                                const refreshed = await db
                                  .from("listings")
                                  .select(listingColumns)
                                  .eq("id", post.id)
                                  .single()
                                  .returns<Listing>();
                                if (refreshed.data)
                                  updateListing((items) =>
                                    items.map((item) =>
                                      item.id === post.id
                                        ? refreshed.data
                                        : item,
                                    ),
                                  );
                              }
                            })}
                          />
                        )}
                      </>
                    ) : (
                      <div className="detail">
                        <strong>
                          {typeLabels[post.kind]} ·{" "}
                          {campuses.find((c) => c.id === post.campus_id)?.label}
                        </strong>
                        <ListingPhotos
                          client={db}
                          photos={post.listing_images}
                          title={post.title}
                        />
                        <p>{post.description}</p>
                        <p>
                          {[post.category, post.location, post.item_date]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {post.kind === "boarding" && (
                          <>
                            <p>
                              {ad.rent} {post.monthly_rent} · {labels.keyMoney}{" "}
                              {post.takes_key_money === null
                                ? "—"
                                : post.takes_key_money
                                  ? `${labels.yes} · LKR ${post.deposit}`
                                  : labels.no}
                            </p>
                            {post.capacity !== null && (
                              <p>
                                {labels.guests} {post.capacity}
                              </p>
                            )}
                            <p>
                              {[post.facilities?.join(", "), post.preferences]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {post.latitude !== null &&
                              post.longitude !== null && (
                                <a
                                  className="underline"
                                  target="_blank"
                                  rel="noreferrer"
                                  href={`https://www.openstreetmap.org/?mlat=${post.latitude}&mlon=${post.longitude}#map=14/${post.latitude}/${post.longitude}`}
                                >
                                  {ad.map}
                                </a>
                              )}
                          </>
                        )}
                        {post.kind === "job" && (
                          <p>
                            {[
                              post.salary,
                              post.working_hours,
                              post.work_mode && ad[post.work_mode],
                              post.expires_at &&
                                new Date(post.expires_at).toLocaleDateString(
                                  locale,
                                ),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        {post.kind === "job" && post.capacity !== null && (
                          <p>
                            {labels.openings} {post.capacity}
                          </p>
                        )}
                        {post.kind === "event" && (
                          <p>
                            {post.venue} · {post.event_date} ·{" "}
                            {post.price_lkr === 0
                              ? labels.free
                              : `${labels.paid} · LKR ${post.price_lkr}`}
                          </p>
                        )}
                        {(post.kind === "food" || post.kind === "supplies") && (
                          <p>
                            {labels.price} {post.price_lkr} · {labels.hours}{" "}
                            {post.open_hours}
                          </p>
                        )}
                        {post.contact_phone && (
                          <p>
                            {labels.phone}{" "}
                            <a
                              className="font-semibold underline"
                              href={`tel:${post.contact_phone}`}
                            >
                              {post.contact_phone}
                            </a>
                          </p>
                        )}
                        {(post.kind === "lost" ||
                          post.kind === "found" ||
                          post.kind === "event") && (
                          <p>
                            {post.audience === "institution"
                              ? labels.institution
                              : post.audience === "campus"
                                ? labels.campus
                                : labels.all}
                          </p>
                        )}

                        <div className="actions">
                          {(post.status === "published" ||
                            savedIds.includes(post.id)) && (
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() => save(post)}
                            >
                              <Icon name="saved" />
                              {savedIds.includes(post.id) ? ad.unsave : ad.save}
                            </button>
                          )}
                          {post.owner_id === user &&
                            ["pending", "published"].includes(post.status) &&
                            (post.kind === "lost" || post.kind === "found") && (
                              <button
                                className="resolve"
                                disabled={busy}
                                onClick={() => ask(true)}
                              >
                                <Icon name="check" />
                                {text.resolve}
                              </button>
                            )}
                          {post.kind === "boarding" &&
                            post.owner_id === user &&
                            ["pending", "published"].includes(post.status) && (
                              <button
                                className="secondary"
                                disabled={busy}
                                onClick={() => setEditing(post.id)}
                              >
                                <Icon name="edit" />
                                {labels.edit}
                              </button>
                            )}
                        </div>
                        {post.status === "published" &&
                          post.owner_id !== user &&
                          (reportedIds.includes(post.id) ? (
                            <p>{ad.reported}</p>
                          ) : (
                            <details className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-700">
                              <summary className="cursor-pointer text-sm underline">
                                {ad.report}
                              </summary>
                              <form
                                className="mt-2 grid gap-2"
                                onSubmit={submit(async (form) => {
                                  const { error } = await db
                                    .from("reports")
                                    .insert({
                                      reporter_id: user,
                                      listing_id: post.id,
                                      reason: String(form.get("reason")).trim(),
                                    });
                                  if (error) throw error;
                                  setReportedIds((ids) => [...ids, post.id]);
                                })}
                              >
                                <label>
                                  {ad.reason}
                                  <input
                                    className="block w-full rounded border p-2"
                                    name="reason"
                                    required
                                    minLength={5}
                                    maxLength={1000}
                                  />
                                </label>
                                <button
                                  className="justify-self-start underline"
                                  disabled={busy}
                                >
                                  {ad.report}
                                </button>
                              </form>
                            </details>
                          ))}
                      </div>
                    )}
                    {message && (
                      <p className="problem" role="alert">
                        {text[message]}
                      </p>
                    )}
                  </Modal>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
