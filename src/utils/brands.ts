import type { Brand } from '../types/domain';

const OTHERS = 'others';

// Default brands A–Z, then the brands this dealer added A–Z, then "Others"
// last — used by Manage Brands and the Add Purchase brand list alike.
export function sortBrands(brands: Brand[]): Brand[] {
  const rank = (brand: Brand) =>
    brand.name.trim().toLowerCase() === OTHERS && !brand.custom ? 2 : brand.custom ? 1 : 0;
  return [...brands].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

// Brands that can be chosen for a new or edited purchase.
export function selectableBrands(brands: Brand[]): Brand[] {
  return brands.filter(brand => brand.active !== false);
}
