import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  COMPARISON_MATRIX_ROWS,
  PLAN_DISPLAY_LABELS,
  SAAS_FAQ,
  SAAS_GST_RATE_PERCENT,
  SAAS_PLANS,
  SAAS_PLAN_BY_CODE,
  formatMinorMoney,
  formatMoney,
  getCycleTotalMinor,
  getDisplayMonthlyPrice,
  getRazorpayPaymentPageUrl,
  isValidRazorpayPaymentPageUrl,
  planLabelToCode,
} from '../../src/data/saasPlans';
import {
  NAV_MODULES_BY_ID,
  canAccessNavId,
  canAccessRoutePath,
  getAccessibleNavSections,
} from '../../packages/rbac/src/navigationAccess';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

test('Open-Core Hybrid SaaS plan catalog defines 4 tiers with valid INR/USD pricing', () => {
  assert.equal(SAAS_PLANS.length, 4);
  assert.equal(SAAS_PLAN_BY_CODE.community.edition, 'self_hosted');
  assert.equal(SAAS_PLAN_BY_CODE.community.monthlyPriceInr, 0);
  assert.equal(SAAS_PLAN_BY_CODE.community.monthlyPriceUsd, 0);

  assert.equal(SAAS_PLAN_BY_CODE.growth.isPopular, true);
  assert.ok(SAAS_PLAN_BY_CODE.starter.monthlyPriceInr < SAAS_PLAN_BY_CODE.growth.monthlyPriceInr);
  assert.ok(SAAS_PLAN_BY_CODE.growth.monthlyPriceInr < SAAS_PLAN_BY_CODE.enterprise.monthlyPriceInr);

  // Annual price per month must always be strictly less than monthly rate for paid plans
  for (const code of ['starter', 'growth', 'enterprise'] as const) {
    const plan = SAAS_PLAN_BY_CODE[code];
    assert.ok(getDisplayMonthlyPrice(plan, 'annual', 'INR') < plan.monthlyPriceInr);
    assert.ok(getDisplayMonthlyPrice(plan, 'annual', 'USD') < plan.monthlyPriceUsd);
  }
});

test('GST applies to domestic INR SaaS billing and is zero-rated for USD exports', () => {
  const inr = getCycleTotalMinor('growth', 'monthly', 'INR');
  assert.equal(inr.subtotalMinor, 799900);
  assert.equal(inr.taxMinor, Math.round(799900 * (SAAS_GST_RATE_PERCENT / 100)));
  assert.equal(inr.totalMinor, inr.subtotalMinor + inr.taxMinor);

  const usd = getCycleTotalMinor('growth', 'monthly', 'USD');
  assert.equal(usd.subtotalMinor, 9900);
  assert.equal(usd.taxMinor, 0);
  assert.equal(usd.totalMinor, 9900);

  assert.equal(formatMoney(2499, 'INR'), '₹2,499');
  assert.equal(formatMoney(29, 'USD'), '$29');
  assert.match(formatMinorMoney(inr.totalMinor, 'INR'), /^₹/);
  assert.equal(formatMinorMoney(9900, 'USD'), '$99.00');
});

test('Plan label mapping and comparison matrix cover all SaaS tiers', () => {
  assert.equal(planLabelToCode('Community'), 'community');
  assert.equal(planLabelToCode('Starter Cloud'), 'starter');
  assert.equal(planLabelToCode('Growth'), 'growth');
  assert.equal(planLabelToCode('Enterprise'), 'enterprise');
  assert.equal(PLAN_DISPLAY_LABELS.growth, 'Growth');
  assert.ok(COMPARISON_MATRIX_ROWS.length >= 12);
  assert.ok(SAAS_FAQ.length >= 4);
});

test('SaaS Control Tower is strictly Super Admin exclusive and preserves 9 nav sections', () => {
  assert.ok(NAV_MODULES_BY_ID.saas_dashboard);
  assert.equal(NAV_MODULES_BY_ID.saas_dashboard.path, '/system/saas');

  const superAdminCtx = {
    role: 'admin' as const,
    portalType: 'super_admin' as const,
    isSuperAdmin: true,
    isIamPortal: false,
    hasPermission: () => true,
    isModuleEnabled: () => true,
  };
  const employeeCtx = {
    role: 'technician' as const,
    portalType: 'employee' as const,
    isSuperAdmin: false,
    isIamPortal: false,
    hasPermission: (scope: string) => scope === 'incidents:read',
    isModuleEnabled: () => true,
  };

  assert.equal(getAccessibleNavSections(superAdminCtx).length, 9);
  assert.equal(canAccessNavId('saas_dashboard', superAdminCtx), true);
  assert.equal(canAccessRoutePath('/system/saas', superAdminCtx), true);
  assert.equal(canAccessNavId('saas_dashboard', employeeCtx), false);
  assert.equal(canAccessRoutePath('/system/saas', employeeCtx), false);
});

