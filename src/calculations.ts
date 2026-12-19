import {
  Bank,
  BankKistiEntry,
  Customer,
  CustomerJob,
  CustomerPaymentEntry,
  DoinikKhorojEntry,
  Entry,
  HisabState,
  MalikerKaj,
  Mistiri,
  MistiriAttendanceEntry,
  MistiriTakaEntry,
  Mohajon,
  MohajonEntry,
  MonthlyShopExpenseItem,
  MonthlyShopExpensePayment,
} from './types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function getCurrentMonthKey(): string {
  return getMonthKey(getTodayISO());
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const monthIdx = Number(m) - 1;
  if (monthIdx >= 0 && monthIdx < 12) {
    return `${MONTH_NAMES[monthIdx]} ${y}`;
  }
  return monthKey;
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const monthIdx = Number(m) - 1;
  const mon = monthIdx >= 0 && monthIdx < 12 ? MONTH_NAMES[monthIdx].slice(0, 3) : m;
  return `${Number(d)} ${mon} ${y}`;
}

export function formatTaka(amount: number, showPlus = false): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN').format(abs);
  if (rounded < 0) return `-৳${formatted}`;
  if (rounded > 0 && showPlus) return `+৳${formatted}`;
  return `৳${formatted}`;
}

export function getAllAvailableMonths(state: HisabState): string[] {
  const set = new Set<string>();
  const current = getCurrentMonthKey();
  set.add(current);
  for (const e of state.entries) {
    if (e.month) set.add(e.month);
  }
  for (const j of state.jobs) {
    if (j.month) set.add(j.month);
  }
  for (const k of state.malikerKaj) {
    if (k.month) set.add(k.month);
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export interface JobComputed {
  job: CustomerJob;
  customerName: string;
  paymentSum: number;
  motJoma: number;
  baki: number;
  malKhoroj: number;
  mistiriKhoroj: number;
  labLoss: number;
  deliveryStatus: 'ok' | 'today' | 'overdue' | 'settled';
}

export function computeJobDetails(
  job: CustomerJob,
  state: HisabState,
  todayISO = getTodayISO()
): JobComputed {
  const customer = state.customers.find((c) => c.id === job.customerId);
  const customerName = customer?.name ?? 'Unknown Customer';

  const payments = state.entries.filter(
    (e): e is CustomerPaymentEntry => e.type === 'Customer Payment' && e.jobId === job.id
  );
  const paymentSum = payments.reduce((sum, p) => sum + p.taka, 0);
  const motJoma = job.baina + paymentSum;
  const baki = Math.max(0, job.motTaka - motJoma);

  const malKhoroj = state.entries
    .filter(
      (e): e is MohajonEntry =>
        e.type === 'Mohajon' && e.targetType === 'customer' && e.jobId === job.id
    )
    .reduce((sum, e) => sum + e.bakiTaka, 0);

  const mistiriMap = new Map(state.mistiris.map((m) => [m.id, m]));
  const latestAttendance = getDeduplicatedAttendanceEntries(state.entries);
  const mistiriKhoroj = latestAttendance
    .filter((e) => e.status === 'Present' && e.jobId === job.id)
    .reduce((sum, e) => {
      const m = mistiriMap.get(e.mistiriId);
      return sum + (m ? m.doinikBeton : e.betonSnapshot);
    }, 0);

  const labLoss = job.motTaka - malKhoroj - mistiriKhoroj;

  let deliveryStatus: JobComputed['deliveryStatus'] = 'ok';
  if (baki <= 0) {
    deliveryStatus = 'settled';
  } else if (job.deliveryDate) {
    if (job.deliveryDate === todayISO) deliveryStatus = 'today';
    else if (job.deliveryDate < todayISO) deliveryStatus = 'overdue';
  }

  return {
    job,
    customerName,
    paymentSum,
    motJoma,
    baki,
    malKhoroj,
    mistiriKhoroj,
    labLoss,
    deliveryStatus,
  };
}

export interface CustomerComputed {
  customer: Customer;
  jobCount: number;
  motKajTaka: number;
  motJoma: number;
  motBaki: number;
  malKhoroj: number;
  mistiriKhoroj: number;
  labLoss: number;
}

export function computeCustomerSummaries(state: HisabState): CustomerComputed[] {
  const mistiriMap = new Map(state.mistiris.map((m) => [m.id, m]));

  return state.customers.map((customer) => {
    const custJobs = state.jobs.filter((j) => j.customerId === customer.id);
    const jobDetails = custJobs.map((j) => computeJobDetails(j, state));

    const motKajTaka = jobDetails.reduce((s, d) => s + d.job.motTaka, 0);
    const motJoma = jobDetails.reduce((s, d) => s + d.motJoma, 0);
    const motBaki = jobDetails.reduce((s, d) => s + d.baki, 0);

    // Include ALL Mohajon mal linked to this customer (both job-specific & general)
    const malKhoroj = state.entries
      .filter(
        (e): e is MohajonEntry =>
          e.type === 'Mohajon' && e.targetType === 'customer' && e.customerId === customer.id
      )
      .reduce((s, e) => s + e.bakiTaka, 0);

    // Include ALL Mistiri present days linked to this customer (deduplicated per mistiri+date)
    const latestAttendance = getDeduplicatedAttendanceEntries(state.entries);
    const mistiriKhoroj = latestAttendance
      .filter((e) => e.status === 'Present' && e.customerId === customer.id)
      .reduce((s, e) => {
        const m = mistiriMap.get(e.mistiriId);
        return s + (m ? m.doinikBeton : e.betonSnapshot);
      }, 0);

    const labLoss = motKajTaka - malKhoroj - mistiriKhoroj;

    return {
      customer,
      jobCount: custJobs.length,
      motKajTaka,
      motJoma,
      motBaki,
      malKhoroj,
      mistiriKhoroj,
      labLoss,
    };
  });
}

export function getDeduplicatedAttendanceEntries(entries: Entry[]): MistiriAttendanceEntry[] {
  const map = new Map<string, MistiriAttendanceEntry>();
  for (const e of entries) {
    if (e.type !== 'Mistiri Present / Absent') continue;
    const key = `${e.mistiriId}__${e.date}`;
    const prev = map.get(key);
    if (!prev || e.createdAt >= prev.createdAt) {
      map.set(key, e);
    }
  }
  return Array.from(map.values());
}

export function isFridayISO(dateISO: string): boolean {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return false;
  return new Date(y, m - 1, d).getDay() === 5;
}

export interface MistiriFridayAutoRecord {
  date: string; // YYYY-MM-DD (Friday)
  month: string; // YYYY-MM
  status: 'Present' | 'Absent';
  thuStatus?: 'Present' | 'Absent';
  satStatus?: 'Present' | 'Absent';
  reason: string;
}

export interface MistiriMonthStats {
  mistiri: Mistiri;
  presentDin: number;
  absentDin: number;
  autoFridayPresentDin: number;
  autoFridayAbsentDin: number;
  totalPayableDin: number;
  presentBabodPabe: number;
  absentBabodKata: number;
  takaNilo: number;
  ekhonPabe: number;
  attendanceByDate: Record<string, MistiriAttendanceEntry[]>;
  autoFridayByDate: Record<string, MistiriFridayAutoRecord>;
}

export function computeMistiriStats(
  mistiri: Mistiri,
  state: HisabState,
  monthKey: string | 'ALL'
): MistiriMonthStats {
  // Deduplicate ALL attendance for this mistiri so same-day entries count ONLY ONCE (latest customer/kaj wins)
  const allMistiriLatestMap = new Map<string, MistiriAttendanceEntry>();
  for (const e of state.entries) {
    if (e.type !== 'Mistiri Present / Absent' || e.mistiriId !== mistiri.id) continue;
    const prev = allMistiriLatestMap.get(e.date);
    if (!prev || e.createdAt >= prev.createdAt) {
      allMistiriLatestMap.set(e.date, e);
    }
  }

  // Compute Friday (Shukrobar) auto paid/deduction records across ALL dates (handles cross-month Thu/Fri/Sat)
  const candidateFridays = new Set<string>();
  if (monthKey !== 'ALL') {
    const [yStr, mStr] = monthKey.split('-');
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    if (year > 0 && monthIdx >= 0 && monthIdx < 12) {
      const totalDays = new Date(year, monthIdx + 1, 0).getDate();
      for (let d = 1; d <= totalDays; d++) {
        if (new Date(year, monthIdx, d).getDay() === 5) {
          candidateFridays.add(`${monthKey}-${String(d).padStart(2, '0')}`);
        }
      }
    }
  } else {
    // Check every Friday adjacent to any Thursday or Saturday with an attendance entry
    for (const dateISO of allMistiriLatestMap.keys()) {
      const [y, m, d] = dateISO.split('-').map(Number);
      if (!y || !m || !d) continue;
      const dow = new Date(y, m - 1, d).getDay();
      if (dow === 4) {
        candidateFridays.add(shiftDateISO(dateISO, 1));
      } else if (dow === 6) {
        candidateFridays.add(shiftDateISO(dateISO, -1));
      }
    }
  }

  const autoFridayByDate: Record<string, MistiriFridayAutoRecord> = {};
  let autoFridayPresentDin = 0;
  let autoFridayAbsentDin = 0;

  for (const friISO of candidateFridays) {
    // Manual entry on Friday takes precedence so we never double-count or override manual override
    if (allMistiriLatestMap.has(friISO)) continue;
    const thuISO = shiftDateISO(friISO, -1);
    const satISO = shiftDateISO(friISO, 1);
    const thuStatus = allMistiriLatestMap.get(thuISO)?.status;
    const satStatus = allMistiriLatestMap.get(satISO)?.status;

    if (thuStatus === 'Present' && satStatus === 'Present') {
      autoFridayByDate[friISO] = {
        date: friISO,
        month: getMonthKey(friISO),
        status: 'Present',
        thuStatus,
        satStatus,
        reason: 'Birospotibar o Shonibar Present',
      };
      autoFridayPresentDin += 1;
    } else if (thuStatus === 'Absent' || satStatus === 'Absent') {
      const reason =
        thuStatus === 'Absent' && satStatus === 'Absent'
          ? 'Birospotibar o Shonibar Absent'
          : thuStatus === 'Absent'
          ? 'Birospotibar Absent'
          : 'Shonibar Absent';
      autoFridayByDate[friISO] = {
        date: friISO,
        month: getMonthKey(friISO),
        status: 'Absent',
        thuStatus,
        satStatus,
        reason,
      };
      autoFridayAbsentDin += 1;
    }
  }

  const attendanceEntries = Array.from(allMistiriLatestMap.values()).filter(
    (e) => monthKey === 'ALL' || e.month === monthKey
  );

  const presentDin = attendanceEntries.filter((e) => e.status === 'Present').length;
  const absentDin = attendanceEntries.filter((e) => e.status === 'Absent').length;
  const totalPayableDin = presentDin + autoFridayPresentDin;
  const presentBabodPabe = totalPayableDin * mistiri.doinikBeton;
  const absentBabodKata = (absentDin + autoFridayAbsentDin) * mistiri.doinikBeton;

  const takaNilo = state.entries
    .filter(
      (e): e is MistiriTakaEntry =>
        e.type === 'Mistiri Taka' &&
        e.mistiriId === mistiri.id &&
        (monthKey === 'ALL' || e.month === monthKey)
    )
    .reduce((s, e) => s + e.taka, 0);

  const ekhonPabe = presentBabodPabe - takaNilo;

  const attendanceByDate: Record<string, MistiriAttendanceEntry[]> = {};
  for (const e of attendanceEntries) {
    attendanceByDate[e.date] = [e];
  }

  return {
    mistiri,
    presentDin,
    absentDin,
    autoFridayPresentDin,
    autoFridayAbsentDin,
    totalPayableDin,
    presentBabodPabe,
    absentBabodKata,
    takaNilo,
    ekhonPabe,
    attendanceByDate,
    autoFridayByDate,
  };
}

export interface BankStats {
  bank: Bank;
  kistiDilamKoita: number;
  motDilam: number;
  totalPayable: number;
  bakiKistiKoita: number;
  bakiTakaPabe: number;
  progressPct: number;
  entriesAll: BankKistiEntry[];
  entriesByMonth: Record<string, BankKistiEntry[]>;
}

export function computeBankStats(bank: Bank, state: HisabState): BankStats {
  const entriesAll = state.entries
    .filter((e): e is BankKistiEntry => e.type === 'Bank Kisti' && e.bankId === bank.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const kistiDilamKoita = entriesAll.length;
  const motDilam = entriesAll.reduce((s, e) => s + e.taka, 0);
  const totalPayable = bank.motLoan > 0 ? bank.motLoan : bank.kistiKoita * bank.protiKisti;
  const bakiKistiKoita = Math.max(0, bank.kistiKoita - kistiDilamKoita);
  const bakiTakaPabe = Math.max(0, totalPayable - motDilam);
  const progressPct = totalPayable > 0 ? Math.min(100, Math.round((motDilam / totalPayable) * 100)) : 0;

  const entriesByMonth: Record<string, BankKistiEntry[]> = {};
  for (const e of entriesAll) {
    if (!entriesByMonth[e.month]) entriesByMonth[e.month] = [];
    entriesByMonth[e.month].push(e);
  }

  return {
    bank,
    kistiDilamKoita,
    motDilam,
    totalPayable,
    bakiKistiKoita,
    bakiTakaPabe,
    progressPct,
    entriesAll,
    entriesByMonth,
  };
}

export interface MohajonStats {
  mohajon: Mohajon;
  motMalBaki: number;
  motJoma: number;
  ekhonPabe: number;
  monthMalBaki: number;
  monthJoma: number;
  memosAll: MohajonEntry[];
  memosMonth: MohajonEntry[];
}

export function computeMohajonStats(
  mohajon: Mohajon,
  state: HisabState,
  monthKey: string
): MohajonStats {
  const memosAll = state.entries
    .filter((e): e is MohajonEntry => e.type === 'Mohajon' && e.mohajonId === mohajon.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const memosMonth = memosAll.filter((e) => e.month === monthKey);

  const motMalBaki = memosAll.reduce((s, e) => s + e.bakiTaka, 0);
  const motJoma = memosAll.reduce((s, e) => s + e.jomaTaka, 0);
  const ekhonPabe = mohajon.purberBaki + motMalBaki - motJoma;

  const monthMalBaki = memosMonth.reduce((s, e) => s + e.bakiTaka, 0);
  const monthJoma = memosMonth.reduce((s, e) => s + e.jomaTaka, 0);

  return {
    mohajon,
    motMalBaki,
    motJoma,
    ekhonPabe,
    monthMalBaki,
    monthJoma,
    memosAll,
    memosMonth,
  };
}

export interface MotHisabSummary {
  motAi: number;
  customerThekePeyechi: number;
  doinikKhoroj: number;
  bariKhoroj: number;
  doinikBariKhoroj: number;
  mistiriTaka: number;
  mohajonJoma: number;
  bankKisti: number;
  sobKhoroj: number;
  kesh: number;
  customerPawna: number;
  mohajonDena: number;
  mistiriPabe: number;
  bankKistiDena: number;
  motDena: number;
  malikerKajTotal: number;
  labLoss: number;
  dokanLabLoss: number;
}

export function computeMotHisab(state: HisabState, monthKey: string | 'ALL'): MotHisabSummary {
  const scopedEntries =
    monthKey === 'ALL' ? state.entries : state.entries.filter((e) => e.month === monthKey);

  let motAi = 0;
  let customerThekePeyechi = 0;
  let doinikKhoroj = 0;
  let bariKhoroj = 0;
  let mistiriTaka = 0;
  let mohajonJoma = 0;
  let bankKisti = 0;

  for (const e of scopedEntries) {
    switch (e.type) {
      case 'Ai':
        motAi += e.taka;
        break;
      case 'New Customer':
        customerThekePeyechi += e.baina;
        break;
      case 'Customer Payment':
        customerThekePeyechi += e.taka;
        break;
      case 'Doinik Khoroj':
        doinikKhoroj += e.taka;
        break;
      case 'Bari Khoroj':
        bariKhoroj += e.taka;
        break;
      case 'Mistiri Taka':
        mistiriTaka += e.taka;
        break;
      case 'Mohajon':
        mohajonJoma += e.jomaTaka;
        break;
      case 'Bank Kisti':
        bankKisti += e.taka;
        break;
    }
  }

  const doinikBariKhoroj = doinikKhoroj + bariKhoroj;
  const sobKhoroj = doinikBariKhoroj + mistiriTaka + mohajonJoma + bankKisti;
  const kesh = motAi + customerThekePeyechi - sobKhoroj;

  const customerPawna = state.jobs
    .map((j) => computeJobDetails(j, state).baki)
    .reduce((s, b) => s + b, 0);

  const mohajonDena = state.mohajons
    .map((m) => computeMohajonStats(m, state, monthKey === 'ALL' ? getCurrentMonthKey() : monthKey).ekhonPabe)
    .reduce((s, v) => s + v, 0);

  const mistiriPabe = state.mistiris
    .map((m) => computeMistiriStats(m, state, monthKey).ekhonPabe)
    .reduce((s, v) => s + v, 0);

  const bankKistiDena = state.banks
    .map((b) => computeBankStats(b, state).bakiTakaPabe)
    .reduce((s, v) => s + v, 0);

  const motDena = bankKistiDena + mohajonDena + mistiriPabe;

  const scopedKaj =
    monthKey === 'ALL' ? state.malikerKaj : state.malikerKaj.filter((k) => k.month === monthKey);
  const malikerKajTotal = scopedKaj.reduce((s, k) => s + (k.taka ?? 0), 0);

  // Maliker kajer bill recovers loss without altering physical cash-in-hand (kesh)
  const labLoss = kesh + customerPawna + malikerKajTotal - mohajonDena - mistiriPabe;
  // Shop Lab/Loss excluding non-recoverable Doinik Khoroj and Bari Khoroj (with Maliker Kaj recovery)
  const dokanLabLoss = labLoss + doinikBariKhoroj;

  return {
    motAi,
    customerThekePeyechi,
    doinikKhoroj,
    bariKhoroj,
    doinikBariKhoroj,
    mistiriTaka,
    mohajonJoma,
    bankKisti,
    sobKhoroj,
    kesh,
    customerPawna,
    mohajonDena,
    mistiriPabe,
    bankKistiDena,
    motDena,
    malikerKajTotal,
    labLoss,
    dokanLabLoss,
  };
}

export interface DokanRinSummary {
  bankKistiPabe: number;
  mohajonPabe: number;
  mistiriPabe: number;
  motDena: number;
  customerPawna: number;
  malikerKajPawna: number;
  hateKesh: number;
  amiMotPabo: number;
  motSompod: number;
  dokanNet: number; // negative = Dokan rine ache; positive/zero = rin nei / surplus
  rinTaka: number; // positive number when in debt, 0 otherwise
}

export function computeDokanRinHisab(state: HisabState): DokanRinSummary {
  const all = computeMotHisab(state, 'ALL');
  const bankKistiPabe = all.bankKistiDena;
  const mohajonPabe = all.mohajonDena;
  const mistiriPabe = all.mistiriPabe;
  const motDena = bankKistiPabe + mohajonPabe + mistiriPabe;

  const customerPawna = all.customerPawna;
  const malikerKajPawna = all.malikerKajTotal;
  const hateKesh = all.kesh;
  const amiMotPabo = customerPawna + malikerKajPawna;
  const motSompod = hateKesh + amiMotPabo;
  const dokanNet = motSompod - motDena;
  const rinTaka = dokanNet < 0 ? Math.abs(dokanNet) : 0;

  return {
    bankKistiPabe,
    mohajonPabe,
    mistiriPabe,
    motDena,
    customerPawna,
    malikerKajPawna,
    hateKesh,
    amiMotPabo,
    motSompod,
    dokanNet,
    rinTaka,
  };
}

export interface MonthOverview {
  month: string;
  label: string;
  motAiPayment: number;
  motKhoroj: number;
  doinikBariKhoroj: number;
  customerPawna: number;
  malikerKajTotal: number;
  labLoss: number;
  dokanLabLoss: number;
  entryCount: number;
}

export function computeMonthlyOverviews(state: HisabState): MonthOverview[] {
  const months = getAllAvailableMonths(state);
  return months.map((month) => {
    const summary = computeMotHisab(state, month);
    const entryCount = state.entries.filter((e) => e.month === month).length;
    const motAiPayment = summary.motAi + summary.customerThekePeyechi;
    const motKhoroj = summary.sobKhoroj;
    const customerPawna = state.jobs
      .filter((j) => j.month === month)
      .map((j) => computeJobDetails(j, state).baki)
      .reduce((s, b) => s + b, 0);
    const malikerKajTotal = summary.malikerKajTotal;
    // Both customer unpaid baki and Maliker Kaj bill recover loss
    const labLoss = motAiPayment - motKhoroj + customerPawna + malikerKajTotal;
    const doinikBariKhoroj = summary.doinikBariKhoroj;
    const dokanLabLoss = labLoss + doinikBariKhoroj;
    return {
      month,
      label: formatMonthLabel(month),
      motAiPayment,
      motKhoroj,
      doinikBariKhoroj,
      customerPawna,
      malikerKajTotal,
      labLoss,
      dokanLabLoss,
      entryCount,
    };
  });
}

export function describeEntry(e: Entry, state: HisabState): {
  title: string;
  subtitle: string;
  amountText: string;
  isPositive?: boolean;
} {
  const custName = (id?: string) => state.customers.find((c) => c.id === id)?.name ?? 'Customer';
  const mistiriName = (id: string) => state.mistiris.find((m) => m.id === id)?.name ?? 'Mistiri';
  const bariName = (id: string) => state.baris.find((b) => b.id === id)?.name ?? 'Bari';
  const bankName = (id: string) => state.banks.find((b) => b.id === id)?.name ?? 'Bank';
  const mohajonLabel = (id: string) => {
    const m = state.mohajons.find((x) => x.id === id);
    if (!m) return 'Mohajon';
    return m.dokanName === m.mohajonerName ? m.dokanName : `${m.dokanName} - ${m.mohajonerName}`;
  };

  switch (e.type) {
    case 'New Customer':
      return {
        title: custName(e.customerId),
        subtitle: `${e.kajerBiboron} · Mot: ${formatTaka(e.motTaka)} · Delivery: ${formatDateShort(e.deliveryDate)}`,
        amountText: e.baina > 0 ? `Baina ${formatTaka(e.baina)}` : formatTaka(e.motTaka),
        isPositive: true,
      };
    case 'Customer Payment': {
      const job = state.jobs.find((j) => j.id === e.jobId);
      return {
        title: custName(e.customerId),
        subtitle: job ? `Kaj: ${job.kajerBiboron}` : 'Customer Payment',
        amountText: formatTaka(e.taka, true),
        isPositive: true,
      };
    }
    case 'Doinik Khoroj': {
      const cat = e.khorojNameId
        ? (state.doinikKhorojNames ?? []).find((x) => x.id === e.khorojNameId)
        : undefined;
      return {
        title: cat ? cat.name : e.biboron || 'Doinik Khoroj',
        subtitle: cat ? e.biboron || 'Doinik Khoroj' : 'Doinik Khoroj',
        amountText: `-${formatTaka(e.taka)}`,
        isPositive: false,
      };
    }
    case 'Bari Khoroj':
      return {
        title: bariName(e.bariId),
        subtitle: e.biboron || 'Bari Khoroj',
        amountText: `-${formatTaka(e.taka)}`,
        isPositive: false,
      };
    case 'Mistiri Present / Absent': {
      const m = state.mistiris.find((x) => x.id === e.mistiriId);
      const beton = m ? m.doinikBeton : e.betonSnapshot;
      const job = e.jobId ? state.jobs.find((j) => j.id === e.jobId) : undefined;
      const malikKaj = e.malikerKajId
        ? state.malikerKaj.find((k) => k.id === e.malikerKajId)
        : undefined;
      const subtitle =
        e.status === 'Present'
          ? malikKaj
            ? `Maliker Kaj: ${malikKaj.name}${malikKaj.jaiga ? ` (${malikKaj.jaiga})` : ''}`
            : e.malikerKajId
            ? 'Maliker Kaj'
            : e.customerId
            ? `${custName(e.customerId)}${job ? ` — ${job.kajerBiboron}` : ''}`
            : 'Present'
          : 'Absent';
      return {
        title: `${mistiriName(e.mistiriId)} (${e.status})`,
        subtitle,
        amountText: e.status === 'Present' ? formatTaka(beton) : '৳0',
        isPositive: e.status === 'Present',
      };
    }
    case 'Mistiri Taka':
      return {
        title: mistiriName(e.mistiriId),
        subtitle: 'Mistiri Taka Nilo',
        amountText: `-${formatTaka(e.taka)}`,
        isPositive: false,
      };
    case 'Bank Kisti':
      return {
        title: bankName(e.bankId),
        subtitle: 'Bank Kisti Joma',
        amountText: `-${formatTaka(e.taka)}`,
        isPositive: false,
      };
    case 'Mohajon': {
      const target =
        e.targetType === 'dokan'
          ? 'Dokaner Jonno'
          : `${custName(e.customerId)}${e.jobId ? ` — ${state.jobs.find((j) => j.id === e.jobId)?.kajerBiboron ?? ''}` : ''}`;
      return {
        title: mohajonLabel(e.mohajonId),
        subtitle: `Memo: ${e.memoNo || '-'} · ${target}`,
        amountText: `Baki ${formatTaka(e.bakiTaka)} · Joma ${formatTaka(e.jomaTaka)}`,
      };
    }
    case 'Ai':
      return {
        title: e.biboron || 'Ai',
        subtitle: 'Doinik Ai',
        amountText: formatTaka(e.taka, true),
        isPositive: true,
      };
  }
}

export interface DailyCustomerPaymentRow {
  entry: Entry;
  customerName: string;
  biboron: string;
  taka: number;
  kindLabel: 'Baina' | 'Payment';
}

export interface DailyHisabSummary {
  date: string;
  customerElo: number;
  aiElo: number;
  motElo: number;
  doinikKhoroj: number;
  bariKhoroj: number;
  mistiriTaka: number;
  mohajonJoma: number;
  bankKisti: number;
  motCashKhoroj: number;
  dinerKesh: number;
  runningMotKesh: number;
  mohajonMalBaki: number;
  mistiriBetonEarned: number;
  customerPaymentRows: DailyCustomerPaymentRow[];
  aiEntries: Entry[];
  khorojEntries: Entry[];
  kajerHisabEntries: Entry[];
  allEntries: Entry[];
}

export function computeDailyHisab(state: HisabState, dateISO: string): DailyHisabSummary {
  const dayEntries = state.entries
    .filter((e) => e.date === dateISO)
    .sort((a, b) => b.createdAt - a.createdAt);

  const custName = (id?: string) => state.customers.find((c) => c.id === id)?.name ?? 'Customer';
  const mistiriMap = new Map(state.mistiris.map((m) => [m.id, m]));

  let customerElo = 0;
  let aiElo = 0;
  let doinikKhoroj = 0;
  let bariKhoroj = 0;
  let mistiriTaka = 0;
  let mohajonJoma = 0;
  let bankKisti = 0;
  let mohajonMalBaki = 0;
  let mistiriBetonEarned = 0;

  const customerPaymentRows: DailyCustomerPaymentRow[] = [];
  const aiEntries: Entry[] = [];
  const khorojEntries: Entry[] = [];
  const kajerHisabEntries: Entry[] = [];

  for (const e of dayEntries) {
    switch (e.type) {
      case 'New Customer':
        if (e.baina > 0) {
          customerElo += e.baina;
          customerPaymentRows.push({
            entry: e,
            customerName: custName(e.customerId),
            biboron: e.kajerBiboron,
            taka: e.baina,
            kindLabel: 'Baina',
          });
        }
        break;
      case 'Customer Payment': {
        customerElo += e.taka;
        const job = state.jobs.find((j) => j.id === e.jobId);
        customerPaymentRows.push({
          entry: e,
          customerName: custName(e.customerId),
          biboron: job ? job.kajerBiboron : 'Payment',
          taka: e.taka,
          kindLabel: 'Payment',
        });
        break;
      }
      case 'Ai':
        aiElo += e.taka;
        aiEntries.push(e);
        break;
      case 'Doinik Khoroj':
        doinikKhoroj += e.taka;
        khorojEntries.push(e);
        break;
      case 'Bari Khoroj':
        bariKhoroj += e.taka;
        khorojEntries.push(e);
        break;
      case 'Mistiri Taka':
        mistiriTaka += e.taka;
        khorojEntries.push(e);
        break;
      case 'Mohajon':
        if (e.jomaTaka > 0) {
          mohajonJoma += e.jomaTaka;
          khorojEntries.push(e);
        }
        if (e.bakiTaka > 0) {
          mohajonMalBaki += e.bakiTaka;
          kajerHisabEntries.push(e);
        }
        break;
      case 'Bank Kisti':
        bankKisti += e.taka;
        khorojEntries.push(e);
        break;
      case 'Mistiri Present / Absent': {
        kajerHisabEntries.push(e);
        break;
      }
    }
  }

  // Deduplicate mistiri earned wages per mistiri on this date
  const dailyMistiriLatest = getDeduplicatedAttendanceEntries(
    dayEntries.filter((e) => e.type === 'Mistiri Present / Absent')
  );
  for (const e of dailyMistiriLatest) {
    if (e.status === 'Present') {
      const m = mistiriMap.get(e.mistiriId);
      mistiriBetonEarned += m ? m.doinikBeton : e.betonSnapshot;
    }
  }

  const motElo = customerElo + aiElo;
  const motCashKhoroj = doinikKhoroj + bariKhoroj + mistiriTaka + mohajonJoma + bankKisti;
  const dinerKesh = motElo - motCashKhoroj;

  // Running cash up to and including dateISO
  let runningMotKesh = 0;
  for (const e of state.entries) {
    if (e.date > dateISO) continue;
    switch (e.type) {
      case 'Ai':
        runningMotKesh += e.taka;
        break;
      case 'New Customer':
        runningMotKesh += e.baina;
        break;
      case 'Customer Payment':
        runningMotKesh += e.taka;
        break;
      case 'Doinik Khoroj':
      case 'Bari Khoroj':
      case 'Mistiri Taka':
      case 'Bank Kisti':
        runningMotKesh -= e.taka;
        break;
      case 'Mohajon':
        runningMotKesh -= e.jomaTaka;
        break;
    }
  }

  return {
    date: dateISO,
    customerElo,
    aiElo,
    motElo,
    doinikKhoroj,
    bariKhoroj,
    mistiriTaka,
    mohajonJoma,
    bankKisti,
    motCashKhoroj,
    dinerKesh,
    runningMotKesh,
    mohajonMalBaki,
    mistiriBetonEarned,
    customerPaymentRows,
    aiEntries,
    khorojEntries,
    kajerHisabEntries,
    allEntries: dayEntries,
  };
}

export function computeDailyHisabForMonth(
  state: HisabState,
  monthKey: string,
  todayISO = getTodayISO()
): DailyHisabSummary[] {
  const dateSet = new Set<string>();
  if (getMonthKey(todayISO) === monthKey) {
    dateSet.add(todayISO);
  }
  for (const e of state.entries) {
    if (e.month === monthKey && e.date) {
      dateSet.add(e.date);
    }
  }
  const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  return sortedDates.map((d) => computeDailyHisab(state, d));
}

export function computeAllDailyHisab(
  state: HisabState,
  todayISO = getTodayISO()
): DailyHisabSummary[] {
  const dateSet = new Set<string>();
  dateSet.add(todayISO);
  for (const e of state.entries) {
    if (e.date) {
      dateSet.add(e.date);
    }
  }
  const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  return sortedDates.map((d) => computeDailyHisab(state, d));
}

export function shiftDateISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return getTodayISO();
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export type MistiriTodayStatus = 'Present' | 'Absent' | 'Missing';

export interface MistiriDailyAlertItem {
  mistiri: Mistiri;
  todayStatus: MistiriTodayStatus;
  yesterdayMissed: boolean;
  hasAnyHistory: boolean;
}

export interface MistiriAttendanceAlertsSummary {
  todayISO: string;
  yesterdayISO: string;
  items: MistiriDailyAlertItem[];
  todayPresent: Mistiri[];
  todayAbsent: Mistiri[];
  todayMissing: Mistiri[];
  yesterdayMissed: Mistiri[];
}

export function computeMistiriAttendanceAlerts(
  state: HisabState,
  todayISO = getTodayISO()
): MistiriAttendanceAlertsSummary {
  const yesterdayISO = shiftDateISO(todayISO, -1);

  const items: MistiriDailyAlertItem[] = state.mistiris.map((mistiri) => {
    const allForMistiri = state.entries.filter(
      (e): e is MistiriAttendanceEntry =>
        e.type === 'Mistiri Present / Absent' && e.mistiriId === mistiri.id
    );
    const todayEntries = allForMistiri
      .filter((e) => e.date === todayISO)
      .sort((a, b) => a.createdAt - b.createdAt);
    const latestToday = todayEntries[todayEntries.length - 1];
    const todayIsFriday = isFridayISO(todayISO);
    const todayStatus: MistiriTodayStatus = latestToday
      ? latestToday.status
      : todayIsFriday
      ? 'Present'
      : 'Missing';

    const hasEarlierHistory = allForMistiri.some((e) => e.date < yesterdayISO);
    const hasYesterday = allForMistiri.some((e) => e.date === yesterdayISO);
    const yesterdayMissed = hasEarlierHistory && !hasYesterday && !isFridayISO(yesterdayISO);

    return {
      mistiri,
      todayStatus,
      yesterdayMissed,
      hasAnyHistory: allForMistiri.length > 0,
    };
  });

  return {
    todayISO,
    yesterdayISO,
    items,
    todayPresent: items.filter((i) => i.todayStatus === 'Present').map((i) => i.mistiri),
    todayAbsent: items.filter((i) => i.todayStatus === 'Absent').map((i) => i.mistiri),
    todayMissing: items.filter((i) => i.todayStatus === 'Missing').map((i) => i.mistiri),
    yesterdayMissed: items.filter((i) => i.yesterdayMissed).map((i) => i.mistiri),
  };
}

export interface DoinikKhorojNameGroup {
  nameKey: string;
  khorojNameId?: string;
  label: string;
  total: number;
  count: number;
  lastDate: string;
  entries: DoinikKhorojEntry[];
}

export function groupDoinikKhorojByName(
  state: HisabState,
  monthKey: string | 'ALL' = 'ALL',
  dateISO?: string,
  includeEmptyDefined = false
): DoinikKhorojNameGroup[] {
  const map = new Map<string, DoinikKhorojNameGroup>();
  const nameMap = new Map((state.doinikKhorojNames ?? []).map((n) => [n.id, n]));

  if (includeEmptyDefined) {
    for (const n of state.doinikKhorojNames ?? []) {
      map.set(`id:${n.id}`, {
        nameKey: `id:${n.id}`,
        khorojNameId: n.id,
        label: n.name,
        total: 0,
        count: 0,
        lastDate: '',
        entries: [],
      });
    }
  }

  const filtered = state.entries
    .filter((e): e is DoinikKhorojEntry => {
      if (e.type !== 'Doinik Khoroj') return false;
      if (dateISO) return e.date === dateISO;
      if (monthKey !== 'ALL') return e.month === monthKey;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  for (const e of filtered) {
    const namedCat = e.khorojNameId ? nameMap.get(e.khorojNameId) : undefined;
    const key = namedCat
      ? `id:${namedCat.id}`
      : `legacy:${(e.biboron.trim() || 'Onyanyo Khoroj').toLowerCase()}`;
    const label = namedCat ? namedCat.name : e.biboron.trim() || 'Onyanyo Khoroj';

    const existing = map.get(key);
    if (existing) {
      existing.total += e.taka;
      existing.count += 1;
      existing.entries.push(e);
      if (e.date > existing.lastDate) existing.lastDate = e.date;
    } else {
      map.set(key, {
        nameKey: key,
        khorojNameId: namedCat?.id,
        label,
        total: e.taka,
        count: 1,
        lastDate: e.date,
        entries: [e],
      });
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.total - a.total || b.lastDate.localeCompare(a.lastDate) || a.label.localeCompare(b.label)
  );
}

export interface MalikerKajStats {
  kaj: MalikerKaj;
  bill: number;
  mistiriEntries: MistiriAttendanceEntry[];
  mistiriDin: number;
  mistiriKhoroj: number;
  labLoss: number;
}

export function computeMalikerKajStats(kaj: MalikerKaj, state: HisabState): MalikerKajStats {
  const mistiriMap = new Map(state.mistiris.map((m) => [m.id, m]));
  // Deduplicate per mistiri+date so if a mistiri switched from this kaj to another kaj on the same day, this kaj is NOT charged!
  const mistiriEntries = getDeduplicatedAttendanceEntries(state.entries)
    .filter((e) => e.malikerKajId === kaj.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const presentEntries = mistiriEntries.filter((e) => e.status === 'Present');
  const mistiriDin = presentEntries.length;
  const mistiriKhoroj = presentEntries.reduce((sum, e) => {
    const m = mistiriMap.get(e.mistiriId);
    return sum + (m ? m.doinikBeton : e.betonSnapshot);
  }, 0);
  const bill = kaj.taka ?? 0;
  const labLoss = bill - mistiriKhoroj;

  return {
    kaj,
    bill,
    mistiriEntries,
    mistiriDin,
    mistiriKhoroj,
    labLoss,
  };
}

export interface MalikerKajTotals {
  totalBill: number;
  doneBill: number;
  pendingBill: number;
  totalMistiriDin: number;
  totalMistiriKhoroj: number;
  totalLabLoss: number;
}

export function computeMalikerKajTotals(
  list: MalikerKaj[],
  state: HisabState
): MalikerKajTotals {
  let totalBill = 0;
  let doneBill = 0;
  let pendingBill = 0;
  let totalMistiriDin = 0;
  let totalMistiriKhoroj = 0;

  for (const k of list) {
    const st = computeMalikerKajStats(k, state);
    totalBill += st.bill;
    if (k.status === 'done') doneBill += st.bill;
    else pendingBill += st.bill;
    totalMistiriDin += st.mistiriDin;
    totalMistiriKhoroj += st.mistiriKhoroj;
  }

  return {
    totalBill,
    doneBill,
    pendingBill,
    totalMistiriDin,
    totalMistiriKhoroj,
    totalLabLoss: totalBill - totalMistiriKhoroj,
  };
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return 30;
  return new Date(y, m, 0).getDate();
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return getCurrentMonthKey();
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function getEffectiveDueDateISO(
  item: MonthlyShopExpenseItem,
  monthKey: string
): string | null {
  const maxDays = getDaysInMonth(monthKey);
  if (item.dueDay && item.dueDay >= 1) {
    const clamped = Math.min(Math.max(1, Math.round(item.dueDay)), maxDays);
    return `${monthKey}-${String(clamped).padStart(2, '0')}`;
  }
  if (item.kind === 'vara') {
    return `${monthKey}-${String(maxDays).padStart(2, '0')}`;
  }
  return null;
}

export type MonthlyExpenseAlertLevel =
  | 'none'
  | 'upcoming'
  | 'due-today'
  | 'overdue'
  | 'red-vara';

export interface MonthlyShopExpenseRow {
  item: MonthlyShopExpenseItem;
  month: string;
  payment?: MonthlyShopExpensePayment;
  isPaid: boolean;
  amount: number; // paid amount if paid, otherwise defaultAmount
  dueDateISO: string | null;
  alertLevel: MonthlyExpenseAlertLevel;
  alertText: string;
}

export interface MonthlyShopExpensesSummary {
  month: string;
  rows: MonthlyShopExpenseRow[];
  totalExpected: number;
  totalPaid: number;
  totalRemaining: number;
  paidCount: number;
  unpaidCount: number;
  redAlerts: MonthlyShopExpenseRow[];
  upcomingAlerts: MonthlyShopExpenseRow[];
  previousMonthUnpaidVara: MonthlyShopExpenseRow[];
}

export function computeMonthlyShopExpenseRow(
  item: MonthlyShopExpenseItem,
  payment: MonthlyShopExpensePayment | undefined,
  monthKey: string,
  todayISO = getTodayISO()
): MonthlyShopExpenseRow {
  const currentMonthKey = getMonthKey(todayISO);
  const isPaid = Boolean(payment);
  const amount = payment ? payment.amount : item.defaultAmount;
  const dueDateISO = getEffectiveDueDateISO(item, monthKey);

  let alertLevel: MonthlyExpenseAlertLevel = 'none';
  let alertText = '';

  if (!isPaid) {
    if (item.kind === 'vara') {
      const lastDayISO = `${monthKey}-${String(getDaysInMonth(monthKey)).padStart(2, '0')}`;
      if (monthKey < currentMonthKey) {
        alertLevel = 'red-vara';
        alertText = `Mas ses! ${formatMonthLabel(monthKey)} er Dokan Vara baki!`;
      } else if (monthKey === currentMonthKey) {
        const daysLeftInMonth = diffDaysISO(todayISO, lastDayISO);
        if (item.dueDay && dueDateISO) {
          const diffDue = diffDaysISO(todayISO, dueDateISO);
          if (diffDue < 0) {
            alertLevel = 'red-vara';
            alertText = `Dokan Vara ${Math.abs(diffDue)} din par hoye geche!`;
          } else if (diffDue === 0) {
            alertLevel = 'red-vara';
            alertText = `Ajke Dokan Vara dewar tarikh!`;
          } else if (daysLeftInMonth <= 3) {
            alertLevel = 'red-vara';
            alertText =
              daysLeftInMonth === 0
                ? 'Ajke maser sesh din — Dokan Vara din!'
                : `Mas ses hote ${daysLeftInMonth} din — Dokan Vara baki!`;
          } else if (diffDue <= 3) {
            alertLevel = 'upcoming';
            alertText = `${diffDue} din por Dokan Vara dewar tarikh (${formatDateShort(dueDateISO)})`;
          }
        } else if (daysLeftInMonth <= 3) {
          alertLevel = 'red-vara';
          alertText =
            daysLeftInMonth === 0
              ? 'Ajke maser sesh din — Dokan Vara din!'
              : `Mas ses hote ${daysLeftInMonth} din — Dokan Vara baki!`;
        }
      }
    } else if (dueDateISO) {
      const diffDue = diffDaysISO(todayISO, dueDateISO);
      if (monthKey < currentMonthKey || diffDue < 0) {
        alertLevel = 'overdue';
        alertText = `${item.name} date ${Math.max(1, Math.abs(diffDue))} din par! Pay korun`;
      } else if (diffDue === 0) {
        alertLevel = 'due-today';
        alertText = `Ajke ${item.name} dewar tarikh!`;
      } else if (monthKey === currentMonthKey && diffDue <= 3) {
        alertLevel = 'upcoming';
        alertText = `${diffDue} din por ${item.name} date (${formatDateShort(dueDateISO)})`;
      }
    }
  }

  return {
    item,
    month: monthKey,
    payment,
    isPaid,
    amount,
    dueDateISO,
    alertLevel,
    alertText,
  };
}

export function computeMonthlyShopExpensesSummary(
  state: HisabState,
  monthKey: string,
  todayISO = getTodayISO()
): MonthlyShopExpensesSummary {
  const items = (state.monthlyShopExpenses ?? []).filter((x) => x.active);
  const payments = state.monthlyShopPayments ?? [];

  const paymentFor = (itemId: string, m: string) => {
    const matches = payments
      .filter((p) => p.itemId === itemId && p.month === m)
      .sort((a, b) => b.createdAt - a.createdAt);
    return matches[0];
  };

  const rows = items.map((item) =>
    computeMonthlyShopExpenseRow(item, paymentFor(item.id, monthKey), monthKey, todayISO)
  );

  const totalExpected = rows.reduce((s, r) => s + r.amount, 0);
  const totalPaid = rows.filter((r) => r.isPaid).reduce((s, r) => s + r.amount, 0);
  const totalRemaining = rows.filter((r) => !r.isPaid).reduce((s, r) => s + r.item.defaultAmount, 0);
  const paidCount = rows.filter((r) => r.isPaid).length;
  const unpaidCount = rows.length - paidCount;

  const redAlerts = rows.filter(
    (r) => r.alertLevel === 'red-vara' || r.alertLevel === 'overdue' || r.alertLevel === 'due-today'
  );
  const upcomingAlerts = rows.filter((r) => r.alertLevel === 'upcoming');

  const currentMonthKey = getMonthKey(todayISO);
  const prevMonthKey = shiftMonthKey(currentMonthKey, -1);
  // Check previous month unpaid Dokan Vara only if there is any recorded payment/activity OR user set a non-zero default amount
  const hasAnyHistory = state.entries.length > 0 || payments.length > 0;
  const previousMonthUnpaidVara: MonthlyShopExpenseRow[] = [];
  if (hasAnyHistory) {
    for (const item of items) {
      if (item.kind !== 'vara') continue;
      if (item.defaultAmount <= 0 && payments.length === 0) continue;
      const prevPay = paymentFor(item.id, prevMonthKey);
      if (!prevPay) {
        // Only flag if user has used the app during/before prevMonthKey
        const startedBeforeCurrent =
          state.entries.some((e) => e.month <= prevMonthKey) ||
          payments.some((p) => p.month <= prevMonthKey);
        if (startedBeforeCurrent) {
          previousMonthUnpaidVara.push(
            computeMonthlyShopExpenseRow(item, undefined, prevMonthKey, todayISO)
          );
        }
      }
    }
  }

  return {
    month: monthKey,
    rows,
    totalExpected,
    totalPaid,
    totalRemaining,
    paidCount,
    unpaidCount,
    redAlerts,
    upcomingAlerts,
    previousMonthUnpaidVara,
  };
}

