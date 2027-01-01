import type {
  BillingCycle,
  BillingCurrency,
  FreeITSMModuleId,
  SaasPlanCode,
  SubscriptionPlanDefinition,
} from '../types/itsm';

export const SAAS_GST_RATE_PERCENT = 18;
export const SAAS_TRIAL_DAYS = 14;

/**
 * Single master switch to keep all SaaS plans & pricing boarded up behind wooden planks
 * until Razorpay Payment Page links are connected. Flip to `false` to reveal everything.
 */
export const SAAS_PLANS_HIDDEN_BEHIND_WOOD = true;

export const ALL_MODULE_IDS: FreeITSMModuleId[] = [
  'watchtower',
  'dashboard',
  'incidents',
  'requests',
  'problems',
  'changes',
  'assets',
  'network_map',
  'inventory',
  'software',
  'tasks',
  'projects',
  'knowledge',
  'contracts',
  'domains',
  'status_page',
  'morning_checks',
  'calendar',
  'war_room',
  'lms',
  'wiki',
  'process_mapper',
  'workflow_management',
  'ticket_workflow',
  'custom_forms',
  'reports',
  'telephony',
  'billing',
  'database',
  'iam',
  'google_workspace',
];

function allModulesEnabled(): Record<FreeITSMModuleId, boolean> {
  return ALL_MODULE_IDS.reduce((acc, id) => {
    acc[id] = true;
    return acc;
  }, {} as Record<FreeITSMModuleId, boolean>);
}

function moduleSubset(...enabled: FreeITSMModuleId[]): Record<FreeITSMModuleId, boolean> {
  const allowed = new Set(enabled);
  return ALL_MODULE_IDS.reduce((acc, id) => {
    acc[id] = allowed.has(id);
    return acc;
  }, {} as Record<FreeITSMModuleId, boolean>);
}

