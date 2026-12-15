// Immagine del badge (PNG o JPG esportati da Canva) → WebP largo 1000 px, come aveva fatto fin dall'inizio la Function smistaBadge.
import sharp from "sharp";

export const badgeInWebp = (contenuto: Buffer): Promise<Buffer> =>
  sharp(contenuto).rotate().resize({ width: 1000, withoutEnlargement: false }).webp({ quality: 85 }).toBuffer();
