import React, { useMemo, useRef, useState } from 'react';
import { Download, Plus, Search, Upload } from 'lucide-react';
import {
  Bank,
  Bari,
  Customer,
  DoinikKhorojName,
  ENTRY_TYPES,
  Entry,
  EntryType,
  HisabState,
  MalikerKaj,
  Mistiri,
  Mohajon,
} from '../types';
import {
  computeBankStats,
  computeCustomerSummaries,
  computeMalikerKajStats,
  computeMalikerKajTotals,
  computeMistiriStats,
  computeMohajonStats,
  describeEntry,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getCurrentMonthKey,
  getMonthKey,
  getTodayISO,
} from '../calculations';
import { DEFAULT_KAJ_TYPES, generateId, normalizeState } from '../storage';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

/* ======================== MALIKER KAJER HISAB ======================== */

interface MalikerKajViewProps {
  state: HisabState;
  selectedMonth: string;
  onAddKaj: (kaj: Omit<MalikerKaj, 'id' | 'status'>, presentMistiriIds?: string[]) => void;
  onAddKajType: (label: string) => void;
  onAddEntry: (entry: Entry) => void;
  onToggleMistiriPresentKey: (key: string) => void;
  onOpenDetail: (target: DetailTarget) => void;
  onShowToast: (msg: string) => void;
}

