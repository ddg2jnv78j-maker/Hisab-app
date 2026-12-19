import React, { useState } from 'react';
import { HisabState } from '../types';
import {
  computeDokanRinHisab,
  computeMonthlyOverviews,
  computeMotHisab,
  formatMonthLabel,
  formatTaka,
} from '../calculations';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

interface MotHisabViewProps {
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (target: DetailTarget) => void;
  onOpenMalikerKaj: () => void;
}

export const MotHisabView: React.FC<MotHisabViewProps> = ({
  state,
  selectedMonth,
  onOpenDetail,
  onOpenMalikerKaj,
}) => {
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const data = computeMotHisab(state, scope === 'month' ? selectedMonth : 'ALL');
  const rin = computeDokanRinHisab(state);

  const isLab = data.labLoss >= 0;
  const isKeshPositive = data.kesh >= 0;
  const isInDebt = rin.dokanNet < 0;

  const menuItems: SectionMenuListItem[] = [
    {
      id: 'ai',
      title: 'Mot Ai',
      valueText: formatTaka(data.motAi),
      valueTone: 'green',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Ai' }),
    },
    {
      id: 'cust-pay',
      title: 'Customer Theke Peyechi',
      subtitle: 'Baina + Payment Joma',
      valueText: formatTaka(data.customerThekePeyechi),
      valueTone: 'green',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Customer Payment' }),
    },
    {
      id: 'doinik',
      title: 'Doinik Khoroj',
      valueText: formatTaka(data.doinikKhoroj),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Doinik Khoroj' }),
    },
    {
      id: 'bari',
      title: 'Bari Khoroj',
      valueText: formatTaka(data.bariKhoroj),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Bari Khoroj' }),
    },
    {
      id: 'mistiri-taka',
      title: 'Mistiri Taka',
      valueText: formatTaka(data.mistiriTaka),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Mistiri Taka' }),
    },
    {
      id: 'mohajon-joma',
      title: 'Mohajon Joma',
      valueText: formatTaka(data.mohajonJoma),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Mohajon Joma' }),
    },
    {
      id: 'bank-kisti',
      title: 'Bank Kisti',
      valueText: formatTaka(data.bankKisti),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Bank Kisti' }),
    },
    {
      id: 'cust-pawna',
      title: 'Customer Pawna (Loss Recovery)',
      subtitle: 'Dokaner loss recovery-te jog',
      valueText: formatTaka(data.customerPawna),
      valueTone: 'gold',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Customer Pawna' }),
    },
    {
      id: 'moha-dena',
      title: 'Mohajon Dena',
      valueText: formatTaka(data.mohajonDena),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Mohajon Dena' }),
    },
    {
      id: 'mistiri-pabe',
      title: 'Mistiri Pabe',
      valueText: formatTaka(data.mistiriPabe),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Mistiri Pabe' }),
    },
    {
      id: 'bank-dena',
      title: 'Bank Kisti / Loan Baki Pabe',
      valueText: formatTaka(data.bankKistiDena),
      valueTone: 'red',
      onSelect: () => onOpenDetail({ kind: 'mot-category', category: 'Bank Dena' }),
    },
    {
      id: 'maliker-kaj-recovery',
      title: 'Maliker Kaj (Loss Recovery)',
      subtitle: 'Mot Lab/Loss recovery-te jog',
      valueText: formatTaka(data.malikerKajTotal, true),
      valueTone: 'gold',
      onSelect: onOpenMalikerKaj,
    },
  ];

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">📊 Mot Hisab</h2>
          <p className="text-sm text-[#9BB5A8]">
            {scope === 'month' ? `${formatMonthLabel(selectedMonth)}-er Hisab` : 'Sob Mas Milai Mot Hisab'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D2C20] border border-emerald-800/60">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'month' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5] hover:text-white'
            }`}
          >
            Ei Mas
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'all' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5] hover:text-white'
            }`}
          >
            Sob Mas
          </button>
        </div>
      </div>

      <SectionListMenu
        fullWidth
        buttonLabel="Mot Hisab Menu (Sob Khat)"
        drawerTitle="Mot Hisab Talika"
        emptyText="Kono hisab nei."
        items={menuItems}
        totalLabel={isInDebt ? 'Dokan Rine Ache' : 'Dokaner Net Obostha'}
        totalValue={formatTaka(isInDebt ? rin.rinTaka : rin.dokanNet, !isInDebt)}
        totalTone={isInDebt ? 'red' : 'green'}
        totalSubtext={`Mot Dena: ${formatTaka(rin.motDena)} · Ami Pabo: ${formatTaka(rin.motSompod)}`}
      />

      {/* UNIFIED: Kisti + Mohajon + Mistiri (Sob Pabe) | Ami Kot Pabo | Dokan Kot Taka Rine Ache */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/50 p-4 sm:p-5 space-y-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-[#E5C158]">
              🧾 Sob Dena, Pawna o Dokaner Rin
            </h3>
            <p className="text-xs text-[#9BB5A8]">
              Kisti + Mohajon + Mistiri sob ekjaigai (Sob Mas Milai Real Hisab)
            </p>
          </div>
        </div>

        {/* 1) Sob Pabe (Kisti + Mohajon + Mistiri) */}
        <div className="rounded-xl bg-[#071D15] border border-rose-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-rose-300 uppercase tracking-wide">
              1) Sob Pabe / Dokaner Dena
            </p>
            <span className="text-base font-extrabold font-taka text-rose-300">
              {formatTaka(rin.motDena)}
            </span>
          </div>

          <div className="divide-y divide-emerald-900/50 text-sm">
            <button
              type="button"
              onClick={() => onOpenDetail({ kind: 'mot-category', category: 'Bank Dena' })}
              className="w-full py-2 flex items-center justify-between hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              <span className="text-[#CBE0D5]">Bank Kisti / Loan kot taka pabe</span>
              <span className="font-bold font-taka text-rose-300">
                {formatTaka(rin.bankKistiPabe)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail({ kind: 'mot-category', category: 'Mohajon Dena' })}
              className="w-full py-2 flex items-center justify-between hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              <span className="text-[#CBE0D5]">Mohajon kot taka pabe</span>
              <span className="font-bold font-taka text-rose-300">
                {formatTaka(rin.mohajonPabe)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail({ kind: 'mot-category', category: 'Mistiri Pabe' })}
              className="w-full py-2 flex items-center justify-between hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              <span className="text-[#CBE0D5]">Mistiri kot taka pabe</span>
              <span className="font-bold font-taka text-rose-300">
                {formatTaka(rin.mistiriPabe)}
              </span>
            </button>
          </div>
        </div>

        {/* 2) Ami Kot Pabo */}
        <div className="rounded-xl bg-[#071D15] border border-emerald-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-emerald-400 uppercase tracking-wide">
              2) Ami Kot Pabo (Pawna + Kesh)
            </p>
            <span className="text-base font-extrabold font-taka text-emerald-400">
              {formatTaka(rin.motSompod)}
            </span>
          </div>

          <div className="divide-y divide-emerald-900/50 text-sm">
            <button
              type="button"
              onClick={() => onOpenDetail({ kind: 'mot-category', category: 'Customer Pawna' })}
              className="w-full py-2 flex items-center justify-between hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              <span className="text-[#CBE0D5]">Customer baki pawna</span>
              <span className="font-bold font-taka text-[#E5C158]">
                {formatTaka(rin.customerPawna)}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenMalikerKaj}
              className="w-full py-2 flex items-center justify-between hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              <span className="text-[#CBE0D5]">Maliker kajer mot bill</span>
              <span className="font-bold font-taka text-[#E5C158]">
                {formatTaka(rin.malikerKajPawna)}
              </span>
            </button>
            <div className="py-2 flex items-center justify-between">
              <span className="text-[#CBE0D5]">Hate thaka kesh (Sob Mas)</span>
              <span
                className={`font-bold font-taka ${
                  rin.hateKesh >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatTaka(rin.hateKesh)}
              </span>
            </div>
          </div>
        </div>

        {/* 3) Dokan Kot Taka Rine Ache (Final Net) */}
        <div
          className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            isInDebt
              ? 'bg-[#211517] border-rose-500/60'
              : 'bg-[#09281D] border-emerald-500/60'
          }`}
        >
          <div>
            <p
              className={`text-sm font-extrabold ${
                isInDebt ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {isInDebt
                ? 'Dokan Mot Rine Ache'
                : 'Dokaner Kono Rin Nei (Net Thakbe)'}
            </p>
            <p className="text-xs text-[#9BB5A8] font-taka mt-0.5">
              Ami Pabo ({formatTaka(rin.motSompod)}) − Sob Dena ({formatTaka(rin.motDena)})
            </p>
          </div>
          <p
            className={`text-3xl font-extrabold font-taka ${
              isInDebt ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {isInDebt ? formatTaka(rin.rinTaka) : formatTaka(rin.dokanNet, true)}
          </p>
        </div>
      </div>

      {/* Highlight Summary Cards: Kesh, Dokaner Lab/Loss (bad Doinik+Bari), Mot Lab/Loss */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 shadow-md">
          <p className="text-sm font-semibold text-[#CBE0D5]">Kesh (Hate Ache)</p>
          <p
            className={`mt-2 text-3xl sm:text-4xl font-extrabold font-taka ${
              isKeshPositive ? 'text-[#E5C158]' : 'text-rose-400'
            }`}
          >
            {formatTaka(data.kesh)}
          </p>
          <p className="mt-2 text-xs text-[#9BB5A8]">
            Ai + Customer Payment − Sob Khoroj
          </p>
        </div>

        <div
          className={`rounded-2xl bg-[#0D2C20] border p-5 shadow-md ${
            isLab ? 'border-emerald-500/40' : 'border-rose-500/40'
          }`}
        >
          <p className="text-sm font-semibold text-[#CBE0D5]">
            {isLab ? 'Mot Lab (+)' : 'Mot Loss (-)'}
          </p>
          <p
            className={`mt-2 text-3xl sm:text-4xl font-extrabold font-taka ${
              isLab ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatTaka(data.labLoss, true)}
          </p>
          <p className="mt-2 text-xs text-[#9BB5A8]">
            Kesh + Customer Pawna + Maliker Kaj − Dena − Mistiri Pabe
          </p>
          {(data.customerPawna > 0 || data.malikerKajTotal > 0) && (
            <p className="mt-1 text-xs font-bold font-taka text-[#E5C158]">
              Recovery — Customer Pawna: {formatTaka(data.customerPawna, true)}
              {data.malikerKajTotal > 0
                ? ` · Malik: ${formatTaka(data.malikerKajTotal, true)}`
                : ''}
            </p>
          )}
        </div>

        <div
          className={`sm:col-span-2 rounded-2xl bg-[#0D2C20] border p-5 shadow-md ${
            data.dokanLabLoss >= 0 ? 'border-emerald-500/50' : 'border-rose-500/50'
          }`}
        >
          <p className="text-sm font-bold text-[#E5C158]">
            {data.dokanLabLoss >= 0
              ? 'Dokaner Lab (+) · Doinik o Bari Khoroj Bad Diye'
              : 'Dokaner Loss (-) · Doinik o Bari Khoroj Bad Diye'}
          </p>
          <p
            className={`mt-2 text-3xl sm:text-4xl font-extrabold font-taka ${
              data.dokanLabLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatTaka(data.dokanLabLoss, true)}
          </p>
          <p className="mt-2 text-xs text-[#CBE0D5] font-taka">
            Bad dewa khoroj — Doinik: {formatTaka(data.doinikKhoroj)} · Bari: {formatTaka(data.bariKhoroj)} · Mot Bad: {formatTaka(data.doinikBariKhoroj)}
          </p>
          <p className="mt-1 text-xs font-bold font-taka text-emerald-400">
            Loss Recovery — Customer Pawna: {formatTaka(data.customerPawna, true)}
            {data.malikerKajTotal > 0
              ? ` · Maliker Kaj: ${formatTaka(data.malikerKajTotal, true)}`
              : ''}
          </p>
        </div>
      </div>
    </div>
  );
};

interface MasherHisabViewProps {
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (target: DetailTarget) => void;
}

export const MasherHisabView: React.FC<MasherHisabViewProps> = ({
  state,
  selectedMonth,
  onOpenDetail,
}) => {
  const overviews = computeMonthlyOverviews(state);
  const currentOverview = overviews.find((m) => m.month === selectedMonth) ?? overviews[0];

  const menuItems: SectionMenuListItem[] = overviews.map((m) => ({
    id: m.month,
    title: m.label,
    subtitle: `${m.entryCount} ti entry`,
    valueText: formatTaka(m.labLoss, true),
    valueTone: m.labLoss >= 0 ? 'green' : 'red',
    onSelect: () => onOpenDetail({ kind: 'month', monthKey: m.month }),
  }));

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">🗓️ Masher Hisab</h2>
        <p className="text-sm text-[#9BB5A8]">
          Masher Menu-te tap korle sob maser list ber hobe
        </p>
      </div>

      <SectionListMenu
        fullWidth
        buttonLabel="Masher Menu (Sob Mas)"
        drawerTitle="Sob Maser List"
        emptyText="Kono mas nei."
        items={menuItems}
        totalLabel="Sob Mas Milai Mot Lab/Loss"
        totalValue={formatTaka(overviews.reduce((s, m) => s + m.labLoss, 0), true)}
        totalTone={overviews.reduce((s, m) => s + m.labLoss, 0) >= 0 ? 'green' : 'red'}
        totalSubtext={`Doinik+Bari bad: ${formatTaka(overviews.reduce((s, m) => s + m.dokanLabLoss, 0), true)}`}
      />

      {currentOverview && (
        <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#F4F7F5]">{currentOverview.label}</h3>
            <span className="text-xs text-[#9BB5A8]">{currentOverview.entryCount} ti entry</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-emerald-900/60">
            <div>
              <p className="text-xs text-[#9BB5A8]">Ai / Payment</p>
              <p className="mt-0.5 text-base font-bold font-taka text-emerald-400">
                {formatTaka(currentOverview.motAiPayment)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#9BB5A8]">Mot Khoroj</p>
              <p className="mt-0.5 text-base font-bold font-taka text-rose-300">
                {formatTaka(currentOverview.motKhoroj)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#E5C158]">
                {currentOverview.dokanLabLoss >= 0 ? 'Dokaner Lab (+)' : 'Dokaner Loss (-)'}
              </p>
              <p
                className={`mt-0.5 text-base font-extrabold font-taka ${
                  currentOverview.dokanLabLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatTaka(currentOverview.dokanLabLoss, true)}
              </p>
              <p className="text-[11px] text-[#9BB5A8] font-taka">
                Doinik+Bari bad ({formatTaka(currentOverview.doinikBariKhoroj)})
              </p>
            </div>
            <div>
              <p className="text-xs text-[#9BB5A8]">
                {currentOverview.labLoss >= 0 ? 'Mot Lab (+)' : 'Mot Loss (-)'}
              </p>
              <p
                className={`mt-0.5 text-base font-extrabold font-taka ${
                  currentOverview.labLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatTaka(currentOverview.labLoss, true)}
              </p>
              {(currentOverview.customerPawna > 0 || currentOverview.malikerKajTotal > 0) && (
                <p className="text-[11px] text-[#E5C158] font-taka">
                  {currentOverview.customerPawna > 0
                    ? `Customer: ${formatTaka(currentOverview.customerPawna, true)}`
                    : ''}
                  {currentOverview.customerPawna > 0 && currentOverview.malikerKajTotal > 0
                    ? ' · '
                    : ''}
                  {currentOverview.malikerKajTotal > 0
                    ? `Malik: ${formatTaka(currentOverview.malikerKajTotal, true)}`
                    : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
