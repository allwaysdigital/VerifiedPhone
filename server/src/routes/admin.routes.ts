import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { requireAdminAuth } from '../middleware/requireAdminAuth';
import {
  addBrandAdmin,
  deleteBrandAdmin,
  getOverview,
  getShopAdmin,
  listBrandsAdmin,
  listDevicesAdmin,
  listShopPaymentsAdmin,
  listShops,
  listSubscriptionsAdmin,
  login,
  updateBrandAdmin,
  updateShop,
} from '../controllers/admin.controller';

const router = Router();

router.post('/login', asyncHandler(login));
router.get('/overview', requireAdminAuth, asyncHandler(getOverview));
router.get('/shops', requireAdminAuth, asyncHandler(listShops));
router.get('/shops/:id', requireAdminAuth, asyncHandler(getShopAdmin));
router.patch('/shops/:id', requireAdminAuth, asyncHandler(updateShop));
router.get('/shops/:id/payments', requireAdminAuth, asyncHandler(listShopPaymentsAdmin));
router.get('/subscriptions', requireAdminAuth, asyncHandler(listSubscriptionsAdmin));
router.get('/devices', requireAdminAuth, asyncHandler(listDevicesAdmin));
router.get('/brands', requireAdminAuth, asyncHandler(listBrandsAdmin));
router.post('/brands', requireAdminAuth, asyncHandler(addBrandAdmin));
router.patch('/brands/:id', requireAdminAuth, asyncHandler(updateBrandAdmin));
router.delete('/brands/:id', requireAdminAuth, asyncHandler(deleteBrandAdmin));

export default router;
