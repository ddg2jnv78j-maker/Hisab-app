import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Check, X as XIcon, AlertCircle } from 'lucide-react';
import {
  Bank,
  Bari,
  Customer,
  DoinikKhorojName,
  ENTRY_TYPES,
  Entry,
  EntryType,
  HisabState,
  Mistiri,
  Mohajon,
} from '../types';
import {
  computeJobDetails,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getMonthKey,
  getTodayISO,
} from '../calculations';
import { generateId } from '../storage';

interface EntryFormProps {
  state: HisabState;
  entryType: EntryType;
  onEntryTypeChange: (type: EntryType) => void;
  prefillPayment?: { customerId: string; jobId: string } | null;
  onClearPrefill?: () => void;
  prefillMistiriId?: string | null;
  onClearMistiriPrefill?: () => void;
  onAddEntry: (entry: Entry, newJob?: {
    id: string;
    entryId: string;
    date: string;
    month: string;
    customerId: string;
    kajerBiboron: string;
    motTaka: number;
    baina: number;
    deliveryDate: string;
    kothaiDelivery: string;
  }) => void;
  onQuickAddCustomer: (name: string) => Customer;
  onQuickAddMistiri: (name: string, doinikBeton: number) => Mistiri;
  onQuickAddMohajon: (dokanName: string, mohajonerName: string, purberBaki: number) => Mohajon;
  onQuickAddBank: (name: string, motLoan: number, kistiKoita: number, protiKisti: number, frequency: 'Mase' | 'Soptahe') => Bank;
  onQuickAddBari: (name: string) => Bari;
  onQuickAddDoinikName: (name: string) => DoinikKhorojName;
  onToggleMistiriPresentKey: (key: string) => void;
  onClearMistiriPresentKeys: () => void;
  onShowToast: (msg: string) => void;
}

