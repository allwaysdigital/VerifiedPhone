// Brand catalog rules, kept free of database code so they can be unit-tested.
//
// Default brands are shared by every shop. A brand a dealer adds belongs to
// that dealer's shop only, so one shop's custom (or test) brands never show
// up for anyone else.

export const DEFAULT_BRAND_NAMES = [
  'Apple',
  'Samsung',
  'OnePlus',
  'Xiaomi',
  'Vivo',
  'Oppo',
  'Google',
  'Motorola',
  'Nokia',
  'Sony',
  'Others',
];

export const DEFAULT_BRAND_KEYS = DEFAULT_BRAND_NAMES.map(name => name.toLowerCase());

export function brandKey(name: string): string {
  return name.trim().toLowerCase();
}

export function isDefaultBrand(name: string): boolean {
  return DEFAULT_BRAND_KEYS.includes(brandKey(name));
}

export type LegacyBrand = { id: string; name: string; nameLower: string };
export type ShopBrandToCreate = { shopId: string; name: string; nameLower: string };

// Older versions kept every added brand in the shared list. Each such brand
// moves to the shops that have phones saved under it (so their records and
// edit forms still show it) and leaves the shared list. A brand no shop has
// used — e.g. "Test Brand" — simply disappears.
export function planLegacyBrandMove(
  legacy: LegacyBrand[],
  shopsUsingBrand: (nameLower: string) => string[],
): { create: ShopBrandToCreate[]; deleteIds: string[] } {
  const create: ShopBrandToCreate[] = [];
  const deleteIds: string[] = [];
  legacy
    .filter(brand => !DEFAULT_BRAND_KEYS.includes(brand.nameLower))
    .forEach(brand => {
      Array.from(new Set(shopsUsingBrand(brand.nameLower))).forEach(shopId =>
        create.push({ shopId, name: brand.name, nameLower: brand.nameLower }),
      );
      deleteIds.push(brand.id);
    });
  return { create, deleteIds };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
