import { publicSurfaces } from './public-surfaces.mjs';

export const libraryEntries = Object.fromEntries(
  publicSurfaces.map((surface) => [surface.output, surface.source]),
);
export const serverEntryNames = new Set(
  publicSurfaces.filter((surface) => surface.server).map((surface) => surface.output),
);
