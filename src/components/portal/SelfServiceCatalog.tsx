import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Laptop,
  ShieldCheck,
  Wifi,
  AppWindow,
  LifeBuoy,
  Briefcase,
  FormInput,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  X,
  Search,
  Sparkles,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { CustomFormDefinition } from '../../types/itsm';
import { ENTERPRISE_EASE, StaggerItem, StaggerList } from '../common/MotionPrimitives';

export type CatalogCategoryId =
  | 'all'
  | 'it_support'
  | 'hardware'
  | 'software'
  | 'access'
  | 'network'
  | 'onboarding';

export interface CatalogTemplateItem {
  id: string;
  category: Exclude<CatalogCategoryId, 'all'>;
  name: string;
  summary: string;
  deliveryDays: number;
  cost: number;
  slaHint: string;
  popular?: boolean;
}

export const SELF_SERVICE_CATALOG_ITEMS: CatalogTemplateItem[] = [
  {
    id: 'CAT-HW-LAPTOP',
    category: 'hardware',
    name: 'Standard Developer / Corporate Laptop',
    summary: 'MDM-enrolled workstation pre-configured with corporate SSO and disk encryption.',
    deliveryDays: 3,
    cost: 1650,
    slaHint: 'Manager + IT Fulfillment',
    popular: true,
  },
  {
    id: 'CAT-HW-DOCK',
    category: 'hardware',
    name: 'USB-C Dock, 27" Monitor & Peripherals Kit',
    summary: 'Ergonomic desk setup with 4K display, Thunderbolt dock, keyboard, and mouse.',
    deliveryDays: 2,
    cost: 420,
    slaHint: '2 business days',
  },
  {
    id: 'CAT-SW-IDE',
    category: 'software',
    name: 'JetBrains / VS Code Enterprise License',
    summary: 'Assigned per-seat software license provisioned via Identity Directory.',
    deliveryDays: 1,
    cost: 240,
    slaHint: 'Same-day fulfillment',
    popular: true,
  },
  {
    id: 'CAT-SW-OFFICE',
    category: 'software',
    name: 'Productivity & Workspace Suite Seat',
    summary: 'Enterprise email, docs, spreadsheets, and secure cloud drive quota.',
    deliveryDays: 1,
    cost: 180,
    slaHint: 'Automated approval',
  },
  {
    id: 'CAT-ACC-MFA',
    category: 'access',
    name: 'Hardware Security Key / MFA Reset',
    summary: 'FIDO2 hardware token provisioning or secondary authenticator enrollment.',
    deliveryDays: 1,
    cost: 55,
    slaHint: 'Security review (< 4h)',
    popular: true,
  },
  {
    id: 'CAT-ACC-REPO',
    category: 'access',
    name: 'Production Cloud / Application Role Access',
    summary: 'Time-bound RBAC role elevation with manager and IAM security sign-off.',
    deliveryDays: 1,
    cost: 0,
    slaHint: 'IAM Governance Review',
  },
  {
    id: 'CAT-NET-VPN',
    category: 'network',
    name: 'Zero-Trust WireGuard VPN Profile',
    summary: 'Provision encrypted remote network certificate for managed laptop or mobile.',
    deliveryDays: 1,
    cost: 0,
    slaHint: 'Instant / Same-day',
    popular: true,
  },
  {
    id: 'CAT-NET-TRAVEL',
    category: 'network',
    name: 'International Roaming & Travel eSIM',
    summary: 'Temporary corporate data plan and conditional access travel exception.',
    deliveryDays: 2,
    cost: 95,
    slaHint: '48 hours prior to travel',
  },
  {
    id: 'CAT-SUP-TUNE',
    category: 'it_support',
    name: '1-on-1 IT Desk Consultation & Tune-Up',
    summary: 'Schedule a 30-minute remote or deskside diagnostic session with IT Support.',
    deliveryDays: 1,
    cost: 0,
    slaHint: 'Next business slot',
  },
  {
    id: 'CAT-ONB-HIRE',
    category: 'onboarding',
    name: 'New Team Member Onboarding Bundle',
    summary: 'Starter laptop, corporate SSO account, badge access, and workspace apps.',
    deliveryDays: 3,
    cost: 1850,
    slaHint: '3 business days',
  },
];