export const SAAS_PLANS: SubscriptionPlanDefinition[] = [
  {
    code: 'community',
    name: 'Community',
    tagline: 'Self-hosted AGPL-3.0 open source forever',
    description:
      'Full data sovereignty on your own Docker or Kubernetes servers under AGPL-3.0-only WITH Appstore-exception.',
    edition: 'self_hosted',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    seatLimit: -1,
    maxAssets: -1,
    maxDailyAiCalls: 50,
    maxStorageGb: -1,
    slaUptimePercent: 'Self-managed',
    includedModules: allModulesEnabled(),
    features: [
      'Unlimited self-hosted agents & end users',
      'Full source code access (AGPL-3.0)',
      'PostgreSQL 16 RLS + Redis Docker stack',
      'Desktop (Win/macOS/Linux) & Android clients',
      'Bring-your-own Gemini API key',
      'Community forum & GitHub Issues support',
    ],
    ctaLabel: 'Deploy Self-Hosted',
  },
  {
    code: 'starter',
    name: 'Starter Cloud',
    tagline: 'Managed ITSM essentials for growing IT teams',
    description:
      'Zero-ops managed cloud hosting with isolated PostgreSQL Row-Level Security, incidents, requests, and SLA tracking.',
    edition: 'cloud',
    monthlyPriceInr: 2499,
    annualPriceInr: 23988, // ₹1,999/mo billed annually
    monthlyPriceUsd: 29,
    annualPriceUsd: 288, // $24/mo billed annually
    seatLimit: 15,
    maxAssets: 250,
    maxDailyAiCalls: 50,
    maxStorageGb: 25,
    slaUptimePercent: '99.5%',
    includedModules: moduleSubset(
      'watchtower',
      'dashboard',
      'incidents',
      'requests',
      'assets',
      'inventory',
      'tasks',
      'knowledge',
      'status_page',
      'calendar',
      'wiki',
      'reports',
      'billing',
      'iam'
    ),
    features: [
      'Up to 15 technician/agent seats',
      '250 managed IT assets & inventory items',
      'Incidents, Service Requests & SLA timers',
      'Knowledge Base, Wiki & Status Page',
      'Managed Cloud PostgreSQL RLS + daily backups',
      '50 advisory AI triage calls / day',
      'Razorpay GST-compliant invoicing',
    ],
    ctaLabel: 'Start 14-Day Free Trial',
  },
  {
    code: 'growth',
    name: 'Growth Cloud',
    tagline: 'Full ITIL, CMDB, CAB governance & AI workflows',
    description:
      'Everything mid-market IT teams need: Problem & CAB governance, CMDB topology, workflows, telephony, and Workspace apps.',
    edition: 'cloud',
    monthlyPriceInr: 7999,
    annualPriceInr: 76788, // ₹6,399/mo billed annually
    monthlyPriceUsd: 99,
    annualPriceUsd: 948, // $79/mo billed annually
    seatLimit: 75,
    maxAssets: 2500,
    maxDailyAiCalls: 250,
    maxStorageGb: 150,
    slaUptimePercent: '99.9%',
    includedModules: allModulesEnabled(),
    features: [
      'Up to 75 technician/agent seats',
      '2,500 CMDB assets & dependency topology',
      'Problem, Change & CAB voting governance',
      'Visual workflow & custom forms builder',
      'Google Workspace & Twilio CTI integrations',
      '250 advisory AI triage & risk calls / day',
      'Signed HMAC webhooks & 99.9% uptime SLA',
    ],
    isPopular: true,
    ctaLabel: 'Start 14-Day Free Trial',
  },
  {
    code: 'enterprise',
    name: 'Enterprise Cloud',
    tagline: 'Unlimited scale, dedicated isolation & priority SLA',
    description:
      'Dedicated multi-region cloud capacity, unlimited seats and CMDB scale, white-label portals, and priority engineering SLA.',
    edition: 'cloud',
    monthlyPriceInr: 24999,
    annualPriceInr: 239988, // ₹19,999/mo billed annually
    monthlyPriceUsd: 299,
    annualPriceUsd: 2988, // $249/mo billed annually
    seatLimit: -1,
    maxAssets: -1,
    maxDailyAiCalls: 2000,
    maxStorageGb: 1000,
    slaUptimePercent: '99.99%',
    includedModules: allModulesEnabled(),
    features: [
      'Unlimited agent seats & CMDB configuration items',
      'Dedicated data region (Mumbai / US / EU)',
      'White-label branding across all 4 portals',
      'Custom SSO/SAML, MFA enforcement & audit export',
      '2,000 advisory AI calls / day (or custom BYOK)',
      'Dedicated solutions engineer & 99.99% SLA',
      'Annual invoicing, PO & custom MSA support',
    ],
    ctaLabel: 'Start 14-Day Free Trial',
  },
];

export const SAAS_PLAN_BY_CODE: Record<SaasPlanCode, SubscriptionPlanDefinition> = SAAS_PLANS.reduce(
  (acc, p) => {
    acc[p.code] = p;
    return acc;
  },
  {} as Record<SaasPlanCode, SubscriptionPlanDefinition>
);

export const PLAN_DISPLAY_LABELS: Record<SaasPlanCode, 'Community' | 'Starter' | 'Growth' | 'Enterprise'> = {
  community: 'Community',
  starter: 'Starter',
  growth: 'Growth',
  enterprise: 'Enterprise',
};

export function planLabelToCode(planLabel?: string): SaasPlanCode {
  const norm = (planLabel || '').toLowerCase();
  if (norm.includes('community')) return 'community';
  if (norm.includes('starter')) return 'starter';
  if (norm.includes('growth')) return 'growth';
  return 'enterprise';
}

export function getDisplayMonthlyPrice(
  plan: SubscriptionPlanDefinition,
  cycle: BillingCycle,
  currency: BillingCurrency
): number {
  if (currency === 'INR') {
    return cycle === 'annual' ? Math.round(plan.annualPriceInr / 12) : plan.monthlyPriceInr;
  }
  return cycle === 'annual' ? Math.round(plan.annualPriceUsd / 12) : plan.monthlyPriceUsd;
}

