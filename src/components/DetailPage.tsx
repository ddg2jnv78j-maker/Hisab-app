import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Pencil,
  Save,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  Bank,
  Bari,
  BariKhorojEntry,
  Customer,
  CustomerJob,
  DoinikKhorojName,
  Entry,
  HisabState,
  MalikerKaj,
  Mistiri,
  Mohajon,
} from '../types';
import {
  computeBankStats,
  computeCustomerSummaries,
  computeDailyHisab,
  computeJobDetails,
  computeMalikerKajStats,
  computeMistiriStats,
  computeMohajonStats,
  computeMotHisab,
  describeEntry,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getMonthKey,
  getTodayISO,
  groupDoinikKhorojByName,
  isFridayISO,
  shiftDateISO,
} from '../calculations';
import { DEFAULT_KAJ_TYPES, generateId } from '../storage';

export type DetailTarget =
  | { kind: 'customer'; customerId: string }
  | { kind: 'mistiri'; mistiriId: string }
  | { kind: 'mohajon'; mohajonId: string }
  | { kind: 'bank'; bankId: string }
  | { kind: 'bari'; bariId: string }
  | { kind: 'entry'; entryId: string }
  | { kind: 'daily'; date: string }
  | {
      kind: 'doinik-name';
      khorojNameId?: string;
      nameKey: string;
      label: string;
      scope?: 'all' | 'month';
      date?: string;
    }
  | { kind: 'maliker-kaj'; kajId: string }
  | { kind: 'month'; monthKey: string }
  | {
      kind: 'mot-category';
      category:
        | 'Ai'
        | 'Customer Payment'
        | 'Doinik Khoroj'
        | 'Bari Khoroj'
        | 'Mistiri Taka'
        | 'Mohajon Joma'
        | 'Bank Kisti'
        | 'Customer Pawna'
        | 'Mohajon Dena'
        | 'Mistiri Pabe'
        | 'Bank Dena';
    };