export const EntryForm: React.FC<EntryFormProps> = ({
  state,
  entryType,
  onEntryTypeChange,
  prefillPayment,
  onClearPrefill,
  prefillMistiriId,
  onClearMistiriPrefill,
  onAddEntry,
  onQuickAddCustomer,
  onQuickAddMistiri,
  onQuickAddMohajon,
  onQuickAddBank,
  onQuickAddBari,
  onQuickAddDoinikName,
  onToggleMistiriPresentKey,
  onClearMistiriPresentKeys,
  onShowToast,
}) => {
  // Auto today's date (refreshes automatically on focus/midnight)
  const [todayDate, setTodayDate] = useState<string>(() => getTodayISO());

  useEffect(() => {
    const syncDate = () => {
      const current = getTodayISO();
      setTodayDate((prev) => (prev !== current ? current : prev));
    };
    const timer = window.setInterval(syncDate, 30000);
    window.addEventListener('focus', syncDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncDate);
    };
  }, []);

  const currentMonth = getMonthKey(todayDate);

  // Common error state
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Quick add modal/inline state
  const [addingCategory, setAddingCategory] = useState<
    null | 'customer' | 'mistiri' | 'mohajon' | 'bank' | 'bari' | 'doinik-name'
  >(null);
  const [newNameInput, setNewNameInput] = useState('');
  const [newMistiriBeton, setNewMistiriBeton] = useState('');
  const [newMohajonPerson, setNewMohajonPerson] = useState('');
  const [newMohajonPurberBaki, setNewMohajonPurberBaki] = useState('');
  const [newBankLoan, setNewBankLoan] = useState('');
  const [newBankKistiCount, setNewBankKistiCount] = useState('');
  const [newBankProtiKisti, setNewBankProtiKisti] = useState('');
  const [newBankFreq, setNewBankFreq] = useState<'Mase' | 'Soptahe'>('Mase');

  // 1. New Customer fields
  const [ncCustomerId, setNcCustomerId] = useState('');
  const [ncBiboron, setNcBiboron] = useState('');
  const [ncMotTaka, setNcMotTaka] = useState('');
  const [ncBaina, setNcBaina] = useState('');
  const [ncDeliveryDate, setNcDeliveryDate] = useState(() => getTodayISO());
  const [ncKothaiDelivery, setNcKothaiDelivery] = useState('');

  // 2. Customer Payment fields
  const [cpCustomerId, setCpCustomerId] = useState('');
  const [cpJobId, setCpJobId] = useState('');
  const [cpTaka, setCpTaka] = useState('');

  // 3. Doinik Khoroj fields
  const [dkNameId, setDkNameId] = useState('');
  const [dkBiboron, setDkBiboron] = useState('');
  const [dkTaka, setDkTaka] = useState('');

  // 4. Bari Khoroj fields
  const [bkBariId, setBkBariId] = useState('');
  const [bkBiboron, setBkBiboron] = useState('');
  const [bkTaka, setBkTaka] = useState('');

  // 5. Mistiri Present / Absent fields
  const [maMistiriId, setMaMistiriId] = useState('');
  const [maStatus, setMaStatus] = useState<'Present' | 'Absent'>('Present');
  const [maTargetValue, setMaTargetValue] = useState(''); // 'job:<jobId>' | 'cust:<customerId>' | 'malik:<kajId>'
  const [showPresentPicker, setShowPresentPicker] = useState(false);
  const [presentPickerQuery, setPresentPickerQuery] = useState('');

  // 6. Mistiri Taka fields
  const [mtMistiriId, setMtMistiriId] = useState('');
  const [mtTaka, setMtTaka] = useState('');

  // 7. Bank Kisti fields
  const [bankId, setBankId] = useState('');
  const [bankKistiTaka, setBankKistiTaka] = useState('');

  // 8. Mohajon fields
  const [moMohajonId, setMoMohajonId] = useState('');
  const [moMemoNo, setMoMemoNo] = useState('');
  const [moBakiTaka, setMoBakiTaka] = useState('');
  const [moJomaTaka, setMoJomaTaka] = useState('');
  const [moTargetValue, setMoTargetValue] = useState('dokan'); // 'dokan' | 'job:<jobId>' | 'cust:<customerId>'

  // 9. Ai fields
  const [aiBiboron, setAiBiboron] = useState('');
  const [aiTaka, setAiTaka] = useState('');

  // Computed jobs with baki > 0 for Customer Payment
  const jobsWithBaki = useMemo(() => {
    return state.jobs
      .map((j) => computeJobDetails(j, state, todayDate))
      .filter((d) => d.baki > 0);
  }, [state, todayDate]);

  const customersWithBaki = useMemo(() => {
    const custIds = new Set(jobsWithBaki.map((d) => d.job.customerId));
    return state.customers.filter((c) => custIds.has(c.id));
  }, [state.customers, jobsWithBaki]);

  const selectedCustomerBakiJobs = useMemo(() => {
    if (!cpCustomerId) return [];
    return jobsWithBaki.filter((d) => d.job.customerId === cpCustomerId);
  }, [jobsWithBaki, cpCustomerId]);

  // Apply prefill from Customer Baki "Payment Nin"
  useEffect(() => {
    if (prefillPayment) {
      onEntryTypeChange('Customer Payment');
      setCpCustomerId(prefillPayment.customerId);
      setCpJobId(prefillPayment.jobId);
      setErrorMsg('');
      onClearPrefill?.();
    }
  }, [prefillPayment, onEntryTypeChange, onClearPrefill]);

  // Apply prefill from Mistiri attendance alert ("Hajira Din")
  useEffect(() => {
    if (prefillMistiriId !== undefined && prefillMistiriId !== null) {
      onEntryTypeChange('Mistiri Present / Absent');
      if (prefillMistiriId) {
        setMaMistiriId(prefillMistiriId);
      }
      setErrorMsg('');
      onClearMistiriPrefill?.();
    }
  }, [prefillMistiriId, onEntryTypeChange, onClearMistiriPrefill]);

  // Auto-select first Bari / Bank / Mohajon if only one exists or cleared
  useEffect(() => {
    if (entryType === 'Bari Khoroj' && !bkBariId && state.baris.length > 0) {
      setBkBariId(state.baris[0].id);
    }
  }, [entryType, bkBariId, state.baris]);

  useEffect(() => {
    if (entryType === 'Bank Kisti' && !bankId && state.banks.length > 0) {
      const b = state.banks[0];
      setBankId(b.id);
      setBankKistiTaka(b.protiKisti > 0 ? String(b.protiKisti) : '');
    }
  }, [entryType, bankId, state.banks]);

  useEffect(() => {
    if (entryType === 'Mohajon' && !moMohajonId && state.mohajons.length > 0) {
      setMoMohajonId(state.mohajons[0].id);
    }
  }, [entryType, moMohajonId, state.mohajons]);

  // Auto-fill Bank proti kisti when bank changes
  const handleBankSelect = (id: string) => {
    setBankId(id);
    const b = state.banks.find((x) => x.id === id);
    if (b && b.protiKisti > 0) {
      setBankKistiTaka(String(b.protiKisti));
    } else {
      setBankKistiTaka('');
    }
  };

  // Customer/Job options for Mistiri Attendance and Mohajon
  const customerJobOptions = useMemo(() => {
    const activeJobs = state.jobs
      .map((j) => computeJobDetails(j, state, todayDate))
      .sort((a, b) => (a.baki > 0 ? -1 : 1) - (b.baki > 0 ? -1 : 1) || b.job.date.localeCompare(a.job.date));

    return {
      jobs: activeJobs,
      customers: state.customers,
    };
  }, [state, todayDate]);

  const selectedMistiri = state.mistiris.find((m) => m.id === maMistiriId);
  const doinikNames = state.doinikKhorojNames ?? [];

  const activePresentSet = useMemo(
    () => new Set(state.mistiriPresentActiveKeys ?? []),
    [state.mistiriPresentActiveKeys]
  );

  const activeMalikerKaj = useMemo(
    () => state.malikerKaj.filter((k) => activePresentSet.has(`malik:${k.id}`)),
    [state.malikerKaj, activePresentSet]
  );

  const activeCustomerJobs = useMemo(
    () => customerJobOptions.jobs.filter((d) => activePresentSet.has(`job:${d.job.id}`)),
    [customerJobOptions.jobs, activePresentSet]
  );

  const activeCustomers = useMemo(
    () => customerJobOptions.customers.filter((c) => activePresentSet.has(`cust:${c.id}`)),
    [customerJobOptions.customers, activePresentSet]
  );

  const totalActivePresentCount =
    activeMalikerKaj.length + activeCustomerJobs.length + activeCustomers.length;

  useEffect(() => {
    if (maTargetValue && !activePresentSet.has(maTargetValue)) {
      setMaTargetValue('');
    }
  }, [maTargetValue, activePresentSet]);

  useEffect(() => {
    if (entryType === 'Doinik Khoroj' && !dkNameId && doinikNames.length > 0) {
      setDkNameId(doinikNames[0].id);
    }
  }, [entryType, dkNameId, doinikNames]);

  const resetCurrentTypeFields = () => {
    setErrorMsg('');
    switch (entryType) {
      case 'New Customer':
        setNcCustomerId('');
        setNcBiboron('');
        setNcMotTaka('');
        setNcBaina('');
        setNcDeliveryDate(todayDate);
        setNcKothaiDelivery('');
        break;
      case 'Customer Payment':
        setCpCustomerId('');
        setCpJobId('');
        setCpTaka('');
        break;
      case 'Doinik Khoroj':
        setDkBiboron('');
        setDkTaka('');
        break;
      case 'Bari Khoroj':
        setBkBiboron('');
        setBkTaka('');
        break;
      case 'Mistiri Present / Absent':
        setMaMistiriId('');
        setMaStatus('Present');
        setMaTargetValue('');
        break;
      case 'Mistiri Taka':
        setMtMistiriId('');
        setMtTaka('');
        break;
      case 'Bank Kisti': {
        const b = state.banks.find((x) => x.id === bankId);
        setBankKistiTaka(b && b.protiKisti > 0 ? String(b.protiKisti) : '');
        break;
      }
      case 'Mohajon':
        setMoMemoNo('');
        setMoBakiTaka('');
        setMoJomaTaka('');
        setMoTargetValue('dokan');
        break;
      case 'Ai':
        setAiBiboron('');
        setAiTaka('');
        break;
    }
  };

  const handleOpenQuickAdd = (
    cat: 'customer' | 'mistiri' | 'mohajon' | 'bank' | 'bari' | 'doinik-name'
  ) => {
    setAddingCategory(cat);
    setNewNameInput('');
    setNewMistiriBeton('');
    setNewMohajonPerson('');
    setNewMohajonPurberBaki('');
    setNewBankLoan('');
    setNewBankKistiCount('');
    setNewBankProtiKisti('');
    setNewBankFreq('Mase');
  };

  const handleSaveQuickAdd = () => {
    const trimmed = newNameInput.trim();
    if (!trimmed) return;

    if (addingCategory === 'customer') {
      const created = onQuickAddCustomer(trimmed);
      if (entryType === 'New Customer') setNcCustomerId(created.id);
      if (entryType === 'Mistiri Present / Absent') setMaTargetValue(`cust:${created.id}`);
      if (entryType === 'Mohajon') setMoTargetValue(`cust:${created.id}`);
    } else if (addingCategory === 'mistiri') {
      const beton = Math.max(0, Number(newMistiriBeton) || 0);
      const created = onQuickAddMistiri(trimmed, beton);
      if (entryType === 'Mistiri Present / Absent') setMaMistiriId(created.id);
      if (entryType === 'Mistiri Taka') setMtMistiriId(created.id);
    } else if (addingCategory === 'mohajon') {
      const person = newMohajonPerson.trim() || trimmed;
      const purber = Math.max(0, Number(newMohajonPurberBaki) || 0);
      const created = onQuickAddMohajon(trimmed, person, purber);
      setMoMohajonId(created.id);
    } else if (addingCategory === 'bank') {
      const loan = Math.max(0, Number(newBankLoan) || 0);
      const count = Math.max(0, Number(newBankKistiCount) || 0);
      const proti = Math.max(0, Number(newBankProtiKisti) || 0);
      const created = onQuickAddBank(trimmed, loan, count, proti, newBankFreq);
      setBankId(created.id);
      setBankKistiTaka(proti > 0 ? String(proti) : '');
    } else if (addingCategory === 'bari') {
      const created = onQuickAddBari(trimmed);
      setBkBariId(created.id);
    } else if (addingCategory === 'doinik-name') {
      const created = onQuickAddDoinikName(trimmed);
      setDkNameId(created.id);
    }
    setAddingCategory(null);
  };

  const parseTarget = (val: string): { customerId: string; jobId?: string } | null => {
    if (!val) return null;
    if (val.startsWith('job:')) {
      const jobId = val.slice(4);
      const job = state.jobs.find((j) => j.id === jobId);
      if (!job) return null;
      return { customerId: job.customerId, jobId: job.id };
    }
    if (val.startsWith('cust:')) {
      return { customerId: val.slice(5) };
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const entryId = generateId('ent');
    const base = {
      id: entryId,
      date: todayDate,
      month: currentMonth,
      createdAt: Date.now(),
    };

    switch (entryType) {
      case 'New Customer': {
        if (!ncCustomerId) return setErrorMsg('Customer Name select korun');
        if (!ncBiboron.trim()) return setErrorMsg('Kajer Biboron likhun');
        const motTaka = Number(ncMotTaka);
        if (!motTaka || motTaka <= 0) return setErrorMsg('Kot Takar Kaj thik moto likhun');
        const baina = Math.max(0, Number(ncBaina) || 0);
        if (baina > motTaka) return setErrorMsg('Baina mot takar cheye beshi hote parbe na');
        const jobId = generateId('job');
        const newJob = {
          id: jobId,
          entryId,
          date: todayDate,
          month: currentMonth,
          customerId: ncCustomerId,
          kajerBiboron: ncBiboron.trim(),
          motTaka,
          baina,
          deliveryDate: ncDeliveryDate || todayDate,
          kothaiDelivery: ncKothaiDelivery.trim(),
        };
        onAddEntry(
          {
            ...base,
            type: 'New Customer',
            customerId: ncCustomerId,
            jobId,
            kajerBiboron: ncBiboron.trim(),
            motTaka,
            baina,
            deliveryDate: ncDeliveryDate || todayDate,
            kothaiDelivery: ncKothaiDelivery.trim(),
          },
          newJob
        );
        break;
      }

      case 'Customer Payment': {
        if (!cpCustomerId) return setErrorMsg('Customer Name select korun');
        if (!cpJobId) return setErrorMsg('Kon kaj babod joma korlo select korun');
        const taka = Number(cpTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka Dibe likhun');
        const jobDetail = jobsWithBaki.find((d) => d.job.id === cpJobId);
        if (jobDetail && taka > jobDetail.baki) {
          return setErrorMsg(`Ei kaje baki ache ${formatTaka(jobDetail.baki)}. Tar beshi dewa jabe na`);
        }
        onAddEntry({
          ...base,
          type: 'Customer Payment',
          customerId: cpCustomerId,
          jobId: cpJobId,
          taka,
        });
        break;
      }

      case 'Doinik Khoroj': {
        if (!dkNameId) return setErrorMsg('Khorojer Name select korun (+ Notun Name diye add korun)');
        const taka = Number(dkTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka likhun');
        onAddEntry({
          ...base,
          type: 'Doinik Khoroj',
          khorojNameId: dkNameId,
          biboron: dkBiboron.trim(),
          taka,
        });
        break;
      }

      case 'Bari Khoroj': {
        if (!bkBariId) return setErrorMsg('Bari Name select korun');
        if (!bkBiboron.trim()) return setErrorMsg('Biboron likhun');
        const taka = Number(bkTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka likhun');
        onAddEntry({
          ...base,
          type: 'Bari Khoroj',
          bariId: bkBariId,
          biboron: bkBiboron.trim(),
          taka,
        });
        break;
      }

      case 'Mistiri Present / Absent': {
        if (!maMistiriId) return setErrorMsg('Mistiri Name select korun');
        const m = state.mistiris.find((x) => x.id === maMistiriId);
        if (maStatus === 'Present') {
          if (maTargetValue.startsWith('malik:')) {
            const malikerKajId = maTargetValue.slice(6);
            onAddEntry({
              ...base,
              type: 'Mistiri Present / Absent',
              mistiriId: maMistiriId,
              status: 'Present',
              customerId: '',
              jobId: undefined,
              targetType: 'maliker-kaj',
              malikerKajId,
              betonSnapshot: m?.doinikBeton ?? 0,
            });
          } else {
            const parsed = parseTarget(maTargetValue);
            if (!parsed) return setErrorMsg('Kon Customer ba Maliker Kaj-er Kaj Korche select korun');
            onAddEntry({
              ...base,
              type: 'Mistiri Present / Absent',
              mistiriId: maMistiriId,
              status: 'Present',
              customerId: parsed.customerId,
              jobId: parsed.jobId,
              targetType: 'customer',
              betonSnapshot: m?.doinikBeton ?? 0,
            });
          }
        } else {
          onAddEntry({
            ...base,
            type: 'Mistiri Present / Absent',
            mistiriId: maMistiriId,
            status: 'Absent',
            customerId: '',
            jobId: undefined,
            betonSnapshot: m?.doinikBeton ?? 0,
          });
        }
        break;
      }

      case 'Mistiri Taka': {
        if (!mtMistiriId) return setErrorMsg('Mistiri Name select korun');
        const taka = Number(mtTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka Nilo likhun');
        onAddEntry({
          ...base,
          type: 'Mistiri Taka',
          mistiriId: mtMistiriId,
          taka,
        });
        break;
      }

      case 'Bank Kisti': {
        if (!bankId) return setErrorMsg('Bank Name select korun');
        const taka = Number(bankKistiTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka Kisti Dilam likhun');
        onAddEntry({
          ...base,
          type: 'Bank Kisti',
          bankId,
          taka,
        });
        break;
      }

      case 'Mohajon': {
        if (!moMohajonId) return setErrorMsg('Mohajon select korun');
        const bakiTaka = Math.max(0, Number(moBakiTaka) || 0);
        const jomaTaka = Math.max(0, Number(moJomaTaka) || 0);
        if (bakiTaka <= 0 && jomaTaka <= 0) {
          return setErrorMsg('Kot Taka Baki othoba Kot Taka Joma likhun');
        }
        if (moTargetValue === 'dokan') {
          onAddEntry({
            ...base,
            type: 'Mohajon',
            mohajonId: moMohajonId,
            memoNo: moMemoNo.trim(),
            bakiTaka,
            jomaTaka,
            targetType: 'dokan',
          });
        } else {
          const parsed = parseTarget(moTargetValue);
          if (!parsed) return setErrorMsg('Customer select korun');
          onAddEntry({
            ...base,
            type: 'Mohajon',
            mohajonId: moMohajonId,
            memoNo: moMemoNo.trim(),
            bakiTaka,
            jomaTaka,
            targetType: 'customer',
            customerId: parsed.customerId,
            jobId: parsed.jobId,
          });
        }
        break;
      }

      case 'Ai': {
        if (!aiBiboron.trim()) return setErrorMsg('Ai-er Biboron likhun');
        const taka = Number(aiTaka);
        if (!taka || taka <= 0) return setErrorMsg('Kot Taka likhun');
        onAddEntry({
          ...base,
          type: 'Ai',
          biboron: aiBiboron.trim(),
          taka,
        });
        break;
      }
    }

    const isSameDayMistiriSwitch =
      entryType === 'Mistiri Present / Absent' &&
      Boolean(maMistiriId) &&
      state.entries.some(
        (ev) =>
          ev.type === 'Mistiri Present / Absent' &&
          ev.mistiriId === maMistiriId &&
          ev.date === todayDate
      );

    resetCurrentTypeFields();
    onShowToast(
      isSameDayMistiriSwitch
        ? 'Present 1 bar-i thaklo — kaj/customer auto bodle geche ✅'
        : 'List-e chole geche ✅'
    );
  };

  const inputClass =
    'w-full min-h-[50px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-4 py-3 text-base text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37] transition-colors';
  const labelClass = 'block text-sm font-semibold text-[#CBE0D5] mb-1.5';

  return (
    <section className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/25 p-4 sm:p-6 shadow-lg">
      {/* Auto Date & Month strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-emerald-900/70">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#E5C158]">Notun Entry</h2>
          <p className="text-xs sm:text-sm text-[#9BB5A8]">
            Date: <span className="text-[#F4F7F5] font-semibold">{formatDateShort(todayDate)}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Mas: <span className="text-[#F4F7F5] font-semibold">{formatMonthLabel(currentMonth)}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Step 1: Select Entry Type */}
        <div>
          <label htmlFor="entry-type-select" className={labelClass}>
            Kon List-e Jabe (Type Select Korun)
          </label>
          <select
            id="entry-type-select"
            value={entryType}
            onChange={(e) => {
              onEntryTypeChange(e.target.value as EntryType);
              setErrorMsg('');
              setAddingCategory(null);
            }}
            className="w-full min-h-[54px] rounded-xl bg-[#123829] border-2 border-[#D4AF37]/60 px-4 py-3 text-base sm:text-lg font-bold text-[#E5C158] focus:outline-none focus:border-[#D4AF37] cursor-pointer"
          >
            {ENTRY_TYPES.map((t) => (
              <option key={t} value={t} className="bg-[#0D2C20] text-[#F4F7F5] font-semibold">
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Inline Quick-Add Box */}
        {addingCategory && (
          <div className="rounded-xl bg-[#071D15] border border-[#D4AF37]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#E5C158]">
                {addingCategory === 'customer' && 'Notun Customer Add'}
                {addingCategory === 'mistiri' && 'Notun Mistiri Add'}
                {addingCategory === 'mohajon' && 'Notun Mohajon Add'}
                {addingCategory === 'bank' && 'Notun Bank Add'}
                {addingCategory === 'bari' && 'Notun Bari Name Add'}
                {addingCategory === 'doinik-name' && 'Notun Doinik Khorojer Name Add'}
              </span>
              <button
                type="button"
                onClick={() => setAddingCategory(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9BB5A8] hover:text-white cursor-pointer"
              >
                <XIcon className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={newNameInput}
              onChange={(e) => setNewNameInput(e.target.value)}
              placeholder={
                addingCategory === 'mohajon'
                  ? 'Dokaner Name likhun'
                  : addingCategory === 'bank'
                  ? 'Bank Name likhun'
                  : 'Name likhun'
              }
              className={inputClass}
              autoFocus
            />
            {addingCategory === 'mistiri' && (
              <input
                type="number"
                inputMode="numeric"
                value={newMistiriBeton}
                onChange={(e) => setNewMistiriBeton(e.target.value)}
                placeholder="Doinik Beton (Taka)"
                className={inputClass}
              />
            )}
            {addingCategory === 'mohajon' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newMohajonPerson}
                  onChange={(e) => setNewMohajonPerson(e.target.value)}
                  placeholder="Mohajoner Name"
                  className={inputClass}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={newMohajonPurberBaki}
                  onChange={(e) => setNewMohajonPurberBaki(e.target.value)}
                  placeholder="Purber Baki (Taka)"
                  className={inputClass}
                />
              </div>
            )}
            {addingCategory === 'bank' && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  inputMode="numeric"
                  value={newBankLoan}
                  onChange={(e) => setNewBankLoan(e.target.value)}
                  placeholder="Mot Loan (Taka)"
                  className={inputClass}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={newBankKistiCount}
                  onChange={(e) => setNewBankKistiCount(e.target.value)}
                  placeholder="Kisti Koita"
                  className={inputClass}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={newBankProtiKisti}
                  onChange={(e) => setNewBankProtiKisti(e.target.value)}
                  placeholder="Kot Taka Kisti"
                  className={inputClass}
                />
                <select
                  value={newBankFreq}
                  onChange={(e) => setNewBankFreq(e.target.value as 'Mase' | 'Soptahe')}
                  className={inputClass}
                >
                  <option value="Mase">Mase Kisti</option>
                  <option value="Soptahe">Soptahe Kisti</option>
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={handleSaveQuickAdd}
              className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#061912] font-bold text-sm cursor-pointer"
            >
              Save o Select Korun
            </button>
          </div>
        )}

        {/* TYPE 1: New Customer */}
        {entryType === 'New Customer' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">1) New Customer Name</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('customer')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Name
                </button>
              </div>
              <select
                value={ncCustomerId}
                onChange={(e) => setNcCustomerId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Customer Select Korun --</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>2) Kajer Biboron</label>
              <input
                type="text"
                value={ncBiboron}
                onChange={(e) => setNcBiboron(e.target.value)}
                placeholder="Ki kaj hobe iccha moto likhun..."
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>3) Kot Takar Kaj</label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={ncMotTaka}
                  onChange={(e) => setNcMotTaka(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} font-taka text-lg font-bold`}
                />
              </div>
              <div>
                <label className={labelClass}>4) Baina Kot</label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={ncBaina}
                  onChange={(e) => setNcBaina(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} font-taka text-lg font-bold`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>5) Delivery Date Kobe</label>
                <input
                  type="date"
                  value={ncDeliveryDate}
                  onChange={(e) => setNcDeliveryDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>6) Kothai Delivery Hobe</label>
                <input
                  type="text"
                  value={ncKothaiDelivery}
                  onChange={(e) => setNcKothaiDelivery(e.target.value)}
                  placeholder="Jaigar nam likhun..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {/* TYPE 2: Customer Payment */}
        {entryType === 'Customer Payment' && (
          <div className="space-y-4">
            {customersWithBaki.length === 0 ? (
              <div className="rounded-xl bg-[#071D15] border border-emerald-800/60 p-4 text-sm text-[#9BB5A8]">
                Ekhon kono customer-er kache baki nei. Age New Customer theke kaj add korun.
              </div>
            ) : (
              <>
                <div>
                  <label className={labelClass}>Customer Name (Shudhu Jader Baki Ache)</label>
                  <select
                    value={cpCustomerId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setCpCustomerId(cid);
                      const jobs = jobsWithBaki.filter((d) => d.job.customerId === cid);
                      setCpJobId(jobs.length === 1 ? jobs[0].job.id : '');
                    }}
                    className={inputClass}
                  >
                    <option value="">-- Customer Select Korun --</option>
                    {customersWithBaki.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Kon Kaj Babod Joma Korlo</label>
                  <select
                    value={cpJobId}
                    onChange={(e) => setCpJobId(e.target.value)}
                    disabled={!cpCustomerId}
                    className={`${inputClass} disabled:opacity-50`}
                  >
                    <option value="">-- Kaj Select Korun --</option>
                    {selectedCustomerBakiJobs.map((d) => (
                      <option key={d.job.id} value={d.job.id}>
                        {d.job.kajerBiboron} | Mot: {formatTaka(d.job.motTaka)} | Baki:{' '}
                        {formatTaka(d.baki)} | Delivery: {formatDateShort(d.job.deliveryDate)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Kot Taka Dibe</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={cpTaka}
                    onChange={(e) => setCpTaka(e.target.value)}
                    placeholder="0"
                    className={`${inputClass} font-taka text-xl font-bold`}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {/* TYPE 3: Doinik Khoroj */}
        {entryType === 'Doinik Khoroj' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">
                  1) Khorojer Name Select (Kar Under-e Jabe)
                </label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('doinik-name')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Name
                </button>
              </div>
              <select
                value={dkNameId}
                onChange={(e) => setDkNameId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Khorojer Name Select Korun --</option>
                {doinikNames.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>2) Biboron (Iccha hole likhun)</label>
              <input
                type="text"
                value={dkBiboron}
                onChange={(e) => setDkBiboron(e.target.value)}
                placeholder="Bistarito note (optional)..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>3) Kot Taka</label>
              <input
                type="number"
                inputMode="numeric"
                value={dkTaka}
                onChange={(e) => setDkTaka(e.target.value)}
                placeholder="0"
                className={`${inputClass} font-taka text-xl font-bold`}
              />
            </div>
          </div>
        )}

        {/* TYPE 4: Bari Khoroj */}
        {entryType === 'Bari Khoroj' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">1) Bari Name Select</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('bari')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Name
                </button>
              </div>
              <select
                value={bkBariId}
                onChange={(e) => setBkBariId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Bari Select Korun --</option>
                {state.baris.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>2) Biboron</label>
              <input
                type="text"
                value={bkBiboron}
                onChange={(e) => setBkBiboron(e.target.value)}
                placeholder="Bari khorojer biboron likhun..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>3) Kot Taka</label>
              <input
                type="number"
                inputMode="numeric"
                value={bkTaka}
                onChange={(e) => setBkTaka(e.target.value)}
                placeholder="0"
                className={`${inputClass} font-taka text-xl font-bold`}
              />
            </div>
          </div>
        )}

        {/* TYPE 5: Mistiri Present / Absent */}
        {entryType === 'Mistiri Present / Absent' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">1) Mistiri Name</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('mistiri')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Mistiri
                </button>
              </div>
              <select
                value={maMistiriId}
                onChange={(e) => setMaMistiriId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Mistiri Select Korun --</option>
                {state.mistiris.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (Beton: {formatTaka(m.doinikBeton)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className={labelClass}>2) Present / Absent</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMaStatus('Present')}
                  className={`min-h-[54px] rounded-xl font-bold text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
                    maStatus === 'Present'
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                      : 'bg-[#071D15] border-emerald-900/70 text-[#9BB5A8] hover:border-emerald-700'
                  }`}
                >
                  <Check className="w-5 h-5" />
                  <span>Present ✓</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMaStatus('Absent')}
                  className={`min-h-[54px] rounded-xl font-bold text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
                    maStatus === 'Absent'
                      ? 'bg-rose-600 border-rose-400 text-white shadow-md'
                      : 'bg-[#071D15] border-emerald-900/70 text-[#9BB5A8] hover:border-rose-700/60'
                  }`}
                >
                  <XIcon className="w-5 h-5" />
                  <span>Absent ✗</span>
                </button>
              </div>
            </div>

            {selectedMistiri && (
              <div className="rounded-xl bg-[#071D15] border border-emerald-800/60 px-4 py-3 text-sm">
                {maStatus === 'Present' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-emerald-300 font-semibold">
                      Ajke Pabe: <span className="font-taka font-bold">{formatTaka(selectedMistiri.doinikBeton)}</span>
                    </span>
                    <span className="text-xs text-[#9BB5A8]">Ei beton customer-er khoroj hobe</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-rose-300 font-semibold">
                      Beton theke kata jabe: <span className="font-taka font-bold">{formatTaka(selectedMistiri.doinikBeton)}</span>
                    </span>
                    <span className="text-xs text-[#9BB5A8]">Ajke pabe: ৳0</span>
                  </div>
                )}
              </div>
            )}

            {maStatus === 'Present' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[#CBE0D5]">
                    3) Kon Kaj-er Kaj Korche (Shudhu Selected Kaj)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPresentPicker((v) => !v)}
                    className="min-h-[36px] px-3 rounded-xl bg-[#071D15] border border-[#D4AF37]/50 text-xs font-extrabold text-[#E5C158] hover:bg-[#123829] cursor-pointer"
                  >
                    {showPresentPicker
                      ? 'Bondho Korun'
                      : `Kaj Select Korun (${totalActivePresentCount} ti)`}
                  </button>
                </div>

                {showPresentPicker && (
                  <div className="rounded-xl bg-[#071D15] border border-[#D4AF37]/55 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#E5C158]">
                        Je kaj golo select korben shudhu seguloi list-e asbe
                      </p>
                      <div className="flex items-center gap-2">
                        {totalActivePresentCount > 0 && (
                          <button
                            type="button"
                            onClick={onClearMistiriPresentKeys}
                            className="min-h-[32px] px-2.5 rounded-lg bg-rose-950/70 border border-rose-500/40 text-[11px] font-bold text-rose-200 cursor-pointer"
                          >
                            Sob Bad Din
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowPresentPicker(false)}
                          className="min-h-[32px] px-3 rounded-lg bg-[#D4AF37] text-[#061912] text-[11px] font-extrabold cursor-pointer"
                        >
                          Done
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={presentPickerQuery}
                      onChange={(e) => setPresentPickerQuery(e.target.value)}
                      placeholder="Kaj ba name khujun..."
                      className="w-full min-h-[42px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 px-3 text-sm text-[#F4F7F5] placeholder-[#6D8B7D] focus:outline-none focus:border-[#D4AF37]"
                    />

                    <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                      {(() => {
                        const q = presentPickerQuery.trim().toLowerCase();
                        const malikMatches = state.malikerKaj
                          .filter((k) =>
                            !q
                              ? true
                              : `${k.name} ${k.biboron} ${k.jaiga}`.toLowerCase().includes(q)
                          )
                          .sort((a, b) => b.date.localeCompare(a.date));
                        const jobMatches = customerJobOptions.jobs.filter((d) =>
                          !q
                            ? true
                            : `${d.customerName} ${d.job.kajerBiboron}`.toLowerCase().includes(q)
                        );
                        const custMatches = customerJobOptions.customers.filter((c) =>
                          !q ? true : c.name.toLowerCase().includes(q)
                        );

                        if (
                          malikMatches.length === 0 &&
                          jobMatches.length === 0 &&
                          custMatches.length === 0
                        ) {
                          return (
                            <p className="text-xs text-[#9BB5A8] text-center py-3">
                              Kono kaj pawa jayni.
                            </p>
                          );
                        }

                        return (
                          <>
                            {malikMatches.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[11px] font-bold text-[#E5C158] uppercase tracking-wide">
                                  Maliker Kaj ({malikMatches.length})
                                </p>
                                <div className="space-y-1.5">
                                  {malikMatches.map((k) => {
                                    const key = `malik:${k.id}`;
                                    const active = activePresentSet.has(key);
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => onToggleMistiriPresentKey(key)}
                                        className={`w-full min-h-[44px] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-bold border transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-emerald-700/75 border-emerald-400 text-white'
                                            : 'bg-[#0D2C20] border-emerald-900/70 text-[#CBE0D5]'
                                        }`}
                                      >
                                        <span className="min-w-0 flex-1 truncate">
                                          {k.name}
                                          {k.jaiga ? ` (${k.jaiga})` : ''}
                                        </span>
                                        <span className="shrink-0 font-extrabold">
                                          {active ? '✓ Show' : '+ Select'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {jobMatches.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[11px] font-bold text-emerald-300 uppercase tracking-wide">
                                  Customer-er Kaj ({jobMatches.length})
                                </p>
                                <div className="space-y-1.5">
                                  {jobMatches.map((d) => {
                                    const key = `job:${d.job.id}`;
                                    const active = activePresentSet.has(key);
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => onToggleMistiriPresentKey(key)}
                                        className={`w-full min-h-[44px] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-bold border transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-emerald-700/75 border-emerald-400 text-white'
                                            : 'bg-[#0D2C20] border-emerald-900/70 text-[#CBE0D5]'
                                        }`}
                                      >
                                        <span className="min-w-0 flex-1 truncate">
                                          {d.customerName} — {d.job.kajerBiboron}
                                        </span>
                                        <span className="shrink-0 font-extrabold">
                                          {active ? '✓ Show' : '+ Select'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {custMatches.length > 0 && (
                              <div className="space-y-1.5">
                                <p className="text-[11px] font-bold text-[#9BB5A8] uppercase tracking-wide">
                                  Customer Name ({custMatches.length})
                                </p>
                                <div className="space-y-1.5">
                                  {custMatches.map((c) => {
                                    const key = `cust:${c.id}`;
                                    const active = activePresentSet.has(key);
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => onToggleMistiriPresentKey(key)}
                                        className={`w-full min-h-[42px] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-bold border transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-emerald-700/75 border-emerald-400 text-white'
                                            : 'bg-[#0D2C20] border-emerald-900/70 text-[#CBE0D5]'
                                        }`}
                                      >
                                        <span className="min-w-0 flex-1 truncate">{c.name}</span>
                                        <span className="shrink-0 font-extrabold">
                                          {active ? '✓ Show' : '+ Select'}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {totalActivePresentCount === 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowPresentPicker(true)}
                    className="w-full min-h-[52px] rounded-xl bg-[#071D15] border border-dashed border-[#D4AF37]/60 px-4 py-3 text-sm font-bold text-[#E5C158] text-left hover:bg-[#123829] cursor-pointer"
                  >
                    Ekhon kono kaj select kora nei — tap kore je kaj golo Mistiri Present-e dekhate chan select korun
                  </button>
                ) : (
                  <select
                    value={maTargetValue}
                    onChange={(e) => setMaTargetValue(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">-- Selected Kaj theke Select Korun --</option>
                    {activeMalikerKaj.length > 0 && (
                      <optgroup label="Maliker Kaj">
                        {activeMalikerKaj.map((k) => (
                          <option key={k.id} value={`malik:${k.id}`}>
                            Maliker Kaj: {k.name}
                            {k.jaiga ? ` (${k.jaiga})` : ''}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {activeCustomerJobs.length > 0 && (
                      <optgroup label="Customer-er Kaj">
                        {activeCustomerJobs.map((d) => (
                          <option key={d.job.id} value={`job:${d.job.id}`}>
                            {d.customerName} — {d.job.kajerBiboron}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {activeCustomers.length > 0 && (
                      <optgroup label="Customer Name">
                        {activeCustomers.map((c) => (
                          <option key={c.id} value={`cust:${c.id}`}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                )}
              </div>
            )}
          </div>
        )}

        {/* TYPE 6: Mistiri Taka */}
        {entryType === 'Mistiri Taka' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">Mistiri Name</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('mistiri')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Mistiri
                </button>
              </div>
              <select
                value={mtMistiriId}
                onChange={(e) => setMtMistiriId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Mistiri Select Korun --</option>
                {state.mistiris.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Kot Taka Nilo</label>
              <input
                type="number"
                inputMode="numeric"
                value={mtTaka}
                onChange={(e) => setMtTaka(e.target.value)}
                placeholder="0"
                className={`${inputClass} font-taka text-xl font-bold`}
              />
            </div>
          </div>
        )}

        {/* TYPE 7: Bank Kisti */}
        {entryType === 'Bank Kisti' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">Bank Name Select</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('bank')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Name
                </button>
              </div>
              <select
                value={bankId}
                onChange={(e) => handleBankSelect(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Bank Select Korun --</option>
                {state.banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} {b.protiKisti > 0 ? `(Kisti: ${formatTaka(b.protiKisti)})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Kot Taka Kisti Dilam</label>
              <input
                type="number"
                inputMode="numeric"
                value={bankKistiTaka}
                onChange={(e) => setBankKistiTaka(e.target.value)}
                placeholder="0"
                className={`${inputClass} font-taka text-xl font-bold`}
              />
            </div>
          </div>
        )}

        {/* TYPE 8: Mohajon */}
        {entryType === 'Mohajon' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-[#CBE0D5]">Mohajon Select</label>
                <button
                  type="button"
                  onClick={() => handleOpenQuickAdd('mohajon')}
                  className="text-xs font-bold text-[#E5C158] hover:underline flex items-center gap-1 min-h-[32px] px-2 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Notun Name
                </button>
              </div>
              <select
                value={moMohajonId}
                onChange={(e) => setMoMohajonId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Mohajon Select Korun --</option>
                {state.mohajons.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.dokanName === m.mohajonerName ? m.dokanName : `${m.dokanName} - ${m.mohajonerName}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>1) Memo No</label>
              <input
                type="text"
                value={moMemoNo}
                onChange={(e) => setMoMemoNo(e.target.value)}
                placeholder="Memo number likhun..."
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>2) Kot Taka Baki</label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={moBakiTaka}
                  onChange={(e) => setMoBakiTaka(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} font-taka text-lg font-bold`}
                />
              </div>
              <div>
                <label className={labelClass}>3) Kot Taka Joma</label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={moJomaTaka}
                  onChange={(e) => setMoJomaTaka(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} font-taka text-lg font-bold`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>4) Kon Customer-er Jonno Mal Kina Holo</label>
              <select
                value={moTargetValue}
                onChange={(e) => setMoTargetValue(e.target.value)}
                className={inputClass}
              >
                <option value="dokan">Dokaner Jonno</option>
                {customerJobOptions.jobs.length > 0 && (
                  <optgroup label="Customer-er Kaj">
                    {customerJobOptions.jobs.map((d) => (
                      <option key={d.job.id} value={`job:${d.job.id}`}>
                        {d.customerName} — {d.job.kajerBiboron}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Customer Name">
                  {customerJobOptions.customers.map((c) => (
                    <option key={c.id} value={`cust:${c.id}`}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>
        )}

        {/* TYPE 9: Ai */}
        {entryType === 'Ai' && (
          <div className="space-y-4">
            <div>
              <label className={labelClass}>1) Biboron</label>
              <input
                type="text"
                value={aiBiboron}
                onChange={(e) => setAiBiboron(e.target.value)}
                placeholder="Ki babod ai holo likhun..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>2) Kot Taka</label>
              <input
                type="number"
                inputMode="numeric"
                value={aiTaka}
                onChange={(e) => setAiTaka(e.target.value)}
                placeholder="0"
                className={`${inputClass} font-taka text-xl font-bold`}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-950/80 border border-rose-500/40 px-4 py-3 text-sm font-semibold text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[58px] rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#E5C158] to-[#D4AF37] text-[#061912] text-lg font-extrabold tracking-wide shadow-lg hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>➕ LIST-E PATHAN</span>
        </button>
      </form>
    </section>
  );
};
