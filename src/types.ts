export type EntryType =
  | 'New Customer'
  | 'Customer Payment'
  | 'Doinik Khoroj'
  | 'Bari Khoroj'
  | 'Mistiri Present / Absent'
  | 'Mistiri Taka'
  | 'Bank Kisti'
  | 'Mohajon'
  | 'Ai';

export const ENTRY_TYPES: EntryType[] = [
  'New Customer',
  'Customer Payment',
  'Doinik Khoroj',
  'Bari Khoroj',
  'Mistiri Present / Absent',
  'Mistiri Taka',
  'Bank Kisti',
  'Mohajon',
  'Ai',
];

export type MenuSection =
  | 'entry'
  | 'mot-hisab'
  | 'masher-hisab'
  | 'customer-baki'
  | 'customer-porishod'
  | 'doinik-khoroj'
  | 'bari-khoroj'
  | 'masik-dokan-khoroj'
  | 'mistiri-chart'
  | 'mohajon-list'
  | 'bank-loan'
  | 'maliker-kaj'
  | 'name-list'
  | 'sob-entry';

export interface Customer {
  id: string;
  name: string;
}

export interface Mistiri {
  id: string;
  name: string;
  doinikBeton: number;
}

export interface Mohajon {
  id: string;
  dokanName: string;
  mohajonerName: string;
  purberBaki: number;
}

export interface Bank {
  id: string;
  name: string;
  motLoan: number;
  kistiKoita: number;
  protiKisti: number;
  frequency: 'Mase' | 'Soptahe';
}

export interface Bari {
  id: string;
  name: string;
}

export interface DoinikKhorojName {
  id: string;
  name: string;
}

export interface CustomerJob {
  id: string;
  entryId: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  customerId: string;
  kajerBiboron: string;
  motTaka: number;
  baina: number;
  deliveryDate: string; // YYYY-MM-DD
  kothaiDelivery: string;
}

export interface EntryBase {
  id: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  type: EntryType;
  createdAt: number;
}

export interface NewCustomerEntry extends EntryBase {
  type: 'New Customer';
  customerId: string;
  jobId: string;
  kajerBiboron: string;
  motTaka: number;
  baina: number;
  deliveryDate: string;
  kothaiDelivery: string;
}

export interface CustomerPaymentEntry extends EntryBase {
  type: 'Customer Payment';
  customerId: string;
  jobId: string;
  taka: number;
}

export interface DoinikKhorojEntry extends EntryBase {
  type: 'Doinik Khoroj';
  khorojNameId?: string;
  biboron: string;
  taka: number;
}

export interface BariKhorojEntry extends EntryBase {
  type: 'Bari Khoroj';
  bariId: string;
  biboron: string;
  taka: number;
}

export interface MistiriAttendanceEntry extends EntryBase {
  type: 'Mistiri Present / Absent';
  mistiriId: string;
  status: 'Present' | 'Absent';
  customerId: string;
  jobId?: string;
  targetType?: 'customer' | 'maliker-kaj';
  malikerKajId?: string;
  betonSnapshot: number;
}

export interface MistiriTakaEntry extends EntryBase {
  type: 'Mistiri Taka';
  mistiriId: string;
  taka: number;
}

export interface BankKistiEntry extends EntryBase {
  type: 'Bank Kisti';
  bankId: string;
  taka: number;
}

export interface MohajonEntry extends EntryBase {
  type: 'Mohajon';
  mohajonId: string;
  memoNo: string;
  bakiTaka: number;
  jomaTaka: number;
  targetType: 'customer' | 'dokan';
  customerId?: string;
  jobId?: string;
}

export interface AiEntry extends EntryBase {
  type: 'Ai';
  biboron: string;
  taka: number;
}

export type Entry =
  | NewCustomerEntry
  | CustomerPaymentEntry
  | DoinikKhorojEntry
  | BariKhorojEntry
  | MistiriAttendanceEntry
  | MistiriTakaEntry
  | BankKistiEntry
  | MohajonEntry
  | AiEntry;

export interface MalikerKaj {
  id: string;
  name: string;
  biboron: string;
  mapText?: string;
  fitType?: 'Raining fit' | 'Skoyar fit' | 'Pic';
  jaiga: string;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  motFit?: number;
  ratePerFit?: number;
  taka?: number;
  status: 'pending' | 'done';
}

export type MonthlyExpenseKind = 'vara' | 'karent' | 'other';
export type BkashPayMode = 'send-money' | 'payment' | 'pay-bill';

export interface MonthlyShopExpenseItem {
  id: string;
  name: string;
  kind: MonthlyExpenseKind;
  defaultAmount: number;
  dueDay?: number; // 1–31
  bkashNumber?: string;
  bkashMode?: BkashPayMode;
  bkashRef?: string;
  bkashPayUrl?: string;
  active: boolean;
}

export interface MonthlyShopExpensePayment {
  id: string;
  itemId: string;
  month: string; // YYYY-MM
  paidDate: string; // YYYY-MM-DD
  amount: number;
  method: 'bKash' | 'Cash' | 'Bank';
  trxId?: string;
  note?: string;
  linkedEntryId?: string;
  createdAt: number;
}

export interface HisabState {
  version: number;
  initialized: boolean;
  customers: Customer[];
  mistiris: Mistiri[];
  mohajons: Mohajon[];
  banks: Bank[];
  baris: Bari[];
  doinikKhorojNames?: DoinikKhorojName[];
  jobs: CustomerJob[];
  entries: Entry[];
  malikerKaj: MalikerKaj[];
  kajTypes?: string[];
  mistiriPresentActiveKeys?: string[];
  monthlyShopExpenses?: MonthlyShopExpenseItem[];
  monthlyShopPayments?: MonthlyShopExpensePayment[];
}