export function getCycleTotalMinor(
  planCode: SaasPlanCode,
  cycle: BillingCycle,
  currency: BillingCurrency
): { subtotalMinor: number; taxMinor: number; totalMinor: number } {
  const plan = SAAS_PLAN_BY_CODE[planCode];
  if (currency === 'INR') {
    const subtotalMajor = cycle === 'annual' ? plan.annualPriceInr : plan.monthlyPriceInr;
    const subtotalMinor = subtotalMajor * 100;
    const taxMinor = subtotalMinor > 0 ? Math.round(subtotalMinor * (SAAS_GST_RATE_PERCENT / 100)) : 0;
    return { subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor };
  }
  const subtotalMajor = cycle === 'annual' ? plan.annualPriceUsd : plan.monthlyPriceUsd;
  const subtotalMinor = subtotalMajor * 100;
  return { subtotalMinor, taxMinor: 0, totalMinor: subtotalMinor };
}

export function formatMoney(amountMajor: number, currency: BillingCurrency): string {
  if (currency === 'INR') {
    return `₹${amountMajor.toLocaleString('en-IN')}`;
  }
  return `$${amountMajor.toLocaleString('en-US')}`;
}

export function formatMinorMoney(amountMinor: number, currency: BillingCurrency): string {
  const major = amountMinor / 100;
  if (currency === 'INR') {
    return `₹${major.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `$${major.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function readPublicEnv(key: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const fromVite = metaEnv?.[key];
  if (typeof fromVite === 'string' && fromVite.trim()) return fromVite.trim();
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    const fromNode = process.env[key]?.trim();
    if (fromNode) return fromNode;
  }
  return '';
}

export function isValidRazorpayPaymentPageUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname === 'pages.razorpay.com' || parsed.hostname === 'rzp.io';
  } catch {
    return false;
  }
}

/**
 * Returns the configured Razorpay Payment Page URL for a given plan, billing cycle, and currency.
 * Looks up cycle-specific env var first (e.g. VITE_RAZORPAY_PAGE_GROWTH_ANNUAL_INR),
 * then falls back to plan+currency env var (e.g. VITE_RAZORPAY_PAGE_GROWTH_INR).
 */
export function getRazorpayPaymentPageUrl(
  planCode: SaasPlanCode,
  cycle: BillingCycle,
  currency: BillingCurrency
): string {
  if (planCode === 'community') return '';
  const planKey = planCode.toUpperCase();
  const cycleKey = cycle.toUpperCase();
  const currKey = currency.toUpperCase();
  const specific = readPublicEnv(`VITE_RAZORPAY_PAGE_${planKey}_${cycleKey}_${currKey}`);
  if (isValidRazorpayPaymentPageUrl(specific)) return specific;
  const fallback = readPublicEnv(`VITE_RAZORPAY_PAGE_${planKey}_${currKey}`);
  if (isValidRazorpayPaymentPageUrl(fallback)) return fallback;
  return '';
}

