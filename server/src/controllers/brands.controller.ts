import type { Request, Response } from 'express';
import { Brand, brandsVisibleTo } from '../models/Brand';
import { brandKey } from '../utils/brandCatalog';

function serializeBrand(brand: InstanceType<typeof Brand>) {
  // custom: added by this shop (so it can remove it), not a default brand.
  return {
    id: brand._id.toString(),
    name: brand.name,
    custom: !!brand.shopId,
    active: brand.active !== false,
  };
}

// The defaults plus the brands this shop added; never another shop's brands.
export async function listBrands(req: Request, res: Response) {
  const brands = await Brand.find(brandsVisibleTo(req.shop!._id)).sort({ nameLower: 1 });
  res.json(brands.map(serializeBrand));
}

// A new brand belongs to the shop that adds it.
export async function createBrand(req: Request, res: Response) {
  const { name } = req.body as { name?: string };
  const trimmed = name?.trim();
  if (!trimmed) {
    res.status(400).json({ error: 'name is required' });
    return;
  }

  const nameLower = brandKey(trimmed);
  const shopId = req.shop!._id;
  const existing = await Brand.findOne({ nameLower, ...brandsVisibleTo(shopId) });
  if (existing) {
    res.status(409).json({
      error:
        existing.active === false
          ? 'This brand has been disabled by the admin and cannot be added again.'
          : 'Brand already exists',
    });
    return;
  }

  try {
    const brand = await Brand.create({ name: trimmed, nameLower, shopId });
    res.status(201).json(serializeBrand(brand));
  } catch (err: any) {
    // Two taps at once: the unique index stops the second.
    if (err?.code === 11000) {
      res.status(409).json({ error: 'Brand already exists' });
      return;
    }
    throw err;
  }
}

// A shop can remove a brand it added, never a default brand or another
// shop's. Phones saved under it keep the brand name, since it is stored on
// each phone as text.
export async function deleteBrand(req: Request, res: Response) {
  const brand = await Brand.findById(req.params.id).catch(() => null);
  if (!brand || (brand.shopId && !brand.shopId.equals(req.shop!._id))) {
    res.status(404).json({ error: 'Brand not found' });
    return;
  }
  if (!brand.shopId) {
    res.status(403).json({ error: 'Default brands cannot be removed' });
    return;
  }
  await brand.deleteOne();
  res.json({ ok: true });
}
