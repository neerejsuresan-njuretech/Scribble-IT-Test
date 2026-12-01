import React from 'react';
import {
  UserCircle2,
  Building2,
  ShieldCheck,
  Lock,
  Laptop,
  Receipt,
  Sun,
  Moon,
  Mail,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import { MinimalStatus } from '../common/DotMatrixDisplay';

export const SelfServiceProfilePanel: React.FC = () => {
  const {
    currentUser,
    authSession,
    activeTenant,
    isManagedDeviceVerified,
    assets,
    invoices,
    theme,
    toggleTheme,
  } = useITSM();

  const currencySymbol =
    activeTenant.currency === 'GBP' ? '£' : activeTenant.currency === 'EUR' ? '€' : '$';

  const myAssets = assets.filter(
    a => (a.assignedTo || '').toLowerCase() === currentUser.name.toLowerCase()
  );
  const myInvoices = invoices.filter(
    inv =>
      inv.customerEmail.toLowerCase() === currentUser.email.toLowerCase() ||
      inv.customerName.toLowerCase() === currentUser.name.toLowerCase()
  );

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h2 className="text-lg font-bold text-neutral-100">Employee Profile & Assigned Devices</h2>
        <p className="text-xs text-neutral-400 mt-0.5">
          View your corporate identity, device trust compliance, assigned hardware, and workspace preferences.
        </p>
      </div>

      {/* Identity & Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 enterprise-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-sky-950/50 border border-sky-700/50 flex items-center justify-center text-sky-400 font-bold text-base">
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-100">{currentUser.name}</h3>
                <div className="text-xs text-neutral-400 flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-neutral-500" />
                  <span>{currentUser.email}</span>
                </div>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                isManagedDeviceVerified
                  ? 'border-emerald-700/70 bg-emerald-950/30 text-emerald-400'
                  : 'border-amber-700/70 bg-amber-950/30 text-amber-400'
              }`}
            >
              {isManagedDeviceVerified ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>{isManagedDeviceVerified ? 'MDM Device Verified' : 'Unmanaged Session'}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="enterprise-subsurface p-3">
              <div className="text-[10px] text-neutral-500 uppercase">Department</div>
              <div className="font-semibold text-neutral-100 mt-0.5">
                {currentUser.department || 'General'}
              </div>
            </div>
            <div className="enterprise-subsurface p-3">
              <div className="text-[10px] text-neutral-500 uppercase">Organization</div>
              <div className="font-semibold text-neutral-100 mt-0.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{activeTenant.name}</span>
              </div>
            </div>
            <div className="enterprise-subsurface p-3">
              <div className="text-[10px] text-neutral-500 uppercase">Auth Channel</div>
              <div className="font-semibold text-neutral-100 mt-0.5 uppercase">
                {authSession?.authMethod?.replace('_', ' ') || 'Portal Login'}
              </div>
            </div>
          </div>
        </div>

        <div className="enterprise-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-neutral-200 flex items-center gap-2">
              <UserCircle2 className="w-4 h-4 text-sky-400" />
              <span>Workspace Appearance</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Switch between deep navy dark mode and high-contrast corporate light mode.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[38px] px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Switch to Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-sky-400" />
                <span>Switch to Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Assigned Hardware Devices */}
      <div className="enterprise-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 text-xs">
          <span className="font-semibold text-neutral-100 flex items-center gap-2">
            <Laptop className="w-4 h-4 text-sky-400" />
            <span>My Assigned Hardware & Configuration Items</span>
          </span>
          <span className="text-neutral-500 tabular-nums">{myAssets.length} assigned</span>
        </div>

        {myAssets.length === 0 ? (
          <div className="text-xs text-neutral-500 py-6 text-center">
            No hardware assets are currently assigned to {currentUser.name}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {myAssets.map(asset => (
              <div key={asset.id} className="enterprise-subsurface p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-strict font-bold text-sky-400">{asset.assetTag}</span>
                  <MinimalStatus
                    status={asset.status.replace('_', ' ')}
                    variant={asset.status === 'in_use' ? 'emerald' : 'amber'}
                  />
                </div>
                <div className="text-sm font-semibold text-neutral-100">{asset.name}</div>
                <div className="text-[11px] text-neutral-400 flex flex-wrap justify-between gap-2">
                  <span>
                    {asset.manufacturer} · {asset.model}
                  </span>
                  <span className="font-mono-strict tabular-nums">SN: {asset.serialNumber}</span>
                </div>
                <div className="text-[11px] text-neutral-500 flex justify-between gap-2 pt-1 border-t border-neutral-800/60">
                  <span>Location: {asset.location}</span>
                  <span className="tabular-nums">Warranty: {asset.warrantyExpiry}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Support Invoices (if any exist for user) */}
      {myInvoices.length > 0 && (
        <div className="enterprise-card p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5 text-xs">
            <span className="font-semibold text-neutral-100 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              <span>Support Chargeback & Invoices</span>
            </span>
            <span className="text-neutral-500 tabular-nums">{myInvoices.length} records</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myInvoices.map(inv => (
              <div
                key={inv.id}
                className="enterprise-subsurface p-3.5 flex justify-between items-center text-xs"
              >
                <div>
                  <div className="font-mono-strict font-bold text-neutral-100">{inv.id}</div>
                  <div className="text-[11px] text-neutral-400">{inv.organization}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-strict font-bold text-neutral-100">
                    {currencySymbol}
                    {inv.amount.toFixed(2)}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      inv.status === 'paid' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {inv.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
