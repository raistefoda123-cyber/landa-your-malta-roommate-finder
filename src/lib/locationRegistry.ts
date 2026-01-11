export interface LocationRegistryEntry {
  id?: string;
  slug: string;
  name: string;
}

export const locationRegistry: LocationRegistryEntry[] = [
  { slug: 'sliema', name: 'Sliema' },
  { slug: 'st-julians', name: "St. Julian's" },
  { slug: 'gzira', name: 'Gzira' },
  { slug: 'valletta', name: 'Valletta' },
  { slug: 'msida', name: 'Msida' },
  { slug: 'birkirkara', name: 'Birkirkara' },
  { slug: 'mosta', name: 'Mosta' },
  { slug: 'swieqi', name: 'Swieqi' },
];

export const slugifyLocation = (name: string) =>
  name
    .toLowerCase()
    .replace(/['.]/g, '')
    .replace(/&/g, 'and')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
