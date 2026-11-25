"use client";
import { currencyChoices, type DraftField, type ProductDraft } from "@/lib/product-draft";
import { useMessages } from "@/lib/ui-language";
import { PhotoPicker } from "./photo-picker";
import { Field, inputClass, Section } from "./ui";

interface ProductEditorProps {
  draft: ProductDraft;
  onChange: (draft: ProductDraft) => void;
  invalid: readonly DraftField[];
}

/** Step 2: the product as read, every field editable: photo, name, price, currency, description. */
export function ProductEditor({ draft, onChange, invalid }: ProductEditorProps) {
  const t = useMessages();
  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => onChange({ ...draft, [key]: value });

  return (
    <Section step={2} title={t.product.title} hint={t.product.hint}>
      <div className="flex flex-col gap-4">
        <PhotoPicker photos={draft.photos} photo={draft.photo} onPhotoChange={(photo) => set("photo", photo)} invalid={invalid.includes("photo")} />

        <Field label={t.product.name} htmlFor="product-name" error={invalid.includes("name") ? t.product.nameRequired : undefined}>
          <textarea
            id="product-name"
            rows={2}
            value={draft.name}
            onChange={(event) => set("name", event.target.value)}
            className={`${inputClass(invalid.includes("name"))} h-auto resize-none py-2.5 font-semibold leading-snug`}
          />
        </Field>

        <div className="grid grid-cols-[1fr_7.5rem] gap-3">
          <Field label={t.product.price} htmlFor="product-price" error={invalid.includes("price") ? t.product.priceInvalid : undefined}>
            <input
              id="product-price"
              type="text"
              inputMode="decimal"
              value={draft.price}
              onChange={(event) => set("price", event.target.value)}
              className={`${inputClass(invalid.includes("price"))} tabular-nums`}
            />
          </Field>
          <Field label={t.product.currency} htmlFor="product-currency">
            <select id="product-currency" value={draft.currency} onChange={(event) => set("currency", event.target.value)} className={inputClass()}>
              {currencyChoices(draft.currency).map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </Field>
        </div>

        <details className="group rounded-xl border border-line px-3.5 py-3">
          <summary className="cursor-pointer select-none text-sm font-medium text-muted">{t.product.description}</summary>
          <p className="mt-2 text-xs text-muted">{t.product.descriptionHint}</p>
          <textarea
            aria-label={t.product.description}
            rows={4}
            value={draft.description}
            onChange={(event) => set("description", event.target.value)}
            className={`${inputClass()} mt-2 h-auto resize-y py-2.5 text-sm`}
          />
        </details>
      </div>
    </Section>
  );
}
