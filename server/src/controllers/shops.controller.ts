import type { Request, Response } from 'express';
import { Shop } from '../models/Shop';
import { fileToUrl } from '../upload/multerConfig';
import { getRazorpayClient, isTestPlanEnabled } from '../payments/razorpayClient';
import { Brand } from '../models/Brand';
import { refreshShopSubscription } from './subscription.controller';

function serializeShop(shop: InstanceType<typeof Shop>) {
  return {
    id: shop._id.toString(),
    shopName: shop.shopName,
    gstNumber: shop.gstNumber,
    address: shop.address,
    contactNumber: shop.contactNumber,
    logoUrl: shop.logoUrl,
    phoneNumber: shop.phoneNumber,
    profileCompleted: shop.profileCompleted ?? false,
    subscription: {
      status: shop.subscription?.status ?? 'trial',
      planId: shop.subscription?.planId ?? null,
      trialEndsAt: shop.subscription?.trialEndsAt ?? null,
      expiredOn: shop.subscription?.expiredOn ?? null,
      renewsOn: shop.subscription?.renewsOn ?? null,
      paymentMethod: shop.subscription?.paymentMethod ?? null,
      amount: shop.subscription?.amount ?? null,
      testPlanEnabled: isTestPlanEnabled(),
    },
  };
}

// Saves shop details and reports whether this completed the profile for the
// first time, i.e. a new shop account rather than a login or an edit. Reading
// the document as it was before the write keeps that check atomic.
async function saveProfile(shopId: unknown, update: Record<string, unknown>) {
  const before = await Shop.findByIdAndUpdate(shopId, update, { new: false });
  const shop = await Shop.findById(shopId);
  return { ...serializeShop(shop!), isNewRegistration: before?.profileCompleted !== true };
}

export async function getMe(req: Request, res: Response) {
  res.json(serializeShop(await refreshShopSubscription(req.shop!)));
}

export async function register(req: Request, res: Response) {
  const { shopName, gstNumber, address, contactNumber } = req.body as Record<string, string>;
  const logoUrl = await fileToUrl(req, req.file);

  const update: Record<string, unknown> = {
    shopName,
    gstNumber,
    address,
    contactNumber,
    profileCompleted: true,
  };
  if (logoUrl) {
    update.logoUrl = logoUrl;
  }

  // resolveShop has already created the shop document for this login.
  res.status(201).json(await saveProfile(req.shop!._id, update));
}

export async function updateMe(req: Request, res: Response) {
  const { shopName, gstNumber, address, contactNumber } = req.body as Record<string, string>;
  const logoUrl = await fileToUrl(req, req.file);

  const update: Record<string, unknown> = { profileCompleted: true };
  if (shopName !== undefined) update.shopName = shopName;
  if (gstNumber !== undefined) update.gstNumber = gstNumber;
  if (address !== undefined) update.address = address;
  if (contactNumber !== undefined) update.contactNumber = contactNumber;
  if (logoUrl) update.logoUrl = logoUrl;

  res.json(await saveProfile(req.shop!._id, update));
}

// Razorpay states in which the AutoPay mandate can still charge the dealer.
const CHARGEABLE_SUBSCRIPTION_STATES = ['created', 'authenticated', 'active', 'pending', 'halted'];

// Self-service account deletion (App Store guideline 5.1.1(v)), matching the
// published delete-account policy: the shop profile, login and the shop's own
// brands are removed. Phone purchase/sale records are kept for the retention
// period in the privacy policy. Any live Razorpay AutoPay is cancelled first so
// the dealer is never charged after deleting.
export async function deleteMe(req: Request, res: Response) {
  const shop = req.shop!;
  const subscriptionId = shop.subscription?.razorpaySubscriptionId;
  if (subscriptionId) {
    try {
      const razorpay = getRazorpayClient();
      const current = await razorpay.subscriptions.fetch(subscriptionId);
      if (CHARGEABLE_SUBSCRIPTION_STATES.includes(String(current.status))) {
        await razorpay.subscriptions.cancel(subscriptionId, false);
      }
    } catch (err) {
      console.error('Account deletion: could not cancel subscription', subscriptionId, err);
      res.status(502).json({
        error:
          'We could not cancel your subscription, so your account was not deleted. Please try again in a few minutes.',
      });
      return;
    }
  }

  await Brand.deleteMany({ shopId: shop._id });
  await Shop.deleteOne({ _id: shop._id });
  res.json({ ok: true });
}
