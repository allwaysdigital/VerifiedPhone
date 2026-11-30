import { Schema, Types, model } from 'mongoose';
import {
  DEFAULT_BRAND_NAMES,
  DEFAULT_BRAND_KEYS,
  escapeRegex,
  planLegacyBrandMove,
} from '../utils/brandCatalog';
import { Device } from './Device';

export { DEFAULT_BRAND_NAMES } from '../utils/brandCatalog';

// shopId null = a default brand every shop sees. Otherwise the brand was
// added by that shop and only that shop sees it.
const brandSchema = new Schema(
  {
    name: { type: String, required: true },
    nameLower: { type: String, required: true },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', default: null },
    // Admin can deactivate a shop-added brand; the shop then can't pick it
    // for new purchases. Default brands are always active.
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// A name can exist once in the defaults and once per shop.
brandSchema.index({ shopId: 1, nameLower: 1 }, { unique: true });

export const Brand = model('Brand', brandSchema);

// The brands a shop sees: the defaults plus its own.
export function brandsVisibleTo(shopId: Types.ObjectId) {
  return { $or: [{ shopId: null }, { shopId }] };
}

// Runs on every server start. After the first run it only creates the
// per-shop index if missing: the default list is then managed from the admin
// panel, so it is never re-seeded or re-shaped here.
export async function migrateBrandCatalog(): Promise<void> {
  // Replaces the old "name unique across everyone" index with the per-shop one.
  await Brand.syncIndexes();

  // Records from before brands were per shop have no shopId field at all.
  // Default names among them become defaults (spelled as in the list, e.g.
  // "VIVO" → "Vivo"); any other brand moves to the shops that have phones
  // under it, and an unused one (e.g. "Test Brand") is dropped.
  const legacy = await Brand.find({ shopId: { $exists: false } });
  if (legacy.length > 0) {
    const defaultsByKey = new Map(DEFAULT_BRAND_NAMES.map(name => [name.toLowerCase(), name]));
    await Promise.all(
      legacy
        .filter(brand => defaultsByKey.has(brand.nameLower))
        .map(brand =>
          Brand.updateOne(
            { _id: brand._id },
            { $set: { shopId: null, name: defaultsByKey.get(brand.nameLower)! } },
          ),
        ),
    );

    const custom = legacy.filter(brand => !DEFAULT_BRAND_KEYS.includes(brand.nameLower));
    const usage = new Map<string, string[]>();
    await Promise.all(
      custom.map(async brand => {
        const shopIds = await Device.distinct('shopId', {
          brand: { $regex: `^${escapeRegex(brand.name.trim())}$`, $options: 'i' },
        });
        usage.set(brand.nameLower, shopIds.map(String));
      }),
    );
    const plan = planLegacyBrandMove(
      custom.map(b => ({ id: b._id.toString(), name: b.name, nameLower: b.nameLower })),
      nameLower => usage.get(nameLower) ?? [],
    );
    await Promise.all(
      plan.create.map(b =>
        Brand.updateOne(
          { shopId: new Types.ObjectId(b.shopId), nameLower: b.nameLower },
          { $setOnInsert: { name: b.name } },
          { upsert: true },
        ),
      ),
    );
    await Brand.deleteMany({ _id: { $in: plan.deleteIds } });
  }

  // A brand-new database starts with the default list.
  if ((await Brand.countDocuments({ shopId: null })) === 0) {
    await Brand.insertMany(
      DEFAULT_BRAND_NAMES.map(name => ({ name, nameLower: name.toLowerCase(), shopId: null })),
    );
  }
}