export const MalikerKajView: React.FC<MalikerKajViewProps> = ({
  state,
  selectedMonth,
  onAddKaj,
  onAddKajType,
  onAddEntry,
  onToggleMistiriPresentKey,
  onOpenDetail,
  onShowToast,
}) => {
  const kajTypes = state.kajTypes && state.kajTypes.length > 0 ? state.kajTypes : DEFAULT_KAJ_TYPES;
  const [name, setName] = useState('');
  const [addingNewType, setAddingNewType] = useState(false);
  const [newTypeDraft, setNewTypeDraft] = useState('');
  const [biboron, setBiboron] = useState('');
  const [fitType, setFitType] = useState<'Raining fit' | 'Skoyar fit' | 'Pic'>('Skoyar fit');
  const [mapText, setMapText] = useState('');
  const [motFit, setMotFit] = useState('');
  const [ratePerFit, setRatePerFit] = useState('');
  const [taka, setTaka] = useState('');
  const [jaiga, setJaiga] = useState('');
  const [date, setDate] = useState(() => getTodayISO());
  const [selectedMistiriIds, setSelectedMistiriIds] = useState<string[]>([]);
  const [filterScope, setFilterScope] = useState<'month' | 'all'>('month');

  // Quick Mistiri Hajira Add state (for existing Maliker Kaj)
  const [hqKajId, setHqKajId] = useState('');
  const [hqMistiriId, setHqMistiriId] = useState('');
  const [hqDate, setHqDate] = useState(() => getTodayISO());
  const [showHqKajPicker, setShowHqKajPicker] = useState(false);

  const computeAutoTaka = (fitStr: string, rateStr: string) => {
    const f = Math.max(0, Number(fitStr) || 0);
    const r = Math.max(0, Number(rateStr) || 0);
    if (f > 0 && r > 0) {
      return String(Math.round(f * r));
    }
    return '';
  };

  const handleSaveNewType = () => {
    const clean = newTypeDraft.trim();
    if (!clean) return;
    onAddKajType(clean);
    setName(clean);
    setNewTypeDraft('');
    setAddingNewType(false);
  };

  const toggleMistiriSelect = (id: string) => {
    setSelectedMistiriIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenName = name.trim();
    if (!chosenName) return;
    const d = date || getTodayISO();
    const fitVal = Math.max(0, Number(motFit) || 0);
    const rateVal = Math.max(0, Number(ratePerFit) || 0);
    const finalTaka =
      fitVal > 0 && rateVal > 0 && (!taka || Number(taka) === Math.round(fitVal * rateVal))
        ? Math.round(fitVal * rateVal)
        : Math.max(0, Number(taka) || 0);

    onAddKaj(
      {
        name: chosenName,
        biboron: biboron.trim(),
        mapText: mapText.trim() || undefined,
        fitType: fitVal > 0 || mapText.trim() ? fitType : undefined,
        jaiga: jaiga.trim(),
        date: d,
        month: getMonthKey(d),
        motFit: fitVal > 0 ? fitVal : undefined,
        ratePerFit: rateVal > 0 ? rateVal : undefined,
        taka: finalTaka,
      },
      selectedMistiriIds
    );
    setName('');
    setBiboron('');
    setMapText('');
    setMotFit('');
    setRatePerFit('');
    setTaka('');
    setJaiga('');
    setDate(getTodayISO());
    setSelectedMistiriIds([]);
  };

  const list = useMemo(() => {
    const items =
      filterScope === 'month'
        ? state.malikerKaj.filter((k) => k.month === selectedMonth)
        : state.malikerKaj;
    return [...items].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.malikerKaj, selectedMonth, filterScope]);

  const allKajSorted = useMemo(
    () => [...state.malikerKaj].sort((a, b) => b.date.localeCompare(a.date)),
    [state.malikerKaj]
  );

  const activeMalikSet = useMemo(
    () => new Set(state.mistiriPresentActiveKeys ?? []),
    [state.mistiriPresentActiveKeys]
  );

  const activeMalikKajList = useMemo(
    () => allKajSorted.filter((k) => activeMalikSet.has(`malik:${k.id}`)),
    [allKajSorted, activeMalikSet]
  );

  const effectiveHqKajId =
    hqKajId && activeMalikKajList.some((k) => k.id === hqKajId)
      ? hqKajId
      : activeMalikKajList[0]?.id ?? '';
  const effectiveHqMistiriId =
    hqMistiriId && state.mistiris.some((m) => m.id === hqMistiriId)
      ? hqMistiriId
      : state.mistiris[0]?.id ?? '';

  const handleQuickAddHajira = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveHqKajId) return onShowToast('Age ekta Maliker Kaj select korun');
    if (!effectiveHqMistiriId) return onShowToast('Age ekta Mistiri select korun');
    const m = state.mistiris.find((x) => x.id === effectiveHqMistiriId);
    const d = hqDate || getTodayISO();
    const existingToday = state.entries.some(
      (ev) =>
        ev.type === 'Mistiri Present / Absent' &&
        ev.mistiriId === effectiveHqMistiriId &&
        ev.date === d
    );
    onAddEntry({
      id: generateId('ent'),
      date: d,
      month: getMonthKey(d),
      type: 'Mistiri Present / Absent',
      mistiriId: effectiveHqMistiriId,
      status: 'Present',
      customerId: '',
      targetType: 'maliker-kaj',
      malikerKajId: effectiveHqKajId,
      betonSnapshot: m?.doinikBeton ?? 0,
      createdAt: Date.now(),
    });
    onShowToast(
      existingToday
        ? `${m?.name ?? 'Mistiri'} hajira ei kaje auto bodle geche ✅`
        : `${m?.name ?? 'Mistiri'} hajira add hoyeche ✅`
    );
  };

  const kajTotals = useMemo(
    () => computeMalikerKajTotals(list, state),
    [list, state]
  );

  const menuItems: SectionMenuListItem[] = list.map((k) => {
    const st = computeMalikerKajStats(k, state);
    const fitLabel = k.fitType ?? 'fit';
    const fitText =
      k.motFit && k.ratePerFit ? ` · ${k.motFit} ${fitLabel} × ৳${k.ratePerFit}` : '';
    const mistiriText =
      st.mistiriDin > 0
        ? ` · Mistiri: ${formatTaka(st.mistiriKhoroj)} (${st.mistiriDin} din) · ${
            st.labLoss >= 0 ? 'Lab' : 'Loss'
          }: ${formatTaka(st.labLoss, true)}`
        : '';
    return {
      id: k.id,
      title: k.name,
      subtitle: `${formatDateShort(k.date)}${fitText}${k.jaiga ? ` · ${k.jaiga}` : ''}${mistiriText} · ${
        k.status === 'done' ? 'Done ✓' : 'Pending'
      }`,
      valueText: formatTaka(st.bill),
      valueTone: st.mistiriDin > 0 ? (st.labLoss >= 0 ? 'green' : 'red') : k.status === 'done' ? 'green' : 'gold',
      onSelect: () => onOpenDetail({ kind: 'maliker-kaj', kajId: k.id }),
    };
  });

  const fitNum = Math.max(0, Number(motFit) || 0);
  const rateNum = Math.max(0, Number(ratePerFit) || 0);
  const autoBillPreview = fitNum > 0 && rateNum > 0 ? Math.round(fitNum * rateNum) : 0;

  const newKajBillPreview =
    fitNum > 0 && rateNum > 0 && (!taka || Number(taka) === autoBillPreview)
      ? autoBillPreview
      : Math.max(0, Number(taka) || 0);
  const newKajMistiriCost = selectedMistiriIds.reduce((sum, id) => {
    const m = state.mistiris.find((x) => x.id === id);
    return sum + (m?.doinikBeton ?? 0);
  }, 0);
  const newKajLabLossPreview = newKajBillPreview - newKajMistiriCost;

  const isTotalLab = kajTotals.totalLabLoss >= 0;
  const selectedHqKaj = allKajSorted.find((k) => k.id === effectiveHqKajId);
  const selectedHqKajStats = selectedHqKaj ? computeMalikerKajStats(selectedHqKaj, state) : null;
  const selectedHqMistiri = state.mistiris.find((m) => m.id === effectiveHqMistiriId);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">📌 Maliker Kajer Hisab</h2>
          <p className="text-sm text-[#9BB5A8]">
            {filterScope === 'month' ? formatMonthLabel(selectedMonth) : 'Sob Mas'} · {list.length} ti kaj
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D2C20] border border-emerald-800/60">
          <button
            type="button"
            onClick={() => setFilterScope('month')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
              filterScope === 'month' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Ei Mas
          </button>
          <button
            type="button"
            onClick={() => setFilterScope('all')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
              filterScope === 'all' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Sob Mas
          </button>
        </div>
      </div>

      {/* Grand Total Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div>
          <p className="text-sm font-bold text-[#E5C158]">Mot Kot Takar Kaj Korechi</p>
          <p className="mt-1 text-3xl sm:text-4xl font-extrabold font-taka text-[#E5C158]">
            {formatTaka(kajTotals.totalBill)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-400">
            Ei taka Mot Lab/Loss o Dokaner Lab/Loss recovery-te auto jog hoy
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div className="rounded-xl bg-[#071D15] border border-rose-500/35 p-3">
            <p className="text-xs font-semibold text-[#CBE0D5]">Kot Takar Mistiri Gelo</p>
            <p className="mt-0.5 text-xl font-extrabold font-taka text-rose-300">
              {formatTaka(kajTotals.totalMistiriKhoroj)}
            </p>
            <p className="text-[11px] text-[#9BB5A8]">
              {kajTotals.totalMistiriDin} jon/din hajira
            </p>
          </div>
          <div
            className={`rounded-xl bg-[#071D15] border p-3 ${
              isTotalLab ? 'border-emerald-500/45' : 'border-rose-500/50'
            }`}
          >
            <p className="text-xs font-semibold text-[#CBE0D5]">
              {isTotalLab ? 'Lab (+)' : 'Loss (-)'}
            </p>
            <p
              className={`mt-0.5 text-xl font-extrabold font-taka ${
                isTotalLab ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatTaka(kajTotals.totalLabLoss, true)}
            </p>
            <p className="text-[11px] text-[#9BB5A8]">
              Bill − Mistiri Khoroj
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Done Kajer Bill</p>
            <p className="text-base font-bold font-taka text-emerald-400">
              {formatTaka(kajTotals.doneBill)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Pending Kajer Bill</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(kajTotals.pendingBill)}
            </p>
          </div>
        </div>
      </div>

      {/* Section Menu Button */}
      <SectionListMenu
        fullWidth
        buttonLabel="Kajer Menu (Mistiri o Lab/Loss List)"
        drawerTitle="Maliker Kaj, Mistiri o Lab/Loss"
        emptyText="Kono maliker kaj nei."
        items={menuItems}
        totalLabel={isTotalLab ? 'Mot Lab (Bill − Mistiri)' : 'Mot Loss (Bill − Mistiri)'}
        totalValue={formatTaka(kajTotals.totalLabLoss, true)}
        totalTone={isTotalLab ? 'green' : 'red'}
        totalSubtext={`Bill: ${formatTaka(kajTotals.totalBill)} · Mistiri: ${formatTaka(kajTotals.totalMistiriKhoroj)}`}
      />

      {/* Quick Mistiri Hajira Add for existing Maliker Kaj */}
      {allKajSorted.length > 0 && state.mistiris.length > 0 && (
        <form
          onSubmit={handleQuickAddHajira}
          className="rounded-2xl bg-[#0D2C20] border border-emerald-600/45 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-emerald-300">
                👷 Maliker Kaje Mistiri Hajira Add
              </h3>
              <p className="text-xs text-[#9BB5A8]">
                Shudhu select kora kaj golo niche dekhabe
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHqKajPicker((v) => !v)}
              className="min-h-[36px] px-3 rounded-xl bg-[#071D15] border border-[#D4AF37]/50 text-xs font-extrabold text-[#E5C158] cursor-pointer"
            >
              {showHqKajPicker
                ? 'Bondho Korun'
                : `Kaj Select Korun (${activeMalikKajList.length} ti)`}
            </button>
          </div>

          {showHqKajPicker && (
            <div className="rounded-xl bg-[#071D15] border border-[#D4AF37]/50 p-3 space-y-1.5 max-h-56 overflow-y-auto">
              {allKajSorted.map((k) => {
                const key = `malik:${k.id}`;
                const active = activeMalikSet.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleMistiriPresentKey(key)}
                    className={`w-full min-h-[42px] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-bold border cursor-pointer ${
                      active
                        ? 'bg-emerald-700/75 border-emerald-400 text-white'
                        : 'bg-[#0D2C20] border-emerald-900/70 text-[#CBE0D5]'
                    }`}
                  >
                    <span className="truncate">
                      {k.name} ({formatTaka(k.taka ?? 0)})
                      {k.jaiga ? ` — ${k.jaiga}` : ''}
                    </span>
                    <span className="shrink-0 font-extrabold">
                      {active ? '✓ Show' : '+ Select'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeMalikKajList.length === 0 ? (
            <button
              type="button"
              onClick={() => setShowHqKajPicker(true)}
              className="w-full min-h-[48px] rounded-xl bg-[#071D15] border border-dashed border-[#D4AF37]/60 px-4 py-3 text-xs sm:text-sm font-bold text-[#E5C158] text-left cursor-pointer"
            >
              Ekhon kono kaj select kora nei — tap kore je kaj golo dekhate chan select korun
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Maliker Kaj Select
                </label>
                <select
                  value={effectiveHqKajId}
                  onChange={(e) => setHqKajId(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3 text-sm font-semibold text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
                >
                  {activeMalikKajList.map((k) => (
                    <option key={k.id} value={k.id} className="bg-[#0D2C20] text-[#F4F7F5]">
                      {k.name} ({formatTaka(k.taka ?? 0)})
                      {k.jaiga ? ` — ${k.jaiga}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Mistiri Select
                </label>
                <select
                  value={effectiveHqMistiriId}
                  onChange={(e) => setHqMistiriId(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3 text-sm font-semibold text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
                >
                  {state.mistiris.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#0D2C20] text-[#F4F7F5]">
                      {m.name} ({formatTaka(m.doinikBeton)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Tarikh
                </label>
                <input
                  type="date"
                  value={hqDate}
                  onChange={(e) => setHqDate(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3 text-sm text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          )}

          {selectedHqKajStats && (
            <div className="rounded-xl bg-[#071D15] border border-emerald-900/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-taka">
              <span className="text-[#CBE0D5]">
                Ekhon — Bill: <strong className="text-[#E5C158]">{formatTaka(selectedHqKajStats.bill)}</strong> · Mistiri:{' '}
                <strong className="text-rose-300">{formatTaka(selectedHqKajStats.mistiriKhoroj)}</strong> ({selectedHqKajStats.mistiriDin} din)
              </span>
              <span
                className={`font-extrabold ${
                  selectedHqKajStats.labLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {selectedHqKajStats.labLoss >= 0 ? 'Lab' : 'Loss'}:{' '}
                {formatTaka(selectedHqKajStats.labLoss, true)}
              </span>
            </div>
          )}

          {activeMalikKajList.length > 0 && (
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                Hajira Add Korun
                {selectedHqMistiri ? ` (+${formatTaka(selectedHqMistiri.doinikBeton)})` : ''}
              </span>
            </button>
          )}
        </form>
      )}

      {/* Add Kaj Form ONLY */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3.5"
      >
        <h3 className="text-base font-extrabold text-[#E5C158]">Notun Kaj Add</h3>

        <div className="space-y-3.5">
          {/* 1) Ki kaj korechi (Dropdown list + quick add) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#CBE0D5]">
                1) Ki kaj korechi (List theke select korun)
              </label>
              <button
                type="button"
                onClick={() => setAddingNewType((v) => !v)}
                className="text-xs font-bold text-[#E5C158] hover:underline cursor-pointer"
              >
                {addingNewType ? 'Cancel' : '+ Notun Kajer Nam'}
              </button>
            </div>

            {addingNewType ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTypeDraft}
                  onChange={(e) => setNewTypeDraft(e.target.value)}
                  placeholder="Notun kajer nam likhun"
                  className="flex-1 min-h-[48px] rounded-xl bg-[#071D15] border border-[#D4AF37]/60 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={handleSaveNewType}
                  className="min-h-[48px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold cursor-pointer"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-semibold text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
              >
                <option value="">-- Kajer nam select korun --</option>
                {kajTypes.map((t) => (
                  <option key={t} value={t} className="bg-[#0D2C20] text-[#F4F7F5]">
                    {t}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* 2) Kajer biboron (Separate field) */}
          <div>
            <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
              2) Kajer biboron
            </label>
            <input
              type="text"
              value={biboron}
              onChange={(e) => setBiboron(e.target.value)}
              placeholder="Kajer biboron likhun"
              className="w-full min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* 3) Kajer map section with 3 options: 1. Raining fit, 2. Skoyar fit, 3. Pic */}
          <div className="rounded-xl bg-[#071D15] border border-emerald-800/70 p-3.5 space-y-3">
            <label className="block text-xs font-bold text-[#E5C158]">
              3) Kajer map / hisab (Option select korun)
            </label>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFitType('Raining fit')}
                className={`min-h-[46px] rounded-xl px-2 text-xs sm:text-sm font-extrabold border transition-colors cursor-pointer ${
                  fitType === 'Raining fit'
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                    : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                }`}
              >
                1. Raining fit
              </button>
              <button
                type="button"
                onClick={() => setFitType('Skoyar fit')}
                className={`min-h-[46px] rounded-xl px-2 text-xs sm:text-sm font-extrabold border transition-colors cursor-pointer ${
                  fitType === 'Skoyar fit'
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                    : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                }`}
              >
                2. Skoyar fit
              </button>
              <button
                type="button"
                onClick={() => setFitType('Pic')}
                className={`min-h-[46px] rounded-xl px-2 text-xs sm:text-sm font-extrabold border transition-colors cursor-pointer ${
                  fitType === 'Pic'
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                    : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                }`}
              >
                3. Pic
              </button>
            </div>

            <input
              type="text"
              value={mapText}
              onChange={(e) => setMapText(e.target.value)}
              placeholder={
                fitType === 'Raining fit'
                  ? 'Raining fit map likhun (jemon: 12 + 8 + 10)'
                  : fitType === 'Pic'
                  ? 'Pic-er size/biboron likhun (jemon: 4x7 dorja)'
                  : 'Skoyar fit map likhun (jemon: 10x5, 8x4)'
              }
              className="w-full min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Mot kot {fitType}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={motFit}
                  onChange={(e) => {
                    const v = e.target.value;
                    setMotFit(v);
                    const auto = computeAutoTaka(v, ratePerFit);
                    if (auto) setTaka(auto);
                  }}
                  placeholder={fitType === 'Pic' ? 'Jemon: 10' : 'Jemon: 50'}
                  className="w-full min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Kot taka {fitType}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={ratePerFit}
                  onChange={(e) => {
                    const v = e.target.value;
                    setRatePerFit(v);
                    const auto = computeAutoTaka(motFit, v);
                    if (auto) setTaka(auto);
                  }}
                  placeholder={fitType === 'Pic' ? 'Jemon: 500' : 'Jemon: 120'}
                  className="w-full min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>
          </div>

          {/* Auto Taka bill display / editable */}
          <div className="rounded-xl bg-[#071D15] border border-[#D4AF37]/40 p-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#E5C158]">
                Kot taka bill {autoBillPreview > 0 ? '(Auto Hisab)' : ''}
              </label>
              {autoBillPreview > 0 && (
                <span className="text-xs font-taka text-emerald-400">
                  {fitNum} {fitType} × ৳{rateNum} = {formatTaka(autoBillPreview)}
                </span>
              )}
            </div>
            <input
              type="number"
              inputMode="numeric"
              value={taka}
              onChange={(e) => setTaka(e.target.value)}
              placeholder={
                fitType === 'Pic'
                  ? 'Pic o rate bosale auto asbe'
                  : 'Fit o rate bosale auto asbe'
              }
              className="w-full min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3.5 text-lg font-extrabold font-taka text-[#E5C158] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* 4) Kajer jaiga */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                4) Kajer jaiga
              </label>
              <input
                type="text"
                value={jaiga}
                onChange={(e) => setJaiga(e.target.value)}
                placeholder="Kajer jaiga likhun"
                className="w-full min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                Tarikh
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* 5) Mistiri Hajira (Optional) */}
          {state.mistiris.length > 0 && (
            <div className="rounded-xl bg-[#071D15] border border-emerald-800/70 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-emerald-300">
                  5) Mistiri Hajira (Ei Kaje Ke Kaj Koreche — Optional)
                </label>
                {selectedMistiriIds.length > 0 && (
                  <span className="text-xs font-taka font-bold text-rose-300">
                    Mistiri: {formatTaka(newKajMistiriCost)}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {state.mistiris.map((m) => {
                  const checked = selectedMistiriIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMistiriSelect(m.id)}
                      className={`min-h-[44px] rounded-xl px-3 py-2 text-left text-xs font-bold border transition-colors cursor-pointer ${
                        checked
                          ? 'bg-emerald-700/80 border-emerald-400 text-white'
                          : 'bg-[#0D2C20] border-emerald-800/70 text-[#CBE0D5]'
                      }`}
                    >
                      <span className="block truncate">
                        {checked ? '✓ ' : ''}{m.name}
                      </span>
                      <span className="font-taka text-[11px] opacity-85">
                        {formatTaka(m.doinikBeton)}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedMistiriIds.length > 0 && (
                <div className="pt-2 border-t border-emerald-900/60 flex flex-wrap items-center justify-between gap-2 text-xs font-taka">
                  <span className="text-[#9BB5A8]">
                    Bill {formatTaka(newKajBillPreview)} − Mistiri {formatTaka(newKajMistiriCost)}
                  </span>
                  <span
                    className={`font-extrabold ${
                      newKajLabLossPreview >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {newKajLabLossPreview >= 0 ? 'Lab (+)' : 'Loss (-)'}:{' '}
                    {formatTaka(newKajLabLossPreview, true)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Kaj Add Korun</span>
        </button>
      </form>
    </div>
  );
};

/* ======================== NAME LIST / EDIT ======================== */

type NameCategory = 'Customer' | 'Mistiri' | 'Mohajon' | 'Bank' | 'Bari' | 'Khoroj Name';

interface NameListEditViewProps {
  state: HisabState;
  onAddCustomer: (name: string) => Customer;
  onAddMistiri: (name: string, beton: number) => Mistiri;
  onAddMohajon: (dokan: string, person: string, purber: number) => Mohajon;
  onAddBank: (name: string, motLoan: number, kistiKoita: number, protiKisti: number, freq: 'Mase' | 'Soptahe') => Bank;
  onAddBari: (name: string) => Bari;
  onAddDoinikName: (name: string) => DoinikKhorojName;
  onOpenDetail: (target: DetailTarget) => void;
}

export const NameListEditView: React.FC<NameListEditViewProps> = ({
  state,
  onAddCustomer,
  onAddMistiri,
  onAddMohajon,
  onAddBank,
  onAddBari,
  onAddDoinikName,
  onOpenDetail,
}) => {
  const [cat, setCat] = useState<NameCategory>('Customer');
  const [newName, setNewName] = useState('');
  const [newNum1, setNewNum1] = useState('');
  const [newPerson, setNewPerson] = useState('');

  const categories: NameCategory[] = [
    'Customer',
    'Mistiri',
    'Mohajon',
    'Bank',
    'Bari',
    'Khoroj Name',
  ];

  const menuItems: SectionMenuListItem[] = useMemo(() => {
    if (cat === 'Customer') {
      return state.customers.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: 'Customer Hisab o Edit',
        onSelect: () => onOpenDetail({ kind: 'customer', customerId: c.id }),
      }));
    }
    if (cat === 'Mistiri') {
      return state.mistiris.map((m) => ({
        id: m.id,
        title: m.name,
        subtitle: `Doinik Beton: ৳${m.doinikBeton}`,
        onSelect: () => onOpenDetail({ kind: 'mistiri', mistiriId: m.id }),
      }));
    }
    if (cat === 'Mohajon') {
      return state.mohajons.map((m) => ({
        id: m.id,
        title: m.dokanName,
        subtitle: m.mohajonerName,
        onSelect: () => onOpenDetail({ kind: 'mohajon', mohajonId: m.id }),
      }));
    }
    if (cat === 'Bank') {
      return state.banks.map((b) => ({
        id: b.id,
        title: b.name,
        subtitle: `${b.frequency} Kisti`,
        onSelect: () => onOpenDetail({ kind: 'bank', bankId: b.id }),
      }));
    }
    if (cat === 'Khoroj Name') {
      return (state.doinikKhorojNames ?? []).map((n) => ({
        id: n.id,
        title: n.name,
        subtitle: 'Doinik Khoroj Name o Edit',
        onSelect: () =>
          onOpenDetail({
            kind: 'doinik-name',
            khorojNameId: n.id,
            nameKey: `id:${n.id}`,
            label: n.name,
            scope: 'all',
          }),
      }));
    }
    return state.baris.map((b) => ({
      id: b.id,
      title: b.name,
      subtitle: 'Bari Hisab o Edit',
      onSelect: () => onOpenDetail({ kind: 'bari', bariId: b.id }),
    }));
  }, [cat, state, onOpenDetail]);

  const categoryTotal = useMemo(() => {
    const curMonth = getCurrentMonthKey();
    if (cat === 'Customer') {
      const val = computeCustomerSummaries(state).reduce((s, c) => s + c.motBaki, 0);
      return { label: 'Customer Mot Baki Pawna', value: val, tone: 'gold' as const };
    }
    if (cat === 'Mistiri') {
      const val = state.mistiris.reduce(
        (s, m) => s + computeMistiriStats(m, state, 'ALL').ekhonPabe,
        0
      );
      return { label: 'Mistiri Mot Ekhon Pabe', value: val, tone: val >= 0 ? ('gold' as const) : ('red' as const) };
    }
    if (cat === 'Mohajon') {
      const val = state.mohajons.reduce(
        (s, m) => s + computeMohajonStats(m, state, curMonth).ekhonPabe,
        0
      );
      return { label: 'Mohajon Mot Pabe', value: val, tone: val > 0 ? ('red' as const) : ('green' as const) };
    }
    if (cat === 'Bank') {
      const val = state.banks.reduce(
        (s, b) => s + computeBankStats(b, state).bakiTakaPabe,
        0
      );
      return { label: 'Bank Mot Baki Pabe', value: val, tone: 'gold' as const };
    }
    if (cat === 'Khoroj Name') {
      const val = state.entries
        .filter((e) => e.type === 'Doinik Khoroj')
        .reduce((s, e) => s + e.taka, 0);
      return { label: 'Mot Doinik Khoroj (Sob Mas)', value: val, tone: 'red' as const };
    }
    const val = state.entries
      .filter((e) => e.type === 'Bari Khoroj')
      .reduce((s, e) => s + e.taka, 0);
    return { label: 'Mot Bari Khoroj (Sob Mas)', value: val, tone: 'red' as const };
  }, [cat, state]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (cat === 'Customer') onAddCustomer(newName.trim());
    else if (cat === 'Mistiri') onAddMistiri(newName.trim(), Math.max(0, Number(newNum1) || 0));
    else if (cat === 'Mohajon')
      onAddMohajon(newName.trim(), newPerson.trim() || newName.trim(), Math.max(0, Number(newNum1) || 0));
    else if (cat === 'Bank')
      onAddBank(newName.trim(), 0, 0, Math.max(0, Number(newNum1) || 0), 'Mase');
    else if (cat === 'Bari') onAddBari(newName.trim());
    else if (cat === 'Khoroj Name') onAddDoinikName(newName.trim());

    setNewName('');
    setNewNum1('');
    setNewPerson('');
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">⚙️ Name List / Edit</h2>
        <p className="text-sm text-[#9BB5A8]">
          Category select korun ar Menu-te tap kore nam dekhe edit korun
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCat(c);
              setNewName('');
              setNewNum1('');
              setNewPerson('');
            }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
              cat === c
                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                : 'bg-[#0D2C20] border-emerald-900/70 text-[#F4F7F5]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Category Mot Taka Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#CBE0D5]">{categoryTotal.label}</p>
        <p
          className={`text-2xl font-extrabold font-taka ${
            categoryTotal.tone === 'red'
              ? 'text-rose-300'
              : categoryTotal.tone === 'green'
              ? 'text-emerald-400'
              : 'text-[#E5C158]'
          }`}
        >
          {formatTaka(categoryTotal.value)}
        </p>
      </div>

      {/* Section Menu Button */}
      <SectionListMenu
        fullWidth
        buttonLabel={`${cat} Menu (Add Kora List)`}
        drawerTitle={`${cat} Name List`}
        emptyText={`Kono ${cat} name nei.`}
        items={menuItems}
        totalLabel={categoryTotal.label}
        totalValue={formatTaka(categoryTotal.value)}
        totalTone={categoryTotal.tone}
      />

      {/* Add Name Form ONLY */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-extrabold text-[#E5C158]">Notun {cat} Add</h3>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={cat === 'Mohajon' ? 'Dokaner Name' : `Notun ${cat} Name`}
            className="flex-1 min-w-[160px] min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          {cat === 'Mohajon' && (
            <input
              type="text"
              value={newPerson}
              onChange={(e) => setNewPerson(e.target.value)}
              placeholder="Mohajoner Name"
              className="flex-1 min-w-[140px] min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
            />
          )}
          {(cat === 'Mistiri' || cat === 'Mohajon' || cat === 'Bank') && (
            <input
              type="number"
              inputMode="numeric"
              value={newNum1}
              onChange={(e) => setNewNum1(e.target.value)}
              placeholder={
                cat === 'Mistiri'
                  ? 'Doinik Beton'
                  : cat === 'Mohajon'
                  ? 'Purber Baki'
                  : 'Proti Kisti'
              }
              className="w-36 min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
            />
          )}
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{cat} Add</span>
        </button>
      </form>
    </div>
  );
};

/* ======================== SOB ENTRY ======================== */

interface SobEntryViewProps {
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (target: DetailTarget) => void;
  onRestoreState: (restored: HisabState) => void;
  onShowToast: (msg: string) => void;
}

export const SobEntryView: React.FC<SobEntryViewProps> = ({
  state,
  selectedMonth,
  onOpenDetail,
  onRestoreState,
  onShowToast,
}) => {
  const [scope, setScope] = useState<'all' | 'month'>('all');
  const [typeFilter, setTypeFilter] = useState<'ALL' | EntryType>('ALL');
  const [query, setQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const entries = useMemo(() => {
    return state.entries
      .filter((e) => (scope === 'all' ? true : e.month === selectedMonth))
      .filter((e) => (typeFilter === 'ALL' ? true : e.type === typeFilter))
      .filter((e) => {
        if (!query.trim()) return true;
        const desc = describeEntry(e, state);
        const hay = `${e.type} ${desc.title} ${desc.subtitle} ${e.date}`.toLowerCase();
        return hay.includes(query.trim().toLowerCase());
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [state, selectedMonth, scope, typeFilter, query]);

  const menuItems: SectionMenuListItem[] = entries.map((e) => {
    const desc = describeEntry(e, state);
    return {
      id: e.id,
      title: desc.title,
      subtitle: `${e.type} · ${formatDateShort(e.date)}`,
      valueText: desc.amountText,
      valueTone: desc.isPositive === true ? 'green' : desc.isPositive === false ? 'red' : 'neutral',
      onSelect: () => onOpenDetail({ kind: 'entry', entryId: e.id }),
    };
  });

  const entryTotals = useMemo(() => {
    let elo = 0;
    let khoroj = 0;
    for (const e of entries) {
      if (e.type === 'Ai' || e.type === 'Customer Payment') elo += e.taka;
      else if (e.type === 'New Customer') elo += e.baina;
      else if (
        e.type === 'Doinik Khoroj' ||
        e.type === 'Bari Khoroj' ||
        e.type === 'Mistiri Taka' ||
        e.type === 'Bank Kisti'
      ) {
        khoroj += e.taka;
      } else if (e.type === 'Mohajon') {
        khoroj += e.jomaTaka;
      }
    }
    return { elo, khoroj, net: elo - khoroj };
  }, [entries]);

  const handleDownloadBackup = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hisab-backup-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Backup file download hoyeche ✅');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = normalizeState(JSON.parse(text));
      if (!parsed) {
        onShowToast('Sothik backup file noy');
        return;
      }
      onRestoreState(parsed);
    } catch {
      onShowToast('Backup file pora jayni');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">📋 Sob Entry</h2>
          <p className="text-sm text-[#9BB5A8]">
            {scope === 'all' ? 'Sob Mas Milai' : formatMonthLabel(selectedMonth)} · {entries.length} ti entry
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0D2C20] border border-emerald-800/60">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
              scope === 'all' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Sob History
          </button>
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer ${
              scope === 'month' ? 'bg-[#D4AF37] text-[#061912]' : 'text-[#CBE0D5]'
            }`}
          >
            Ei Mas
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | EntryType)}
          className="min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3.5 text-sm font-semibold text-[#F4F7F5]"
        >
          <option value="ALL">Sob Type</option>
          {ENTRY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <div className="relative">
          <Search className="w-4 h-4 text-[#9BB5A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name ba biboron khujun..."
            className="w-full min-h-[46px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 pl-10 pr-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D]"
          />
        </div>
      </div>

      {/* Grand Total Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 grid grid-cols-3 gap-3">
        <div>
          <p className="text-xs text-[#9BB5A8]">Mot Elo</p>
          <p className="text-base sm:text-lg font-extrabold font-taka text-emerald-400">
            {formatTaka(entryTotals.elo)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9BB5A8]">Mot Khoroj</p>
          <p className="text-base sm:text-lg font-extrabold font-taka text-rose-300">
            {formatTaka(entryTotals.khoroj)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9BB5A8]">Mot Kesh</p>
          <p
            className={`text-base sm:text-lg font-extrabold font-taka ${
              entryTotals.net >= 0 ? 'text-[#E5C158]' : 'text-rose-400'
            }`}
          >
            {formatTaka(entryTotals.net)}
          </p>
        </div>
      </div>

      <SectionListMenu
        fullWidth
        buttonLabel="Entry Menu (Sob Entry List)"
        drawerTitle="Sob Entry List"
        emptyText="Kono entry nei."
        items={menuItems}
        totalLabel="Mot Kesh (Elo − Khoroj)"
        totalValue={formatTaka(entryTotals.net)}
        totalTone={entryTotals.net >= 0 ? 'gold' : 'red'}
        totalSubtext={`Elo: ${formatTaka(entryTotals.elo)} · Khoroj: ${formatTaka(entryTotals.khoroj)}`}
      />

      {/* History Backup & Restore */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#E5C158]">
            History Surakkhito Backup
          </h3>
          <p className="text-xs text-[#9BB5A8]">
            Apnar sob diner hisab phone-e auto save thake. Phone bodlaleo niche theke Backup Download kore rekhe dite parben.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#061912] text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Backup Save Korun</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-[#071D15] border border-emerald-700/70 text-[#F4F7F5] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Backup Fire Anun</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};
