import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Phone,
  Plus,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  BkashPayMode,
  HisabState,
  MonthlyExpenseKind,
  MonthlyShopExpenseItem,
  MonthlyShopExpensePayment,
} from '../types';
import {
  computeMonthlyShopExpensesSummary,
  formatDateShort,
  formatMonthLabel,
  formatTaka,
  getAllAvailableMonths,
  getTodayISO,
  MonthlyShopExpenseRow,
} from '../calculations';

const BKASH_MODE_LABELS: Record<BkashPayMode, string> = {
  'send-money': 'Send Money',
  payment: 'Merchant Payment',
  'pay-bill': 'Pay Bill (Biddut/Utility)',
};

const BKASH_MODE_USSD_HINT: Record<BkashPayMode, string> = {
  'send-money': '*247# dial kore Option 1 (Send Money) select korun',
  payment: '*247# dial kore Option 4 (Payment) select korun',
  'pay-bill': '*247# dial kore Option 6 (Pay Bill) select korun',
};

function getSafeHttpsUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function getBkashAppHref(): string {
  if (typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)) {
    return 'intent://#Intent;scheme=bkash;package=com.bKash.customerapp;end';
  }
  return 'bkash://';
}

function getItemEmoji(kind: MonthlyExpenseKind): string {
  if (kind === 'vara') return '🏪';
  if (kind === 'karent') return '⚡';
  return '📌';
}

function copyText(value: string, onDone: () => void) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(value)
      .then(onDone)
      .catch(() => {
        fallbackCopy(value, onDone);
      });
  } else {
    fallbackCopy(value, onDone);
  }
}

function fallbackCopy(value: string, onDone: () => void) {
  try {
    const el = document.createElement('textarea');
    el.value = value;
    el.setAttribute('readonly', 'true');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    onDone();
  } catch {
    // Ignore clipboard failure
  }
}

export interface BkashPayModalProps {
  row: MonthlyShopExpenseRow;
  initialTab?: 'bkash' | 'mark-paid';
  onClose: () => void;
  onUpdateItem: (item: MonthlyShopExpenseItem) => void;
  onMarkPaid: (payload: {
    itemId: string;
    month: string;
    paidDate: string;
    amount: number;
    method: 'bKash' | 'Cash' | 'Bank';
    trxId?: string;
    note?: string;
    syncToDoinikKhoroj: boolean;
  }) => void;
  onShowToast: (msg: string) => void;
}

