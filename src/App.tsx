import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check } from 'lucide-react';
import {
  Bank,
  Bari,
  Customer,
  CustomerJob,
  DoinikKhorojName,
  Entry,
  EntryType,
  HisabState,
  MalikerKaj,
  MenuSection,
  Mistiri,
  Mohajon,
  MonthlyShopExpenseItem,
  MonthlyShopExpensePayment,
} from './types';
import {
  generateId,
  loadInitialStateSync,
  loadStateFromIDB,
  persistState,
  requestDurableStorage,
  stateDataScore,
} from './storage';
import {
  computeDailyHisab,
  computeDokanRinHisab,
  computeMalikerKajTotals,
  computeMistiriAttendanceAlerts,
  computeMonthlyShopExpensesSummary,
  computeMotHisab,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getAllAvailableMonths,
  getCurrentMonthKey,
  getMonthKey,
  getTodayISO,
  MonthlyShopExpenseRow,
} from './calculations';
import { MenuDrawer, TopBar } from './components/Navigation';
import { EntryForm } from './components/EntryForm';
import { OfflineIndicator } from './components/PWAInstall';
import { MasherHisabView, MotHisabView } from './components/SummaryViews';
import { CustomerListsView } from './components/CustomerViews';
import { BariKhorojView, DoinikKhorojView } from './components/ExpenseViews';
import { MistiriChartView } from './components/MistiriView';
import { BankLoanView, MohajonListView } from './components/MohajonBankViews';
import {
  MalikerKajView,
  NameListEditView,
  SobEntryView,
} from './components/AdminViews';
import { DetailPage, DetailTarget } from './components/DetailPage';
import {
  BkashPayModal,
  MonthlyShopExpenseView,
} from './components/MonthlyShopExpenseView';