export const COMPARISON_MATRIX_ROWS: Array<{
  category: string;
  label: string;
  community: string;
  starter: string;
  growth: string;
  enterprise: string;
}> = [
  { category: 'Hosting & SLA', label: 'Infrastructure', community: 'Self-Hosted Docker', starter: 'Managed Cloud', growth: 'Managed Cloud', enterprise: 'Dedicated Region' },
  { category: 'Hosting & SLA', label: 'Uptime SLA', community: 'Self-managed', starter: '99.5%', growth: '99.9%', enterprise: '99.99%' },
  { category: 'Capacity', label: 'Technician / Agent Seats', community: 'Unlimited', starter: 'Up to 15', growth: 'Up to 75', enterprise: 'Unlimited' },
  { category: 'Capacity', label: 'CMDB Assets & CI Records', community: 'Unlimited', starter: '250', growth: '2,500', enterprise: 'Unlimited' },
  { category: 'Capacity', label: 'Advisory AI Calls / Day', community: '50 (BYOK)', starter: '50', growth: '250', enterprise: '2,000' },
  { category: 'Capacity', label: 'Attachment Storage', community: 'Self-managed', starter: '25 GB', growth: '150 GB', enterprise: '1 TB' },
  { category: 'ITSM & ITIL', label: 'Incidents, Requests & SLA', community: 'Included', starter: 'Included', growth: 'Included', enterprise: 'Included' },
  { category: 'ITSM & ITIL', label: 'Problems & CAB Voting', community: 'Included', starter: '—', growth: 'Included', enterprise: 'Included' },
  { category: 'ITSM & ITIL', label: 'CMDB Network Map & Contracts', community: 'Included', starter: '—', growth: 'Included', enterprise: 'Included' },
  { category: 'Automation', label: 'Workflow & Forms Builder', community: 'Included', starter: '—', growth: 'Included', enterprise: 'Included' },
  { category: 'Integrations', label: 'Google Workspace & Twilio CTI', community: 'Included', starter: '—', growth: 'Included', enterprise: 'Included' },
  { category: 'Integrations', label: 'Signed HMAC Webhooks', community: 'Included', starter: '—', growth: 'Included', enterprise: 'Included' },
  { category: 'Security & Governance', label: 'PostgreSQL Row-Level Security', community: 'Included', starter: 'Included', growth: 'Included', enterprise: 'Included' },
  { category: 'Security & Governance', label: 'White-Label Portal Branding', community: 'Included', starter: 'Basic', growth: 'Full', enterprise: 'Full + Custom Domain' },
  { category: 'Billing & Support', label: 'Razorpay INR & Global USD', community: 'Voluntary Support', starter: 'GST Invoices', growth: 'GST Invoices', enterprise: 'GST / PO / MSA' },
  { category: 'Billing & Support', label: 'Support Channel', community: 'GitHub Community', starter: 'Email (24h)', growth: 'Priority (4h)', enterprise: 'Dedicated Engineer (1h)' },
];

export const SAAS_FAQ: Array<{ question: string; answer: string }> = [
  {
    question: 'Is SCRIBBLE-IT still open source under AGPL-3.0?',
    answer:
      'Yes. Our Open-Core Hybrid model keeps the complete self-hosted SCRIBBLE-IT platform free and open source under AGPL-3.0-only WITH Appstore-exception. Paid Cloud SaaS plans fund ongoing development and give teams managed PostgreSQL RLS hosting, automatic backups, SLAs, Razorpay billing, and priority support.',
  },
  {
    question: 'Can we pay in INR with GST invoices or USD globally?',
    answer:
      'Yes. Billing is powered by Razorpay supporting UPI, RuPay, Visa/Mastercard, NetBanking, and corporate cards. Indian organizations receive GST-compliant invoices (18% GST). International customers can switch to USD billing with 0% Indian GST export billing.',
  },
  {
    question: 'Do we need a credit card to start the 14-day Cloud trial?',
    answer:
      'No. Creating a workspace via /signup provisions an isolated tenant with a 14-day trial immediately—no card required. At any point you can upgrade via Razorpay, downgrade, or export your data to self-host on Community edition.',
  },
  {
    question: 'Can we migrate between Self-Hosted Community and Cloud SaaS?',
    answer:
      'Yes. Both editions run the exact same FastAPI + PostgreSQL 16 RLS schema and Alembic migrations, so moving between self-hosted Docker and managed SCRIBBLE-IT Cloud requires zero data remodeling.',
  },
  {
    question: 'What happens if we hit our agent seat or AI quota?',
    answer:
      'Existing tickets, assets, and data are never deleted or locked. Your workspace displays an in-app quota alert in Subscription & Billing so admins can upgrade tiers seamlessly without downtime.',
  },
];
