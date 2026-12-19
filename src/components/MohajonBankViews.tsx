import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Bank, HisabState, Mohajon } from '../types';
import { computeBankStats, computeMohajonStats, formatMonthLabel, formatTaka } from '../calculations';
import { DetailTarget } from './DetailPage';
import { SectionListMenu, SectionMenuListItem } from './SectionListMenu';

interface MohajonListViewProps {
  state: HisabState;
  selectedMonth: string;
  onAddMohajon: (dokanName: string, mohajonerName: string, purberBaki: number) => Mohajon;
  onOpenDetail: (target: DetailTarget) => void;
}

export const MohajonListView: React.FC<MohajonListViewProps> = ({
  state,
  selectedMonth,
  onAddMohajon,
  onOpenDetail,
}) => {
  const [dokanName, setDokanName] = useState('');
  const [mohajonerName, setMohajonerName] = useState('');
  const [purberBaki, setPurberBaki] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dokanName.trim() && !mohajonerName.trim()) return;
    onAddMohajon(
      dokanName.trim() || mohajonerName.trim(),
      mohajonerName.trim() || dokanName.trim(),
      Math.max(0, Number(purberBaki) || 0)
    );
    setDokanName('');
    setMohajonerName('');
    setPurberBaki('');
  };

  const statsList = state.mohajons.map((m) => computeMohajonStats(m, state, selectedMonth));
  const totalDena = statsList.reduce((s, st) => s + st.ekhonPabe, 0);
  const totalMalBaki = statsList.reduce((s, st) => s + st.motMalBaki, 0);
  const totalJoma = statsList.reduce((s, st) => s + st.motJoma, 0);

  const menuItems: SectionMenuListItem[] = statsList.map((st) => ({
    id: st.mohajon.id,
    title: st.mohajon.dokanName,
    subtitle: `${st.mohajon.mohajonerName} · ${st.memosAll.length} ti memo`,
    valueText: formatTaka(st.ekhonPabe),
    valueTone: st.ekhonPabe > 0 ? 'gold' : 'green',
    onSelect: () => onOpenDetail({ kind: 'mohajon', mohajonId: st.mohajon.id }),
  }));

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">🏪 Mohajon List</h2>
          <p className="text-sm text-[#9BB5A8]">
            {state.mohajons.length} jon mohajoner mot hisab
          </p>
        </div>
      </div>

      {/* Grand Total Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-rose-500/35 p-5 space-y-3">
        <div>
          <p className="text-sm font-semibold text-[#CBE0D5]">Mohajon Mot Pabe</p>
          <p className="mt-1 text-3xl font-extrabold font-taka text-rose-300">
            {formatTaka(totalDena)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Mal Baki</p>
            <p className="text-base font-bold font-taka text-[#E5C158]">{formatTaka(totalMalBaki)}</p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Joma</p>
            <p className="text-base font-bold font-taka text-emerald-400">{formatTaka(totalJoma)}</p>
          </div>
        </div>
      </div>

      {/* Section Menu Button */}
      <SectionListMenu
        fullWidth
        buttonLabel="Mohajon Menu (Add Kora List)"
        drawerTitle="Add Kora Mohajon List"
        emptyText="Kono Mohajon add kora nei."
        items={menuItems}
        totalLabel="Mohajon Mot Pabe"
        totalValue={formatTaka(totalDena)}
        totalTone={totalDena > 0 ? 'red' : 'green'}
        totalSubtext={`Mal Baki: ${formatTaka(totalMalBaki)} · Joma: ${formatTaka(totalJoma)}`}
      />

      {/* Mohajon Add Form ONLY */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-extrabold text-[#E5C158]">Notun Mohajon Add</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={dokanName}
            onChange={(e) => setDokanName(e.target.value)}
            placeholder="1) Dokaner Name"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="text"
            value={mohajonerName}
            onChange={(e) => setMohajonerName(e.target.value)}
            placeholder="2) Mohajoner Name"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="number"
            inputMode="numeric"
            value={purberBaki}
            onChange={(e) => setPurberBaki(e.target.value)}
            placeholder="3) Purber Baki Kot Ache"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Mohajon Add</span>
        </button>
      </form>
    </div>
  );
};

