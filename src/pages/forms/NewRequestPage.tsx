import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useITSM } from '../../context/ITSMContext';
import { ArrowLeft, CheckCircle2, Package } from 'lucide-react';
import { FadeInView } from '../../components/common/MotionPrimitives';

export const NewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const { createServiceRequest, currentUser, role } = useITSM();

  const [catalogType, setCatalogType] = useState<'standard' | 'something_else'>('something_else');
  const [category, setCategory] = useState('peripherals');
  const [catalogItem, setCatalogItem] = useState('');
  const [department, setDepartment] = useState(currentUser.department);
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState(0);

  const returnPath = role === 'customer' ? '/portal?tab=requests' : '/requests';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catalogItem.trim()) return;

    const created = createServiceRequest({
      catalogItemId:
        catalogType === 'something_else'
          ? 'CAT-SOMETHING-ELSE'
          : `CAT-${Math.floor(100 + Math.random() * 900)}`,
      catalogItemName:
        catalogType === 'something_else'
          ? `I Need Something Else: ${catalogItem.trim()}`
          : catalogItem.trim(),
      description: `[${category.toUpperCase()}] ${description.trim() || 'Service fulfillment request.'}`,
      department: department.trim() || currentUser.department,
      cost,
    });

    navigate(
      role === 'customer'
        ? `/portal?tab=requests&record=${encodeURIComponent(created.id)}`
        : '/requests'
    );
  };

  return (
    <FadeInView className="space-y-5 font-sans text-xs max-w-4xl mx-auto">
      {/* Page Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-neutral-500">
            <Link to={returnPath} className="hover:text-neutral-300 transition-colors">
              {role === 'customer' ? 'Self-Service' : 'Service Catalog'}
            </Link>
            <span>&gt;</span>
            <span className="text-neutral-300 font-semibold">New Service Request</span>
          </div>
          <h1 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
            <Package className="w-5 h-5 text-sky-400" />
            <span>New Service Request</span>
          </h1>
        </div>

        <Link
          to={returnPath}
          className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 text-neutral-300 hover:text-white transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{role === 'customer' ? 'Back to Portal' : 'Back to Requests'}</span>
        </Link>
      </div>

      {/* Full Page Dedicated Request Form */}
      <form onSubmit={handleSubmit} className="enterprise-card p-6 space-y-6">
        <div className="border-b border-neutral-800 pb-3 flex items-center justify-between">
          <div className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
            Item Selection & Allocation
          </div>
          <span className="text-[11px] text-neutral-500 font-mono-strict">AUTO-ASSIGNED ID</span>
        </div>

        {/* Catalogue Type & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Catalogue Channel
            </label>
            <select
              value={catalogType}
              onChange={e => setCatalogType(e.target.value as 'standard' | 'something_else')}
              className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none"
            >
              <option value="something_else">I Need Something Else (Custom Catalogue)</option>
              <option value="standard">Standard Service Request</option>
            </select>
          </div>
          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Item Category
            </label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none"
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

        {/* Requested Item / Service */}
        <div>
          <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
            {catalogType === 'something_else'
              ? 'Describe What You Need (I Need Something Else) *'
              : 'Requested Service or Item *'}
          </label>
          <input
            type="text"
            required
            value={catalogItem}
            onChange={e => setCatalogItem(e.target.value)}
            placeholder="e.g. Ergonomic dock, toner cartridges, software license, special access..."
            className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2.5 text-sm focus:outline-none focus:border-sky-500"
          />
        </div>

        {/* Requester & Department */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Requester
            </label>
            <input
              type="text"
              readOnly
              value={`${currentUser.name} (${currentUser.email})`}
              className="w-full rounded-lg bg-neutral-900/60 border border-neutral-800 text-neutral-300 px-3 py-2 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
              Cost Allocation Department *
            </label>
            <input
              type="text"
              value={department}
              onChange={e => setDepartment(e.target.value)}
              className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Cost */}
        <div>
          <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
            Budgetary Chargeback Amount ($ USD)
          </label>
          <input
            type="number"
            min="0"
            value={cost}
            onChange={e => setCost(Number(e.target.value))}
            className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:border-sky-500 focus:outline-none tabular-nums"
          />
        </div>

        {/* Justification */}
        <div>
          <label className="text-neutral-400 block mb-1.5 text-[11px] font-medium">
            Business Justification & Project Code
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="State business need, required software packages, or project charge code..."
            className="w-full rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-100 px-3 py-2 focus:outline-none focus:border-sky-500 resize-none leading-relaxed"
          />
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-neutral-800 pt-4">
          <Link
            to={returnPath}
            className="px-4 py-2 rounded-lg border border-neutral-700 text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold tracking-wide transition-colors inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Submit Request</span>
          </button>
        </div>
      </form>
    </FadeInView>
  );
};
