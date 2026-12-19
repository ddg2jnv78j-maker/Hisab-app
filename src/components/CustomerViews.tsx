import React, { useMemo } from 'react';
import { HisabState } from '../types';
import {
  computeCustomerSummaries,
  computeJobDetails,
  formatTaka,
  getTodayISO,
} from '../calculations';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

interface CustomerListsViewProps {
  mode: 'baki' | 'porishod';
  state: HisabState;
  onOpenDetail: (target: DetailTarget) => void;
}

export const CustomerListsView: React.FC<CustomerListsViewProps> = ({
  mode,
  state,
  onOpenDetail,
}) => {
  const todayISO = getTodayISO();

  const jobDetails = useMemo(() => {
    const all = state.jobs.map((j) => computeJobDetails(j, state, todayISO));
    if (mode === 'baki') {
      return all.filter((d) => d.baki > 0);
    }
    return all.filter((d) => d.baki <= 0);
  }, [state, mode, todayISO]);

  const menuCustomers = useMemo<SectionMenuListItem[]>(() => {
    const relevantIds = new Set(jobDetails.map((d) => d.job.customerId));
    return computeCustomerSummaries(state)
      .filter((c) => relevantIds.has(c.customer.id))
      .map((c) => ({
        id: c.customer.id,
        title: c.customer.name,
        subtitle: `${c.jobCount} ti kaj · ${
          c.labLoss >= 0 ? `Lab ${formatTaka(c.labLoss, true)}` : `Loss ${formatTaka(c.labLoss)}`
        }`,
        valueText: mode === 'baki' ? formatTaka(c.motBaki) : formatTaka(c.motJoma),
        valueTone: mode === 'baki' ? 'gold' : 'green',
        onSelect: () => onOpenDetail({ kind: 'customer', customerId: c.customer.id }),
      }));
  }, [state, jobDetails, mode, onOpenDetail]);

  const totalBaki = useMemo(() => jobDetails.reduce((s, d) => s + d.baki, 0), [jobDetails]);
  const totalJoma = useMemo(() => jobDetails.reduce((s, d) => s + d.motJoma, 0), [jobDetails]);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">
          {mode === 'baki' ? '👤 Customer Baki' : '✅ Customer Porishod'}
        </h2>
        <p className="text-sm text-[#9BB5A8]">
          {mode === 'baki'
            ? `Mot Baki Pawna: ${formatTaka(totalBaki)} · ${jobDetails.length} ti kaj`
            : `Mot Porishod Joma: ${formatTaka(totalJoma)} · ${jobDetails.length} ti kaj`}
        </p>
      </div>

      <SectionListMenu
        fullWidth
        buttonLabel={mode === 'baki' ? 'Customer Baki Menu' : 'Customer Porishod Menu'}
        drawerTitle={mode === 'baki' ? 'Baki Customer List' : 'Porishod Customer List'}
        emptyText={
          mode === 'baki'
            ? 'Kono customer-er kache baki nei.'
            : 'Ekhono kono porishod customer nei.'
        }
        items={menuCustomers}
        totalLabel={mode === 'baki' ? 'Mot Baki Pawna' : 'Mot Porishod Joma'}
        totalValue={formatTaka(mode === 'baki' ? totalBaki : totalJoma)}
        totalTone={mode === 'baki' ? 'gold' : 'green'}
        totalSubtext={`${jobDetails.length} ti kaj`}
      />

      <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-5 space-y-2">
        <p className="text-sm font-semibold text-[#CBE0D5]">
          {mode === 'baki' ? 'Mot Baki Pawna' : 'Mot Porishod Joma'}
        </p>
        <p
          className={`text-3xl font-extrabold font-taka ${
            mode === 'baki' ? 'text-[#E5C158]' : 'text-emerald-400'
          }`}
        >
          {formatTaka(mode === 'baki' ? totalBaki : totalJoma)}
        </p>
        <p className="text-xs text-[#9BB5A8]">
          Upore Menu-te tap korle customer-er nam ber hobe. Jekono nam-e tap korle tar detail hisab o edit khulbe.
        </p>
      </div>
    </div>
  );
};