interface BankLoanViewProps {
  state: HisabState;
  selectedMonth: string;
  onAddBank: (
    name: string,
    motLoan: number,
    kistiKoita: number,
    protiKisti: number,
    frequency: 'Mase' | 'Soptahe'
  ) => Bank;
  onOpenDetail: (target: DetailTarget) => void;
}

export const BankLoanView: React.FC<BankLoanViewProps> = ({
  state,
  selectedMonth,
  onAddBank,
  onOpenDetail,
}) => {
  const [name, setName] = useState('');
  const [motLoan, setMotLoan] = useState('');
  const [kistiKoita, setKistiKoita] = useState('');
  const [protiKisti, setProtiKisti] = useState('');
  const [frequency, setFrequency] = useState<'Mase' | 'Soptahe'>('Mase');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddBank(
      name.trim(),
      Math.max(0, Number(motLoan) || 0),
      Math.max(0, Number(kistiKoita) || 0),
      Math.max(0, Number(protiKisti) || 0),
      frequency
    );
    setName('');
    setMotLoan('');
    setKistiKoita('');
    setProtiKisti('');
    setFrequency('Mase');
  };

  const bankStats = state.banks.map((b) => computeBankStats(b, state));
  const totalBankBaki = bankStats.reduce((s, st) => s + st.bakiTakaPabe, 0);
  const totalLoan = bankStats.reduce((s, st) => s + st.totalPayable, 0);
  const totalDilam = bankStats.reduce((s, st) => s + st.motDilam, 0);

  const menuItems: SectionMenuListItem[] = bankStats.map((st) => ({
    id: st.bank.id,
    title: st.bank.name,
    subtitle: `${st.bank.frequency} · Kisti: ${st.kistiDilamKoita}/${st.bank.kistiKoita}`,
    valueText: formatTaka(st.bakiTakaPabe),
    valueTone: st.bakiTakaPabe > 0 ? 'gold' : 'green',
    onSelect: () => onOpenDetail({ kind: 'bank', bankId: st.bank.id }),
  }));

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold text-[#E5C158]">🏦 Bank Loan</h2>
        <p className="text-sm text-[#9BB5A8]">
          {formatMonthLabel(selectedMonth)} · {state.banks.length} ti bank
        </p>
      </div>

      {/* Grand Total Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/35 p-5 space-y-3">
        <div>
          <p className="text-sm font-semibold text-[#CBE0D5]">Mot Bank Baki Pabe</p>
          <p className="mt-1 text-3xl font-extrabold font-taka text-[#E5C158]">
            {formatTaka(totalBankBaki)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Loan</p>
            <p className="text-base font-bold font-taka text-[#F4F7F5]">{formatTaka(totalLoan)}</p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Kisti Dilam</p>
            <p className="text-base font-bold font-taka text-emerald-400">{formatTaka(totalDilam)}</p>
          </div>
        </div>
      </div>

      {/* Section Menu Button */}
      <SectionListMenu
        fullWidth
        buttonLabel="Bank Menu (Add Kora List)"
        drawerTitle="Add Kora Bank List"
        emptyText="Kono Bank add kora nei."
        items={menuItems}
        totalLabel="Mot Bank Baki Pabe"
        totalValue={formatTaka(totalBankBaki)}
        totalTone={totalBankBaki > 0 ? 'gold' : 'green'}
        totalSubtext={`Mot Loan: ${formatTaka(totalLoan)} · Dilam: ${formatTaka(totalDilam)}`}
      />

      {/* Bank Add Form ONLY */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-extrabold text-[#E5C158]">Notun Bank Add</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="1) Bank Name"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="number"
            inputMode="numeric"
            value={motLoan}
            onChange={(e) => setMotLoan(e.target.value)}
            placeholder="2) Kot Taka Loan Uthaichi"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="number"
            inputMode="numeric"
            value={kistiKoita}
            onChange={(e) => setKistiKoita(e.target.value)}
            placeholder="3) Kisti Koita"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
          <input
            type="number"
            inputMode="numeric"
            value={protiKisti}
            onChange={(e) => setProtiKisti(e.target.value)}
            placeholder="4) Kot Taka Kisti"
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm font-taka text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as 'Mase' | 'Soptahe')}
            className="min-h-[48px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="Mase">5) Mase Kisti</option>
            <option value="Soptahe">5) Soptahe Kisti</option>
          </select>
          <button
            type="submit"
            className="min-h-[48px] rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Bank Add</span>
          </button>
        </div>
      </form>
    </div>
  );
};