export const BkashPayModal: React.FC<BkashPayModalProps> = ({
  row,
  initialTab = 'bkash',
  onClose,
  onUpdateItem,
  onMarkPaid,
  onShowToast,
}) => {
  const { item, month, payment } = row;
  const [amountStr, setAmountStr] = useState(
    String(payment?.amount ?? (item.defaultAmount > 0 ? item.defaultAmount : ''))
  );
  const [paidDate, setPaidDate] = useState(payment?.paidDate ?? getTodayISO());
  const [method, setMethod] = useState<'bKash' | 'Cash' | 'Bank'>(
    payment?.method ?? (initialTab === 'bkash' ? 'bKash' : 'Cash')
  );
  const [trxId, setTrxId] = useState(payment?.trxId ?? '');
  const [note, setNote] = useState(payment?.note ?? '');
  const [syncToDoinikKhoroj, setSyncToDoinikKhoroj] = useState(true);
  const [editingNumber, setEditingNumber] = useState(!item.bkashNumber);
  const [draftNumber, setDraftNumber] = useState(item.bkashNumber ?? '');
  const [draftMode, setDraftMode] = useState<BkashPayMode>(
    item.bkashMode ?? (item.kind === 'karent' ? 'pay-bill' : 'send-money')
  );
  const [copiedKey, setCopiedKey] = useState<'num' | 'amt' | 'ref' | null>(null);

  const safePayUrl = getSafeHttpsUrl(item.bkashPayUrl);
  const activeMode: BkashPayMode = item.bkashMode ?? draftMode;
  const parsedAmount = Number(amountStr) || 0;

  const triggerCopy = (key: 'num' | 'amt' | 'ref', value: string, label: string) => {
    if (!value) return;
    copyText(value, () => {
      setCopiedKey(key);
      onShowToast(`${label} copy hoyeche ✅`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    });
  };

  const handleSaveQuickNumber = () => {
    const clean = draftNumber.trim();
    if (!clean) {
      onShowToast('bKash ba Meter number likhun');
      return;
    }
    onUpdateItem({
      ...item,
      bkashNumber: clean,
      bkashMode: draftMode,
    });
    setEditingNumber(false);
    onShowToast('bKash number save hoyeche ✅');
  };

  const handleSubmitPaid = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) {
      onShowToast('Sothik taka likhun');
      return;
    }
    onMarkPaid({
      itemId: item.id,
      month,
      paidDate: paidDate || getTodayISO(),
      amount: parsedAmount,
      method,
      trxId: trxId.trim() || undefined,
      note: note.trim() || undefined,
      syncToDoinikKhoroj,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#092218] border border-[#E2136E]/55 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#1B0D18] border-b border-[#E2136E]/40 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#FF7AB2]">
              {initialTab === 'bkash' ? 'bKash Direct Pay' : 'Bill Paid Save'} ·{' '}
              {formatMonthLabel(month)}
            </p>
            <h3 className="text-lg font-extrabold text-[#F4F7F5] truncate">
              {getItemEmoji(item.kind)} {item.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bondho korun"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-[#0D2C20] border border-white/15 flex items-center justify-center text-[#F4F7F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Amount & quick copy */}
          <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-3.5 space-y-2">
            <label className="block text-xs font-bold text-[#CBE0D5]">
              Koto Taka Pay Korben (৳)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="Jemon: 5000"
                className="flex-1 min-h-[48px] rounded-xl bg-[#061912] border border-[#D4AF37]/35 px-3.5 text-xl font-extrabold font-taka text-[#E5C158] focus:outline-none focus:border-[#E2136E]"
              />
              <button
                type="button"
                disabled={parsedAmount <= 0}
                onClick={() => triggerCopy('amt', String(Math.round(parsedAmount)), 'Taka')}
                className="min-h-[48px] px-3.5 rounded-xl bg-[#123829] border border-emerald-700/60 text-xs font-bold text-[#F4F7F5] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
              >
                {copiedKey === 'amt' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-[#E5C158]" />
                )}
                <span>Copy</span>
              </button>
            </div>
          </div>

          {/* bKash Number / Meter Account Block */}
          <div className="rounded-2xl bg-[#160F17] border border-[#E2136E]/45 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#FF7AB2]">
                {BKASH_MODE_LABELS[activeMode]}
              </p>
              {!editingNumber && (
                <button
                  type="button"
                  onClick={() => setEditingNumber(true)}
                  className="text-xs font-bold text-[#E5C158] hover:underline cursor-pointer"
                >
                  Change
                </button>
              )}
            </div>

            {editingNumber ? (
              <div className="space-y-2.5">
                <select
                  value={draftMode}
                  onChange={(e) => setDraftMode(e.target.value as BkashPayMode)}
                  className="w-full min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/40 px-3 text-sm font-semibold text-[#F4F7F5]"
                >
                  <option value="send-money">Send Money (Malik / Personal)</option>
                  <option value="payment">Merchant Payment</option>
                  <option value="pay-bill">Pay Bill (Karent / Meter)</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draftNumber}
                    onChange={(e) => setDraftNumber(e.target.value)}
                    placeholder="01XXXXXXXXX ba Meter No."
                    className="flex-1 min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/40 px-3 text-sm font-bold text-[#F4F7F5]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveQuickNumber}
                    className="min-h-[44px] px-4 rounded-xl bg-[#E2136E] text-white text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 bg-[#061912] border border-white/10 rounded-xl px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#9BB5A8]">bKash / Account / Meter No.</p>
                  <p className="text-base font-extrabold font-taka text-[#F4F7F5] break-all">
                    {item.bkashNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerCopy('num', item.bkashNumber ?? '', 'Number')}
                  className="min-h-[40px] px-3 rounded-lg bg-[#E2136E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedKey === 'num' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>Copy</span>
                </button>
              </div>
            )}

            {item.bkashRef && (
              <div className="flex items-center justify-between gap-2 bg-[#061912] border border-white/10 rounded-xl px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#9BB5A8]">Reference / Meter Note</p>
                  <p className="text-sm font-bold text-[#E5C158] truncate">{item.bkashRef}</p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerCopy('ref', item.bkashRef ?? '', 'Reference')}
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#123829] text-xs font-bold text-[#F4F7F5] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === 'ref' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#E5C158]" />
                  )}
                  <span>Copy</span>
                </button>
              </div>
            )}

            {/* Direct Launch Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={getBkashAppHref()}
                onClick={() => {
                  if (item.bkashNumber) {
                    copyText(item.bkashNumber, () => {});
                  }
                  onShowToast('bKash App khulche — number copy hoye geche');
                }}
                className="min-h-[50px] px-4 rounded-xl bg-[#E2136E] hover:brightness-110 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>bKash App Khulun</span>
              </a>

              <a
                href="tel:*247%23"
                className="min-h-[50px] px-4 rounded-xl bg-[#0D2C20] border border-[#E2136E]/60 hover:bg-[#143B2B] text-[#F4F7F5] text-sm font-extrabold flex items-center justify-center gap-2 transition-all"
              >
                <Phone className="w-4 h-4 text-[#FF7AB2] shrink-0" />
                <span>Dial *247#</span>
              </a>
            </div>

            {safePayUrl && (
              <a
                href={safePayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#2B1224] border border-[#E2136E]/55 text-[#FFD3E6] text-xs font-extrabold flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>Saved bKash Payment Link Khulun</span>
              </a>
            )}

            <p className="text-[11px] leading-relaxed text-[#CBE0D5]/90">
              • {BKASH_MODE_USSD_HINT[activeMode]}.<br />
              • Apnar bKash PIN ei app-e nibe na — sorasori apnar phone-er bKash App ba *247# theke
              nirapode pay korte parben.
            </p>
          </div>

          {/* Confirm Paid Form */}
          <form
            onSubmit={handleSubmitPaid}
            className="rounded-2xl bg-[#0D2C20] border border-emerald-500/35 p-3.5 space-y-3"
          >
            <p className="text-sm font-extrabold text-emerald-300">
              ✅ Pay Hoye Geche? Ekhane Save Korun
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#9BB5A8] mb-1">
                  Pay Tarikh
                </label>
                <input
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-[#061912] border border-emerald-800/70 px-2.5 text-sm font-semibold text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#9BB5A8] mb-1">
                  Kivabe Dilen
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as 'bKash' | 'Cash' | 'Bank')}
                  className="w-full min-h-[42px] rounded-xl bg-[#061912] border border-emerald-800/70 px-2.5 text-sm font-semibold text-[#F4F7F5]"
                >
                  <option value="bKash">bKash</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#9BB5A8] mb-1">
                  bKash TrxID (Optional)
                </label>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="Jemon: BL89XYZ123"
                  className="w-full min-h-[42px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3 text-sm font-semibold text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#9BB5A8] mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Kono kotha thakle"
                  className="w-full min-h-[42px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3 text-sm font-semibold text-[#F4F7F5]"
                />
              </div>
            </div>

            {!payment && (
              <label className="flex items-start gap-2.5 text-xs text-[#CBE0D5] cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={syncToDoinikKhoroj}
                  onChange={(e) => setSyncToDoinikKhoroj(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#D4AF37]"
                />
                <span>
                  <strong className="text-[#E5C158]">Doinik Khoroj hisab-e jog korun</strong> (Cash
                  o Mot Lab/Loss theke auto bad jabe)
                </span>
              </label>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#061912] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>{payment ? 'Payment Update Korun' : 'Paid Save Korun'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

interface ExpenseItemEditorModalProps {
  existing?: MonthlyShopExpenseItem;
  onClose: () => void;
  onSave: (item: Omit<MonthlyShopExpenseItem, 'id'> & { id?: string }) => void;
  onDelete?: (id: string) => void;
  onShowToast: (msg: string) => void;
}

const ExpenseItemEditorModal: React.FC<ExpenseItemEditorModalProps> = ({
  existing,
  onClose,
  onSave,
  onDelete,
  onShowToast,
}) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<MonthlyExpenseKind>(existing?.kind ?? 'other');
  const [amountStr, setAmountStr] = useState(
    existing && existing.defaultAmount > 0 ? String(existing.defaultAmount) : ''
  );
  const [dueDayStr, setDueDayStr] = useState(existing?.dueDay ? String(existing.dueDay) : '');
  const [bkashMode, setBkashMode] = useState<BkashPayMode>(
    existing?.bkashMode ?? (existing?.kind === 'karent' ? 'pay-bill' : 'send-money')
  );
  const [bkashNumber, setBkashNumber] = useState(existing?.bkashNumber ?? '');
  const [bkashRef, setBkashRef] = useState(existing?.bkashRef ?? '');
  const [bkashPayUrl, setBkashPayUrl] = useState(existing?.bkashPayUrl ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      onShowToast('Khorojer nam likhun');
      return;
    }
    const cleanDue = dueDayStr.trim() ? Math.min(31, Math.max(1, Number(dueDayStr) || 0)) : undefined;
    const cleanUrl = bkashPayUrl.trim();
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      onShowToast('Payment Link https:// diye shuru hote hobe');
      return;
    }

    onSave({
      id: existing?.id,
      name: cleanName,
      kind,
      defaultAmount: Math.max(0, Number(amountStr) || 0),
      dueDay: cleanDue && cleanDue >= 1 ? cleanDue : undefined,
      bkashMode,
      bkashNumber: bkashNumber.trim() || undefined,
      bkashRef: bkashRef.trim() || undefined,
      bkashPayUrl: cleanUrl || undefined,
      active: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#092218] border border-[#D4AF37]/40 shadow-2xl"
      >
        <div className="sticky top-0 z-10 px-5 py-4 bg-[#0D2C20] border-b border-emerald-900/80 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-[#E5C158]">
            {existing ? 'Khoroj Edit Korun' : 'Notun Masik Khoroj Add'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bondho korun"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-[#061912] border border-emerald-800/70 flex items-center justify-center text-[#F4F7F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#CBE0D5] mb-1">
              Khorojer Nam *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jemon: Dokan Vara, Karent Bill, Wi-Fi"
              className="w-full min-h-[46px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3.5 text-sm font-bold text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#CBE0D5] mb-1">Dhoron</label>
              <select
                value={kind}
                onChange={(e) => {
                  const next = e.target.value as MonthlyExpenseKind;
                  setKind(next);
                  if (!existing) {
                    setBkashMode(next === 'karent' ? 'pay-bill' : 'send-money');
                  }
                }}
                className="w-full min-h-[46px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3 text-sm font-semibold text-[#F4F7F5]"
              >
                <option value="vara">Dokan Vara (Mas sese Red Alert)</option>
                <option value="karent">Karent Bill (Date Signal)</option>
                <option value="other">Onyanyo Masik Khoroj</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#CBE0D5] mb-1">
                Masik Taka (৳)
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="Jemon: 5000"
                className="w-full min-h-[46px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3 text-sm font-extrabold font-taka text-[#E5C158]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#CBE0D5] mb-1">
              Proti Mase Dewar Tarikh (1–31) · Signal Dewar Jonno
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="31"
              value={dueDayStr}
              onChange={(e) => setDueDayStr(e.target.value)}
              placeholder={
                kind === 'vara'
                  ? 'Khali rakhle mas ses hote 3 din age Red Alert dibe'
                  : 'Jemon: 10 (Proti maser 10 tarikh signal)'
              }
              className="w-full min-h-[46px] rounded-xl bg-[#061912] border border-emerald-800/70 px-3.5 text-sm font-bold text-[#F4F7F5]"
            />
            <p className="mt-1 text-[11px] text-[#9BB5A8]">
              {kind === 'vara'
                ? 'Tarikh dile oi tarikh-e Red Alert dibe, r na dile mas sesh howar 3 din age theke Red Alert dibe.'
                : 'Tarikh set korle 3 din age theke Yellow Signal, r oi din/par hole Red Alert dibe.'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#160F17] border border-[#E2136E]/40 p-3.5 space-y-3">
            <p className="text-xs font-extrabold text-[#FF7AB2]">
              📱 bKash Direct Pay Setting (Optional)
            </p>

            <div>
              <label className="block text-[11px] font-bold text-[#CBE0D5] mb-1">
                bKash Payment Dhoron
              </label>
              <select
                value={bkashMode}
                onChange={(e) => setBkashMode(e.target.value as BkashPayMode)}
                className="w-full min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/35 px-3 text-sm font-semibold text-[#F4F7F5]"
              >
                <option value="send-money">Send Money (Malik / Personal)</option>
                <option value="payment">Merchant Payment</option>
                <option value="pay-bill">Pay Bill (Karent / Meter / Utility)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#CBE0D5] mb-1">
                bKash Number ba Meter/Account No.
              </label>
              <input
                type="text"
                value={bkashNumber}
                onChange={(e) => setBkashNumber(e.target.value)}
                placeholder="01XXXXXXXXX ba Meter Account No."
                className="w-full min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/35 px-3 text-sm font-bold text-[#F4F7F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#CBE0D5] mb-1">
                Reference / Biller Note (Optional)
              </label>
              <input
                type="text"
                value={bkashRef}
                onChange={(e) => setBkashRef(e.target.value)}
                placeholder="Jemon: Palli Bidyut / DESCO / Dokan No 4"
                className="w-full min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/35 px-3 text-sm font-semibold text-[#F4F7F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#CBE0D5] mb-1">
                Custom bKash Payment Link (Optional · https://)
              </label>
              <input
                type="url"
                value={bkashPayUrl}
                onChange={(e) => setBkashPayUrl(e.target.value)}
                placeholder="https://shop.bkash.com/..."
                className="w-full min-h-[44px] rounded-xl bg-[#061912] border border-[#E2136E]/35 px-3 text-sm font-semibold text-[#F4F7F5]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#061912] text-sm font-extrabold cursor-pointer"
          >
            {existing ? 'Update Save Korun' : 'List-e Add Korun'}
          </button>

          {existing && onDelete && (
            <div className="pt-1">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full min-h-[42px] rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Ei Khoroj Muche Felun</span>
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#0D2C20] border border-emerald-800/70 text-[#CBE0D5] text-xs font-bold cursor-pointer"
                  >
                    Batil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(existing.id);
                      onClose();
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Hya, Muche Felun
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

interface MonthlyShopExpenseViewProps {
  state: HisabState;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onAddItem: (item: Omit<MonthlyShopExpenseItem, 'id'>) => void;
  onUpdateItem: (item: MonthlyShopExpenseItem) => void;
  onDeleteItem: (id: string) => void;
  onMarkPaid: (payload: {
    itemId: string;
    month: string;
    paidDate: string;
    amount: number;
    method: 'bKash' | 'Cash' | 'Bank';
    trxId?: string;
    note?: string;
    syncToDoinikKhoroj: boolean;
  }) => void;
  onUnmarkPaid: (payment: MonthlyShopExpensePayment) => void;
  onShowToast: (msg: string) => void;
}

export const MonthlyShopExpenseView: React.FC<MonthlyShopExpenseViewProps> = ({
  state,
  selectedMonth,
  onSelectMonth,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onMarkPaid,
  onUnmarkPaid,
  onShowToast,
}) => {
  const todayISO = getTodayISO();
  const summary = useMemo(
    () => computeMonthlyShopExpensesSummary(state, selectedMonth, todayISO),
    [state, selectedMonth, todayISO]
  );

  const monthHistory = useMemo(() => {
    const months = getAllAvailableMonths(state).slice(0, 12);
    return months.map((m) => computeMonthlyShopExpensesSummary(state, m, todayISO));
  }, [state, todayISO]);

  const [payModal, setPayModal] = useState<{
    row: MonthlyShopExpenseRow;
    tab: 'bkash' | 'mark-paid';
  } | null>(null);
  const [editorItem, setEditorItem] = useState<MonthlyShopExpenseItem | 'new' | null>(null);

  const allRedAlerts = [...summary.previousMonthUnpaidVara, ...summary.redAlerts];

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#E5C158]">
            🏢 Masik Dokan Khoroj
          </h2>
          <p className="text-sm text-[#9BB5A8]">
            {formatMonthLabel(selectedMonth)} · Vara, Karent Bill o Alada List
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditorItem('new')}
          className="min-h-[44px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#061912] text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Notun Khoroj</span>
        </button>
      </div>

      {/* Red Alert Banner */}
      {allRedAlerts.length > 0 && (
        <div className="rounded-2xl bg-[#2A1016] border-2 border-rose-500/80 p-4 space-y-3 shadow-lg">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-rose-300">
                Red Alert! ({allRedAlerts.length} ti Bill Baki)
              </p>
              <div className="mt-1 space-y-1">
                {allRedAlerts.map((r) => (
                  <p key={`${r.month}-${r.item.id}`} className="text-xs font-semibold text-rose-100">
                    • {r.alertText}
                    {r.item.defaultAmount > 0 ? ` (${formatTaka(r.item.defaultAmount)})` : ''}
                  </p>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {allRedAlerts.map((r) => (
              <button
                key={`pay-${r.month}-${r.item.id}`}
                type="button"
                onClick={() => setPayModal({ row: r, tab: 'bkash' })}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#E2136E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>
                  {r.item.name} — bKash Pay
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Signal Banner */}
      {summary.upcomingAlerts.length > 0 && (
        <div className="rounded-2xl bg-[#241B0D] border border-amber-500/65 p-3.5 space-y-2">
          <p className="text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
            <Bell className="w-4 h-4 shrink-0" />
            <span>Bill Date Signal ({summary.upcomingAlerts.length} ti)</span>
          </p>
          <div className="space-y-1">
            {summary.upcomingAlerts.map((r) => (
              <p key={r.item.id} className="text-xs font-semibold text-amber-100">
                • {r.alertText}
                {r.item.defaultAmount > 0 ? ` — ${formatTaka(r.item.defaultAmount)}` : ''}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/35 p-3.5">
          <p className="text-[11px] sm:text-xs font-semibold text-[#CBE0D5]">
            Mot Masik Khoroj
          </p>
          <p className="mt-1 text-lg sm:text-2xl font-extrabold font-taka text-[#E5C158]">
            {formatTaka(summary.totalExpected)}
          </p>
          <p className="text-[11px] text-[#9BB5A8]">{summary.rows.length} ti item</p>
        </div>

        <div className="rounded-2xl bg-[#0D2C20] border border-emerald-500/35 p-3.5">
          <p className="text-[11px] sm:text-xs font-semibold text-[#CBE0D5]">Paid Hoyeche</p>
          <p className="mt-1 text-lg sm:text-2xl font-extrabold font-taka text-emerald-400">
            {formatTaka(summary.totalPaid)}
          </p>
          <p className="text-[11px] text-[#9BB5A8]">{summary.paidCount} ti paid</p>
        </div>

        <div className="rounded-2xl bg-[#0D2C20] border border-rose-500/35 p-3.5">
          <p className="text-[11px] sm:text-xs font-semibold text-[#CBE0D5]">Baki Ache</p>
          <p className="mt-1 text-lg sm:text-2xl font-extrabold font-taka text-rose-300">
            {formatTaka(summary.totalRemaining)}
          </p>
          <p className="text-[11px] text-[#9BB5A8]">{summary.unpaidCount} ti baki</p>
        </div>
      </div>

      {/* Main Expense List */}
      <div className="space-y-3">
        {summary.rows.length === 0 ? (
          <div className="rounded-2xl bg-[#0D2C20] border border-emerald-900/70 p-6 text-center space-y-2">
            <p className="text-sm font-bold text-[#CBE0D5]">
              Kono masik dokan khoroj add kora nei.
            </p>
            <button
              type="button"
              onClick={() => setEditorItem('new')}
              className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#061912] text-xs font-extrabold cursor-pointer"
            >
              + Dokan Vara / Karent Bill Add Korun
            </button>
          </div>
        ) : (
          summary.rows.map((row) => {
            const { item, payment, isPaid, alertLevel, alertText } = row;
            const isRed =
              alertLevel === 'red-vara' || alertLevel === 'overdue' || alertLevel === 'due-today';
            const isAmber = alertLevel === 'upcoming';

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  isPaid
                    ? 'bg-[#09281D] border-emerald-500/45'
                    : isRed
                    ? 'bg-[#251016] border-rose-500/75'
                    : isAmber
                    ? 'bg-[#231B0E] border-amber-500/60'
                    : 'bg-[#0D2C20] border-[#D4AF37]/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-[#F4F7F5]">
                        {getItemEmoji(item.kind)} {item.name}
                      </h3>
                      {isPaid ? (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-[11px] font-extrabold text-emerald-300">
                          Paid ✓
                        </span>
                      ) : isRed ? (
                        <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold">
                          RED ALERT
                        </span>
                      ) : isAmber ? (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-[#061912] text-[11px] font-extrabold">
                          SIGNAL
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg bg-[#123829] border border-[#D4AF37]/30 text-[11px] font-bold text-[#E5C158]">
                          Baki
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#9BB5A8]">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {item.dueDay
                          ? `Proti mas-er ${item.dueDay} tarikh`
                          : item.kind === 'vara'
                          ? 'Mas ses hole Red Alert'
                          : 'Tarikh set nei'}
                      </span>
                      {item.bkashNumber && (
                        <span className="font-taka text-[#FF8DC0]">
                          bKash: {item.bkashNumber}
                        </span>
                      )}
                    </div>

                    {alertText && !isPaid && (
                      <p
                        className={`mt-1.5 text-xs font-extrabold ${
                          isRed ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {isRed ? '🔴' : '🟡'} {alertText}
                      </p>
                    )}

                    {isPaid && payment && (
                      <p className="mt-1.5 text-xs font-semibold text-emerald-200/90">
                        Paid: {formatDateShort(payment.paidDate)} · {payment.method}
                        {payment.trxId ? ` · TrxID: ${payment.trxId}` : ''}
                        {payment.note ? ` · ${payment.note}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-lg sm:text-xl font-extrabold font-taka ${
                        isPaid
                          ? 'text-emerald-400'
                          : isRed
                          ? 'text-rose-300'
                          : 'text-[#E5C158]'
                      }`}
                    >
                      {formatTaka(row.amount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditorItem(item)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#CBE0D5] hover:text-[#E5C158] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Setting / Edit</span>
                    </button>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {!isPaid ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setPayModal({ row, tab: 'bkash' })}
                        className="flex-1 min-w-[140px] min-h-[44px] px-3.5 rounded-xl bg-[#E2136E] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4 shrink-0" />
                        <span>bKash Pay Korun</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayModal({ row, tab: 'mark-paid' })}
                        className="flex-1 min-w-[120px] min-h-[44px] px-3.5 rounded-xl bg-[#123829] hover:bg-[#194734] border border-emerald-500/45 text-emerald-300 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Paid Mark</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setPayModal({ row, tab: 'mark-paid' })}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#0D2C20] border border-emerald-700/60 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Payment Edit</span>
                      </button>
                      {payment && (
                        <button
                          type="button"
                          onClick={() => onUnmarkPaid(payment)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          Unpaid Korun
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Quick Hint */}
      <div className="rounded-2xl bg-[#0D2C20]/70 border border-emerald-900/70 p-4 text-xs text-[#9BB5A8] space-y-1">
        <p className="font-bold text-[#E5C158]">Kivabe Kaj Korbe:</p>
        <p>
          • <strong className="text-[#F4F7F5]">Dokan Vara:</strong> Mas sesh howar 3 din age theke
          ba set kora tarikh-e baki thakle Home o Menu-te Red Alert dibe.
        </p>
        <p>
          • <strong className="text-[#F4F7F5]">Karent Bill:</strong> Setting-e giye maser tarikh
          set korun — 3 din age theke Signal o tarikh par hole Red Alert dibe.
        </p>
        <p>
          • <strong className="text-[#F4F7F5]">bKash Pay:</strong> Number save kore &ldquo;bKash
          Pay Korun&rdquo;-e tap korle sorasori bKash App ba *247# open hobe.
        </p>
      </div>

      {/* Month-by-Month History */}
      {monthHistory.length > 0 && (
        <div className="rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 overflow-hidden">
          <div className="px-4 py-3 border-b border-emerald-900/70 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#E5C158]">
              Maser Alada Khorojer List
            </h3>
            <span className="text-xs text-[#9BB5A8]">{monthHistory.length} Mas</span>
          </div>
          <div className="divide-y divide-emerald-900/60">
            {monthHistory.map((mSum) => {
              const isSelected = mSum.month === selectedMonth;
              const hasRed = mSum.redAlerts.length > 0;
              return (
                <button
                  key={mSum.month}
                  type="button"
                  onClick={() => onSelectMonth(mSum.month)}
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#123829]' : 'hover:bg-[#103325]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#F4F7F5] flex items-center gap-2">
                      <span>{formatMonthLabel(mSum.month)}</span>
                      {hasRed && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold">
                          Alert
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#9BB5A8]">
                      {mSum.paidCount}/{mSum.rows.length} paid · Baki:{' '}
                      <span className="font-taka text-rose-300">
                        {formatTaka(mSum.totalRemaining)}
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold font-taka text-emerald-400">
                      {formatTaka(mSum.totalPaid)}
                    </p>
                    <p className="text-[11px] text-[#9BB5A8] font-taka">
                      Mot {formatTaka(mSum.totalExpected)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      {payModal && (
        <BkashPayModal
          row={payModal.row}
          initialTab={payModal.tab}
          onClose={() => setPayModal(null)}
          onUpdateItem={onUpdateItem}
          onMarkPaid={onMarkPaid}
          onShowToast={onShowToast}
        />
      )}

      {editorItem && (
        <ExpenseItemEditorModal
          existing={editorItem === 'new' ? undefined : editorItem}
          onClose={() => setEditorItem(null)}
          onSave={(payload) => {
            if (payload.id) {
              onUpdateItem(payload as MonthlyShopExpenseItem);
            } else {
              const { id: _ignored, ...rest } = payload;
              onAddItem(rest);
            }
          }}
          onDelete={onDeleteItem}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
