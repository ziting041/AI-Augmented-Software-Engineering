export function SectionLabel({ en, zh }: { en: string; zh: string }) {
  return (
    <h2 className="flex items-baseline gap-3 border-b-2 border-ink pb-2">
      <span className="font-serif text-2xl font-black">{zh}</span>
      <span className="font-display text-lg italic text-ink-soft font-wonk">{en}</span>
    </h2>
  )
}