export default function App() {
  const [state, setState] = useState<HisabState>(() => {
    const { state: initial } = loadInitialStateSync();
    return initial;
  });

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [activeSection, setActiveSection] = useState<MenuSection>('entry');
  const [detailStack, setDetailStack] = useState<DetailTarget[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [entryType, setEntryType] = useState<EntryType>('New Customer');
  const [prefillPayment, setPrefillPayment] = useState<{
    customerId: string;
    jobId: string;
  } | null>(null);
  const [prefillMistiriId, setPrefillMistiriId] = useState<string | null>(null);
  const [quickPayRow, setQuickPayRow] = useState<MonthlyShopExpenseRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Hydrate from IndexedDB without ever overwriting existing IDB data with empty defaults
  useEffect(() => {
    requestDurableStorage();
    const { state: lsState, fromLocalStorage } = loadInitialStateSync();
    loadStateFromIDB().then((idbState) => {
      if (idbState && stateDataScore(idbState) > stateDataScore(lsState)) {
        setState(idbState);
        persistState(idbState);
      } else if (!fromLocalStorage && !idbState) {
        persistState(lsState);
      } else if (fromLocalStorage && !idbState) {
        persistState(lsState);
      }
    });
  }, []);

  const updateState = useCallback((updater: (prev: HisabState) => HisabState) => {
    setState((prev) => {
      const next = updater(prev);
      persistState(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const availableMonths = useMemo(() => getAllAvailableMonths(state), [state]);

  const todayISO = getTodayISO();

  const homeSummary = useMemo(
    () => computeMotHisab(state, selectedMonth),
    [state, selectedMonth]
  );

  const todayDaily = useMemo(
    () => computeDailyHisab(state, todayISO),
    [state, todayISO]
  );

  const malikerKajMonth = useMemo(() => {
    const items = state.malikerKaj.filter((k) => k.month === selectedMonth);
    const totals = computeMalikerKajTotals(items, state);
    return {
      count: items.length,
      total: totals.totalBill,
      mistiriKhoroj: totals.totalMistiriKhoroj,
      labLoss: totals.totalLabLoss,
    };
  }, [state, selectedMonth]);

  const dokanRin = useMemo(() => computeDokanRinHisab(state), [state]);

  const mistiriAlerts = useMemo(
    () => computeMistiriAttendanceAlerts(state, todayISO),
    [state, todayISO]
  );

  const currentExpenseAlerts = useMemo(
    () => computeMonthlyShopExpensesSummary(state, getCurrentMonthKey(), todayISO),
    [state, todayISO]
  );

  const selectedExpenseSummary = useMemo(
    () => computeMonthlyShopExpensesSummary(state, selectedMonth, todayISO),
    [state, selectedMonth, todayISO]
  );

  const liveRedExpenseAlerts = useMemo(
    () => [
      ...currentExpenseAlerts.previousMonthUnpaidVara,
      ...currentExpenseAlerts.redAlerts,
    ],
    [currentExpenseAlerts]
  );

  const navigateSection = useCallback((sec: MenuSection) => {
    setActiveSection(sec);
    setDetailStack([]);
  }, []);

  const openDetail = useCallback((target: DetailTarget) => {
    setDetailStack((prev) => [...prev, target]);
  }, []);

  const goBackFromDetail = useCallback(() => {
    setDetailStack((prev) => prev.slice(0, -1));
  }, []);

  const activeDetail = detailStack.length > 0 ? detailStack[detailStack.length - 1] : null;

  // Quick-add & CRUD handlers
  const handleAddCustomer = useCallback(
    (name: string): Customer => {
      const created: Customer = { id: generateId('cust'), name };
      updateState((prev) => ({
        ...prev,
        customers: [...prev.customers, created],
      }));
      showToast('Customer add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateCustomer = useCallback(
    (c: Customer) => {
      updateState((prev) => ({
        ...prev,
        customers: prev.customers.map((x) => (x.id === c.id ? c : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteCustomer = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        customers: prev.customers.filter((x) => x.id !== id),
        mistiriPresentActiveKeys: (prev.mistiriPresentActiveKeys ?? []).filter(
          (k) => k !== `cust:${id}`
        ),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleAddMistiri = useCallback(
    (name: string, doinikBeton: number): Mistiri => {
      const created: Mistiri = { id: generateId('mist'), name, doinikBeton };
      updateState((prev) => ({
        ...prev,
        mistiris: [...prev.mistiris, created],
      }));
      showToast('Mistiri add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateMistiri = useCallback(
    (m: Mistiri) => {
      updateState((prev) => ({
        ...prev,
        mistiris: prev.mistiris.map((x) => (x.id === m.id ? m : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteMistiri = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        mistiris: prev.mistiris.filter((x) => x.id !== id),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleAddMohajon = useCallback(
    (dokanName: string, mohajonerName: string, purberBaki: number): Mohajon => {
      const created: Mohajon = {
        id: generateId('moha'),
        dokanName,
        mohajonerName,
        purberBaki,
      };
      updateState((prev) => ({
        ...prev,
        mohajons: [...prev.mohajons, created],
      }));
      showToast('Mohajon add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateMohajon = useCallback(
    (m: Mohajon) => {
      updateState((prev) => ({
        ...prev,
        mohajons: prev.mohajons.map((x) => (x.id === m.id ? m : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteMohajon = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        mohajons: prev.mohajons.filter((x) => x.id !== id),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleAddBank = useCallback(
    (
      name: string,
      motLoan: number,
      kistiKoita: number,
      protiKisti: number,
      frequency: 'Mase' | 'Soptahe'
    ): Bank => {
      const created: Bank = {
        id: generateId('bank'),
        name,
        motLoan,
        kistiKoita,
        protiKisti,
        frequency,
      };
      updateState((prev) => ({
        ...prev,
        banks: [...prev.banks, created],
      }));
      showToast('Bank add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateBank = useCallback(
    (b: Bank) => {
      updateState((prev) => ({
        ...prev,
        banks: prev.banks.map((x) => (x.id === b.id ? b : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteBank = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        banks: prev.banks.filter((x) => x.id !== id),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleAddBari = useCallback(
    (name: string): Bari => {
      const created: Bari = { id: generateId('bari'), name };
      updateState((prev) => ({
        ...prev,
        baris: [...prev.baris, created],
      }));
      showToast('Bari add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateBari = useCallback(
    (b: Bari) => {
      updateState((prev) => ({
        ...prev,
        baris: prev.baris.map((x) => (x.id === b.id ? b : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteBari = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        baris: prev.baris.filter((x) => x.id !== id),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleAddDoinikName = useCallback(
    (name: string): DoinikKhorojName => {
      const created: DoinikKhorojName = { id: generateId('dk'), name };
      updateState((prev) => ({
        ...prev,
        doinikKhorojNames: [...(prev.doinikKhorojNames ?? []), created],
      }));
      showToast('Khorojer Name add hoyeche ✅');
      return created;
    },
    [updateState, showToast]
  );

  const handleUpdateDoinikName = useCallback(
    (n: DoinikKhorojName) => {
      updateState((prev) => ({
        ...prev,
        doinikKhorojNames: (prev.doinikKhorojNames ?? []).map((x) => (x.id === n.id ? n : x)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteDoinikName = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        doinikKhorojNames: (prev.doinikKhorojNames ?? []).filter((x) => x.id !== id),
      }));
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  // Job update/delete (keeps New Customer entry in sync)
  const handleUpdateJob = useCallback(
    (updatedJob: CustomerJob) => {
      updateState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === updatedJob.id ? updatedJob : j)),
        entries: prev.entries.map((e) =>
          e.type === 'New Customer' && e.jobId === updatedJob.id
            ? {
                ...e,
                kajerBiboron: updatedJob.kajerBiboron,
                motTaka: updatedJob.motTaka,
                baina: updatedJob.baina,
                deliveryDate: updatedJob.deliveryDate,
                kothaiDelivery: updatedJob.kothaiDelivery,
              }
            : e
        ),
      }));
      showToast('Kaj update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteJob = useCallback(
    (jobId: string) => {
      updateState((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== jobId),
        entries: prev.entries.filter(
          (e) =>
            !(
              (e.type === 'New Customer' || e.type === 'Customer Payment') &&
              e.jobId === jobId
            )
        ),
        mistiriPresentActiveKeys: (prev.mistiriPresentActiveKeys ?? []).filter(
          (k) => k !== `job:${jobId}`
        ),
      }));
      showToast('Kaj muche fela hoyeche');
    },
    [updateState, showToast]
  );

  // Entry handlers
  const handleAddEntry = useCallback(
    (entry: Entry, newJob?: CustomerJob) => {
      updateState((prev) => {
        if (entry.type === 'Mistiri Present / Absent') {
          const filtered = prev.entries.filter(
            (e) =>
              !(
                e.type === 'Mistiri Present / Absent' &&
                e.mistiriId === entry.mistiriId &&
                e.date === entry.date
              )
          );
          return {
            ...prev,
            entries: [...filtered, entry],
            jobs: newJob ? [...prev.jobs, newJob] : prev.jobs,
          };
        }
        return {
          ...prev,
          entries: [...prev.entries, entry],
          jobs: newJob ? [...prev.jobs, newJob] : prev.jobs,
        };
      });
      setSelectedMonth(entry.month);
    },
    [updateState]
  );

  const handleUpdateEntry = useCallback(
    (updated: Entry) => {
      updateState((prev) => {
        let jobs = prev.jobs;
        if (updated.type === 'New Customer') {
          jobs = prev.jobs.map((j) =>
            j.id === updated.jobId
              ? {
                  ...j,
                  date: updated.date,
                  month: updated.month,
                  kajerBiboron: updated.kajerBiboron,
                  motTaka: updated.motTaka,
                  baina: updated.baina,
                  deliveryDate: updated.deliveryDate,
                  kothaiDelivery: updated.kothaiDelivery,
                }
              : j
          );
        }
        return {
          ...prev,
          entries: prev.entries.map((e) => (e.id === updated.id ? updated : e)),
          jobs,
        };
      });
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteEntry = useCallback(
    (entryId: string) => {
      updateState((prev) => {
        const target = prev.entries.find((e) => e.id === entryId);
        if (!target) return prev;

        if (target.type === 'New Customer') {
          return {
            ...prev,
            entries: prev.entries.filter(
              (e) =>
                e.id !== entryId &&
                !(e.type === 'Customer Payment' && e.jobId === target.jobId)
            ),
            jobs: prev.jobs.filter((j) => j.id !== target.jobId),
          };
        }

        return {
          ...prev,
          entries: prev.entries.filter((e) => e.id !== entryId),
        };
      });
      showToast('Entry muche fela hoyeche');
    },
    [updateState, showToast]
  );

  // Maliker Kajer Hisab handlers
  const handleAddKaj = useCallback(
    (kaj: Omit<MalikerKaj, 'id' | 'status'>, presentMistiriIds?: string[]) => {
      const created: MalikerKaj = {
        ...kaj,
        id: generateId('kaj'),
        status: 'pending',
      };
      const nowTs = Date.now();
      updateState((prev) => {
        const idsToReplace = new Set(presentMistiriIds ?? []);
        const baseEntries =
          idsToReplace.size > 0
            ? prev.entries.filter(
                (e) =>
                  !(
                    e.type === 'Mistiri Present / Absent' &&
                    e.date === created.date &&
                    idsToReplace.has(e.mistiriId)
                  )
              )
            : prev.entries;
        const extraEntries: Entry[] = (presentMistiriIds ?? []).map((mistiriId, idx) => {
          const m = prev.mistiris.find((x) => x.id === mistiriId);
          return {
            id: generateId('ent'),
            date: created.date,
            month: created.month,
            type: 'Mistiri Present / Absent',
            mistiriId,
            status: 'Present',
            customerId: '',
            targetType: 'maliker-kaj',
            malikerKajId: created.id,
            betonSnapshot: m?.doinikBeton ?? 0,
            createdAt: nowTs + idx,
          };
        });
        return {
          ...prev,
          malikerKaj: [...prev.malikerKaj, created],
          entries: extraEntries.length > 0 ? [...baseEntries, ...extraEntries] : baseEntries,
        };
      });
      showToast(
        presentMistiriIds && presentMistiriIds.length > 0
          ? `Kaj o ${presentMistiriIds.length} jon mistiri hajira add hoyeche ✅`
          : 'Kaj add hoyeche ✅'
      );
    },
    [updateState, showToast]
  );

  const handleUpdateKaj = useCallback(
    (kaj: MalikerKaj) => {
      updateState((prev) => ({
        ...prev,
        malikerKaj: prev.malikerKaj.map((k) => (k.id === kaj.id ? kaj : k)),
      }));
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteKaj = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        malikerKaj: prev.malikerKaj.filter((k) => k.id !== id),
        mistiriPresentActiveKeys: (prev.mistiriPresentActiveKeys ?? []).filter(
          (k) => k !== `malik:${id}`
        ),
      }));
      showToast('Kaj muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleToggleMistiriPresentKey = useCallback(
    (key: string) => {
      updateState((prev) => {
        const current = prev.mistiriPresentActiveKeys ?? [];
        const exists = current.includes(key);
        return {
          ...prev,
          mistiriPresentActiveKeys: exists
            ? current.filter((x) => x !== key)
            : [...current, key],
        };
      });
    },
    [updateState]
  );

  const handleClearMistiriPresentKeys = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      mistiriPresentActiveKeys: [],
    }));
  }, [updateState]);

  const handleAddKajType = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      updateState((prev) => {
        const existing = prev.kajTypes ?? [];
        if (existing.some((t) => t.toLowerCase() === clean.toLowerCase())) {
          return prev;
        }
        return {
          ...prev,
          kajTypes: [...existing, clean],
        };
      });
      showToast('Notun kajer nam add hoyeche ✅');
    },
    [updateState, showToast]
  );

  // Masik Dokan Khoroj handlers
  const handleAddMonthlyExpenseItem = useCallback(
    (item: Omit<MonthlyShopExpenseItem, 'id'>) => {
      const created: MonthlyShopExpenseItem = {
        ...item,
        id: generateId('mse'),
      };
      updateState((prev) => ({
        ...prev,
        monthlyShopExpenses: [...(prev.monthlyShopExpenses ?? []), created],
      }));
      showToast('Masik khoroj add hoyeche ✅');
    },
    [updateState, showToast]
  );

  const handleUpdateMonthlyExpenseItem = useCallback(
    (item: MonthlyShopExpenseItem) => {
      updateState((prev) => ({
        ...prev,
        monthlyShopExpenses: (prev.monthlyShopExpenses ?? []).map((x) =>
          x.id === item.id ? item : x
        ),
      }));
      setQuickPayRow((prev) =>
        prev && prev.item.id === item.id ? { ...prev, item } : prev
      );
      showToast('Update hoye geche ✅');
    },
    [updateState, showToast]
  );

  const handleDeleteMonthlyExpenseItem = useCallback(
    (id: string) => {
      updateState((prev) => {
        const linkedIds = new Set(
          (prev.monthlyShopPayments ?? [])
            .filter((p) => p.itemId === id && p.linkedEntryId)
            .map((p) => p.linkedEntryId as string)
        );
        return {
          ...prev,
          monthlyShopExpenses: (prev.monthlyShopExpenses ?? []).filter((x) => x.id !== id),
          monthlyShopPayments: (prev.monthlyShopPayments ?? []).filter((p) => p.itemId !== id),
          entries:
            linkedIds.size > 0
              ? prev.entries.filter((e) => !linkedIds.has(e.id))
              : prev.entries,
        };
      });
      showToast('Muche fela hoyeche');
    },
    [updateState, showToast]
  );

  const handleMarkMonthlyExpensePaid = useCallback(
    (payload: {
      itemId: string;
      month: string;
      paidDate: string;
      amount: number;
      method: 'bKash' | 'Cash' | 'Bank';
      trxId?: string;
      note?: string;
      syncToDoinikKhoroj: boolean;
    }) => {
      updateState((prev) => {
        const item = (prev.monthlyShopExpenses ?? []).find((x) => x.id === payload.itemId);
        const existing = (prev.monthlyShopPayments ?? []).find(
          (p) => p.itemId === payload.itemId && p.month === payload.month
        );
        const entryMonth = getMonthKey(payload.paidDate || getTodayISO());

        let nextNames = prev.doinikKhorojNames ?? [];
        let nextEntries = prev.entries;
        let linkedEntryId = existing?.linkedEntryId;

        if (existing && linkedEntryId) {
          // Keep existing linked Doinik Khoroj entry in sync
          nextEntries = prev.entries.map((e) =>
            e.id === linkedEntryId && e.type === 'Doinik Khoroj'
              ? {
                  ...e,
                  date: payload.paidDate,
                  month: entryMonth,
                  taka: payload.amount,
                  biboron: `${item?.name ?? 'Masik Khoroj'} (${formatMonthLabel(payload.month)} · ${payload.method}${payload.trxId ? ` · ${payload.trxId}` : ''})`,
                }
              : e
          );
        } else if (!existing && payload.syncToDoinikKhoroj && item) {
          // Reuse or create a DoinikKhorojName matching this item's name
          let cat = nextNames.find(
            (n) => n.name.trim().toLowerCase() === item.name.trim().toLowerCase()
          );
          if (!cat) {
            cat = { id: generateId('dk'), name: item.name.trim() };
            nextNames = [...nextNames, cat];
          }
          linkedEntryId = generateId('ent');
          const dkEntry: Entry = {
            id: linkedEntryId,
            date: payload.paidDate,
            month: entryMonth,
            type: 'Doinik Khoroj',
            khorojNameId: cat.id,
            biboron: `${item.name} (${formatMonthLabel(payload.month)} · ${payload.method}${payload.trxId ? ` · ${payload.trxId}` : ''})`,
            taka: payload.amount,
            createdAt: Date.now(),
          };
          nextEntries = [...prev.entries, dkEntry];
        }

        const savedPayment: MonthlyShopExpensePayment = {
          id: existing?.id ?? generateId('msep'),
          itemId: payload.itemId,
          month: payload.month,
          paidDate: payload.paidDate,
          amount: payload.amount,
          method: payload.method,
          trxId: payload.trxId,
          note: payload.note,
          linkedEntryId,
          createdAt: Date.now(),
        };

        const otherPayments = (prev.monthlyShopPayments ?? []).filter(
          (p) => !(p.itemId === payload.itemId && p.month === payload.month)
        );

        return {
          ...prev,
          doinikKhorojNames: nextNames,
          entries: nextEntries,
          monthlyShopPayments: [...otherPayments, savedPayment],
        };
      });
      showToast('Bill Paid save hoyeche ✅');
    },
    [updateState, showToast]
  );

  const handleUnmarkMonthlyExpensePaid = useCallback(
    (payment: MonthlyShopExpensePayment) => {
      updateState((prev) => ({
        ...prev,
        monthlyShopPayments: (prev.monthlyShopPayments ?? []).filter((p) => p.id !== payment.id),
        entries: payment.linkedEntryId
          ? prev.entries.filter((e) => e.id !== payment.linkedEntryId)
          : prev.entries,
      }));
      showToast('Unpaid kora hoyeche');
    },
    [updateState, showToast]
  );

  const isLabPositive = homeSummary.labLoss >= 0;
  const isKeshPositive = homeSummary.kesh >= 0;

  return (
    <div className="min-h-screen bg-[#061912] text-[#F4F7F5] flex flex-col">
      <TopBar
        selectedMonth={selectedMonth}
        availableMonths={availableMonths}
        onMonthChange={setSelectedMonth}
        onOpenMenu={() => setMenuOpen(true)}
        onGoHome={() => navigateSection('entry')}
        missingMistiriCount={mistiriAlerts.todayMissing.length}
        expenseAlertCount={liveRedExpenseAlerts.length}
      />

      <MenuDrawer
        open={menuOpen}
        activeSection={activeSection}
        onSelectSection={navigateSection}
        onClose={() => setMenuOpen(false)}
        missingMistiriCount={mistiriAlerts.todayMissing.length}
        expenseAlertCount={liveRedExpenseAlerts.length}
        expenseUpcomingCount={currentExpenseAlerts.upcomingAlerts.length}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-20">
        {activeDetail ? (
          <DetailPage
            target={activeDetail}
            state={state}
            selectedMonth={selectedMonth}
            onBack={goBackFromDetail}
            onOpenDetail={openDetail}
            onGoToPayment={(customerId, jobId) => {
              setPrefillPayment({ customerId, jobId });
              navigateSection('entry');
            }}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onUpdateJob={handleUpdateJob}
            onDeleteJob={handleDeleteJob}
            onUpdateMistiri={handleUpdateMistiri}
            onDeleteMistiri={handleDeleteMistiri}
            onUpdateMohajon={handleUpdateMohajon}
            onDeleteMohajon={handleDeleteMohajon}
            onUpdateBank={handleUpdateBank}
            onDeleteBank={handleDeleteBank}
            onUpdateBari={handleUpdateBari}
            onDeleteBari={handleDeleteBari}
            onUpdateDoinikName={handleUpdateDoinikName}
            onDeleteDoinikName={handleDeleteDoinikName}
            onUpdateEntry={handleUpdateEntry}
            onDeleteEntry={handleDeleteEntry}
            onAddEntry={(entry) => handleAddEntry(entry)}
            onUpdateKaj={handleUpdateKaj}
            onDeleteKaj={handleDeleteKaj}
            onToggleMistiriPresentKey={handleToggleMistiriPresentKey}
            onShowToast={showToast}
          />
        ) : (
          <>
            {activeSection !== 'entry' && (
              <div className="mb-4 max-w-3xl mx-auto">
                <button
                  type="button"
                  onClick={() => navigateSection('entry')}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0D2C20] border border-emerald-800/70 text-sm font-bold text-[#E5C158] inline-flex items-center gap-1.5 hover:bg-[#123829] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Entry-te Fire Jan</span>
                </button>
              </div>
            )}

            {/* HOME SCREEN: Summary Cards (Ajker Kesh, Maser Kesh, Dokaner Lab/Loss bad Doinik+Bari, Mot Lab/Loss) + ENTRY form */}
            {activeSection === 'entry' && (
              <div className="space-y-4 sm:space-y-5 max-w-3xl mx-auto">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => openDetail({ kind: 'daily', date: todayISO })}
                    className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/45 hover:border-[#E5C158] p-3.5 sm:p-4 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs sm:text-sm font-semibold text-[#E5C158]">
                      Ajker Kesh · {formatDateShort(todayISO)}
                    </p>
                    <p
                      className={`mt-1 text-xl sm:text-2xl font-extrabold font-taka ${
                        todayDaily.dinerKesh >= 0 ? 'text-[#E5C158]' : 'text-rose-400'
                      }`}
                    >
                      {formatTaka(todayDaily.dinerKesh)}
                    </p>
                    <p className="mt-1 text-xs text-[#9BB5A8] font-taka">
                      Elo {formatTaka(todayDaily.motElo)} · Khoroj {formatTaka(todayDaily.motCashKhoroj)}
                    </p>
                  </button>

                  <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-3.5 sm:p-4">
                    <p className="text-xs sm:text-sm font-semibold text-[#CBE0D5]">
                      Kesh · {formatMonthLabel(selectedMonth).split(' ')[0]}
                    </p>
                    <p
                      className={`mt-1 text-xl sm:text-2xl font-extrabold font-taka ${
                        isKeshPositive ? 'text-[#E5C158]' : 'text-rose-400'
                      }`}
                    >
                      {formatTaka(homeSummary.kesh)}
                    </p>
                    <p className="mt-1 text-xs text-[#9BB5A8]">
                      Hate thaka kesh
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl bg-[#0D2C20] border p-3.5 sm:p-4 ${
                      homeSummary.dokanLabLoss >= 0 ? 'border-emerald-500/45' : 'border-rose-500/45'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-semibold text-[#E5C158]">
                      {homeSummary.dokanLabLoss >= 0 ? 'Dokaner Lab (+)' : 'Dokaner Loss (-)'}
                    </p>
                    <p
                      className={`mt-1 text-xl sm:text-2xl font-extrabold font-taka ${
                        homeSummary.dokanLabLoss >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatTaka(homeSummary.dokanLabLoss, true)}
                    </p>
                    <p className="mt-1 text-xs text-[#9BB5A8] font-taka">
                      Doinik+Bari bad ({formatTaka(homeSummary.doinikBariKhoroj)})
                    </p>
                    {(homeSummary.customerPawna > 0 || homeSummary.malikerKajTotal > 0) && (
                      <p className="mt-0.5 text-[11px] font-semibold text-emerald-400 font-taka">
                        Pawna {formatTaka(homeSummary.customerPawna, true)}
                        {homeSummary.malikerKajTotal > 0
                          ? ` · Malik ${formatTaka(homeSummary.malikerKajTotal, true)}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <div
                    className={`rounded-2xl bg-[#0D2C20] border p-3.5 sm:p-4 ${
                      isLabPositive ? 'border-emerald-500/35' : 'border-rose-500/40'
                    }`}
                  >
                    <p className="text-xs sm:text-sm font-semibold text-[#CBE0D5]">
                      {isLabPositive ? 'Mot Lab (+)' : 'Mot Loss (-)'}
                    </p>
                    <p
                      className={`mt-1 text-xl sm:text-2xl font-extrabold font-taka ${
                        isLabPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatTaka(homeSummary.labLoss, true)}
                    </p>
                    <p className="mt-1 text-xs text-[#9BB5A8] font-taka">
                      {homeSummary.malikerKajTotal > 0
                        ? `Malik ${formatTaka(homeSummary.malikerKajTotal, true)} recovery soho`
                        : 'Doinik+Bari khoroj soho'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateSection('maliker-kaj')}
                    className="col-span-2 rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/35 hover:border-[#E5C158] p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#E5C158]">
                        📌 Mot Kot Takar Kaj Korechi · {formatMonthLabel(selectedMonth).split(' ')[0]}
                      </p>
                      <p className="text-xs text-[#9BB5A8] mt-0.5 font-taka">
                        {malikerKajMonth.count} ti kaj
                        {malikerKajMonth.mistiriKhoroj > 0
                          ? ` · Mistiri ${formatTaka(malikerKajMonth.mistiriKhoroj)} · ${
                              malikerKajMonth.labLoss >= 0 ? 'Lab' : 'Loss'
                            } ${formatTaka(malikerKajMonth.labLoss, true)}`
                          : ' · Loss recovery-te jog hoyeche'}
                      </p>
                    </div>
                    <span className="text-xl sm:text-2xl font-extrabold font-taka text-[#E5C158] shrink-0">
                      {formatTaka(malikerKajMonth.total)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateSection('mot-hisab')}
                    className={`col-span-2 rounded-2xl border p-3.5 sm:p-4 text-left space-y-2.5 transition-colors cursor-pointer ${
                      dokanRin.dokanNet < 0
                        ? 'bg-[#211517] border-rose-500/55 hover:border-rose-400'
                        : 'bg-[#09281D] border-emerald-500/45 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p
                          className={`text-xs sm:text-sm font-extrabold ${
                            dokanRin.dokanNet < 0 ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          {dokanRin.dokanNet < 0
                            ? '📉 Dokan Mot Rine Ache'
                            : '📈 Dokaner Rin Nei (Thakbe)'}
                        </p>
                        <p className="text-[11px] text-[#9BB5A8] font-taka">
                          Sob Pabe: {formatTaka(dokanRin.motDena)} · Ami Pabo: {formatTaka(dokanRin.motSompod)}
                        </p>
                      </div>
                      <span
                        className={`text-xl sm:text-2xl font-extrabold font-taka shrink-0 ${
                          dokanRin.dokanNet < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {dokanRin.dokanNet < 0
                          ? formatTaka(dokanRin.rinTaka)
                          : formatTaka(dokanRin.dokanNet, true)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-[11px] font-taka">
                      <div>
                        <p className="text-[#9BB5A8]">Kisti Pabe</p>
                        <p className="font-bold text-rose-300">
                          {formatTaka(dokanRin.bankKistiPabe)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#9BB5A8]">Mohajon Pabe</p>
                        <p className="font-bold text-rose-300">
                          {formatTaka(dokanRin.mohajonPabe)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#9BB5A8]">Mistiri Pabe</p>
                        <p className="font-bold text-rose-300">
                          {formatTaka(dokanRin.mistiriPabe)}
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateSection('masik-dokan-khoroj')}
                    className={`col-span-2 rounded-2xl border p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      liveRedExpenseAlerts.length > 0
                        ? 'bg-[#251016] border-rose-500/75 hover:border-rose-400'
                        : currentExpenseAlerts.upcomingAlerts.length > 0
                        ? 'bg-[#231B0E] border-amber-500/60 hover:border-amber-400'
                        : 'bg-[#0D2C20] border-[#D4AF37]/35 hover:border-[#E5C158]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-extrabold ${
                          liveRedExpenseAlerts.length > 0
                            ? 'text-rose-300'
                            : currentExpenseAlerts.upcomingAlerts.length > 0
                            ? 'text-amber-300'
                            : 'text-[#E5C158]'
                        }`}
                      >
                        🏢 Masik Dokan Khoroj · {formatMonthLabel(selectedMonth).split(' ')[0]}
                      </p>
                      <p className="text-xs text-[#9BB5A8] mt-0.5 font-taka">
                        {selectedExpenseSummary.paidCount}/{selectedExpenseSummary.rows.length} paid ·
                        Baki {formatTaka(selectedExpenseSummary.totalRemaining)}
                        {liveRedExpenseAlerts.length > 0
                          ? ` · ${liveRedExpenseAlerts.length} Red Alert`
                          : currentExpenseAlerts.upcomingAlerts.length > 0
                          ? ` · ${currentExpenseAlerts.upcomingAlerts.length} Signal`
                          : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg sm:text-xl font-extrabold font-taka text-[#E5C158] block">
                        {formatTaka(selectedExpenseSummary.totalExpected)}
                      </span>
                      <span className="text-[10px] font-bold text-[#FF8DC0]">bKash Pay →</span>
                    </div>
                  </button>
                </div>

                {/* Dokan Vara Red Alert / Karent Bill Date Signal Banner */}
                {(liveRedExpenseAlerts.length > 0 ||
                  currentExpenseAlerts.upcomingAlerts.length > 0) && (
                  <div
                    className={`rounded-2xl border-2 p-3.5 sm:p-4 space-y-2.5 ${
                      liveRedExpenseAlerts.length > 0
                        ? 'bg-[#2A1016] border-rose-500/80'
                        : 'bg-[#241B0D] border-amber-500/65'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-extrabold flex items-center gap-1.5 ${
                            liveRedExpenseAlerts.length > 0
                              ? 'text-rose-300'
                              : 'text-amber-300'
                          }`}
                        >
                          <AlertTriangle
                            className={`w-4 h-4 shrink-0 ${
                              liveRedExpenseAlerts.length > 0 ? 'animate-pulse' : ''
                            }`}
                          />
                          <span>
                            {liveRedExpenseAlerts.length > 0
                              ? `RED ALERT: Dokan Vara / Bill Baki (${liveRedExpenseAlerts.length} ti)`
                              : `Bill Date Signal (${currentExpenseAlerts.upcomingAlerts.length} ti)`}
                          </span>
                        </p>
                        <div className="mt-1 space-y-0.5">
                          {(liveRedExpenseAlerts.length > 0
                            ? liveRedExpenseAlerts
                            : currentExpenseAlerts.upcomingAlerts
                          ).map((r) => (
                            <p
                              key={`${r.month}-${r.item.id}`}
                              className="text-xs font-semibold text-[#F4F7F5]"
                            >
                              • {r.alertText}
                              {r.item.defaultAmount > 0
                                ? ` (${formatTaka(r.item.defaultAmount)})`
                                : ''}
                            </p>
                          ))}
                          {liveRedExpenseAlerts.length > 0 &&
                            currentExpenseAlerts.upcomingAlerts.length > 0 && (
                              <div className="pt-1 mt-1 border-t border-white/10 space-y-0.5">
                                {currentExpenseAlerts.upcomingAlerts.map((r) => (
                                  <p
                                    key={`up-${r.month}-${r.item.id}`}
                                    className="text-xs font-semibold text-amber-200"
                                  >
                                    🟡 {r.alertText}
                                    {r.item.defaultAmount > 0
                                      ? ` (${formatTaka(r.item.defaultAmount)})`
                                      : ''}
                                  </p>
                                ))}
                              </div>
                            )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateSection('masik-dokan-khoroj')}
                        className="min-h-[36px] px-3 rounded-xl bg-[#0D2C20] border border-white/15 text-xs font-bold text-[#E5C158] shrink-0 cursor-pointer"
                      >
                        List Dekhun
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(liveRedExpenseAlerts.length > 0
                        ? liveRedExpenseAlerts
                        : currentExpenseAlerts.upcomingAlerts
                      ).map((r) => (
                        <button
                          key={`home-pay-${r.month}-${r.item.id}`}
                          type="button"
                          onClick={() => setQuickPayRow(r)}
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#E2136E] hover:brightness-110 text-white text-xs font-extrabold cursor-pointer"
                        >
                          {r.item.name} — bKash Pay
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mistiri Daily Attendance Alert ("Sonkhet") */}
                {state.mistiris.length > 0 && (
                  <div
                    className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 ${
                      mistiriAlerts.todayMissing.length > 0
                        ? 'bg-[#211A0E] border-amber-500/60'
                        : 'bg-[#09281D] border-emerald-500/45'
                    }`}
                  >
                    {mistiriAlerts.todayMissing.length > 0 ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>
                                Ajker Mistiri Hajira Miss / Baki ({mistiriAlerts.todayMissing.length} jon)
                              </span>
                            </p>
                            <p className="text-xs text-[#CBE0D5] mt-0.5">
                              {mistiriAlerts.todayMissing.map((m) => m.name).join(', ')} — ajke Present na Absent dewa hoyni
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPrefillMistiriId(mistiriAlerts.todayMissing[0].id)}
                            className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-[#061912] text-xs font-extrabold cursor-pointer shrink-0 hover:brightness-105"
                          >
                            Hajira Din
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {mistiriAlerts.todayMissing.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPrefillMistiriId(m.id)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-[#071D15] border border-amber-500/40 text-xs font-bold text-amber-200 hover:border-amber-300 cursor-pointer"
                            >
                              {m.name} · Din
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>
                            Ajker sob mistiri-r hajira complete ({mistiriAlerts.todayPresent.length} Present ·{' '}
                            {mistiriAlerts.todayAbsent.length} Absent)
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateSection('mistiri-chart')}
                          className="text-xs font-bold text-[#E5C158] hover:underline shrink-0 cursor-pointer"
                        >
                          Dekhun
                        </button>
                      </div>
                    )}

                    {mistiriAlerts.yesterdayMissed.length > 0 && (
                      <p className="text-[11px] font-semibold text-amber-200/90 pt-1.5 border-t border-white/10">
                        Gotokal ({formatDateShort(mistiriAlerts.yesterdayISO)}) miss:{' '}
                        {mistiriAlerts.yesterdayMissed.map((m) => m.name).join(', ')}
                      </p>
                    )}
                  </div>
                )}

                <EntryForm
                  state={state}
                  entryType={entryType}
                  onEntryTypeChange={setEntryType}
                  prefillPayment={prefillPayment}
                  onClearPrefill={() => setPrefillPayment(null)}
                  prefillMistiriId={prefillMistiriId}
                  onClearMistiriPrefill={() => setPrefillMistiriId(null)}
                  onAddEntry={handleAddEntry}
                  onQuickAddCustomer={handleAddCustomer}
                  onQuickAddMistiri={handleAddMistiri}
                  onQuickAddMohajon={handleAddMohajon}
                  onQuickAddBank={handleAddBank}
                  onQuickAddBari={handleAddBari}
                  onQuickAddDoinikName={handleAddDoinikName}
                  onToggleMistiriPresentKey={handleToggleMistiriPresentKey}
                  onClearMistiriPresentKeys={handleClearMistiriPresentKeys}
                  onShowToast={showToast}
                />
              </div>
            )}

            {activeSection === 'mot-hisab' && (
              <MotHisabView
                state={state}
                selectedMonth={selectedMonth}
                onOpenDetail={openDetail}
                onOpenMalikerKaj={() => navigateSection('maliker-kaj')}
              />
            )}

            {activeSection === 'masher-hisab' && (
              <MasherHisabView
                state={state}
                selectedMonth={selectedMonth}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'customer-baki' && (
              <CustomerListsView
                mode="baki"
                state={state}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'customer-porishod' && (
              <CustomerListsView
                mode="porishod"
                state={state}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'doinik-khoroj' && (
              <DoinikKhorojView
                state={state}
                selectedMonth={selectedMonth}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'bari-khoroj' && (
              <BariKhorojView
                state={state}
                selectedMonth={selectedMonth}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'masik-dokan-khoroj' && (
              <MonthlyShopExpenseView
                state={state}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
                onAddItem={handleAddMonthlyExpenseItem}
                onUpdateItem={handleUpdateMonthlyExpenseItem}
                onDeleteItem={handleDeleteMonthlyExpenseItem}
                onMarkPaid={handleMarkMonthlyExpensePaid}
                onUnmarkPaid={handleUnmarkMonthlyExpensePaid}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'mistiri-chart' && (
              <MistiriChartView
                state={state}
                selectedMonth={selectedMonth}
                onAddMistiri={handleAddMistiri}
                onOpenDetail={openDetail}
                onMarkAttendance={(mistiriId) => {
                  setPrefillMistiriId(mistiriId);
                  navigateSection('entry');
                }}
              />
            )}

            {activeSection === 'mohajon-list' && (
              <MohajonListView
                state={state}
                selectedMonth={selectedMonth}
                onAddMohajon={handleAddMohajon}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'bank-loan' && (
              <BankLoanView
                state={state}
                selectedMonth={selectedMonth}
                onAddBank={handleAddBank}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'maliker-kaj' && (
              <MalikerKajView
                state={state}
                selectedMonth={selectedMonth}
                onAddKaj={handleAddKaj}
                onAddKajType={handleAddKajType}
                onAddEntry={(entry) => handleAddEntry(entry)}
                onToggleMistiriPresentKey={handleToggleMistiriPresentKey}
                onOpenDetail={openDetail}
                onShowToast={showToast}
              />
            )}

            {activeSection === 'name-list' && (
              <NameListEditView
                state={state}
                onAddCustomer={handleAddCustomer}
                onAddMistiri={handleAddMistiri}
                onAddMohajon={handleAddMohajon}
                onAddBank={handleAddBank}
                onAddBari={handleAddBari}
                onAddDoinikName={handleAddDoinikName}
                onOpenDetail={openDetail}
              />
            )}

            {activeSection === 'sob-entry' && (
              <SobEntryView
                state={state}
                selectedMonth={selectedMonth}
                onOpenDetail={openDetail}
                onRestoreState={(restored) => {
                  setState(restored);
                  persistState(restored);
                  showToast('Backup theke sob history fire asche ✅');
                }}
                onShowToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-2xl bg-[#D4AF37] text-[#061912] px-5 py-3 text-base font-extrabold shadow-2xl border border-[#F4F7F5]/20 whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {quickPayRow && (
        <BkashPayModal
          row={quickPayRow}
          initialTab="bkash"
          onClose={() => setQuickPayRow(null)}
          onUpdateItem={handleUpdateMonthlyExpenseItem}
          onMarkPaid={handleMarkMonthlyExpensePaid}
          onShowToast={showToast}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
