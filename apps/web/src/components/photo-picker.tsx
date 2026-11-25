"use client";
/* eslint-disable @next/next/no-img-element -- shop photos come from any host, so next/image can't list them in advance. */
import { useState } from "react";
import { useMessages } from "@/lib/ui-language";
import { inputClass } from "./ui";

interface PhotoPickerProps {
  photos: readonly string[];
  photo: string;
  onPhotoChange: (photo: string) => void;
  invalid: boolean;
}

const MAX_THUMBNAILS = 8;

/** The photo the video shows: one of the shop's photos, or a pasted link. */
export function PhotoPicker({ photos, photo, onPhotoChange, invalid }: PhotoPickerProps) {
  const t = useMessages();
  const [pasted, setPasted] = useState(photos.includes(photo) ? "" : photo);
  const thumbnails = photos.slice(0, MAX_THUMBNAILS);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-white">
        {photo && <img src={photo} alt="" className="size-full object-contain p-3" />}
      </div>

      {thumbnails.length > 1 && (
        <div role="radiogroup" aria-label={t.product.otherPhotos} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {thumbnails.map((url, index) => (
            <button
              key={url}
              type="button"
              role="radio"
              aria-checked={url === photo}
              aria-label={`${t.product.photo} ${index + 1}`}
              onClick={() => onPhotoChange(url)}
              className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                url === photo ? "border-accent" : "border-line opacity-80 hover:opacity-100"
              }`}
            >
              <img src={url} alt="" loading="lazy" className="size-full object-contain p-1" />
            </button>
          ))}
        </div>
      )}

      <label htmlFor="photo-link" className="text-sm font-medium text-muted">
        {t.product.photoLink}
      </label>
      <input
        id="photo-link"
        type="text"
        inputMode="url"
        placeholder="https://…"
        value={pasted}
        onChange={(event) => {
          setPasted(event.target.value);
          onPhotoChange(event.target.value.trim() || (photos[0] ?? ""));
        }}
        className={inputClass(invalid)}
      />
      {invalid && <p className="text-sm font-medium text-accent">{t.product.photoInvalid}</p>}
    </div>
  );
}
