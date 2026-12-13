import { ListingPhotos } from "./listing-photos";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { connectAccount } from "@uc/api";
import type { Locale } from "@uc/config";

const copy = {
  en: {
    title: "Moderation",
    refresh: "Refresh queues",
    pending: "Pending posts",
    published: "Published posts",
    reports: "Open reports",
    reason: "Decision reason",
    publishedAction: "Publish",
    rejected: "Reject",
    removed: "Remove",
    dismissed: "Dismiss report",
    actioned: "Mark reviewed",
    error: "Could not complete the action. Refresh and try again.",
    done: "Decision saved",
    empty: "Nothing to review",
    listing: "Reported post",
  },
  si: {
    title: "දැන්වීම් පරීක්ෂාව",
    refresh: "ලැයිස්තු යාවත්කාලීන කරන්න",
    pending: "පරීක්ෂාවට තියෙන දැන්වීම්",
    published: "පළ කළ දැන්වීම්",
    reports: "බලන්න තියෙන වාර්තා",
    reason: "තීරණයට හේතුව",
    publishedAction: "පළ කරන්න",
    rejected: "ප්‍රතික්ෂේප කරන්න",
    removed: "ඉවත් කරන්න",
    dismissed: "වාර්තාව වහන්න",
    actioned: "බැලුවා කියලා සලකුණු කරන්න",
    error: "වැඩේ හරි ගියේ නැහැ. ලැයිස්තුව අලුත් කරලා ආයෙත් උත්සාහ කරන්න.",
    done: "තීරණය සුරැකුවා",
    empty: "දැනට බලන්න දෙයක් නැහැ",
    listing: "වාර්තා කළ දැන්වීම",
  },
  ta: {
    title: "பதிவுகளைச் சரிபார்த்தல்",
    refresh: "பட்டியலைப் புதுப்பிங்க",
    pending: "சரிபார்க்க வேண்டிய பதிவுகள்",
    published: "வெளியிட்ட பதிவுகள்",
    reports: "பார்க்க வேண்டிய புகார்கள்",
    reason: "முடிவுக்கான காரணம்",
    publishedAction: "வெளியிடுங்க",
    rejected: "நிராகரிங்க",
    removed: "நீக்குங்க",
    dismissed: "புகாரை மூடுங்க",
    actioned: "பார்த்ததாகக் குறியிடுங்க",
    error: "வேலை முடியல. புதுப்பிச்சு மீண்டும் முயற்சி செய்யுங்க.",
    done: "முடிவு சேமிக்கப்பட்டது",
    empty: "இப்போதைக்கு பார்க்க எதுவும் இல்லை",
    listing: "புகாரளித்த பதிவு",
  },
};

type Listing = {
  id: string;
  title: string;
  description: string;
  status: string;
  kind: string;
  listing_images: { object_path: string; position: number }[];
};
type Report = {
  id: string;
  listing_id: string;
  reason: string;
  listings: { title: string; description: string; status: string } | null;
};
type Action = "published" | "rejected" | "removed" | "dismissed" | "actioned";
type Client = NonNullable<ReturnType<typeof connectAccount>>;

export function Moderation({
  client,
  locale,
  onChange,
}: {
  client: Client;
  locale: Locale;
  onChange: (id: string, status: string) => void;
}) {
  const t = copy[locale];
  const [pending, setPending] = useState<Listing[]>([]);
  const [published, setPublished] = useState<Listing[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [notice, setNotice] = useState<"error" | "done" | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    const fields =
      "id,title,description,status,kind,listing_images(object_path,position)";
    const [waiting, live, open] = await Promise.all([
      client
        .from("listings")
        .select(fields)
        .eq("status", "pending")
        .order("created_at")
        .limit(50)
        .returns<Listing[]>(),
      client
        .from("listings")
        .select(fields)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(50)
        .returns<Listing[]>(),
      client
        .from("reports")
        .select("id,listing_id,reason,listings(title,description,status)")
        .eq("status", "open")
        .order("created_at")
        .limit(50)
        .returns<Report[]>(),
    ]);
    if (waiting.error || live.error || open.error)
      throw new Error("Unable to load moderation queues");
    setPending(waiting.data);
    setPublished(live.data);
    setReports(open.data);
  }, [client]);

  useEffect(() => {
    void refresh().catch(() => setNotice("error"));
  }, [refresh]);

  async function execute(operation: () => Promise<void>) {
    setBusy(true);
    setNotice(null);
    try {
      await operation();
    } catch {
      setNotice("error");
    } finally {
      setBusy(false);
    }
  }

  function decision(id: string, actions: Action[], report = false) {
    function submit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      const button = (event.nativeEvent as SubmitEvent)
        .submitter as HTMLButtonElement | null;
      if (!button) return;
      const status = button.value;
      const explanation = String(
        new FormData(event.currentTarget).get("reason") ?? "",
      ).trim();
      void execute(async () => {
        const { data, error } = await client.rpc(
          report ? "review_report" : "review_listing",
          {
            target_id: id,
            next_status: status,
            explanation,
          },
        );
        if (error || data !== true)
          throw error ?? new Error("Queue entry changed");
        if (!report) onChange(id, status);
        setNotice("done");
        await refresh();
      });
    }
    return (
      <form className="mt-3 grid gap-2" onSubmit={submit}>
        <label>
          {t.reason}
          <input
            name="reason"
            required
            minLength={5}
            maxLength={450}
            className="block w-full rounded border p-2"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              key={action}
              value={action}
              disabled={busy}
              className="rounded border px-3 py-2 disabled:opacity-50"
            >
              {t[action === "published" ? "publishedAction" : action]}
            </button>
          ))}
        </div>
      </form>
    );
  }

  return (
    <section className="moderator grid gap-4">
      <h2 className="text-2xl font-bold">{t.title}</h2>
      <button
        className="justify-self-start underline"
        disabled={busy}
        onClick={() => void execute(refresh)}
      >
        {t.refresh}
      </button>
      {notice && <p role="status">{t[notice]}</p>}
      {(["pending", "published"] as const).map((queue) => {
        const items = queue === "pending" ? pending : published;
        return (
          <section className="grid gap-3" key={queue}>
            <h3 className="font-bold">
              {t[queue]} ({items.length})
            </h3>
            {items.length === 0 && <p>{t.empty}</p>}
            {items.map((item) => (
              <article key={item.id} className="rounded border p-3">
                <h4 className="font-semibold">{item.title}</h4>
                <p className="break-words">{item.description}</p>
                <ListingPhotos
                  client={client}
                  photos={item.listing_images}
                  title={item.title}
                />
                {decision(
                  item.id,
                  queue === "pending" ? ["published", "rejected"] : ["removed"],
                )}
              </article>
            ))}
          </section>
        );
      })}
      <section className="grid gap-3">
        <h3 className="font-bold">
          {t.reports} ({reports.length})
        </h3>
        {reports.length === 0 && <p>{t.empty}</p>}
        {reports.map((report) => (
          <article key={report.id} className="rounded border p-3">
            <h4 className="font-semibold">
              {t.listing} · {report.listings?.title ?? report.listing_id}
            </h4>
            <p className="break-words">{report.listings?.description}</p>
            <p className="mt-2 break-words">{report.reason}</p>
            {report.listings?.status === "published" && (
              <details className="mt-2">
                <summary>{t.removed}</summary>
                {decision(report.listing_id, ["removed"])}
              </details>
            )}
            {decision(report.id, ["dismissed", "actioned"], true)}
          </article>
        ))}
      </section>
    </section>
  );
}
