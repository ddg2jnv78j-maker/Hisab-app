import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BariKhorojEntry, HisabState } from '../types';
import {
  computeAllDailyHisab,
  computeDailyHisab,
  computeDailyHisabForMonth,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getTodayISO,
  groupDoinikKhorojByName,
} from '../calculations';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

interface DoinikKhorojViewProps {
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (target: DetailTarget) => void;
}

export const DoinikKhorojView: React.FC<DoinikKhorojViewProps> = ({
  state,
  selectedMonth,
  onOpenDetail,
}) => {
  const [scope, setScope] = useState<'all' | 'month'>('month');
  const todayISO = getTodayISO();
  const todayStats = useMemo(() => computeDailyHisab(state, todayISO), [state, todayISO]);

  const monthDays = useMemo(
    () => computeDailyHisabForMonth(state, selectedMonth, todayISO),
    [state, selectedMonth, todayISO]
  );

  const allDays = useMemo(
    () => computeAllDailyHisab(state, todayISO),
    [state, todayISO]
  );

  const visibleDays = scope === 'all' ? allDays : monthDays;

  const groupedByName = useMemo(
    () => groupDoinikKhorojByName(state, scope === 'all' ? 'ALL' : selectedMonth, undefined, true),
    [state, scope, selectedMonth]
  );

  const doinikKhorojScopedTotal = useMemo(
    () => groupedByName.reduce((s, g) => s + g.total, 0),
    [groupedByName]
  );

  const nameMenuItems: SectionMenuListItem[] = groupedByName.map((g) => ({
    id: g.nameKey,
    title: g.label,
    subtitle: g.count > 0 ? `${g.count} bar · Sesh: ${formatDateShort(g.lastDate)}` : 'Kono khoroj nei',
    valueText: formatTaka(g.total),
    valueTone: 'red',
    onSelect: () =>
      onOpenDetail({
        kind: 'doinik-name',
        khorojNameId: g.khorojNameId,
        nameKey: g.nameKey,
        label: g.label,
        scope,
      }),
  }));

  const historyMenuItems: SectionMenuListItem[] = visibleDays.map((d) => ({
    id: d.date,
    title: `${formatDateShort(d.date)}${d.date === todayISO ? ' (Ajke)' : ''}`,
    subtitle: `Customer/Ai: ${formatTaka(d.motElo)} · Khoroj: ${formatTaka(d.motCashKhoroj)}`,
    valueText: `Kesh ${formatTaka(d.dinerKesh)}`,
    valueTone: d.dinerKesh >= 0 ? 'green' : 'red',
    onSelect: () => onOpenDetail({ kind: 'daily', date: d.date }),
  }));

  const isTodayKeshPositive = todayStats.dinerKesh >= 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">🧾 Doinik Khoroj o Kesh</h2>
          <p className="text-sm text-[#9BB5A8]">
            {scope === 'all'
              ? `Sob Mas Milai · ${groupedByName.length} dhoroner khoroj`
              : `${formatMonthLabel(selectedMonth)} · ${groupedByName.length} dhoroner khoroj`}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D2C20] border border-emerald-800/60">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap cursor-pointer ${
              scope === 'month' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Ei Mas
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap cursor-pointer ${
              scope === 'all' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Sob Mas
          </button>
        </div>
      </div>

      {/* Grand Total Doinik Khoroj */}
      <div className="rounded-2xl bg-[#0D2C20] border border-rose-500/35 p-5 space-y-1">
        <p className="text-sm font-semibold text-[#CBE0D5]">
          {scope === 'all'
            ? 'Sob Mas Milai Mot Doinik Khoroj'
            : `${formatMonthLabel(selectedMonth)} — Mot Doinik Khoroj`}
        </p>
        <p className="text-3xl font-extrabold font-taka text-rose-300">
          {formatTaka(doinikKhorojScopedTotal)}
        </p>
        <p className="text-xs text-[#9BB5A8]">
          Jekono khorojer namer opore tap korle shudhu oi namer detail ber hobe
        </p>
      </div>

      {/* Khorojer Nam Menu Drawer */}
      <SectionListMenu
        fullWidth
        buttonLabel={`Khorojer Nam Menu (${groupedByName.length} ti Nam)`}
        drawerTitle="Doinik Khorojer Nam List"
        emptyText="Kono doinik khoroj nei."
        items={nameMenuItems}
        totalLabel="Mot Doinik Khoroj"
        totalValue={formatTaka(doinikKhorojScopedTotal)}
        totalTone="red"
        totalSubtext={`${groupedByName.length} ti alada khorojer nam`}
      />

      {/* Clean Organized Name-wise Expense List */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 overflow-hidden">
        <div className="px-4 py-3 border-b border-emerald-900/70 flex items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-[#E5C158]">
            Khorojer Nam Onujayi List
          </h3>
          <span className="text-xs font-semibold text-[#9BB5A8]">
            {groupedByName.length} ti nam
          </span>
        </div>

        {groupedByName.length === 0 ? (
          <div className="p-5 text-center text-sm text-[#9BB5A8]">
            Ei somoye kono doinik khoroj nei.
          </div>
        ) : (
          <div className="divide-y divide-emerald-900/60">
            {groupedByName.map((g) => (
              <button
                key={g.nameKey}
                type="button"
                onClick={() =>
                  onOpenDetail({
                    kind: 'doinik-name',
                    nameKey: g.nameKey,
                    label: g.label,
                    scope,
                  })
                }
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#123829] transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold text-[#F4F7F5] truncate">{g.label}</p>
                  <p className="text-xs text-[#9BB5A8]">
                    {g.count} bar · Sesh: {formatDateShort(g.lastDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-base font-extrabold font-taka text-rose-300">
                    {formatTaka(g.total)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#E5C158]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ajker Hisab Summary Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#E5C158]">Ajker Doinik Hisab</p>
            <h3 className="text-lg font-extrabold text-[#F4F7F5]">
              {formatDateShort(todayISO)} (Ajke)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onOpenDetail({ kind: 'daily', date: todayISO })}
            className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#061912] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Ajker List Dekhun</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Customer Dilo</p>
            <p className="mt-0.5 text-base sm:text-lg font-extrabold font-taka text-emerald-400">
              {formatTaka(todayStats.customerElo)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Khoroj Gelo</p>
            <p className="mt-0.5 text-base sm:text-lg font-extrabold font-taka text-rose-300">
              {formatTaka(todayStats.motCashKhoroj)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Ajke Kesh Thaklo</p>
            <p
              className={`mt-0.5 text-base sm:text-lg font-extrabold font-taka ${
                isTodayKeshPositive ? 'text-[#E5C158]' : 'text-rose-400'
              }`}
            >
              {formatTaka(todayStats.dinerKesh)}
            </p>
          </div>
        </div>
      </div>

      {/* Daily History Menu */}
      <SectionListMenu
        fullWidth
        buttonLabel={`Doinik History Menu (${visibleDays.length} Din)`}
        drawerTitle={scope === 'all' ? 'Potidiner History (Sob Din)' : `${formatMonthLabel(selectedMonth)} List`}
        emptyText="Kono doinik history nei."
        items={historyMenuItems}
        totalLabel={scope === 'all' ? 'Sob Diner Mot Kesh' : `${formatMonthLabel(selectedMonth)} Mot Khoroj`}
        totalValue={formatTaka(
          scope === 'all'
            ? allDays.reduce((s, d) => s + d.dinerKesh, 0)
            : doinikKhorojScopedTotal
        )}
        totalTone={scope === 'all' ? 'gold' : 'red'}
        totalSubtext={
          scope === 'all'
            ? `Mot Elo: ${formatTaka(allDays.reduce((s, d) => s + d.motElo, 0))} · Khoroj: ${formatTaka(allDays.reduce((s, d) => s + d.motCashKhoroj, 0))}`
            : undefined
        }
      />
    </div>
  );
};

interface BariKhorojViewProps {
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (target: DetailTarget) => void;
}

export const BariKhorojView: React.FC<BariKhorojViewProps> = ({
  state,
  selectedMonth,
  onOpenDetail,
}) => {
  const items = useMemo(
    () =>
      state.entries
        .filter((e): e is BariKhorojEntry => e.type === 'Bari Khoroj' && e.month === selectedMonth)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    [state.entries, selectedMonth]
  );

  const total = useMemo(() => items.reduce((s, e) => s + e.taka, 0), [items]);

  const byBari = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.bariId, (map.get(item.bariId) ?? 0) + item.taka);
    }
    return state.baris.map((b) => ({
      id: b.id,
      name: b.name,
      sum: map.get(b.id) ?? 0,
    }));
  }, [items, state.baris]);

  const menuItems: SectionMenuListItem[] = byBari.map((b) => ({
    id: b.id,
    title: b.name,
    subtitle: formatMonthLabel(selectedMonth),
    valueText: formatTaka(b.sum),
    valueTone: 'red',
    onSelect: () => onOpenDetail({ kind: 'bari', bariId: b.id }),
  }));

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">🏠 Bari Khoroj</h2>
        <p className="text-sm text-[#9BB5A8]">
          {formatMonthLabel(selectedMonth)} · {items.length} ti entry
        </p>
      </div>

      <SectionListMenu
        fullWidth
        buttonLabel="Bari Menu (Add Kora List)"
        drawerTitle="Add Kora Bari List"
        emptyText="Kono Bari name add kora nei."
        items={menuItems}
        totalLabel={`${formatMonthLabel(selectedMonth)} Mot Bari Khoroj`}
        totalValue={formatTaka(total)}
        totalTone="red"
        totalSubtext={`${items.length} ti entry`}
      />

      <div className="rounded-2xl bg-[#0D2C20] border border-rose-500/30 p-5 space-y-2">
        <p className="text-sm font-semibold text-[#CBE0D5]">Mot Bari Khoroj</p>
        <p className="text-3xl font-extrabold font-taka text-rose-300">{formatTaka(total)}</p>
        <p className="text-xs text-[#9BB5A8]">
          Upore Bari Menu-te tap korle barir nam dekhabe. Tap korle detail hisab o edit khulbe.
        </p>
      </div>
    </div>
  );
};
