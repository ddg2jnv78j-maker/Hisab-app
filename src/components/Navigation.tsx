import React from 'react';
import { Menu, X, Calendar } from 'lucide-react';
import { MenuSection } from '../types';
import { formatMonthLabel } from '../calculations';
import { AppUpdateButton, PWAInstallButton } from './PWAInstall';

export interface MenuItemConfig {
  id: MenuSection;
  emoji: string;
  label: string;
}

export const MENU_ITEMS: MenuItemConfig[] = [
  { id: 'entry', emoji: '🏠', label: 'Entry' },
  { id: 'mot-hisab', emoji: '📊', label: 'Mot Hisab' },
  { id: 'masher-hisab', emoji: '🗓️', label: 'Masher Hisab' },
  { id: 'customer-baki', emoji: '👤', label: 'Customer Baki' },
  { id: 'customer-porishod', emoji: '✅', label: 'Customer Porishod' },
  { id: 'doinik-khoroj', emoji: '🧾', label: 'Doinik Khoroj' },
  { id: 'bari-khoroj', emoji: '🏠', label: 'Bari Khoroj' },
  { id: 'masik-dokan-khoroj', emoji: '🏢', label: 'Masik Dokan Khoroj' },
  { id: 'mistiri-chart', emoji: '🛠️', label: 'Mistiri Chart' },
  { id: 'mohajon-list', emoji: '🏪', label: 'Mohajon List' },
  { id: 'bank-loan', emoji: '🏦', label: 'Bank Loan' },
  { id: 'maliker-kaj', emoji: '📌', label: 'Maliker Kajer Hisab' },
  { id: 'name-list', emoji: '⚙️', label: 'Name List / Edit' },
  { id: 'sob-entry', emoji: '📋', label: 'Sob Entry' },
];

interface TopBarProps {
  selectedMonth: string;
  availableMonths: string[];
  onMonthChange: (month: string) => void;
  onOpenMenu: () => void;
  onGoHome: () => void;
  missingMistiriCount?: number;
  expenseAlertCount?: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  selectedMonth,
  availableMonths,
  onMonthChange,
  onOpenMenu,
  onGoHome,
  missingMistiriCount = 0,
  expenseAlertCount = 0,
}) => {
  const totalAlerts = missingMistiriCount + expenseAlertCount;
  return (
    <header className="sticky top-0 z-30 bg-[#061912]/95 backdrop-blur-md border-b border-emerald-900/80 pt-safe">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onGoHome}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-[#E5C158] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          Hisab App
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0 hidden xs:block" />
          <select
            aria-label="Mas select korun"
            value={selectedMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            className="min-h-[40px] max-w-[155px] sm:max-w-none rounded-xl bg-[#0D2C20] border border-[#D4AF37]/30 px-2.5 sm:px-3 py-1.5 text-sm font-semibold text-[#F4F7F5] focus:outline-none focus:border-[#D4AF37] cursor-pointer truncate"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m} className="bg-[#0D2C20] text-[#F4F7F5]">
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenMenu}
          className="relative min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-[#D4AF37] text-[#061912] font-bold text-sm sm:text-base flex items-center gap-1.5 shadow-sm hover:bg-[#E5C158] active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5 shrink-0" />
          <span>Menu</span>
          {totalAlerts > 0 && (
            <span
              aria-label={`${totalAlerts} ti alert ache`}
              className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold flex items-center justify-center border-2 border-[#061912]"
            >
              {totalAlerts}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

interface MenuDrawerProps {
  open: boolean;
  activeSection: MenuSection;
  onSelectSection: (sec: MenuSection) => void;
  onClose: () => void;
  missingMistiriCount?: number;
  expenseAlertCount?: number;
  expenseUpcomingCount?: number;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  activeSection,
  onSelectSection,
  onClose,
  missingMistiriCount = 0,
  expenseAlertCount = 0,
  expenseUpcomingCount = 0,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-[86%] max-w-sm h-full bg-[#092218] border-l border-[#D4AF37]/25 flex flex-col shadow-2xl pt-safe">
        <div className="px-5 py-4 border-b border-emerald-900/80 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-[#E5C158]">Hisab Menu</h2>
            <p className="text-xs text-[#9BB5A8]">Jekono hisab khulte tap korun</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0D2C20] border border-emerald-800/60 text-[#F4F7F5] hover:border-[#D4AF37]/50 cursor-pointer"
            aria-label="Menu bondho korun"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
          {MENU_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onClose();
                }}
                className={`w-full min-h-[50px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-left text-base font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#061912] font-bold shadow-sm'
                    : 'bg-[#0D2C20]/60 text-[#F4F7F5] hover:bg-[#123829] border border-emerald-900/60'
                }`}
              >
                <span className="text-xl leading-none shrink-0" aria-hidden="true">
                  {item.emoji}
                </span>
                <span className="truncate flex-1">{item.label}</span>
                {item.id === 'mistiri-chart' && missingMistiriCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold shrink-0">
                    {missingMistiriCount} baki
                  </span>
                )}
                {item.id === 'masik-dokan-khoroj' && expenseAlertCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold shrink-0">
                    {expenseAlertCount} Alert
                  </span>
                )}
                {item.id === 'masik-dokan-khoroj' &&
                  expenseAlertCount === 0 &&
                  expenseUpcomingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#061912] text-xs font-extrabold shrink-0">
                      {expenseUpcomingCount} Signal
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-900/80 pb-safe space-y-2">
          <PWAInstallButton />
          <AppUpdateButton />
        </div>
      </aside>
    </div>
  );
};
