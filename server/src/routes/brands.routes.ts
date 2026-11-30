import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { resolveShop } from '../middleware/resolveShop';
import { asyncHandler } from '../utils/asyncHandler';
import { createBrand, deleteBrand, listBrands } from '../controllers/brands.controller';

const router = Router();

router.get('/', requireAuth, asyncHandler(resolveShop), asyncHandler(listBrands));
router.post('/', requireAuth, asyncHandler(resolveShop), asyncHandler(createBrand));
router.delete('/:id', requireAuth, asyncHandler(resolveShop), asyncHandler(deleteBrand));

export default router;