const CATEGORIES: { id: CatalogCategoryId; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'all', label: 'All Services', Icon: Sparkles },
  { id: 'it_support', label: 'IT Support', Icon: LifeBuoy },
  { id: 'hardware', label: 'Hardware & Devices', Icon: Laptop },
  { id: 'software', label: 'Software & Licenses', Icon: AppWindow },
  { id: 'access', label: 'Access & Identity', Icon: ShieldCheck },
  { id: 'network', label: 'Network & VPN', Icon: Wifi },
  { id: 'onboarding', label: 'Onboarding & Facilities', Icon: Briefcase },
];

interface SelfServiceCatalogProps {
  externalSearch?: string;
  onRequestCreated?: (requestId: string, itemLabel: string, itemId: string) => void;
}

export const SelfServiceCatalog: React.FC<SelfServiceCatalogProps> = ({
  externalSearch = '',
  onRequestCreated,
}) => {
  const {
    currentUser,
    activeTenant,
    customForms,
    isModuleEnabled,
    createServiceRequest,
    submitCustomFormToRequest,
  } = useITSM();

  const [selectedCategory, setSelectedCategory] = useState<CatalogCategoryId>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [wizardItem, setWizardItem] = useState<CatalogTemplateItem | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardDepartment, setWizardDepartment] = useState(currentUser.department || 'Operations');
  const [wizardJustification, setWizardJustification] = useState('');
  const [wizardUrgency, setWizardUrgency] = useState<'standard' | 'urgent'>('standard');

  // Custom intake form modal state
  const [activeCustomForm, setActiveCustomForm] = useState<CustomFormDefinition | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  // "I Need Something Else" modal state
  const [showSomethingElse, setShowSomethingElse] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState('peripherals');
  const [customDetails, setCustomDetails] = useState('');
  const [customCost, setCustomCost] = useState(0);

  const currencySymbol =
    activeTenant.currency === 'GBP' ? '£' : activeTenant.currency === 'EUR' ? '€' : '$';

  const query = (localSearch || externalSearch).trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return SELF_SERVICE_CATALOG_ITEMS.filter(item => {
      const catMatch = selectedCategory === 'all' || item.category === selectedCategory;
      const textMatch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return catMatch && textMatch;
    });
  }, [selectedCategory, query]);

  const publishedForms = useMemo(() => {
    if (!isModuleEnabled('custom_forms')) return [];
    return customForms.filter(
      f =>
        f.publishedToPortal &&
        (!query ||
          f.title.toLowerCase().includes(query) ||
          f.category.toLowerCase().includes(query))
    );
  }, [customForms, isModuleEnabled, query]);

  const startWizard = (item: CatalogTemplateItem) => {
    setWizardItem(item);
    setWizardStep(1);
    setWizardDepartment(currentUser.department || 'Operations');
    setWizardJustification('');
    setWizardUrgency('standard');
  };

  const handleConfirmWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wizardItem) return;
    const req = createServiceRequest({
      catalogItemId: wizardItem.id,
      catalogItemName: wizardItem.name,
      description: `[${wizardUrgency.toUpperCase()}] ${
        wizardJustification.trim() || wizardItem.summary
      }`,
      department: wizardDepartment.trim() || currentUser.department,
      cost: wizardItem.cost,
      deliveryEstimateDays:
        wizardUrgency === 'urgent' ? Math.max(1, wizardItem.deliveryDays - 1) : wizardItem.deliveryDays,
    });
    setWizardItem(null);
    onRequestCreated?.(req.id, wizardItem.name, wizardItem.id);
  };

  const handleOpenCustomForm = (form: CustomFormDefinition) => {
    const defaults: Record<string, string> = {};
    form.fields.forEach(f => {
      defaults[f.id] = f.type === 'select' && f.options?.length ? f.options[0] : '';
    });
    setFormValues(defaults);
    setActiveCustomForm(form);
  };

  const handleSubmitCustomForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomForm) return;
    const req = submitCustomFormToRequest(activeCustomForm.id, formValues);
    const title = activeCustomForm.title;
    setActiveCustomForm(null);
    onRequestCreated?.(req.id, title, activeCustomForm.id);
  };

  const handleSubmitSomethingElse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const req = createServiceRequest({
      catalogItemId: 'CAT-SOMETHING-ELSE',
      catalogItemName: `Custom Request: ${customTitle.trim()}`,
      description: `[Category: ${customCategory.toUpperCase()}] ${
        customDetails.trim() || 'Submitted via Self-Service custom request intake.'
      }`,
      cost: customCost,
      deliveryEstimateDays: 3,
    });
    const title = customTitle.trim();
    setCustomTitle('');
    setCustomDetails('');
    setCustomCost(0);
    setShowSomethingElse(false);
    onRequestCreated?.(req.id, title, 'CAT-SOMETHING-ELSE');
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header & Search Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-neutral-100">Enterprise Service Catalog</h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Request pre-approved hardware, software licenses, identity access, or custom support for{' '}
            <span className="text-neutral-200 font-medium">{activeTenant.name}</span>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
              placeholder="Filter catalog services..."
              className="w-full min-h-[38px] rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 pl-8 pr-7 py-1.5 text-xs focus:border-sky-500/60 focus:outline-none"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSomethingElse(true)}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>I Need Something Else</span>
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map(cat => {
          const Icon = cat.Icon;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 whitespace-nowrap transition-colors shrink-0 ${
                active
                  ? 'border-sky-500/70 bg-sky-950/40 text-sky-300 font-semibold'
                  : 'border-neutral-800 bg-neutral-900/60 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-400' : 'text-neutral-500'}`} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Published Tenant Custom Forms */}
      {publishedForms.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-neutral-800 pb-2">
            <span className="font-semibold text-neutral-200 flex items-center gap-2">
              <FormInput className="w-3.5 h-3.5 text-cyan-400" />
              <span>Organization Custom Intake Forms</span>
            </span>
            <span className="text-[11px] text-neutral-500 tabular-nums">
              {publishedForms.length} published
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {publishedForms.map(form => (
              <div
                key={form.id}
                className="enterprise-card p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] text-cyan-400 font-semibold uppercase tracking-wider">
                    {form.category} · {form.fields.length} fields
                  </div>
                  <div className="text-sm font-semibold text-neutral-100 mt-1">{form.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenCustomForm(form)}
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Open Intake Form</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Catalog Cards */}
      {filteredItems.length === 0 ? (
        <div className="enterprise-card p-8 text-center space-y-3">
          <div className="text-sm font-semibold text-neutral-200">
            No matching catalog items found
          </div>
          <p className="text-xs text-neutral-400 max-w-md mx-auto">
            Can&apos;t find what you need? Use our custom intake channel to request any hardware, software, or access.
          </p>
          <button
            type="button"
            onClick={() => setShowSomethingElse(true)}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit Custom Request</span>
          </button>
        </div>
      ) : (
        <StaggerList className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const catMeta = CATEGORIES.find(c => c.id === item.category) || CATEGORIES[0];
            const CatIcon = catMeta.Icon;
            return (
              <StaggerItem key={item.id}>
                <div className="enterprise-card p-5 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-400">
                        <CatIcon className="w-3.5 h-3.5" />
                        <span>{catMeta.label}</span>
                      </div>
                      <span className="text-[11px] text-neutral-500 tabular-nums font-mono-strict">
                        {item.cost > 0 ? `${currencySymbol}${item.cost.toLocaleString()}` : 'Included'}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-neutral-100 leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-xs text-neutral-400 leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-neutral-500 flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3 h-3 text-neutral-500 shrink-0" />
                      <span>
                        {item.deliveryDays}d · {item.slaHint}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => startWizard(item)}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-sky-600 border border-neutral-700 hover:border-sky-500 text-neutral-100 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <span>Request</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}

      {/* Guided 3-Step Request Submission Modal */}
      <AnimatePresence>
        {wizardItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="w-full max-w-xl rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-sky-400 font-semibold uppercase tracking-wider">
                    Guided Service Request · Step {wizardStep} of 3
                  </div>
                  <h3 className="text-base font-bold text-neutral-100 mt-0.5">{wizardItem.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWizardItem(null)}
                  className="p-1.5 rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                  aria-label="Close wizard"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step Progress Bar */}
              <div className="grid grid-cols-3 gap-1 px-5 pt-3 text-[11px]">
                {[
                  { step: 1, label: '1. Overview' },
                  { step: 2, label: '2. Details' },
                  { step: 3, label: '3. Confirm' },
                ].map(s => (
                  <div
                    key={s.step}
                    className={`py-1.5 text-center rounded-md border font-medium transition-colors ${
                      wizardStep === s.step
                        ? 'border-sky-500/60 bg-sky-950/40 text-sky-300 font-semibold'
                        : wizardStep > s.step
                        ? 'border-emerald-800/60 bg-emerald-950/20 text-emerald-400'
                        : 'border-neutral-800/60 text-neutral-500'
                    }`}
                  >
                    {s.label}
                  </div>
                ))}
              </div>

              <form onSubmit={handleConfirmWizard} className="p-5 space-y-4 text-xs">
                {wizardStep === 1 && (
                  <div className="space-y-4">
                    <p className="text-neutral-300 leading-relaxed">{wizardItem.summary}</p>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="enterprise-subsurface p-3">
                        <div className="text-[10px] text-neutral-500 uppercase">Estimated Cost</div>
                        <div className="text-sm font-bold text-neutral-100 mt-0.5 tabular-nums">
                          {wizardItem.cost > 0
                            ? `${currencySymbol}${wizardItem.cost.toLocaleString()}`
                            : 'Free / Included'}
                        </div>
                      </div>
                      <div className="enterprise-subsurface p-3">
                        <div className="text-[10px] text-neutral-500 uppercase">Delivery Target</div>
                        <div className="text-sm font-bold text-neutral-100 mt-0.5 tabular-nums">
                          {wizardItem.deliveryDays} business day(s)
                        </div>
                      </div>
                      <div className="enterprise-subsurface p-3">
                        <div className="text-[10px] text-neutral-500 uppercase">Workflow</div>
                        <div className="text-xs font-semibold text-sky-400 mt-1">
                          {wizardItem.slaHint}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-neutral-400 mb-1">
                          Department / Cost Center *
                        </label>
                        <input
                          type="text"
                          required
                          value={wizardDepartment}
                          onChange={e => setWizardDepartment(e.target.value)}
                          className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-neutral-400 mb-1">Priority</label>
                        <select
                          value={wizardUrgency}
                          onChange={e => setWizardUrgency(e.target.value as 'standard' | 'urgent')}
                          className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none"
                        >
                          <option value="standard">Standard Fulfillment</option>
                          <option value="urgent">Expedited (Onboarding / Blocked)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Business Reason & Delivery Notes
                      </label>
                      <textarea
                        rows={3}
                        value={wizardJustification}
                        onChange={e => setWizardJustification(e.target.value)}
                        placeholder="Add shipping office, required permissions, or project notes..."
                        className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                )}

                {wizardStep === 3 && (
                  <div className="space-y-3">
                    <div className="enterprise-subsurface p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Requested Item</span>
                        <span className="font-semibold text-neutral-100">{wizardItem.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Requester</span>
                        <span className="text-neutral-200">{currentUser.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Department</span>
                        <span className="text-neutral-200">{wizardDepartment}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Approval Routing</span>
                        <span className="text-sky-400 font-medium">
                          Manager → Security → IT Fulfillment
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-neutral-800">
                  {wizardStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setWizardStep(prev => (prev === 3 ? 2 : 1))}
                      className="px-3.5 py-2 rounded-lg border border-neutral-700 text-neutral-300 hover:bg-neutral-900 text-xs font-medium"
                    >
                      Back
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setWizardItem(null)}
                      className="px-3.5 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-neutral-200 text-xs"
                    >
                      Cancel
                    </button>
                  )}

                  {wizardStep < 3 ? (
                    <button
                      type="button"
                      onClick={() => setWizardStep(prev => (prev === 1 ? 2 : 3))}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Submit Service Request</span>
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Intake Form Modal */}
      <AnimatePresence>
        {activeCustomForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="w-full max-w-2xl rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleSubmitCustomForm} className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div>
                    <div className="text-[11px] text-cyan-400 uppercase font-semibold">
                      {activeCustomForm.category} Intake
                    </div>
                    <h3 className="font-bold text-neutral-100 text-base">{activeCustomForm.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCustomForm(null)}
                    className="p-1.5 rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-1">
                  {activeCustomForm.fields.map(field => (
                    <div key={field.id} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                      <label className="text-[11px] text-neutral-400 block mb-1">
                        {field.label} {field.required && <span className="text-rose-500">*</span>}
                      </label>
                      {field.type === 'select' ? (
                        <select
                          value={formValues[field.id] || ''}
                          onChange={e =>
                            setFormValues(prev => ({ ...prev, [field.id]: e.target.value }))
                          }
                          required={field.required}
                          className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-2.5 py-2 text-xs text-neutral-200 focus:outline-none"
                        >
                          {(field.options || []).map(opt => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={formValues[field.id] || ''}
                          onChange={e =>
                            setFormValues(prev => ({ ...prev, [field.id]: e.target.value }))
                          }
                          required={field.required}
                          className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-2.5 py-2 text-xs text-neutral-200 focus:outline-none"
                        />
                      ) : field.type === 'checkbox' ? (
                        <label className="flex items-center gap-2 text-xs text-neutral-300 pt-1">
                          <input
                            type="checkbox"
                            checked={formValues[field.id] === 'true'}
                            onChange={e =>
                              setFormValues(prev => ({
                                ...prev,
                                [field.id]: e.target.checked ? 'true' : 'false',
                              }))
                            }
                            className="accent-sky-500"
                          />
                          <span>Confirm</span>
                        </label>
                      ) : (
                        <input
                          type={field.type}
                          value={formValues[field.id] || ''}
                          onChange={e =>
                            setFormValues(prev => ({ ...prev, [field.id]: e.target.value }))
                          }
                          required={field.required}
                          className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-2.5 py-2 text-xs text-neutral-200 focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setActiveCustomForm(null)}
                    className="px-3.5 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                  >
                    Submit Intake Request
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* "I Need Something Else" Modal */}
      <AnimatePresence>
        {showSomethingElse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
              className="w-full max-w-xl rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl overflow-hidden"
            >
              <form onSubmit={handleSubmitSomethingElse} className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <div>
                    <div className="text-[11px] text-sky-400 uppercase font-semibold">
                      Custom Catalogue
                    </div>
                    <h3 className="font-bold text-neutral-100 text-base">I Need Something Else</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSomethingElse(false)}
                    className="p-1.5 rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      What do you need? *
                    </label>
                    <input
                      type="text"
                      required
                      value={customTitle}
                      onChange={e => setCustomTitle(e.target.value)}
                      placeholder="Describe unlisted hardware, software, or special access..."
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">Category</label>
                    <select
                      value={customCategory}
                      onChange={e => setCustomCategory(e.target.value)}
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:outline-none"
                    >
                      <option value="peripherals">Peripherals</option>
                      <option value="consumables">Consumables</option>
                      <option value="hardware">Hardware</option>
                      <option value="software">Software</option>
                      <option value="access">Access / Permissions</option>
                      <option value="others">Others</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Business Justification & Delivery Location
                    </label>
                    <textarea
                      rows={3}
                      value={customDetails}
                      onChange={e => setCustomDetails(e.target.value)}
                      placeholder="Specify quantities, specs, office location, or project need..."
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-neutral-400 mb-1">
                      Est. Cost ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={customCost}
                      onChange={e => setCustomCost(Number(e.target.value) || 0)}
                      className="w-full rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2 text-xs text-neutral-100 focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setShowSomethingElse(false)}
                    className="px-3.5 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                  >
                    Submit Custom Request
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