test('SaaS routes and sitemap entries are wired cleanly without breaking brand wording', () => {
  const appTsx = fs.readFileSync(path.join(REPO_ROOT, 'src', 'App.tsx'), 'utf8');
  const sitemap = fs.readFileSync(path.join(REPO_ROOT, 'public', 'sitemap.xml'), 'utf8');
  const pricingPage = fs.readFileSync(path.join(REPO_ROOT, 'src', 'pages', 'public', 'PricingPage.tsx'), 'utf8');
  const signupPage = fs.readFileSync(path.join(REPO_ROOT, 'src', 'pages', 'auth', 'SignupPage.tsx'), 'utf8');

  assert.match(appTsx, /path="\/pricing"/);
  assert.match(appTsx, /path="\/signup"/);
  assert.match(appTsx, /path="\/system\/saas"/);
  assert.match(sitemap, /\.in\/pricing\//);
  assert.match(sitemap, /\.in\/signup\//);
  assert.doesNotMatch(pricingPage, /Formerly Njure Group/);
  assert.doesNotMatch(signupPage, /Formerly Njure Group/);
});

test('Razorpay Payment Page resolver only accepts HTTPS pages.razorpay.com or rzp.io URLs', () => {
  assert.equal(isValidRazorpayPaymentPageUrl('https://rzp.io/rzp/Njuretech'), true);
  assert.equal(isValidRazorpayPaymentPageUrl('https://pages.razorpay.com/scribbleit-growth'), true);
  assert.equal(isValidRazorpayPaymentPageUrl('http://rzp.io/insecure'), false);
  assert.equal(isValidRazorpayPaymentPageUrl('https://evil.example.com/fake'), false);
  assert.equal(isValidRazorpayPaymentPageUrl(''), false);

  const prevFallback = process.env.VITE_RAZORPAY_PAGE_GROWTH_INR;
  const prevSpecific = process.env.VITE_RAZORPAY_PAGE_GROWTH_ANNUAL_INR;
  try {
    process.env.VITE_RAZORPAY_PAGE_GROWTH_INR = 'https://rzp.io/l/growth-monthly';
    process.env.VITE_RAZORPAY_PAGE_GROWTH_ANNUAL_INR = 'https://pages.razorpay.com/growth-annual';
    assert.equal(
      getRazorpayPaymentPageUrl('growth', 'monthly', 'INR'),
      'https://rzp.io/l/growth-monthly'
    );
    assert.equal(
      getRazorpayPaymentPageUrl('growth', 'annual', 'INR'),
      'https://pages.razorpay.com/growth-annual'
    );
    assert.equal(getRazorpayPaymentPageUrl('community', 'monthly', 'INR'), '');
  } finally {
    if (prevFallback === undefined) delete process.env.VITE_RAZORPAY_PAGE_GROWTH_INR;
    else process.env.VITE_RAZORPAY_PAGE_GROWTH_INR = prevFallback;
    if (prevSpecific === undefined) delete process.env.VITE_RAZORPAY_PAGE_GROWTH_ANNUAL_INR;
    else process.env.VITE_RAZORPAY_PAGE_GROWTH_ANNUAL_INR = prevSpecific;
  }
});

test('SaaS plans are concealed behind WoodenCoverOverlay while Payment Pages are pending', () => {
  for (const rel of [
    'src/pages/public/PricingPage.tsx',
    'src/pages/auth/SignupPage.tsx',
    'src/components/billing/SubscriptionPanel.tsx',
  ]) {
    const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    assert.match(content, /WoodenCoverOverlay/, `${rel} should render WoodenCoverOverlay`);
    assert.match(content, /SAAS_PLANS_HIDDEN_BEHIND_WOOD/, `${rel} should use SAAS_PLANS_HIDDEN_BEHIND_WOOD`);
  }
  const plansSrc = fs.readFileSync(path.join(REPO_ROOT, 'src', 'data', 'saasPlans.ts'), 'utf8');
  assert.match(plansSrc, /export const SAAS_PLANS_HIDDEN_BEHIND_WOOD\s*=\s*true/);
});
