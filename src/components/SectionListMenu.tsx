import React, { useState } from 'react';
import { ChevronRight, Menu, X } from 'lucide-react';

export interface SectionMenuListItem {
  id: string;
  title: string;
  subtitle?: string;
  valueText?: string;
  valueTone?: 'gold' | 'green' | 'red' | 'neutral';
  onSelect: () => void;
}

interface SectionListMenuProps {
  buttonLabel: string;
  drawerTitle: string;
  emptyText: string;
  items: SectionMenuListItem[];
  fullWidth?: boolean;
  totalLabel?: string;
  totalValue?: string;
  totalTone?: 'gold' | 'green' | 'red' | 'neutral';
  totalSubtext?: string;
}

export const SectionListMenu: React.FC<SectionListMenuProps> = ({
  buttonLabel,
  drawerTitle,
  emptyText,
  items,
  fullWidth = false,
  totalLabel,
  totalValue,
  totalTone = 'gold',
  totalSubtext,
}) => {
  const [open, setOpen] = useState(false);

  const totalToneClass =
    totalTone === 'green'
      ? 'text-emerald-400'
      : totalTone === 'red'
      ? 'text-rose-300'
      : totalTone === 'gold'
      ? 'text-[#E5C158]'
      : 'text-[#F4F7F5]';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${
          fullWidth ? 'w-full min-h-[54px] justify-between px-5' : 'min-h-[48px] px-4'
        } py-3 rounded-2xl bg-[#123829] border-2 border-[#D4AF37]/60 text-[#E5C158] font-extrabold text-base flex items-center gap-2.5 hover:bg-[#184734] active:scale-[0.98] transition-all cursor-pointer shadow-sm`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Menu className="w-5 h-5 shrink-0" />
          <span className="truncate">{buttonLabel}</span>
        </span>
        <span className="font-taka text-sm text-[#F4F7F5] shrink-0">({items.length})</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="fixed inset-0" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-2xl bg-[#092218] border border-[#D4AF37]/30 flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-emerald-900/80 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#E5C158]">{drawerTitle}</h3>
                <p className="text-xs text-[#9BB5A8]">
                  Jekono name-e tap korle tar detail hisab o edit khulbe
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#0D2C20] border border-emerald-800/60 text-[#F4F7F5] cursor-pointer"
                aria-label="List menu bondho korun"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {totalLabel && totalValue && (
              <div className="px-5 py-3 bg-[#0D2C20] border-b border-[#D4AF37]/35 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#CBE0D5]">{totalLabel}</p>
                  {totalSubtext && (
                    <p className="text-[11px] text-[#9BB5A8] font-taka">{totalSubtext}</p>
                  )}
                </div>
                <span className={`text-xl font-extrabold font-taka ${totalToneClass}`}>
                  {totalValue}
                </span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-2 pb-safe">
              {items.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#9BB5A8]">{emptyText}</div>
              ) : (
                items.map((item) => {
                  const toneClass =
                    item.valueTone === 'green'
                      ? 'text-emerald-400'
                      : item.valueTone === 'red'
                      ? 'text-rose-300'
                      : item.valueTone === 'gold'
                      ? 'text-[#E5C158]'
                      : 'text-[#F4F7F5]';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        item.onSelect();
                      }}
                      className="w-full min-h-[58px] px-4 py-3 rounded-xl bg-[#0D2C20] border border-emerald-900/70 hover:border-[#D4AF37]/60 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-bold text-[#F4F7F5] truncate">{item.title}</p>
                        {item.subtitle && (
                          <p className="text-xs text-[#9BB5A8] truncate mt-0.5">{item.subtitle}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.valueText && (
                          <span className={`text-sm font-extrabold font-taka ${toneClass}`}>
                            {item.valueText}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