interface DetailPageProps {
  target: DetailTarget;
  state: HisabState;
  selectedMonth: string;
  onBack: () => void;
  onOpenDetail: (next: DetailTarget) => void;
  onGoToPayment: (customerId: string, jobId: string) => void;
  onUpdateCustomer: (c: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onUpdateJob: (j: CustomerJob) => void;
  onDeleteJob: (jobId: string) => void;
  onUpdateMistiri: (m: Mistiri) => void;
  onDeleteMistiri: (id: string) => void;
  onUpdateMohajon: (m: Mohajon) => void;
  onDeleteMohajon: (id: string) => void;
  onUpdateBank: (b: Bank) => void;
  onDeleteBank: (id: string) => void;
  onUpdateBari: (b: Bari) => void;
  onDeleteBari: (id: string) => void;
  onUpdateDoinikName: (n: DoinikKhorojName) => void;
  onDeleteDoinikName: (id: string) => void;
  onUpdateEntry: (e: Entry) => void;
  onDeleteEntry: (id: string) => void;
  onAddEntry: (e: Entry) => void;
  onUpdateKaj: (k: MalikerKaj) => void;
  onDeleteKaj: (id: string) => void;
  onToggleMistiriPresentKey: (key: string) => void;
  onShowToast?: (msg: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DetailPage: React.FC<DetailPageProps> = ({
  target,
  state,
  selectedMonth,
  onBack,
  onOpenDetail,
  onGoToPayment,
  onUpdateCustomer,
  onDeleteCustomer,
  onUpdateJob,
  onDeleteJob,
  onUpdateMistiri,
  onDeleteMistiri,
  onUpdateMohajon,
  onDeleteMohajon,
  onUpdateBank,
  onDeleteBank,
  onUpdateBari,
  onDeleteBari,
  onUpdateDoinikName,
  onDeleteDoinikName,
  onUpdateEntry,
  onDeleteEntry,
  onAddEntry,
  onUpdateKaj,
  onDeleteKaj,
  onToggleMistiriPresentKey,
  onShowToast,
}) => {
  const inputClass =
    'w-full min-h-[46px] rounded-xl bg-[#071D15] border border-emerald-800/70 px-3.5 text-sm text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]';

  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);

  const renderEntryEditor = () => {
    if (!editingEntry) return null;
    return (
      <div className="rounded-2xl bg-[#123829] border border-[#D4AF37]/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-base font-extrabold text-[#E5C158]">
            Entry Edit ({editingEntry.type})
          </h4>
          <button
            type="button"
            onClick={() => setEditingEntry(null)}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9BB5A8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-[#CBE0D5]">Date</label>
            <input
              type="date"
              value={editingEntry.date}
              onChange={(e) =>
                setEditingEntry({
                  ...editingEntry,
                  date: e.target.value,
                  month: getMonthKey(e.target.value),
                })
              }
              className={inputClass}
            />
          </div>

          {'taka' in editingEntry && (
            <div>
              <label className="text-xs text-[#CBE0D5]">Taka</label>
              <input
                type="number"
                value={editingEntry.taka}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    taka: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-taka`}
              />
            </div>
          )}

          {editingEntry.type === 'Doinik Khoroj' && (
            <div className="sm:col-span-2">
              <label className="text-xs text-[#CBE0D5]">Khorojer Name (Kar Under-e)</label>
              <select
                value={editingEntry.khorojNameId ?? ''}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    khorojNameId: e.target.value || undefined,
                  })
                }
                className={inputClass}
              >
                <option value="">-- Name Select Korun --</option>
                {(state.doinikKhorojNames ?? []).map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {'biboron' in editingEntry && (
            <div className="sm:col-span-2">
              <label className="text-xs text-[#CBE0D5]">Biboron</label>
              <input
                type="text"
                value={editingEntry.biboron}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    biboron: e.target.value,
                  })
                }
                className={inputClass}
              />
            </div>
          )}

          {editingEntry.type === 'New Customer' && (
            <>
              <div className="sm:col-span-2">
                <label className="text-xs text-[#CBE0D5]">Kajer Biboron</label>
                <input
                  type="text"
                  value={editingEntry.kajerBiboron}
                  onChange={(e) =>
                    setEditingEntry({ ...editingEntry, kajerBiboron: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs text-[#CBE0D5]">Mot Takar Kaj</label>
                <input
                  type="number"
                  value={editingEntry.motTaka}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      motTaka: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-taka`}
                />
              </div>
              <div>
                <label className="text-xs text-[#CBE0D5]">Baina</label>
                <input
                  type="number"
                  value={editingEntry.baina}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      baina: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-taka`}
                />
              </div>
            </>
          )}

          {editingEntry.type === 'Mistiri Present / Absent' && (
            <>
              <div>
                <label className="text-xs text-[#CBE0D5]">Status</label>
                <select
                  value={editingEntry.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as 'Present' | 'Absent';
                    setEditingEntry({
                      ...editingEntry,
                      status: nextStatus,
                      ...(nextStatus === 'Absent' ? { customerId: '', jobId: undefined } : {}),
                    });
                  }}
                  className={inputClass}
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>
              {editingEntry.status === 'Present' && (
                <div>
                  <label className="text-xs text-[#CBE0D5]">
                    Kar Kaj Korche (Shudhu Selected Kaj)
                  </label>
                  {(() => {
                    const activeSet = new Set(state.mistiriPresentActiveKeys ?? []);
                    const currentKey = editingEntry.malikerKajId
                      ? `malik:${editingEntry.malikerKajId}`
                      : editingEntry.jobId
                      ? `job:${editingEntry.jobId}`
                      : editingEntry.customerId
                      ? `cust:${editingEntry.customerId}`
                      : '';
                    const isVisible = (key: string) => activeSet.has(key) || key === currentKey;
                    const malikOpts = state.malikerKaj.filter((k) => isVisible(`malik:${k.id}`));
                    const jobOpts = state.jobs.filter((j) => isVisible(`job:${j.id}`));
                    const custOpts = state.customers.filter((c) => isVisible(`cust:${c.id}`));

                    return (
                      <select
                        value={currentKey}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.startsWith('malik:')) {
                            setEditingEntry({
                              ...editingEntry,
                              targetType: 'maliker-kaj',
                              malikerKajId: val.slice(6),
                              customerId: '',
                              jobId: undefined,
                            });
                          } else if (val.startsWith('job:')) {
                            const jId = val.slice(4);
                            const foundJob = state.jobs.find((j) => j.id === jId);
                            setEditingEntry({
                              ...editingEntry,
                              targetType: 'customer',
                              malikerKajId: undefined,
                              customerId: foundJob?.customerId ?? '',
                              jobId: jId,
                            });
                          } else if (val.startsWith('cust:')) {
                            setEditingEntry({
                              ...editingEntry,
                              targetType: 'customer',
                              malikerKajId: undefined,
                              customerId: val.slice(5),
                              jobId: undefined,
                            });
                          } else {
                            setEditingEntry({
                              ...editingEntry,
                              targetType: undefined,
                              malikerKajId: undefined,
                              customerId: '',
                              jobId: undefined,
                            });
                          }
                        }}
                        className={inputClass}
                      >
                        <option value="">-- Selected Kaj Select Korun --</option>
                        {malikOpts.length > 0 && (
                          <optgroup label="Maliker Kaj">
                            {malikOpts.map((k) => (
                              <option key={k.id} value={`malik:${k.id}`}>
                                Maliker Kaj: {k.name}
                                {k.jaiga ? ` (${k.jaiga})` : ''}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {jobOpts.length > 0 && (
                          <optgroup label="Customer-er Kaj">
                            {jobOpts.map((j) => {
                              const cn = state.customers.find((c) => c.id === j.customerId)?.name ?? 'Customer';
                              return (
                                <option key={j.id} value={`job:${j.id}`}>
                                  {cn} — {j.kajerBiboron}
                                </option>
                              );
                            })}
                          </optgroup>
                        )}
                        {custOpts.length > 0 && (
                          <optgroup label="Customer Name">
                            {custOpts.map((c) => (
                              <option key={c.id} value={`cust:${c.id}`}>
                                {c.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    );
                  })()}
                </div>
              )}
            </>
          )}

          {editingEntry.type === 'Mohajon' && (
            <>
              <div>
                <label className="text-xs text-[#CBE0D5]">Memo No</label>
                <input
                  type="text"
                  value={editingEntry.memoNo}
                  onChange={(e) => setEditingEntry({ ...editingEntry, memoNo: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs text-[#CBE0D5]">Baki Taka</label>
                <input
                  type="number"
                  value={editingEntry.bakiTaka}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      bakiTaka: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-taka`}
                />
              </div>
              <div>
                <label className="text-xs text-[#CBE0D5]">Joma Taka</label>
                <input
                  type="number"
                  value={editingEntry.jomaTaka}
                  onChange={(e) =>
                    setEditingEntry({
                      ...editingEntry,
                      jomaTaka: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${inputClass} font-taka`}
                />
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onUpdateEntry(editingEntry);
            setEditingEntry(null);
          }}
          className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Update Save Korun</span>
        </button>
      </div>
    );
  };

  const renderEntryRows = (entries: Entry[], emptyLabel = 'Kono hisab entry nei.') => {
    if (entries.length === 0) {
      return (
        <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-5 text-center text-sm text-[#9BB5A8]">
          {emptyLabel}
        </div>
      );
    }
    return (
      <div className="divide-y divide-emerald-900/60 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 overflow-hidden">
        {entries.map((e) => {
          const desc = describeEntry(e, state);
          return (
            <div key={e.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#E5C158]">
                  {e.type} · {formatDateShort(e.date)}
                </p>
                <p className="text-base font-bold text-[#F4F7F5] break-words mt-0.5">{desc.title}</p>
                <p className="text-xs text-[#9BB5A8] break-words">{desc.subtitle}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-sm font-extrabold font-taka mr-1 ${
                    desc.isPositive === true
                      ? 'text-emerald-400'
                      : desc.isPositive === false
                      ? 'text-rose-300'
                      : 'text-[#F4F7F5]'
                  }`}
                >
                  {desc.amountText}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingEntry(e)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] text-[#E5C158] hover:bg-[#123829] cursor-pointer"
                  aria-label="Edit entry"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(e.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] text-[#9BB5A8] hover:text-rose-400 cursor-pointer"
                  aria-label="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0D2C20] border border-[#D4AF37]/40 text-sm font-bold text-[#E5C158] inline-flex items-center gap-1.5 hover:bg-[#123829] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Agor Page-e Fire Jan</span>
        </button>
      </div>

      {renderEntryEditor()}

      {target.kind === 'customer' && (
        <CustomerDetailBody
          customerId={target.customerId}
          state={state}
          inputClass={inputClass}
          onUpdateCustomer={onUpdateCustomer}
          onDeleteCustomer={(id) => {
            onDeleteCustomer(id);
            onBack();
          }}
          onUpdateJob={onUpdateJob}
          onDeleteJob={onDeleteJob}
          onGoToPayment={onGoToPayment}
          onToggleMistiriPresentKey={onToggleMistiriPresentKey}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'mistiri' && (
        <MistiriDetailBody
          mistiriId={target.mistiriId}
          state={state}
          selectedMonth={selectedMonth}
          inputClass={inputClass}
          onUpdateMistiri={onUpdateMistiri}
          onDeleteMistiri={(id) => {
            onDeleteMistiri(id);
            onBack();
          }}
          onEditEntry={(e) => setEditingEntry(e)}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'mohajon' && (
        <MohajonDetailBody
          mohajonId={target.mohajonId}
          state={state}
          selectedMonth={selectedMonth}
          inputClass={inputClass}
          onUpdateMohajon={onUpdateMohajon}
          onDeleteMohajon={(id) => {
            onDeleteMohajon(id);
            onBack();
          }}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'bank' && (
        <BankDetailBody
          bankId={target.bankId}
          state={state}
          inputClass={inputClass}
          onUpdateBank={onUpdateBank}
          onDeleteBank={(id) => {
            onDeleteBank(id);
            onBack();
          }}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'bari' && (
        <BariDetailBody
          bariId={target.bariId}
          state={state}
          selectedMonth={selectedMonth}
          inputClass={inputClass}
          onUpdateBari={onUpdateBari}
          onDeleteBari={(id) => {
            onDeleteBari(id);
            onBack();
          }}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'entry' && (
        <SingleEntryDetailBody
          entryId={target.entryId}
          state={state}
          onEditEntry={(e) => setEditingEntry(e)}
          onDeleteEntry={(id) => {
            onDeleteEntry(id);
            onBack();
          }}
        />
      )}

      {target.kind === 'daily' && (
        <DailyDetailBody
          initialDate={target.date}
          state={state}
          inputClass={inputClass}
          onOpenDetail={onOpenDetail}
          onEditEntry={(e) => setEditingEntry(e)}
          onDeleteEntry={onDeleteEntry}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'maliker-kaj' && (
        <MalikerKajDetailBody
          kajId={target.kajId}
          state={state}
          inputClass={inputClass}
          onAddEntry={onAddEntry}
          onUpdateKaj={onUpdateKaj}
          onDeleteKaj={(id) => {
            onDeleteKaj(id);
            onBack();
          }}
          onToggleMistiriPresentKey={onToggleMistiriPresentKey}
          onShowToast={onShowToast}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'month' && (
        <MonthDetailBody
          monthKey={target.monthKey}
          state={state}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'doinik-name' && (
        <DoinikNameDetailBody
          khorojNameId={target.khorojNameId}
          nameKey={target.nameKey}
          label={target.label}
          initialScope={target.scope}
          initialDate={target.date}
          state={state}
          selectedMonth={selectedMonth}
          inputClass={inputClass}
          onUpdateDoinikName={onUpdateDoinikName}
          onDeleteDoinikName={(id) => {
            onDeleteDoinikName(id);
            onBack();
          }}
          renderEntryRows={renderEntryRows}
        />
      )}

      {target.kind === 'mot-category' && (
        <MotCategoryDetailBody
          category={target.category}
          state={state}
          selectedMonth={selectedMonth}
          onOpenDetail={onOpenDetail}
          renderEntryRows={renderEntryRows}
        />
      )}
    </div>
  );
};

/* ---------------- Customer Detail ---------------- */
const CustomerDetailBody: React.FC<{
  customerId: string;
  state: HisabState;
  inputClass: string;
  onUpdateCustomer: (c: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onUpdateJob: (j: CustomerJob) => void;
  onDeleteJob: (jobId: string) => void;
  onGoToPayment: (customerId: string, jobId: string) => void;
  onToggleMistiriPresentKey: (key: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  customerId,
  state,
  inputClass,
  onUpdateCustomer,
  onDeleteCustomer,
  onUpdateJob,
  onDeleteJob,
  onGoToPayment,
  onToggleMistiriPresentKey,
  renderEntryRows,
}) => {
  const customer = state.customers.find((c) => c.id === customerId);
  const summary = useMemo(
    () => computeCustomerSummaries(state).find((s) => s.customer.id === customerId),
    [state, customerId]
  );

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(customer?.name ?? '');
  const [editingJob, setEditingJob] = useState<CustomerJob | null>(null);
  const todayISO = getTodayISO();

  if (!customer || !summary) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Customer pawa jayni.
      </div>
    );
  }

  const jobs = state.jobs
    .filter((j) => j.customerId === customerId)
    .map((j) => computeJobDetails(j, state, todayISO))
    .sort((a, b) => b.job.date.localeCompare(a.job.date));

  const relatedEntries = state.entries
    .filter(
      (e) =>
        (e.type === 'Customer Payment' && e.customerId === customerId) ||
        (e.type === 'Mistiri Present / Absent' && e.customerId === customerId) ||
        (e.type === 'Mohajon' && e.targetType === 'customer' && e.customerId === customerId)
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const isLab = summary.labLoss >= 0;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editingName ? (
            <div className="w-full flex flex-wrap gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) onUpdateCustomer({ id: customer.id, name: nameDraft.trim() });
                  setEditingName(false);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="min-h-[46px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-extrabold text-[#E5C158]">{customer.name}</h2>
                <p className="text-xs text-[#9BB5A8]">Mot Kaj: {summary.jobCount} ti</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(customer.name);
                    setEditingName(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Name Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomer(customer.id)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete customer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Kajer Taka</p>
            <p className="text-lg font-extrabold font-taka text-[#F4F7F5]">
              {formatTaka(summary.motKajTaka)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Joma</p>
            <p className="text-lg font-extrabold font-taka text-emerald-400">
              {formatTaka(summary.motJoma)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Baki</p>
            <p className="text-lg font-extrabold font-taka text-[#E5C158]">
              {formatTaka(summary.motBaki)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mal Gelo</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(summary.malKhoroj)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mistiri Khoroj</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(summary.mistiriKhoroj)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">{isLab ? 'Lab (+)' : 'Loss (-)'}</p>
            <p
              className={`text-lg font-extrabold font-taka ${
                isLab ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatTaka(summary.labLoss, true)}
            </p>
          </div>
        </div>
      </div>

      {editingJob && (
        <div className="rounded-2xl bg-[#123829] border border-[#D4AF37]/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-extrabold text-[#E5C158]">Kaj Edit Korun</h4>
            <button
              type="button"
              onClick={() => setEditingJob(null)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9BB5A8] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs text-[#CBE0D5]">Kajer Biboron</label>
              <input
                type="text"
                value={editingJob.kajerBiboron}
                onChange={(e) => setEditingJob({ ...editingJob, kajerBiboron: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs text-[#CBE0D5]">Mot Takar Kaj</label>
              <input
                type="number"
                value={editingJob.motTaka}
                onChange={(e) =>
                  setEditingJob({
                    ...editingJob,
                    motTaka: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-taka`}
              />
            </div>
            <div>
              <label className="text-xs text-[#CBE0D5]">Baina</label>
              <input
                type="number"
                value={editingJob.baina}
                onChange={(e) =>
                  setEditingJob({
                    ...editingJob,
                    baina: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`${inputClass} font-taka`}
              />
            </div>
            <div>
              <label className="text-xs text-[#CBE0D5]">Delivery Date</label>
              <input
                type="date"
                value={editingJob.deliveryDate}
                onChange={(e) => setEditingJob({ ...editingJob, deliveryDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-xs text-[#CBE0D5]">Kothai Delivery</label>
              <input
                type="text"
                value={editingJob.kothaiDelivery}
                onChange={(e) => setEditingJob({ ...editingJob, kothaiDelivery: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateJob(editingJob);
              setEditingJob(null);
            }}
            className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Kaj Update Korun
          </button>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">Sob Kaj ({jobs.length})</h3>
        {jobs.length === 0 ? (
          <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-5 text-center text-sm text-[#9BB5A8]">
            Kono kaj nei.
          </div>
        ) : (
          jobs.map((d) => {
            const jobLab = d.labLoss >= 0;
            const isOverdue = d.deliveryStatus === 'overdue';
            const isToday = d.deliveryStatus === 'today';
            const isSettled = d.deliveryStatus === 'settled';
            return (
              <div
                key={d.job.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  isOverdue
                    ? 'bg-[#211517] border-rose-500/60'
                    : isToday
                    ? 'bg-[#1F1F12] border-[#D4AF37]/70'
                    : 'bg-[#0D2C20] border-emerald-900/70'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-extrabold text-[#F4F7F5]">{d.job.kajerBiboron}</h4>
                    <p className="text-xs text-[#9BB5A8]">
                      Order: {formatDateShort(d.job.date)} · Delivery: {formatDateShort(d.job.deliveryDate)}
                      {d.job.kothaiDelivery ? ` · ${d.job.kothaiDelivery}` : ''}
                    </p>
                    {(isOverdue || isToday) && (
                      <p
                        className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${
                          isOverdue ? 'text-rose-300' : 'text-[#E5C158]'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{isOverdue ? 'Delivery Par Hoye Geche' : 'Ajke Delivery'}</span>
                      </p>
                    )}
                    {isSettled && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Porishod ✓</span>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingJob(d.job)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#071D15] text-[#E5C158] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteJob(d.job.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] text-[#9BB5A8] hover:text-rose-400 cursor-pointer"
                      aria-label="Delete job"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-900/60 text-xs sm:text-sm">
                  <div>
                    <p className="text-xs text-[#9BB5A8]">Mot</p>
                    <p className="font-bold font-taka">{formatTaka(d.job.motTaka)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9BB5A8]">Baina + Joma</p>
                    <p className="font-bold font-taka text-emerald-400">{formatTaka(d.motJoma)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9BB5A8]">Baki</p>
                    <p className="font-extrabold font-taka text-[#E5C158]">{formatTaka(d.baki)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-900/50 text-xs sm:text-sm">
                  <div>
                    <p className="text-xs text-[#9BB5A8]">Kot Takar Mal Gelo</p>
                    <p className="font-bold font-taka text-rose-300">{formatTaka(d.malKhoroj)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9BB5A8]">Mistiri Khoroj</p>
                    <p className="font-bold font-taka text-rose-300">{formatTaka(d.mistiriKhoroj)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9BB5A8]">{jobLab ? 'Lab (+)' : 'Loss (-)'}</p>
                    <p
                      className={`font-extrabold font-taka ${
                        jobLab ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatTaka(d.labLoss, true)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {d.baki > 0 && (
                    <button
                      type="button"
                      onClick={() => onGoToPayment(customer.id, d.job.id)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#061912] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" /> Payment Nin
                    </button>
                  )}
                  {(() => {
                    const key = `job:${d.job.id}`;
                    const isShown = (state.mistiriPresentActiveKeys ?? []).includes(key);
                    return (
                      <button
                        type="button"
                        onClick={() => onToggleMistiriPresentKey(key)}
                        className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                          isShown
                            ? 'bg-emerald-700/70 border-emerald-400 text-white'
                            : 'bg-[#071D15] border-emerald-800/70 text-[#CBE0D5]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {isShown ? 'Mistiri Present-e: ON' : 'Mistiri Present-e Dekhan'}
                        </span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Joma, Mal o Mistiri Hisab ({relatedEntries.length})
        </h3>
        {renderEntryRows(relatedEntries, 'Kono payment ba khoroj entry nei.')}
      </div>
    </div>
  );
};

/* ---------------- Mistiri Detail ---------------- */
const MistiriDetailBody: React.FC<{
  mistiriId: string;
  state: HisabState;
  selectedMonth: string;
  inputClass: string;
  onUpdateMistiri: (m: Mistiri) => void;
  onDeleteMistiri: (id: string) => void;
  onEditEntry: (e: Entry) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  mistiriId,
  state,
  selectedMonth,
  inputClass,
  onUpdateMistiri,
  onDeleteMistiri,
  onEditEntry,
  renderEntryRows,
}) => {
  const mistiri = state.mistiris.find((m) => m.id === mistiriId);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(mistiri?.name ?? '');
  const [betonDraft, setBetonDraft] = useState(String(mistiri?.doinikBeton ?? 0));

  const monthDays = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split('-');
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    const totalDays = new Date(year, monthIdx + 1, 0).getDate();
    const list: { iso: string; dayNum: number; weekday: string }[] = [];
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${selectedMonth}-${String(d).padStart(2, '0')}`;
      const wd = WEEKDAYS[new Date(year, monthIdx, d).getDay()];
      list.push({ iso, dayNum: d, weekday: wd });
    }
    return list;
  }, [selectedMonth]);

  if (!mistiri) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Mistiri pawa jayni.
      </div>
    );
  }

  const statsMonth = computeMistiriStats(mistiri, state, selectedMonth);
  const entries = state.entries
    .filter(
      (e) =>
        (e.type === 'Mistiri Present / Absent' || e.type === 'Mistiri Taka') &&
        e.mistiriId === mistiriId &&
        e.month === selectedMonth
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const customerName = (id: string) =>
    state.customers.find((c) => c.id === id)?.name ?? 'Customer';

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editing ? (
            <div className="w-full flex flex-wrap gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Mistiri Name"
                className={`${inputClass} flex-1 min-w-[140px]`}
              />
              <input
                type="number"
                value={betonDraft}
                onChange={(e) => setBetonDraft(e.target.value)}
                placeholder="Doinik Beton"
                className={`${inputClass} w-32 font-taka`}
              />
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) {
                    onUpdateMistiri({
                      id: mistiri.id,
                      name: nameDraft.trim(),
                      doinikBeton: Math.max(0, Number(betonDraft) || 0),
                    });
                  }
                  setEditing(false);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[46px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-extrabold text-[#E5C158]">{mistiri.name}</h2>
                <p className="text-sm text-[#9BB5A8]">
                  {formatMonthLabel(selectedMonth)} · Doinik Beton:{' '}
                  <span className="font-taka font-bold text-[#F4F7F5]">
                    {formatTaka(mistiri.doinikBeton)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(mistiri.name);
                    setBetonDraft(String(mistiri.doinikBeton));
                    setEditing(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Name / Beton Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMistiri(mistiri.id)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete mistiri"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Present Din</p>
            <p className="text-lg font-extrabold font-taka text-emerald-400">
              {statsMonth.presentDin} din
            </p>
            {statsMonth.autoFridayPresentDin > 0 && (
              <p className="text-[11px] font-bold text-emerald-300">
                +{statsMonth.autoFridayPresentDin} Shukrobar Auto
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Absent Din</p>
            <p className="text-lg font-extrabold font-taka text-rose-400">
              {statsMonth.absentDin} din
            </p>
            {statsMonth.autoFridayAbsentDin > 0 && (
              <p className="text-[11px] font-bold text-rose-300">
                +{statsMonth.autoFridayAbsentDin} Shukrobar Kata
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Present Babod Pabe</p>
            <p className="text-lg font-extrabold font-taka text-emerald-400">
              {formatTaka(statsMonth.presentBabodPabe)}
            </p>
            <p className="text-[11px] text-[#9BB5A8] font-taka">
              Mot {statsMonth.totalPayableDin} din × {formatTaka(mistiri.doinikBeton)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Absent Babod Kata</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(statsMonth.absentBabodKata)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Taka Nilo</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(statsMonth.takaNilo)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Ekhon Pabe</p>
            <p className="text-lg font-extrabold font-taka text-[#E5C158]">
              {formatTaka(statsMonth.ekhonPabe)}
            </p>
          </div>
        </div>
      </div>

      {/* Monthly Calendar Chart */}
      <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 overflow-hidden">
        <div className="px-4 py-3 border-b border-emerald-900/70">
          <h3 className="text-base font-extrabold text-[#F4F7F5]">
            Masik Hajira Chart ({formatMonthLabel(selectedMonth)})
          </h3>
        </div>
        <div className="divide-y divide-emerald-900/50">
          {monthDays.map((day) => {
            const todayISO = getTodayISO();
            const dayEntries = statsMonth.attendanceByDate[day.iso] ?? [];
            const latest = dayEntries[dayEntries.length - 1];
            const autoFri = !latest ? statsMonth.autoFridayByDate[day.iso] : undefined;
            const isFri = isFridayISO(day.iso);
            const isPresent = latest?.status === 'Present';
            const isAbsent = latest?.status === 'Absent';
            const isToday = day.iso === todayISO;
            const isPastOrToday = day.iso <= todayISO;

            return (
              <div
                key={day.iso}
                className={`px-4 py-2.5 flex items-center justify-between gap-3 text-sm ${
                  autoFri?.status === 'Present'
                    ? 'bg-emerald-950/35'
                    : autoFri?.status === 'Absent'
                    ? 'bg-rose-950/30'
                    : !latest && isToday && !isFri
                    ? 'bg-amber-950/30'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-16 shrink-0 font-taka font-bold ${
                      isToday
                        ? 'text-[#E5C158]'
                        : isFri
                        ? 'text-emerald-300'
                        : 'text-[#CBE0D5]'
                    }`}
                  >
                    {String(day.dayNum).padStart(2, '0')} {day.weekday}
                  </span>
                  {latest ? (
                    <button
                      type="button"
                      onClick={() => onEditEntry(latest)}
                      className="text-[#F4F7F5] hover:text-[#E5C158] font-medium truncate text-left cursor-pointer"
                    >
                      {isPresent
                        ? dayEntries
                            .filter((e) => e.status === 'Present')
                            .map((e) => {
                              if (e.malikerKajId) {
                                const k = state.malikerKaj.find((x) => x.id === e.malikerKajId);
                                return k ? `Maliker Kaj: ${k.name}` : 'Maliker Kaj';
                              }
                              return e.customerId ? customerName(e.customerId) : 'Present';
                            })
                            .join(', ') || 'Present'
                        : 'Absent'}
                    </button>
                  ) : autoFri ? (
                    <span
                      className={`text-xs font-bold ${
                        autoFri.status === 'Present' ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {autoFri.status === 'Present'
                        ? `Shukrobar Auto (${autoFri.reason})`
                        : `Shukrobar Kata (${autoFri.reason})`}
                    </span>
                  ) : isFri ? (
                    <span className="text-[#9BB5A8] text-xs">Shukrobar Chuti</span>
                  ) : isPastOrToday ? (
                    <span className="text-amber-300 text-xs font-semibold">
                      {isToday ? 'Ajke hajira baki' : 'Hajira dewa hoyni'}
                    </span>
                  ) : (
                    <span className="text-[#6D8B7D] text-xs">Faka</span>
                  )}
                </div>

                <div className="shrink-0">
                  {isPresent && (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                      <Check className="w-4 h-4" /> Present ✓
                    </span>
                  )}
                  {isAbsent && (
                    <span className="inline-flex items-center gap-1 font-bold text-rose-400">
                      <X className="w-4 h-4" /> Absent ✗
                    </span>
                  )}
                  {!latest && autoFri?.status === 'Present' && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400 font-taka">
                      Auto ✓ +{formatTaka(mistiri.doinikBeton)}
                    </span>
                  )}
                  {!latest && autoFri?.status === 'Absent' && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-400">
                      Auto Kata ✗
                    </span>
                  )}
                  {!latest && !autoFri && isFri && (
                    <span className="text-xs text-[#9BB5A8]">Chuti</span>
                  )}
                  {!latest && !autoFri && !isFri && isPastOrToday && (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5" /> Miss
                    </span>
                  )}
                  {!latest && !autoFri && !isFri && !isPastOrToday && (
                    <span className="text-xs text-[#6D8B7D]">—</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          {formatMonthLabel(selectedMonth)}-er Sob Hajira o Taka ({entries.length})
        </h3>
        {renderEntryRows(entries, 'Ei mase kono hajira ba taka neyar hisab nei.')}
      </div>
    </div>
  );
};

/* ---------------- Mohajon Detail ---------------- */
const MohajonDetailBody: React.FC<{
  mohajonId: string;
  state: HisabState;
  selectedMonth: string;
  inputClass: string;
  onUpdateMohajon: (m: Mohajon) => void;
  onDeleteMohajon: (id: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  mohajonId,
  state,
  selectedMonth,
  inputClass,
  onUpdateMohajon,
  onDeleteMohajon,
  renderEntryRows,
}) => {
  const mohajon = state.mohajons.find((m) => m.id === mohajonId);
  const [editing, setEditing] = useState(false);
  const [dokan, setDokan] = useState(mohajon?.dokanName ?? '');
  const [person, setPerson] = useState(mohajon?.mohajonerName ?? '');
  const [purber, setPurber] = useState(String(mohajon?.purberBaki ?? 0));

  if (!mohajon) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Mohajon pawa jayni.
      </div>
    );
  }

  const stats = computeMohajonStats(mohajon, state, selectedMonth);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editing ? (
            <div className="w-full space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={dokan}
                  onChange={(e) => setDokan(e.target.value)}
                  placeholder="Dokaner Name"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={person}
                  onChange={(e) => setPerson(e.target.value)}
                  placeholder="Mohajoner Name"
                  className={inputClass}
                />
                <input
                  type="number"
                  value={purber}
                  onChange={(e) => setPurber(e.target.value)}
                  placeholder="Purber Baki"
                  className={`${inputClass} font-taka`}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (dokan.trim()) {
                      onUpdateMohajon({
                        id: mohajon.id,
                        dokanName: dokan.trim(),
                        mohajonerName: person.trim() || dokan.trim(),
                        purberBaki: Math.max(0, Number(purber) || 0),
                      });
                    }
                    setEditing(false);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-extrabold text-[#E5C158]">{mohajon.dokanName}</h2>
                <p className="text-sm text-[#9BB5A8]">Mohajon: {mohajon.mohajonerName}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDokan(mohajon.dokanName);
                    setPerson(mohajon.mohajonerName);
                    setPurber(String(mohajon.purberBaki));
                    setEditing(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Mohajon Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMohajon(mohajon.id)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete mohajon"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Purber Baki</p>
            <p className="text-base font-bold font-taka">{formatTaka(mohajon.purberBaki)}</p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Mal Baki</p>
            <p className="text-base font-bold font-taka text-rose-300">
              {formatTaka(stats.motMalBaki)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Joma</p>
            <p className="text-base font-bold font-taka text-emerald-400">
              {formatTaka(stats.motJoma)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Ekhon Pabe</p>
            <p className="text-lg font-extrabold font-taka text-[#E5C158]">
              {formatTaka(stats.ekhonPabe)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Sob Memo Hisab ({stats.memosAll.length})
        </h3>
        {renderEntryRows(stats.memosAll, 'Kono memo nei.')}
      </div>
    </div>
  );
};

/* ---------------- Bank Detail ---------------- */
const BankDetailBody: React.FC<{
  bankId: string;
  state: HisabState;
  inputClass: string;
  onUpdateBank: (b: Bank) => void;
  onDeleteBank: (id: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({ bankId, state, inputClass, onUpdateBank, onDeleteBank, renderEntryRows }) => {
  const bank = state.banks.find((b) => b.id === bankId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Bank | null>(bank ?? null);

  if (!bank) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Bank pawa jayni.
      </div>
    );
  }

  const stats = computeBankStats(bank, state);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editing && draft ? (
            <div className="w-full space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Bank Name"
                  className={inputClass}
                />
                <input
                  type="number"
                  value={draft.motLoan}
                  onChange={(e) =>
                    setDraft({ ...draft, motLoan: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Mot Loan"
                  className={`${inputClass} font-taka`}
                />
                <input
                  type="number"
                  value={draft.kistiKoita}
                  onChange={(e) =>
                    setDraft({ ...draft, kistiKoita: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Kisti Koita"
                  className={`${inputClass} font-taka`}
                />
                <input
                  type="number"
                  value={draft.protiKisti}
                  onChange={(e) =>
                    setDraft({ ...draft, protiKisti: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Proti Kisti"
                  className={`${inputClass} font-taka`}
                />
                <select
                  value={draft.frequency}
                  onChange={(e) =>
                    setDraft({ ...draft, frequency: e.target.value as 'Mase' | 'Soptahe' })
                  }
                  className={inputClass}
                >
                  <option value="Mase">Mase Kisti</option>
                  <option value="Soptahe">Soptahe Kisti</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (draft.name.trim()) onUpdateBank({ ...draft, name: draft.name.trim() });
                    setEditing(false);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-extrabold text-[#E5C158]">{bank.name}</h2>
                <p className="text-sm text-[#9BB5A8]">
                  {bank.frequency} Kisti · Proti Kisti: {formatTaka(bank.protiKisti)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(bank);
                    setEditing(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Bank Loan Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBank(bank.id)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete bank"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-[#9BB5A8] mb-1.5">
            <span>Porishod Progress</span>
            <span className="font-taka font-bold text-[#E5C158]">{stats.progressPct}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-[#071D15] overflow-hidden border border-emerald-900/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all"
              style={{ width: `${stats.progressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Loan</p>
            <p className="text-base font-bold font-taka">{formatTaka(stats.totalPayable)}</p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Kisti Dilam Koita</p>
            <p className="text-base font-bold font-taka text-emerald-400">
              {stats.kistiDilamKoita} / {bank.kistiKoita}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Dilam</p>
            <p className="text-base font-bold font-taka text-emerald-400">
              {formatTaka(stats.motDilam)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Baki Kisti Koita Pabe</p>
            <p className="text-base font-bold font-taka text-[#E5C158]">
              {stats.bakiKistiKoita} ta
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Baki Taka Pabe</p>
            <p className="text-lg font-extrabold font-taka text-rose-300">
              {formatTaka(stats.bakiTakaPabe)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Sob Kisti Joma History ({stats.entriesAll.length})
        </h3>
        {renderEntryRows(stats.entriesAll, 'Ekhono kono kisti joma dewa hoyni.')}
      </div>
    </div>
  );
};

/* ---------------- Bari Detail ---------------- */
const BariDetailBody: React.FC<{
  bariId: string;
  state: HisabState;
  selectedMonth: string;
  inputClass: string;
  onUpdateBari: (b: Bari) => void;
  onDeleteBari: (id: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  bariId,
  state,
  selectedMonth,
  inputClass,
  onUpdateBari,
  onDeleteBari,
  renderEntryRows,
}) => {
  const bari = state.baris.find((b) => b.id === bariId);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(bari?.name ?? '');

  if (!bari) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Bari pawa jayni.
      </div>
    );
  }

  const allEntries = state.entries
    .filter((e): e is BariKhorojEntry => e.type === 'Bari Khoroj' && e.bariId === bariId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const monthTotal = allEntries
    .filter((e) => e.month === selectedMonth)
    .reduce((s, e) => s + e.taka, 0);
  const allTotal = allEntries.reduce((s, e) => s + e.taka, 0);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {editing ? (
            <div className="w-full flex flex-wrap gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={() => {
                  if (nameDraft.trim()) onUpdateBari({ id: bari.id, name: nameDraft.trim() });
                  setEditing(false);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[46px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-extrabold text-[#E5C158]">{bari.name}</h2>
                <p className="text-xs text-[#9BB5A8]">Bari Khorojer Hisab</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(bari.name);
                    setEditing(true);
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Name Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBari(bari.id)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                  aria-label="Delete bari"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">{formatMonthLabel(selectedMonth)} Khoroj</p>
            <p className="text-xl font-extrabold font-taka text-rose-300">
              {formatTaka(monthTotal)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Sob Mas Milai</p>
            <p className="text-xl font-extrabold font-taka text-[#E5C158]">
              {formatTaka(allTotal)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Sob Bari Khoroj ({allEntries.length})
        </h3>
        {renderEntryRows(allEntries, 'Ei barite kono khoroj nei.')}
      </div>
    </div>
  );
};

/* ---------------- Single Entry Detail ---------------- */
const SingleEntryDetailBody: React.FC<{
  entryId: string;
  state: HisabState;
  onEditEntry: (e: Entry) => void;
  onDeleteEntry: (id: string) => void;
}> = ({ entryId, state, onEditEntry, onDeleteEntry }) => {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Entry pawa jayni.
      </div>
    );
  }
  const desc = describeEntry(entry, state);

  return (
    <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
      <div>
        <p className="text-xs font-bold text-[#E5C158]">
          {entry.type} · {formatDateShort(entry.date)}
        </p>
        <h2 className="text-2xl font-extrabold text-[#F4F7F5] mt-1">{desc.title}</h2>
        <p className="text-sm text-[#CBE0D5] mt-1">{desc.subtitle}</p>
        <p className="text-2xl font-extrabold font-taka text-[#E5C158] mt-3">{desc.amountText}</p>
      </div>

      <div className="flex flex-wrap gap-3 pt-3 border-t border-emerald-900/60">
        <button
          type="button"
          onClick={() => onEditEntry(entry)}
          className="min-h-[46px] px-5 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-4 h-4" /> Edit Korun
        </button>
        <button
          type="button"
          onClick={() => onDeleteEntry(entry.id)}
          className="min-h-[46px] px-5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" /> Delete Korun
        </button>
      </div>
    </div>
  );
};

/* ---------------- Maliker Kaj Detail ---------------- */
const MalikerKajDetailBody: React.FC<{
  kajId: string;
  state: HisabState;
  inputClass: string;
  onAddEntry: (e: Entry) => void;
  onUpdateKaj: (k: MalikerKaj) => void;
  onDeleteKaj: (id: string) => void;
  onToggleMistiriPresentKey: (key: string) => void;
  onShowToast?: (msg: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  kajId,
  state,
  inputClass,
  onAddEntry,
  onUpdateKaj,
  onDeleteKaj,
  onToggleMistiriPresentKey,
  onShowToast,
  renderEntryRows,
}) => {
  const kaj = state.malikerKaj.find((k) => k.id === kajId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MalikerKaj | null>(kaj ?? null);
  const [mistiriId, setMistiriId] = useState('');
  const [hajiraDate, setHajiraDate] = useState(() => getTodayISO());

  if (!kaj) {
    return (
      <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
        Kaj pawa jayni.
      </div>
    );
  }

  const kajTypes = state.kajTypes && state.kajTypes.length > 0 ? state.kajTypes : DEFAULT_KAJ_TYPES;
  const isDone = kaj.status === 'done';
  const kajStats = computeMalikerKajStats(kaj, state);
  const isLab = kajStats.labLoss >= 0;
  const effectiveMistiriId =
    mistiriId && state.mistiris.some((m) => m.id === mistiriId)
      ? mistiriId
      : state.mistiris[0]?.id ?? '';
  const selectedMistiri = state.mistiris.find((m) => m.id === effectiveMistiriId);

  const handleAddHajira = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveMistiriId) return;
    const m = state.mistiris.find((x) => x.id === effectiveMistiriId);
    const d = hajiraDate || getTodayISO();
    const existingToday = state.entries.some(
      (ev) =>
        ev.type === 'Mistiri Present / Absent' &&
        ev.mistiriId === effectiveMistiriId &&
        ev.date === d
    );
    onAddEntry({
      id: generateId('ent'),
      date: d,
      month: getMonthKey(d),
      type: 'Mistiri Present / Absent',
      mistiriId: effectiveMistiriId,
      status: 'Present',
      customerId: '',
      targetType: 'maliker-kaj',
      malikerKajId: kaj.id,
      betonSnapshot: m?.doinikBeton ?? 0,
      createdAt: Date.now(),
    });
    onShowToast?.(
      existingToday
        ? `${m?.name ?? 'Mistiri'} hajira ei kaje auto bodle geche ✅`
        : `${m?.name ?? 'Mistiri'} hajira add hoyeche ✅`
    );
  };

  const updateFitOrRate = (nextFit: number, nextRate: number) => {
    if (!draft) return;
    const autoTaka = nextFit > 0 && nextRate > 0 ? Math.round(nextFit * nextRate) : draft.taka ?? 0;
    setDraft({
      ...draft,
      motFit: nextFit > 0 ? nextFit : undefined,
      ratePerFit: nextRate > 0 ? nextRate : undefined,
      taka: autoTaka,
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        {editing && draft ? (
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-[#E5C158]">Maliker Kaj Edit</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Ki kaj korechi
                </label>
                <select
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className={inputClass}
                >
                  {!kajTypes.includes(draft.name) && (
                    <option value={draft.name}>{draft.name}</option>
                  )}
                  {kajTypes.map((t) => (
                    <option key={t} value={t} className="bg-[#0D2C20] text-[#F4F7F5]">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Kajer biboron
                </label>
                <input
                  type="text"
                  value={draft.biboron}
                  onChange={(e) => setDraft({ ...draft, biboron: e.target.value })}
                  placeholder="Kajer biboron likhun"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2 rounded-xl bg-[#071D15] border border-emerald-800/70 p-3 space-y-2.5">
                <label className="block text-xs font-bold text-[#E5C158]">
                  Kajer map / hisab (Option select korun)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, fitType: 'Raining fit' })}
                    className={`min-h-[42px] rounded-xl px-1.5 text-xs font-extrabold border cursor-pointer ${
                      (draft.fitType ?? 'Skoyar fit') === 'Raining fit'
                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                        : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                    }`}
                  >
                    1. Raining fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, fitType: 'Skoyar fit' })}
                    className={`min-h-[42px] rounded-xl px-1.5 text-xs font-extrabold border cursor-pointer ${
                      (draft.fitType ?? 'Skoyar fit') === 'Skoyar fit'
                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                        : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                    }`}
                  >
                    2. Skoyar fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, fitType: 'Pic' })}
                    className={`min-h-[42px] rounded-xl px-1.5 text-xs font-extrabold border cursor-pointer ${
                      (draft.fitType ?? 'Skoyar fit') === 'Pic'
                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#061912]'
                        : 'bg-[#0D2C20] border-emerald-800/70 text-[#F4F7F5]'
                    }`}
                  >
                    3. Pic
                  </button>
                </div>
                <input
                  type="text"
                  value={draft.mapText ?? ''}
                  onChange={(e) => setDraft({ ...draft, mapText: e.target.value })}
                  placeholder={
                    draft.fitType === 'Raining fit'
                      ? 'Raining fit map likhun (jemon: 12 + 8 + 10)'
                      : draft.fitType === 'Pic'
                      ? 'Pic-er size/biboron likhun (jemon: 4x7 dorja)'
                      : 'Map likhun (jemon: 10x5, 8x4)'
                  }
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                      Mot kot {draft.fitType ?? 'Skoyar fit'}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      value={draft.motFit ?? ''}
                      onChange={(e) =>
                        updateFitOrRate(
                          Math.max(0, Number(e.target.value) || 0),
                          draft.ratePerFit ?? 0
                        )
                      }
                      placeholder={draft.fitType === 'Pic' ? 'Mot pic' : 'Mot fit'}
                      className={`${inputClass} font-taka`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                      Kot taka {draft.fitType ?? 'Skoyar fit'}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      value={draft.ratePerFit ?? ''}
                      onChange={(e) =>
                        updateFitOrRate(
                          draft.motFit ?? 0,
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      placeholder={draft.fitType === 'Pic' ? 'Rate per pic' : 'Rate per fit'}
                      className={`${inputClass} font-taka`}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Kot taka bill (Auto / Edit)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={draft.taka ?? 0}
                  onChange={(e) =>
                    setDraft({ ...draft, taka: Math.max(0, Number(e.target.value) || 0) })
                  }
                  placeholder="Kot taka bill"
                  className={`${inputClass} font-taka`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Kajer jaiga
                </label>
                <input
                  type="text"
                  value={draft.jaiga}
                  onChange={(e) => setDraft({ ...draft, jaiga: e.target.value })}
                  placeholder="Kajer jaiga"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Tarikh
                </label>
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      date: e.target.value,
                      month: getMonthKey(e.target.value),
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (draft.name.trim()) onUpdateKaj(draft);
                  setEditing(false);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] px-4 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#E5C158]">{formatDateShort(kaj.date)}</p>
              <p className="text-xs text-[#9BB5A8]">Ki kaj korechi</p>
              <h2 className="text-2xl font-extrabold text-[#F4F7F5]">{kaj.name}</h2>
              {kaj.motFit && kaj.ratePerFit && (
                <p className="text-sm font-taka font-bold text-emerald-400">
                  {kaj.motFit} {kaj.fitType ?? 'fit'} × {formatTaka(kaj.ratePerFit)} ={' '}
                  {formatTaka(Math.round(kaj.motFit * kaj.ratePerFit))}
                </p>
              )}
              {kaj.mapText && (
                <p className="text-sm text-[#CBE0D5] pt-1">
                  <span className="text-[#9BB5A8]">
                    Kajer map ({kaj.fitType ?? 'fit'}):
                  </span>{' '}
                  {kaj.mapText}
                </p>
              )}
              {kaj.biboron && (
                <p className="text-sm text-[#CBE0D5] pt-1">
                  <span className="text-[#9BB5A8]">Kajer biboron:</span> {kaj.biboron}
                </p>
              )}
              {kaj.jaiga && (
                <p className="text-sm text-[#CBE0D5]">
                  <span className="text-[#9BB5A8]">Kajer jaiga:</span> {kaj.jaiga}
                </p>
              )}
            </div>

            {/* Bill, Mistiri Khoroj, Lab/Loss Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-900/60">
              <div className="rounded-xl bg-[#071D15] border border-[#D4AF37]/35 p-3">
                <p className="text-xs text-[#9BB5A8]">Mot Kajer Bill</p>
                <p className="mt-0.5 text-2xl font-extrabold font-taka text-[#E5C158]">
                  {formatTaka(kajStats.bill)}
                </p>
              </div>
              <div className="rounded-xl bg-[#071D15] border border-rose-500/35 p-3">
                <p className="text-xs text-[#9BB5A8]">Kot Takar Mistiri Gelo</p>
                <p className="mt-0.5 text-2xl font-extrabold font-taka text-rose-300">
                  {formatTaka(kajStats.mistiriKhoroj)}
                </p>
                <p className="text-[11px] text-[#9BB5A8]">
                  {kajStats.mistiriDin} jon/din Present
                </p>
              </div>
              <div
                className={`rounded-xl bg-[#071D15] border p-3 ${
                  isLab ? 'border-emerald-500/45' : 'border-rose-500/50'
                }`}
              >
                <p className="text-xs text-[#9BB5A8]">{isLab ? 'Lab (+)' : 'Loss (-)'}</p>
                <p
                  className={`mt-0.5 text-2xl font-extrabold font-taka ${
                    isLab ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatTaka(kajStats.labLoss, true)}
                </p>
                <p className="text-[11px] text-[#9BB5A8]">Bill − Mistiri Khoroj</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-emerald-900/60">
              <button
                type="button"
                onClick={() => onUpdateKaj({ ...kaj, status: isDone ? 'pending' : 'done' })}
                className={`min-h-[46px] px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                  isDone
                    ? 'bg-emerald-700/60 text-emerald-100 border border-emerald-500/40'
                    : 'bg-[#071D15] text-[#E5C158] border border-[#D4AF37]/40'
                }`}
              >
                <Check className="w-4 h-4" /> {isDone ? 'Done ✓' : 'Pending'}
              </button>
              {(() => {
                const key = `malik:${kaj.id}`;
                const isShown = (state.mistiriPresentActiveKeys ?? []).includes(key);
                return (
                  <button
                    type="button"
                    onClick={() => onToggleMistiriPresentKey(key)}
                    className={`min-h-[46px] px-4 rounded-xl text-sm font-bold flex items-center gap-1.5 border cursor-pointer ${
                      isShown
                        ? 'bg-emerald-700/75 border-emerald-400 text-white'
                        : 'bg-[#071D15] border-emerald-800/70 text-[#CBE0D5]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>{isShown ? 'Mistiri Present-e: ON' : 'Mistiri Present-e Dekhan'}</span>
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => {
                  setDraft(kaj);
                  setEditing(true);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-[#D4AF37] text-[#061912] font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-4 h-4" /> Edit Korun
              </button>
              <button
                type="button"
                onClick={() => onDeleteKaj(kaj.id)}
                className="min-h-[46px] px-4 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 font-bold text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </>
        )}
      </div>

      {/* Add Mistiri Hajira to THIS Maliker Kaj */}
      <form
        onSubmit={handleAddHajira}
        className="rounded-2xl bg-[#0D2C20] border border-emerald-600/45 p-5 space-y-3"
      >
        <div>
          <h3 className="text-base font-extrabold text-emerald-300">
            👷 Ei Kaje Mistiri Hajira Add
          </h3>
          <p className="text-xs text-[#9BB5A8]">
            Hajira add korle mistiri-r beton auto jog hobe ar ei kajer lab/loss update hobe
          </p>
        </div>

        {state.mistiris.length === 0 ? (
          <p className="text-sm text-[#9BB5A8]">Age Mistiri nam add korun.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#CBE0D5] mb-1">
                  Mistiri Select
                </label>
                <select
                  value={effectiveMistiriId}
                  onChange={(e) => setMistiriId(e.target.value)}
                  className={inputClass}
                >
                  {state.mistiris.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#0D2C20] text-[#F4F7F5]">
                      {m.name} (Doinik Beton: {formatTaka(m.doinikBeton)})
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
                  value={hajiraDate}
                  onChange={(e) => setHajiraDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                Present Hajira Add Korun
                {selectedMistiri ? ` (+${formatTaka(selectedMistiri.doinikBeton)})` : ''}
              </span>
            </button>
          </>
        )}
      </form>

      {/* Linked Mistiri Hajira History */}
      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Ei Kajer Mistiri Hajira List ({kajStats.mistiriEntries.length})
        </h3>
        {renderEntryRows(
          kajStats.mistiriEntries,
          'Ei kaje ekhono kono mistiri hajira add kora hoyni.'
        )}
      </div>
    </div>
  );
};

/* ---------------- Month Detail ---------------- */
const MonthDetailBody: React.FC<{
  monthKey: string;
  state: HisabState;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({ monthKey, state, renderEntryRows }) => {
  const summary = computeMotHisab(state, monthKey);
  const entries = state.entries
    .filter((e) => e.month === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-4">
        <h2 className="text-2xl font-extrabold text-[#E5C158]">{formatMonthLabel(monthKey)}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Ai + Payment</p>
            <p className="text-lg font-extrabold font-taka text-emerald-400">
              {formatTaka(summary.motAi + summary.customerThekePeyechi)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Mot Khoroj</p>
            <p className="text-lg font-extrabold font-taka text-rose-300">
              {formatTaka(summary.sobKhoroj)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Kesh</p>
            <p className="text-lg font-extrabold font-taka text-[#E5C158]">
              {formatTaka(summary.kesh)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-[#F4F7F5]">
          Ei Maser Sob Entry ({entries.length})
        </h3>
        {renderEntryRows(entries, 'Ei mase kono entry nei.')}
      </div>
    </div>
  );
};

/* ---------------- Mot Category Detail ---------------- */
const MotCategoryDetailBody: React.FC<{
  category: Extract<DetailTarget, { kind: 'mot-category' }>['category'];
  state: HisabState;
  selectedMonth: string;
  onOpenDetail: (next: DetailTarget) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({ category, state, selectedMonth, onOpenDetail, renderEntryRows }) => {
  const monthEntries = state.entries
    .filter((e) => e.month === selectedMonth)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  if (category === 'Customer Pawna') {
    const custs = computeCustomerSummaries(state).filter((c) => c.motBaki > 0);
    const total = custs.reduce((s, c) => s + c.motBaki, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-[#E5C158]">Customer Pawna List</h2>
          <span className="text-xl font-extrabold font-taka text-[#E5C158]">
            Mot: {formatTaka(total)}
          </span>
        </div>
        {custs.length === 0 ? (
          <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
            Kono customer-er kache baki nei.
          </div>
        ) : (
          <div className="space-y-2.5">
            {custs.map((c) => (
              <button
                key={c.customer.id}
                type="button"
                onClick={() => onOpenDetail({ kind: 'customer', customerId: c.customer.id })}
                className="w-full p-4 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 hover:border-[#D4AF37]/50 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <p className="text-base font-bold text-[#F4F7F5]">{c.customer.name}</p>
                  <p className="text-xs text-[#9BB5A8]">{c.jobCount} ti kaj</p>
                </div>
                <span className="text-lg font-extrabold font-taka text-[#E5C158]">
                  {formatTaka(c.motBaki)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (category === 'Mohajon Dena') {
    const list = state.mohajons.map((m) => computeMohajonStats(m, state, selectedMonth));
    const total = list.reduce((s, st) => s + st.ekhonPabe, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-[#E5C158]">Mohajon Dena List</h2>
          <span className="text-xl font-extrabold font-taka text-rose-300">
            Mot: {formatTaka(total)}
          </span>
        </div>
        <div className="space-y-2.5">
          {list.map((st) => (
            <button
              key={st.mohajon.id}
              type="button"
              onClick={() => onOpenDetail({ kind: 'mohajon', mohajonId: st.mohajon.id })}
              className="w-full p-4 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 hover:border-[#D4AF37]/50 flex items-center justify-between text-left cursor-pointer"
            >
              <div>
                <p className="text-base font-bold text-[#F4F7F5]">{st.mohajon.dokanName}</p>
                <p className="text-xs text-[#9BB5A8]">{st.mohajon.mohajonerName}</p>
              </div>
              <span className="text-lg font-extrabold font-taka text-rose-300">
                {formatTaka(st.ekhonPabe)}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (category === 'Mistiri Pabe') {
    const list = state.mistiris.map((m) => computeMistiriStats(m, state, selectedMonth));
    const total = list.reduce((s, st) => s + st.ekhonPabe, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-[#E5C158]">Mistiri Pabe List</h2>
          <span className="text-xl font-extrabold font-taka text-[#E5C158]">
            Mot: {formatTaka(total)}
          </span>
        </div>
        <div className="space-y-2.5">
          {list.map((st) => (
            <button
              key={st.mistiri.id}
              type="button"
              onClick={() => onOpenDetail({ kind: 'mistiri', mistiriId: st.mistiri.id })}
              className="w-full p-4 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 hover:border-[#D4AF37]/50 flex items-center justify-between text-left cursor-pointer"
            >
              <div>
                <p className="text-base font-bold text-[#F4F7F5]">{st.mistiri.name}</p>
                <p className="text-xs text-[#9BB5A8]">Present: {st.presentDin} din</p>
              </div>
              <span className="text-lg font-extrabold font-taka text-[#E5C158]">
                {formatTaka(st.ekhonPabe)}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (category === 'Bank Dena') {
    const list = state.banks.map((b) => computeBankStats(b, state));
    const total = list.reduce((s, st) => s + st.bakiTakaPabe, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-[#E5C158]">Bank Kisti / Loan Baki</h2>
          <span className="text-xl font-extrabold font-taka text-rose-300">
            Mot: {formatTaka(total)}
          </span>
        </div>
        {list.length === 0 ? (
          <div className="rounded-2xl bg-[#0D2C20] p-6 text-center text-sm text-[#9BB5A8]">
            Kono bank loan add kora nei.
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((st) => (
              <button
                key={st.bank.id}
                type="button"
                onClick={() => onOpenDetail({ kind: 'bank', bankId: st.bank.id })}
                className="w-full p-4 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 hover:border-[#D4AF37]/50 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <p className="text-base font-bold text-[#F4F7F5]">{st.bank.name}</p>
                  <p className="text-xs text-[#9BB5A8]">
                    Baki Kisti: {st.bakiKistiKoita} ti · Proti Kisti: {formatTaka(st.bank.protiKisti)}
                  </p>
                </div>
                <span className="text-lg font-extrabold font-taka text-rose-300">
                  {formatTaka(st.bakiTakaPabe)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const filtered = monthEntries.filter((e) => {
    if (category === 'Ai') return e.type === 'Ai';
    if (category === 'Customer Payment')
      return e.type === 'Customer Payment' || (e.type === 'New Customer' && e.baina > 0);
    if (category === 'Doinik Khoroj') return e.type === 'Doinik Khoroj';
    if (category === 'Bari Khoroj') return e.type === 'Bari Khoroj';
    if (category === 'Mistiri Taka') return e.type === 'Mistiri Taka';
    if (category === 'Mohajon Joma') return e.type === 'Mohajon' && e.jomaTaka > 0;
    if (category === 'Bank Kisti') return e.type === 'Bank Kisti';
    return false;
  });

  const filteredTotal = filtered.reduce((sum, e) => {
    if (e.type === 'New Customer') return sum + e.baina;
    if (e.type === 'Mohajon') return sum + e.jomaTaka;
    if ('taka' in e) return sum + e.taka;
    return sum;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">{category}</h2>
          <p className="text-sm text-[#9BB5A8]">
            {formatMonthLabel(selectedMonth)} · {filtered.length} ti entry
          </p>
        </div>
        <span className="text-xl font-extrabold font-taka text-[#E5C158]">
          Mot: {formatTaka(filteredTotal)}
        </span>
      </div>
      {renderEntryRows(filtered, `${category}-e kono entry nei.`)}
    </div>
  );
};

/* ---------------- Daily Hisab Detail (Diner ta Dine) ---------------- */
const DailyDetailBody: React.FC<{
  initialDate: string;
  state: HisabState;
  inputClass: string;
  onOpenDetail: (next: DetailTarget) => void;
  onEditEntry: (e: Entry) => void;
  onDeleteEntry: (id: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  initialDate,
  state,
  inputClass,
  onOpenDetail,
  onEditEntry,
  onDeleteEntry,
  renderEntryRows,
}) => {
  const [date, setDate] = useState(initialDate);
  const todayISO = getTodayISO();
  const daily = useMemo(() => computeDailyHisab(state, date), [state, date]);

  const isToday = date === todayISO;
  const isKeshPositive = daily.dinerKesh >= 0;

  return (
    <div className="space-y-5">
      {/* Top Daily Cash Card */}
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/45 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#E5C158]">
              {isToday ? 'Ajker Doinik Hisab' : 'Doinik Hisab'}
            </p>
            <h2 className="text-2xl font-extrabold text-[#F4F7F5]">
              {formatDateShort(date)} {isToday ? '(Ajke)' : ''}
            </h2>
          </div>

          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDate((d) => shiftDateISO(d, -1))}
              className="min-h-[44px] px-3 rounded-xl bg-[#071D15] border border-emerald-800/70 text-xs font-bold text-[#CBE0D5] hover:border-[#D4AF37]/50 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ager Din</span>
            </button>
            <input
              type="date"
              aria-label="Tarikh select korun"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
              className={`${inputClass} flex-1 sm:w-40`}
            />
            <button
              type="button"
              onClick={() => setDate((d) => shiftDateISO(d, 1))}
              className="min-h-[44px] px-3 rounded-xl bg-[#071D15] border border-emerald-800/70 text-xs font-bold text-[#CBE0D5] hover:border-[#D4AF37]/50 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Porer Din</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-[#071D15] border border-emerald-900/70 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#CBE0D5]">
              Oidiner Kesh Thaklo (Diner ta Dine)
            </p>
            <p
              className={`mt-1 text-3xl font-extrabold font-taka ${
                isKeshPositive ? 'text-[#E5C158]' : 'text-rose-400'
              }`}
            >
              {formatTaka(daily.dinerKesh)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#9BB5A8]">Mot Hate Kesh (Oidin Porjonto)</p>
            <p
              className={`mt-0.5 text-lg font-extrabold font-taka ${
                daily.runningMotKesh >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatTaka(daily.runningMotKesh)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-emerald-900/60">
          <div>
            <p className="text-xs text-[#9BB5A8]">Customer + Ai Elo</p>
            <p className="mt-0.5 text-base sm:text-lg font-extrabold font-taka text-emerald-400">
              {formatTaka(daily.motElo, true)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Sob Khoroj Gelo</p>
            <p className="mt-0.5 text-base sm:text-lg font-extrabold font-taka text-rose-300">
              {formatTaka(daily.motCashKhoroj)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9BB5A8]">Kaj + Mal Baki</p>
            <p className="mt-0.5 text-base sm:text-lg font-extrabold font-taka text-[#E5C158]">
              {formatTaka(daily.mohajonMalBaki + daily.mistiriBetonEarned)}
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Kon Customer Kot Taka Dilo */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#F4F7F5]">
            👤 Kon Customer Kot Taka Dilo ({daily.customerPaymentRows.length})
          </h3>
          <span className="text-sm font-extrabold font-taka text-emerald-400">
            Mot: {formatTaka(daily.customerElo)}
          </span>
        </div>

        {daily.customerPaymentRows.length === 0 ? (
          <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-4 text-center text-sm text-[#9BB5A8]">
            Ei dine kono customer taka dey ni.
          </div>
        ) : (
          <div className="divide-y divide-emerald-900/60 rounded-2xl bg-[#0D2C20] border border-emerald-900/70 overflow-hidden">
            {daily.customerPaymentRows.map((row) => {
              const custId =
                'customerId' in row.entry ? row.entry.customerId : undefined;
              return (
                <div
                  key={row.entry.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-emerald-400">
                      {row.kindLabel}
                    </p>
                    {custId ? (
                      <button
                        type="button"
                        onClick={() => onOpenDetail({ kind: 'customer', customerId: custId })}
                        className="text-base font-extrabold text-[#F4F7F5] hover:text-[#E5C158] text-left cursor-pointer"
                      >
                        {row.customerName}
                      </button>
                    ) : (
                      <p className="text-base font-extrabold text-[#F4F7F5]">
                        {row.customerName}
                      </p>
                    )}
                    <p className="text-xs text-[#9BB5A8] break-words">{row.biboron}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-base font-extrabold font-taka text-emerald-400 mr-1">
                      {formatTaka(row.taka, true)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditEntry(row.entry)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] text-[#E5C158] hover:bg-[#123829] cursor-pointer"
                      aria-label="Edit customer payment"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(row.entry.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] text-[#9BB5A8] hover:text-rose-400 cursor-pointer"
                      aria-label="Delete customer payment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {daily.aiEntries.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-bold text-[#CBE0D5]">
              Onyanyo Ai ({formatTaka(daily.aiElo)})
            </p>
            {renderEntryRows(daily.aiEntries)}
          </div>
        )}
      </div>

      {/* Section 2: Kajer Khoroj o Sob Khoroj Kot Taka Gelo */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-extrabold text-[#F4F7F5]">
            🧾 Kajer o Sob Khoroj Gelo ({daily.khorojEntries.length})
          </h3>
          <span className="text-sm font-extrabold font-taka text-rose-300">
            Mot: {formatTaka(daily.motCashKhoroj)}
          </span>
        </div>

        {daily.motCashKhoroj > 0 && (
          <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <p className="text-[#9BB5A8]">Doinik Khoroj</p>
              <p className="font-bold font-taka text-rose-300">
                {formatTaka(daily.doinikKhoroj)}
              </p>
            </div>
            <div>
              <p className="text-[#9BB5A8]">Bari Khoroj</p>
              <p className="font-bold font-taka text-rose-300">
                {formatTaka(daily.bariKhoroj)}
              </p>
            </div>
            <div>
              <p className="text-[#9BB5A8]">Mistiri Taka</p>
              <p className="font-bold font-taka text-rose-300">
                {formatTaka(daily.mistiriTaka)}
              </p>
            </div>
            <div>
              <p className="text-[#9BB5A8]">Mohajon Joma</p>
              <p className="font-bold font-taka text-rose-300">
                {formatTaka(daily.mohajonJoma)}
              </p>
            </div>
            <div>
              <p className="text-[#9BB5A8]">Bank Kisti</p>
              <p className="font-bold font-taka text-rose-300">
                {formatTaka(daily.bankKisti)}
              </p>
            </div>
          </div>
        )}

        {(() => {
          const dayDoinikGroups = groupDoinikKhorojByName(state, 'ALL', date);
          const otherKhoroj = daily.khorojEntries.filter((e) => e.type !== 'Doinik Khoroj');
          return (
            <div className="space-y-3">
              {dayDoinikGroups.length > 0 && (
                <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 overflow-hidden">
                  <div className="px-4 py-3 border-b border-emerald-900/70 flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#E5C158]">
                      Doinik Khoroj (Nam Onujayi Menu)
                    </p>
                    <span className="text-xs font-taka font-bold text-rose-300">
                      Mot: {formatTaka(daily.doinikKhoroj)}
                    </span>
                  </div>
                  <div className="divide-y divide-emerald-900/60">
                    {dayDoinikGroups.map((g) => (
                      <button
                        key={g.nameKey}
                        type="button"
                        onClick={() =>
                          onOpenDetail({
                            kind: 'doinik-name',
                            khorojNameId: g.khorojNameId,
                            nameKey: g.nameKey,
                            label: g.label,
                            date,
                          })
                        }
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#123829] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#F4F7F5] truncate">{g.label}</p>
                          <p className="text-[11px] text-[#9BB5A8]">
                            {g.count} bar · Tap kore shudhu ei namer detail dekhun
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-sm font-extrabold font-taka text-rose-300">
                            {formatTaka(g.total)}
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#E5C158]" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {otherKhoroj.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#CBE0D5]">
                    Onyanyo Khoroj (Bari / Mistiri / Mohajon / Bank)
                  </p>
                  {renderEntryRows(otherKhoroj)}
                </div>
              )}

              {dayDoinikGroups.length === 0 && otherKhoroj.length === 0 && (
                <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-5 text-center text-sm text-[#9BB5A8]">
                  Ei dine kono khoroj nei.
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Section 3: Kajer Mal Baki o Mistiri Hajira */}
      {daily.kajerHisabEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-extrabold text-[#F4F7F5]">
              🛠️ Kajer Mal Baki o Mistiri Hajira ({daily.kajerHisabEntries.length})
            </h3>
            <span className="text-xs font-bold font-taka text-[#E5C158]">
              Mal: {formatTaka(daily.mohajonMalBaki)} · Beton: {formatTaka(daily.mistiriBetonEarned)}
            </span>
          </div>
          {renderEntryRows(daily.kajerHisabEntries)}
        </div>
      )}
    </div>
  );
};

/* ---------------- Doinik Khoroj Single Name Detail ---------------- */
const DoinikNameDetailBody: React.FC<{
  khorojNameId?: string;
  nameKey: string;
  label: string;
  initialScope?: 'all' | 'month';
  initialDate?: string;
  state: HisabState;
  selectedMonth: string;
  inputClass: string;
  onUpdateDoinikName: (n: DoinikKhorojName) => void;
  onDeleteDoinikName: (id: string) => void;
  renderEntryRows: (entries: Entry[], empty?: string) => React.ReactNode;
}> = ({
  khorojNameId,
  nameKey,
  label,
  initialScope,
  initialDate,
  state,
  selectedMonth,
  inputClass,
  onUpdateDoinikName,
  onDeleteDoinikName,
  renderEntryRows,
}) => {
  const cat = khorojNameId
    ? (state.doinikKhorojNames ?? []).find((n) => n.id === khorojNameId)
    : undefined;
  const displayLabel = cat?.name ?? label;

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(displayLabel);
  const [filterMode, setFilterMode] = useState<'day' | 'month' | 'all'>(
    initialDate ? 'day' : initialScope === 'all' ? 'all' : 'month'
  );

  const entries = useMemo(() => {
    return state.entries
      .filter((e): e is Entry & { type: 'Doinik Khoroj' } => {
        if (e.type !== 'Doinik Khoroj') return false;
        if (khorojNameId) {
          if (e.khorojNameId !== khorojNameId) return false;
        } else {
          if (e.khorojNameId) return false;
          const legacyKey = `legacy:${(e.biboron.trim() || 'Onyanyo Khoroj').toLowerCase()}`;
          if (legacyKey !== nameKey && (e.biboron.trim() || 'Onyanyo Khoroj').toLowerCase() !== nameKey) {
            return false;
          }
        }
        if (filterMode === 'day' && initialDate) return e.date === initialDate;
        if (filterMode === 'month') return e.month === selectedMonth;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [state.entries, khorojNameId, nameKey, filterMode, initialDate, selectedMonth]);

  const total = useMemo(() => entries.reduce((s, e) => s + e.taka, 0), [entries]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/40 p-5 space-y-3">
        {editingName && cat ? (
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className={`${inputClass} flex-1`}
            />
            <button
              type="button"
              onClick={() => {
                if (nameDraft.trim()) {
                  onUpdateDoinikName({ id: cat.id, name: nameDraft.trim() });
                }
                setEditingName(false);
              }}
              className="min-h-[46px] px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save
            </button>
            <button
              type="button"
              onClick={() => setEditingName(false)}
              className="min-h-[46px] px-3 rounded-xl bg-[#071D15] text-[#9BB5A8] text-sm cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#E5C158]">Doinik Khoroj Detail</p>
              <h2 className="text-2xl font-extrabold text-[#F4F7F5]">{displayLabel}</h2>
              <p className="text-xs text-[#9BB5A8] mt-0.5">
                {filterMode === 'day' && initialDate
                  ? `${formatDateShort(initialDate)} · ${entries.length} bar`
                  : filterMode === 'month'
                  ? `${formatMonthLabel(selectedMonth)} · ${entries.length} bar`
                  : `Sob Mas Milai · ${entries.length} bar`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold font-taka text-rose-300 mr-1">
                {formatTaka(total)}
              </p>
              {cat && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(cat.name);
                      setEditingName(true);
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-[#071D15] border border-[#D4AF37]/40 text-xs font-bold text-[#E5C158] flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDoinikName(cat.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#071D15] border border-rose-500/30 text-rose-300 cursor-pointer"
                    aria-label="Delete khoroj name"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-emerald-900/60">
          {initialDate && (
            <button
              type="button"
              onClick={() => setFilterMode('day')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                filterMode === 'day'
                  ? 'bg-[#D4AF37] text-[#061912]'
                  : 'bg-[#071D15] text-[#CBE0D5]'
              }`}
            >
              Oi Din ({formatDateShort(initialDate)})
            </button>
          )}
          <button
            type="button"
            onClick={() => setFilterMode('month')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
              filterMode === 'month'
                ? 'bg-[#D4AF37] text-[#061912]'
                : 'bg-[#071D15] text-[#CBE0D5]'
            }`}
          >
            Ei Mas
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
              filterMode === 'all'
                ? 'bg-[#D4AF37] text-[#061912]'
                : 'bg-[#071D15] text-[#CBE0D5]'
            }`}
          >
            Sob Mas History
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-base font-extrabold text-[#F4F7F5]">
          Shudhu "{displayLabel}"-er Under-e ({entries.length})
        </h3>
        {renderEntryRows(entries, `"${displayLabel}"-er under-e kono khoroj nei.`)}
      </div>
    </div>
  );
};

