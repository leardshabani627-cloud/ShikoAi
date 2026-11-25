"use client";
import { PLATFORMS } from "@shikoai/core";
import { useMessages } from "@/lib/ui-language";
import type { MakeOptions } from "@/lib/use-make-video-flow";
import { StylePicker } from "./style-picker";
import { ChoiceChips, Section } from "./ui";

interface VideoOptionsProps {
  options: MakeOptions;
  /** Only what changed, so the rest keeps its defaults. */
  onChange: (change: Partial<MakeOptions>) => void;
}

/** Step 3: style and platform. */
export function StyleStep({ options, onChange }: VideoOptionsProps) {
  const t = useMessages();
  const platforms = PLATFORMS.map((platform) => ({
    value: platform,
    label: t.platform.labels[platform],
    note: t.platform.shapes[platform],
  }));

  return (
    <Section step={3} title={t.style.title}>
      <div className="flex flex-col gap-5">
        <StylePicker value={options.style} onChange={(style) => onChange({ style })} />
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted">{t.platform.title}</h3>
          <ChoiceChips label={t.platform.title} choices={platforms} value={options.platform} onChange={(platform) => onChange({ platform })} />
        </div>
      </div>
    </Section>
  );
}

const LANGUAGE_CHOICES = [
  { value: "sq", label: "Shqip" },
  { value: "en", label: "English" },
] as const;

/** Step 4: the language the slogan is written in. */
export function LanguageStep({ options, onChange }: VideoOptionsProps) {
  const t = useMessages();

  return (
    <Section step={4} title={t.language.title}>
      <ChoiceChips label={t.language.title} choices={LANGUAGE_CHOICES} value={options.lang} onChange={(lang) => onChange({ lang })} />
    </Section>
  );
}
