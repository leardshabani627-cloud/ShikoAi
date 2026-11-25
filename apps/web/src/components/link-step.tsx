"use client";
import type { FormEvent } from "react";
import type { ApiError } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";
import { ErrorNote } from "./error-note";
import { Button, inputClass, Section } from "./ui";

interface LinkStepProps {
  link: string;
  onLinkChange: (link: string) => void;
  onRead: () => void;
  reading: boolean;
  error?: ApiError;
}

/** Step 1: paste the product link and read it. */
export function LinkStep({ link, onLinkChange, onRead, reading, error }: LinkStepProps) {
  const t = useMessages();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onRead();
  };

  return (
    <Section step={1} title={t.link.title} hint={t.link.hint}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label htmlFor="product-link" className="sr-only">
          {t.link.title}
        </label>
        <input
          id="product-link"
          // Text, not "url": the browser would refuse a link typed without https://, which we accept.
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={t.link.placeholder}
          value={link}
          onChange={(event) => onLinkChange(event.target.value)}
          className={inputClass(Boolean(error))}
        />
        <Button type="submit" busy={reading} disabled={!link.trim()}>
          {reading ? t.link.reading : t.link.button}
        </Button>
        {error && <ErrorNote error={error} />}
      </form>
    </Section>
  );
}
