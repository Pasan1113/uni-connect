"use client";

import { createPortal } from "react-dom";
import { settingsCopy, themes, type Theme } from "./settings-copy";
import { useEffect, useState, type FormEvent } from "react";
import { connectAccount } from "@uc/api";
import { advertisements, navigationCopy, authFeedback, authFeedbackKey, community, sections, type Locale } from "@uc/config";
import { WorkspaceNavigation, type Destination } from "./workspace-navigation";
import { Moderation } from "./moderation";
import { canCreate, ListingEditor, listingColumns, parseListing, type Listing } from "./listing-editor";
import { ListingPhotos, preparePhotos, uploadPhotos } from "./listing-photos";
import { registrationRole } from "@uc/validation";
import { registrationRoles, type ListingKind } from "@uc/types";

const client = connectAccount(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
type Profile = { campus_id: string | null; role: string; display_name: string };
const listingGroups = [["lost","found"],["boarding"],["job"],["event"],["food"],["supplies"]] as const;

export function Community({ locale, theme, onThemeChange, headerActions }: {
  locale:Locale; theme:Theme; onThemeChange:(theme:Theme)=>void; headerActions:HTMLDivElement|null;
}) {
  const text = { ...community[locale], ...authFeedback[locale] };
  const ad = advertisements[locale];
  const labels = sections[locale];
  const settings = settingsCopy[locale];
  const [nameSaved,setNameSaved] = useState(false);
  const [collapsed,setCollapsed] = useState(false);
  const [formOpen,setFormOpen] = useState(false);
  const [editing,setEditing] = useState<string|null>(null);
  const [payment,setPayment] = useState("");
  const [audience,setAudience] = useState("");
  const [notice,setNotice] = useState<"posted"|"imageError"|null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [destination, setDestination] = useState<Destination>("explore");
  const [onlyCampus, setOnlyCampus] = useState(false);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [campuses, setCampuses] = useState<{ id: string; label: string }[]>([]);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [posts, setPosts] = useState<Listing[]>([]);
  const [mode, setMode] = useState<"login" | "signup" | "reset" | "update">("login");
  const [message, setMessage] = useState<ReturnType<typeof authFeedbackKey> | "sent" | null>(null);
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
    setPosts([]);
    setSavedIds([]);
    setReportedIds([]);
    setDestination("explore");
    setEditing(null); setFormOpen(false); setNotice(null);
    if (user) {
      void db.from("saved_posts").select("listing_id").eq("user_id",user).then(({data,error}) => {
        if (active && data) setSavedIds(data.map(row => row.listing_id));
        if (active && error) setMessage("error");
      });
      void db.from("reports").select("listing_id").eq("reporter_id",user).then(({data,error}) => {
        if (active && data) setReportedIds(data.map(row => row.listing_id));
        if (active && error) setMessage("error");
      });
      void db.from("profiles").select("campus_id,role,display_name").eq("id", user).maybeSingle().then(({ data, error }) => {
        if (active) {
          if (error) setMessage("error");
          else setProfile(data);
        }
      });
      void db.from("campuses").select("id,name,institutions(name)").order("name")
        .returns<{id:string; name:string; institutions:{name:string}|null}[]>().then(({ data, error }) => {
          if (active && data) setCampuses(data.map(row => ({ id: row.id, label: [row.institutions?.name, row.name].filter(Boolean).join(" · ") })));
          if (active && error) setMessage("error");
        });

    }
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!client || !user || !profile) return;
    const db=client;
    let active=true;
    void Promise.all(listingGroups.map(group =>
      db.from("listings").select(listingColumns).in("kind",group)
        .order("created_at",{ascending:false}).limit(50).returns<Listing[]>()
    )).then(results => {
      if (!active) return;
      if (results.some(result=>result.error)) setMessage("error");
      setPosts(results.flatMap(result=>result.data ?? []));
    }).catch(()=>{ if (active) setMessage("error"); });
    return ()=>{ active=false; };
  },[user,profile]);

  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try { await operation(); } catch (error) { setMessage(authFeedbackKey(error)); } finally { setBusy(false); }
  }

  function submit(handler: (form: FormData) => Promise<void>) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void run(() => handler(form));
    };
  }

  if (!client) return <p className="m-4 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">{text.config}</p>;
  const db = client;
  const query = search.trim().toLocaleLowerCase();
  const typeLabels = { lost:text.lost, found:text.found, boarding:ad.boarding, job:ad.job,
    event:labels.event, food:labels.food, supplies:labels.supplies };
  const listingSection = destination !== "settings" && destination !== "moderation";
  const creationKind:ListingKind | null = destination === "lost-found" ? "lost"
    : destination === "boarding" || destination === "job" || destination === "event" || destination === "food" || destination === "supplies"
      ? destination : null;
  const destinationMatches = (post:Listing) => {
    if (destination === "explore" || destination === "lost-found") {
      return (post.kind === "lost" || post.kind === "found") && (destination !== "explore" || post.status === "published");
    }
    if (destination === "saved") return savedIds.includes(post.id);
    return post.kind === destination;
  };
  const visible = posts.filter(post => destinationMatches(post) && (!kind || post.kind === kind)
    && (!onlyCampus || post.campus_id === profile?.campus_id)
    && (!audience || post.audience === audience)
    && (!payment || post.price_lkr !== null && (payment === "free" ? post.price_lkr === 0 : post.price_lkr > 0))
    && [post.title,post.description,post.category,post.location,post.venue ?? ""].some(value=>value.toLocaleLowerCase().includes(query)));
  const isAuthForm = !user || mode === "update";

  const inWorkspace=Boolean(profile && !isAuthForm);
  return <div className={inWorkspace
    ? collapsed ? "grid w-full flex-1 content-start lg:grid-cols-[4rem_minmax(0,1fr)] lg:content-stretch"
      : "grid w-full flex-1 content-start lg:grid-cols-[15rem_minmax(0,1fr)] lg:content-stretch"
    : "mx-auto w-full max-w-xl px-3 py-5 sm:px-6 sm:py-10"}>
    {ready && user && headerActions && createPortal(
      <button type="button" disabled={busy} className="min-h-11 rounded-lg border border-slate-400 px-3 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        onClick={()=>void run(async()=> { const {error}=await db.auth.signOut(); if(error) throw error; })}>{text.logout}</button>,
      headerActions,
    )}
    {profile && !isAuthForm && <WorkspaceNavigation locale={locale} destination={destination} admin={profile.role === "admin"} collapsed={collapsed} onCollapse={()=>setCollapsed(value=>!value)}
      onChange={value => { setDestination(value); setSearch(""); setKind(""); setOnlyCampus(false); setPayment(""); setAudience(""); setEditing(null); setFormOpen(false); setNotice(null); setNameSaved(false); setMessage(null); }} />}
    <section className={inWorkspace
      ? "grid min-w-0 content-start gap-4 px-3 py-4 wrap-anywhere sm:px-6 lg:px-8"
      : "grid min-w-0 gap-4 rounded-2xl border border-slate-200 bg-white p-4 wrap-anywhere sm:p-6 dark:border-slate-800 dark:bg-slate-900"}>
    {notice && <p role="status" className="rounded-lg bg-indigo-50 p-3 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-50">{labels[notice]}</p>}
    {!ready && <p role="status">{text.loading}</p>}
    {message && <p role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100">{text[message]}</p>}
    {ready && isAuthForm && <>
      <form className="grid gap-3" onSubmit={submit(async form => {
        const email = String(form.get("email") ?? "");
        const password = String(form.get("password") ?? "");
        const redirect = window.location.origin;
        const response = mode === "login" ? await db.auth.signInWithPassword({ email, password })
          : mode === "signup" ? await db.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
          : mode === "reset" ? await db.auth.resetPasswordForEmail(email, { redirectTo: redirect })
          : await db.auth.updateUser({ password });
        if (response.error) throw response.error;
        if (mode === "signup" || mode === "reset") setMessage("sent");
        if (mode === "update") setMode("login");
      })}>
        {mode !== "update" && <label>{text.email}<input className="block w-full rounded border p-2" name="email" type="email" required /></label>}
        {mode !== "reset" && <label>{text.password}<input className="block w-full rounded border p-2" name="password" type="password" minLength={mode === "login" ? 1 : 8} autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>}
        <button className="rounded bg-indigo-700 p-2 text-white" disabled={busy}>{text[mode]}</button>
      </form>
      {mode !== "update" && <div className="flex flex-wrap gap-3">{(["login","signup","reset"] as const).filter(item => item !== mode).map(item =>
        <button className="underline" key={item} type="button" onClick={() => { setMode(item); setMessage(null); }}>{text[item]}</button>)}</div>}
    </>}
    {ready && user && !isAuthForm && <>
      {!profile && <form className="grid gap-3" onSubmit={submit(async form => {
        const role = registrationRole.parse(form.get("role"));
        const display_name = String(form.get("name")).trim();
        const campus_id = String(form.get("campus") || "") || null;
        const { data, error } = await db.from("profiles").insert({ id: user, role, campus_id, display_name }).select("campus_id,role,display_name").single();
        if (error) throw error;
        setProfile(data);
      })}>
        <label>{text.name}<input className="block w-full rounded border p-2" name="name" minLength={2} maxLength={80} required /></label>
        <label>{text.role}<select className="block w-full rounded border p-2 dark:bg-slate-900" name="role">{registrationRoles.map(role => <option key={role} value={role}>{role === "event_organizer" ? labels.organizer : role === "shop_owner" ? labels.shopOwner : text[role]}</option>)}</select></label>
        <label>{text.campus}<select className="block w-full rounded border p-2 dark:bg-slate-900" name="campus"><option value="">—</option>{campuses.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <button className="rounded bg-indigo-700 p-2 text-white" disabled={busy}>{text.profile}</button>
      </form>}
      {destination === "moderation" && profile?.role === "admin" && <Moderation client={db} locale={locale} onChange={(id,status) =>
        setPosts(current => current.map(item => item.id === id ? { ...item,status } : item))
      } />}
      {profile && destination === "settings" && <section className="grid gap-4">
        <h2 className="text-2xl font-bold">{navigationCopy[locale].settings}</h2>
        <label className="grid gap-2 rounded-xl border border-slate-300 bg-white p-4 font-semibold dark:border-slate-700 dark:bg-slate-900">
          {settings.theme}
          <select value={theme} onChange={event=>onThemeChange(event.target.value as Theme)}
            className="w-full rounded-lg border border-slate-400 p-2 font-normal sm:max-w-sm dark:bg-slate-900">
            {themes.map(value=><option key={value} value={value}>{settings[value]}</option>)}
          </select>
        </label>
        <form className="grid gap-3 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
          onSubmit={submit(async form=>{
            setNameSaved(false);
            const name=String(form.get("display_name") ?? "").trim();
            if(name.length<2 || name.length>80) throw new Error("Invalid display name");
            const { data,error }=await db.from("profiles").update({display_name:name}).eq("id",user)
              .select("display_name").single();
            if(error) throw error;
            setProfile(value=>value ? {...value,display_name:data.display_name} : value);
            setNameSaved(true);
          })}>
          <label className="grid gap-2 font-semibold">{text.name}
            <input className="w-full rounded-lg border border-slate-400 p-2 font-normal sm:max-w-sm"
              name="display_name" required minLength={2} maxLength={80} defaultValue={profile.display_name}
              onChange={()=>setNameSaved(false)} />
          </label>
          <button type="submit" className="justify-self-start rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white" disabled={busy}>{text.profile}</button>
          {nameSaved && <p role="status" className="text-emerald-800 dark:text-emerald-200">{settings.saved}</p>}
        </form>
      </section>}
      {profile && listingSection && <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">{destination === "saved" ? ad.saved : creationKind && creationKind !== "lost" ? typeLabels[creationKind] : text.feed}</h2>
          {creationKind && canCreate(profile.role,creationKind) && <button type="button" aria-expanded={formOpen}
            className="rounded-xl bg-indigo-700 px-4 py-2 font-semibold text-white"
            onClick={()=>{ setFormOpen(value=>!value); setEditing(null); }}>{formOpen ? labels.cancel : labels.create}</button>}
        </div>
        {formOpen && creationKind && canCreate(profile.role,creationKind) && <div className="rounded-2xl border border-slate-300 dark:border-slate-700">
          <ListingEditor key={creationKind} locale={locale} kind={creationKind} campuses={campuses}
            campusId={profile.role === "student" ? profile.campus_id : null} busy={busy}
            onSubmit={submit(async form => {
              const images=await preparePhotos(form);
              const input=parseListing(form,creationKind,profile.role === "student" ? profile.campus_id : null);
              const result=await db.from("listings").insert({ ...input,owner_id:user }).select(listingColumns).single().returns<Listing>();
              if (result.error) throw result.error;
              const failed=await uploadPhotos(db,result.data.id,images);
              setPosts(items=>[result.data,...items]);
              setFormOpen(false); setNotice(failed ? "imageError" : "posted");
              const refreshed=await db.from("listings").select(listingColumns).eq("id",result.data.id).single().returns<Listing>();
              if (refreshed.data) setPosts(items=>items.map(item=>item.id===refreshed.data.id ? refreshed.data : item));
            })} />
        </div>}
        {(destination === "explore" || destination === "lost-found") && <div className="flex flex-wrap gap-2">
          {([["",text.all],["lost",text.lost],["found",text.found]] as const).map(([value,title]) =>
            <button type="button" key={value} aria-pressed={kind === value} onClick={()=>setKind(value)}
              className={kind === value ? "rounded-full bg-indigo-700 px-4 py-2 text-white" : "rounded-full border border-slate-400 px-4 py-2"}>{title}</button>)}
          {profile.campus_id && <button type="button" aria-pressed={onlyCampus} onClick={()=>setOnlyCampus(value=>!value)}
            className={onlyCampus ? "rounded-full bg-indigo-700 px-4 py-2 text-white" : "rounded-full border border-slate-400 px-4 py-2"}>{ad.myCampus}</button>}
        </div>}
        <label>{text.search}<input className="block w-full rounded-lg border p-2" type="search" value={search} onChange={event=>setSearch(event.target.value)} /></label>
        {destination === "event" && <div className="grid gap-2 sm:grid-cols-2">
          <label>{labels.payFilter}<select value={payment} onChange={event=>setPayment(event.target.value)} className="block w-full rounded border p-2 dark:bg-slate-900">
            <option value="">{text.all}</option><option value="free">{labels.free}</option><option value="paid">{labels.paid}</option>
          </select></label>
          <label>{labels.scope}<select value={audience} onChange={event=>setAudience(event.target.value)} className="block w-full rounded border p-2 dark:bg-slate-900">
            <option value="">{text.all}</option><option value="campus">{labels.campus}</option><option value="all">{labels.all}</option>
          </select></label>
        </div>}
        {visible.length === 0 && <p>{text.empty}</p>}
        <div role="list" className="grid items-start gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))]">
        {visible.map(post => <article role="listitem" className={`min-w-0 space-y-2 rounded-2xl border border-slate-200 bg-white p-4 wrap-anywhere dark:border-slate-800 dark:bg-slate-900 ${editing === post.id ? "col-span-full" : ""}`} key={post.id}>
          <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-200">{typeLabels[post.kind]}{post.status === "pending" && ` · ${text.pending}`}{post.status === "resolved" && ` · ${ad.resolved}`}</p>
          <h3 className="text-lg font-bold">{post.title}</h3>
          <ListingPhotos client={db} photos={post.listing_images} title={post.title} /><p>{post.description}</p><p>{[post.category, post.location, post.item_date].filter(Boolean).join(" · ")}</p>
          {post.kind === "boarding" && <>
            <p>{ad.rent} {post.monthly_rent} · {labels.keyMoney} {post.takes_key_money === null ? "—" : post.takes_key_money ? `${labels.yes} · LKR ${post.deposit}` : labels.no}</p>
            {post.capacity !== null && <p>{labels.guests} {post.capacity}</p>}
            <p>{[post.facilities?.join(", "), post.preferences].filter(Boolean).join(" · ")}</p>
            {post.latitude !== null && post.longitude !== null && <a className="underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${post.latitude}&mlon=${post.longitude}#map=14/${post.latitude}/${post.longitude}`}>{ad.map}</a>}
          </>}
          {post.kind === "job" && <p>{[post.salary, post.working_hours, post.work_mode && ad[post.work_mode], post.expires_at && new Date(post.expires_at).toLocaleDateString(locale)].filter(Boolean).join(" · ")}</p>}
          {post.kind === "job" && post.capacity !== null && <p>{labels.openings} {post.capacity}</p>}
          {post.kind === "event" && <p>{post.venue} · {post.event_date} · {post.price_lkr === 0 ? labels.free : `${labels.paid} · LKR ${post.price_lkr}`}</p>}
          {(post.kind === "food" || post.kind === "supplies") && <p>{labels.price} {post.price_lkr} · {labels.hours} {post.open_hours}</p>}
          {post.contact_phone && <p>{labels.phone} <a className="font-semibold underline" href={`tel:${post.contact_phone}`}>{post.contact_phone}</a></p>}
          {(post.kind === "lost" || post.kind === "found" || post.kind === "event") && <p>{post.audience === "institution" ? labels.institution : post.audience === "campus" ? labels.campus : labels.all}</p>}
          {post.kind === "boarding" && post.owner_id === user && ["pending","published"].includes(post.status) && <>
            <button type="button" aria-expanded={editing === post.id} className="me-3 underline"
              onClick={()=>{setEditing(editing === post.id ? null : post.id); setFormOpen(false);}}>{editing === post.id ? labels.cancel : labels.edit}</button>
            {editing === post.id && <ListingEditor key={post.id} locale={locale} kind="boarding" campuses={campuses}
              campusId={post.campus_id} current={post} busy={busy}
              onSubmit={submit(async form => {
                const images=await preparePhotos(form);
                const occupied=post.listing_images?.map(image=>image.position) ?? [];
                if (images.length+occupied.length > 6) throw new Error("Too many photos");
                const input=parseListing(form,"boarding",post.campus_id);
                if (input.kind !== "boarding") throw new Error("Invalid listing type");
                const { kind: _kind, campus_id: _campus, ...changes }=input;
                const { data,error }=await db.from("listings").update(changes).eq("id",post.id)
                  .select(listingColumns).single().returns<Listing>();
                if (error) throw error;
                setPosts(items=>items.map(item=>item.id === data.id ? data : item));
                const failed=await uploadPhotos(db,post.id,images,occupied);
                setEditing(null); setNotice(failed ? "imageError" : "posted");
                if (images.length > 0) {
                  const refreshed=await db.from("listings").select(listingColumns).eq("id",post.id).single().returns<Listing>();
                  if (refreshed.data) setPosts(items=>items.map(item=>item.id===post.id ? refreshed.data : item));
                }
              })} />}
          </>}
          {(post.status === "published" || savedIds.includes(post.id)) && <button className="block underline" disabled={busy} onClick={() => void run(async () => {
            const wasSaved = savedIds.includes(post.id);
            const { error } = wasSaved
              ? await db.from("saved_posts").delete().eq("user_id",user).eq("listing_id",post.id)
              : await db.from("saved_posts").insert({ user_id:user,listing_id:post.id });
            if (error) throw error;
            setSavedIds(ids => wasSaved ? ids.filter(id => id !== post.id) : [...ids,post.id]);
          })}>{savedIds.includes(post.id) ? ad.unsave : ad.save}</button>}
          {post.status === "published" && post.owner_id !== user && (reportedIds.includes(post.id)
            ? <p>{ad.reported}</p>
            : <details className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-700">
              <summary className="cursor-pointer text-sm underline">{ad.report}</summary>
              <form className="mt-2 grid gap-2" onSubmit={submit(async form => {
                const { error } = await db.from("reports").insert({ reporter_id:user, listing_id:post.id, reason:String(form.get("reason")).trim() });
                if (error) throw error;
                setReportedIds(ids => [...ids, post.id]);
              })}>
                <label>{ad.reason}<input className="block w-full rounded border p-2" name="reason" required minLength={5} maxLength={1000} /></label>
                <button className="justify-self-start underline" disabled={busy}>{ad.report}</button>
              </form></details>)}
          {(post.kind === "lost" || post.kind === "found") && post.owner_id === user && ["pending","published"].includes(post.status) && <button className="underline" disabled={busy} onClick={() => void run(async () => {
            const { data, error } = await db.rpc("resolve_lost_found",{post_id:post.id});
            if (error || !data) throw error ?? new Error("Post could not be resolved");
            setPosts(items => items.map(item => item.id === post.id ? {...item,status:"resolved"} : item));
          })}>{text.resolve}</button>}
        </article>)}
        </div>
      </>}
    </>}
    </section>
  </div>;
}
