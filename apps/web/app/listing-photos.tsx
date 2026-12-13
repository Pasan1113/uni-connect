import { useEffect, useState } from "react";
import type { connectAccount } from "@uc/api";
import type { Listing } from "./listing-editor";

type Client = NonNullable<ReturnType<typeof connectAccount>>;
const bucket = "listing-images";
const maxBytes = 5 * 1024 * 1024;

export async function preparePhotos(form: FormData) {
  const files = form
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > 6) throw new Error("Too many photos");
  const images: Blob[] = [];
  for (const file of files) {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > maxBytes
    )
      throw new Error("Unsupported photo");
    const bitmap = await createImageBitmap(file);
    try {
      const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo conversion unavailable");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.84),
      );
      if (!blob || blob.type !== "image/webp" || blob.size > maxBytes)
        throw new Error("Photo conversion failed");
      images.push(blob);
    } finally {
      bitmap.close();
    }
  }
  return images;
}

export async function uploadPhotos(
  client: Client,
  listingId: string,
  images: Blob[],
  occupied: number[] = [],
) {
  let failed = false;
  const slots = [1, 2, 3, 4, 5, 6].filter((slot) => !occupied.includes(slot));
  if (images.length > slots.length) return true;
  await Promise.all(
    images.map(async (image, index) => {
      const position = slots[index];
      const path = `${listingId}/${position}.webp`;
      try {
        const registration = await client
          .from("listing_images")
          .insert({ listing_id: listingId, position, object_path: path });
        if (registration.error) throw registration.error;
        const upload = await client.storage
          .from(bucket)
          .upload(path, image, { contentType: "image/webp", upsert: false });
        if (upload.error) throw upload.error;
      } catch {
        failed = true;
      }
    }),
  );
  return failed;
}

export function ListingPhotos({
  client,
  photos,
  title,
  cover = false,
}: {
  cover?: boolean;
  client: Client;
  photos: Listing["listing_images"];
  title: string;
}) {
  const [urls, setUrls] = useState<string[]>([]);
  const paths = [...(photos ?? [])]
    .sort((a, b) => a.position - b.position)
    .slice(0, cover ? 1 : 6)
    .map((photo) => photo.object_path)
    .join("|");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    async function update() {
      try {
        const { data } = await client.storage
          .from(bucket)
          .createSignedUrls(paths.split("|"), 300);
        if (active)
          setUrls(
            data?.flatMap((item) => (item.signedUrl ? [item.signedUrl] : [])) ??
              [],
          );
      } catch {
        if (active) setUrls([]);
      }
    }
    setUrls([]);
    if (paths) {
      void update();
      timer = setInterval(() => void update(), 240000);
    }
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [client, paths]);
  if (cover)
    return urls[0] ? (
      <img
        key={urls[0]}
        src={urls[0]}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={(event) => (event.currentTarget.hidden = true)}
      />
    ) : null;
  return (
    urls.length > 0 && (
      <div className="my-3 grid gap-2 sm:grid-cols-2">
        {urls.map((url) => (
          <a href={url} key={url} target="_blank" rel="noreferrer">
            {/* Private signed objects are fetched directly to keep them out of the Next.js image cache. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] w-full rounded-xl bg-slate-100 object-cover dark:bg-slate-800"
            />
          </a>
        ))}
      </div>
    )
  );
}
