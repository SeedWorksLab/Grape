export const readerEn = {
  readerBy: 'By {author}',
  readerLicense: 'CC BY 3.0 · licence ↗',
  readerChanges: 'Text-only edition. Formatting changed; images and embeds omitted.',
  readerReferences: 'Article links',
  readerOriginal: 'Original article ↗',
  readerFallback: 'Full text isn’t available in Grape for this article.',
  readerLinkError: 'Could not open this link.',
};
export const readerDe: Record<keyof typeof readerEn, string> = {
  readerBy: 'Von {author}',
  readerLicense: 'CC BY 3.0 · Lizenz ↗',
  readerChanges: 'Textausgabe. Formatierung geändert; Bilder und Einbettungen ausgelassen.',
  readerReferences: 'Artikellinks',
  readerOriginal: 'Originalartikel ↗',
  readerFallback: 'Für diesen Artikel ist in Grape kein Volltext verfügbar.',
  readerLinkError: 'Link konnte nicht geöffnet werden.',
};
export const readerHu: Record<keyof typeof readerEn, string> = {
  readerBy: 'Szerző: {author}',
  readerLicense: 'CC BY 3.0 · licenc ↗',
  readerChanges: 'Szöveges kiadás. A formázás módosult; képek és beágyazások nélkül.',
  readerReferences: 'A cikk hivatkozásai',
  readerOriginal: 'Eredeti cikk ↗',
  readerFallback: 'Ehhez a cikkhez nem érhető el teljes szöveg a Grape-ben.',
  readerLinkError: 'Nem sikerült megnyitni a hivatkozást.',
};
