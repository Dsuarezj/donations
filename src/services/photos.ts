import type { ImageMetadata } from "astro";

const library = import.meta.glob<{ default: ImageMetadata }>("/src/assets/photos/*.{jpg,jpeg,png,webp,avif}", {
  eager: true
});

export function isRemotePhoto(src: string): boolean {
  return /^https?:\/\//.test(src);
}

export function findLocalPhoto(src: string): ImageMetadata {
  const photo = library[`/src/assets/photos/${src}`]?.default;
  if (!photo) {
    throw new Error(`Photo "${src}" was not found in src/assets/photos/.`);
  }
  return photo;
}
