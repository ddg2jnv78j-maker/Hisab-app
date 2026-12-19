import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, X } from 'lucide-react';
import { HisabState } from '../types';
import {
  computeMistiriAttendanceAlerts,
  computeMistiriStats,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getTodayISO,
} from '../calculations';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

interface MistiriChartViewProps {
  state: HisabState;
  selectedMonth: string;
  onAddMistiri: (name: string, doinikBeton: number) => void;
  onOpenDetail: (target: DetailTarget) => void;
  onMarkAttendance: (mistiriId: string) => void;
}

export const MistiriChartView: React.FC<MistiriChartViewProps> = ({
  state,
  selectedMonth,
  onAddMistiri,
  onOpenDetail,
  onMarkAttendance,
}) => {
  const [newName, setNewName] = useState('');
  const [newBeton, setNewBeton] = useState('');
  const todayISO = getTodayISO();

  const alerts = useMemo(
    () => computeMistiriAttendanceAlerts(state, todayISO),
    [state, todayISO]
  );

  const menuItems: SectionMenuListItem[] = useMemo(() => {
    return state.mistiris.map((m) => {
      const st = computeMistiriStats(m, state, selectedMonth);
      const alertItem = alerts.items.find((i) => i.mistiri.id === m.id);
      const todayLabel =
        alertItem?.todayStatus === 'Present'
          ? 'Ajke: Present ✓'
          : alertItem?.todayStatus === 'Absent'
          ? 'Ajke: Absent ✗'
          : 'Ajke: Miss ⚠️';
      const friNote =
        st.autoFridayPresentDin > 0 ? ` (+${st.autoFridayPresentDin} Shukrobar)` : '';
      return {
        id: m.id,
        title: m.name,
        subtitle: `${todayLabel} · Beton: ${formatTaka(m.doinikBeton)} · ${st.totalPayableDin} din${friNote}`,
        valueText: formatTaka(st.ekhonPabe),
        valueTone: st.ekhonPabe >= 0 ? 'gold' : 'red',
        onSelect: () => onOpenDetail({ kind: 'mistiri', mistiriId: m.id }),
      };
    });
  }, [state, selectedMonth, alerts, onOpenDetail]);

  const mistiriTotals = useMemo(() => {
    let pabe = 0;
    let presentBabod = 0;
    let nilo = 0;
    let autoFriPaid = 0;
    let autoFriKata = 0;
    for (const m of state.mistiris) {
      const st = computeMistiriStats(m, state, selectedMonth);
      pabe += st.ekhonPabe;
      presentBabod += st.presentBabodPabe;
      nilo += st.takaNilo;
      autoFriPaid += st.autoFridayPresentDin;
      autoFriKata += st.autoFridayAbsentDin;
    }
    return { pabe, presentBabod, nilo, autoFriPaid, autoFriKata };
  }, [state, selectedMonth]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddMistiri(newName.trim(), Math.max(0, Number(newBeton) || 0));
    setNewName('');
    setNewBeton('');
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">🛠️ Mistiri Chart</h2>
        <p className="text-sm text-[#9BB5A8]">
          {formatMonthLabel(selectedMonth)} · {state.mistiris.length} jon mistiri
        </p>
      </div>

      {/* Ajker Hajira Sonkhet Card */}
      {state.mistiris.length > 0 && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
            alerts.todayMissing.length > 0
              ? 'bg-[#211A0E] border-amber-500/60'
              : 'bg-[#09281D] border-emerald-500/45'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                className={`text-base font-extrabold flex items-center gap-1.5 ${
                  alerts.todayMissing.length > 0 ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {alerts.todayMissing.length > 0 ? (
                  <>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Ajker Hajira Sonkhet ({alerts.todayMissing.length} jon baki)</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Ajker Sob Mistiri-r Hajira Complete</span>
                  </>
                )}
              </h3>
              <p className="text-xs text-[#9BB5A8] mt-0.5">
                {formatDateShort(todayISO)} · Present: {alerts.todayPresent.length} · Absent:{' '}
                {alerts.todayAbsent.length} · Miss: {alerts.todayMissing.length}
              </p>
            </div>
          </div>

          <div className="divide-y divide-white/10">
            {alerts.items.map(({ mistiri, todayStatus, yesterdayMissed }) => (
              <div
                key={mistiri.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail({ kind: 'mistiri', mistiriId: mistiri.id })}
                  className="text-left cursor-pointer hover:text-[#E5C158] transition-colors"
                >
                  <p className="text-sm font-bold text-[#F4F7F5]">{mistiri.name}</p>
                  {yesterdayMissed && (
                    <p className="text-[11px] font-semibold text-amber-300">
                      Gotokaler ({formatDateShort(alerts.yesterdayISO)}) hajira miss hoyeche!
                    </p>
                  )}
                </button>
                <div className="shrink-0">
                  {todayStatus === 'Present' && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400">
                      <Check className="w-4 h-4" /> Present ✓
                    </span>
                  )}
                  {todayStatus === 'Absent' && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-400">
                      <X className="w-4 h-4" /> Absent ✗
                    </span>
                  )}
                  {todayStatus === 'Missing' && (
                    <button
                      type="button"
                      onClick={() => onMarkAttendance(mistiri.id)}
                      className="min-h-[36px] px-3 rounded-xl bg-amber-400 text-[#061912] text-xs font-extrabold cursor-pointer hover:brightness-105"
                    >
                      ⚠️ Miss · Hajira Din
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grand Total Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/35 p-5 space-y-3">
        <div>
          <p className="text-sm font-semibold text-[#CBE0D5]">Mot Mistiri Ekhon Pabe</p>
          <p
            className={`mt-1 text-3xl font-extrabold font-taka ${
              mistiriTotals.pabe >= 0 ? 'text-[#E5C158]' : 'text-rose-300'
            }`}
          >
            {formatTaka(mistiriTotals.pabe)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Present Babod</p>
            <p className="text-base font-bold font-taka text-emerald-400">
              {formatTaka(mistiriTotals.presentBabod)}
            </p>
            {(mistiriTotals.autoFriPaid > 0 || mistiriTotals.autoFriKata > 0) && (
              <p className="text-[11px] text-[#CBE0D5]">
                Shukrobar: {mistiriTotals.autoFriPaid} paid
                {mistiriTotals.autoFriKata > 0 ? ` · ${mistiriTotals.autoFriKata} kata` : ''}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Taka Nilo</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(mistiriTotals.nilo)}
            </p>
          </div>
        </div>
        <p className="text-[11px] text-[#9BB5A8] pt-2 border-t border-emerald-900/50">
          Niyom: Birospotibar o Shonibar Present thakle Shukrobar auto paid hobe; Absent thakle auto kata jabe.
        </p>
      </div>

      {/* Section Menu Button */}
      <SectionListMenu
        fullWidth
        buttonLabel="Mistiri Menu (Add Kora List)"
        drawerTitle="Add Kora Mistiri List"
        emptyText="Kono Mistiri add kora nei."
        items={menuItems}
        totalLabel="Mot Mistiri Ekhon Pabe"
        totalValue={formatTaka(mistiriTotals.pabe)}
        totalTone={mistiriTotals.pabe >= 0 ? 'gold' : 'red'}
        totalSubtext={`Present Babod: ${formatTaka(mistiriTotals.presentBabod)} · Nilo: ${formatTaka(mistiriTotals.nilo)}`}
      />

      {/* Add Mistiri Form ONLY */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-extrabold text-[#E5C158]">Notun Mistiri Add</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Mistiri Name"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="number"
            inputMode="numeric"
            value={newBeton}
            onChange={(e) => setNewBeton(e.target.value)}
            placeholder="Doinik Beton (Taka)"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Mistiri Add</span>
        </button>
      </form>
    </div>
  );
};
