import React from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  Map as MapIcon,
  RotateCcw,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { AgencyAggregate, CommuneAggregate, DashboardTab } from '../types/portfolio';
import { agencyAccentColor, formatMoney, formatNumber } from '../utils/portfolioEngine';

interface SidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  unmatchedCount: number;
  agencies: AgencyAggregate[];
  communes: CommuneAggregate[];
  matchRatePct: number;
  totalRows: number;
  sourceName: string;
  isDemo: boolean;
  onImportCSVClick: () => void;
  onImportMappingClick: () => void;
  onLoadDemo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'map', label: 'Cartographie', icon: MapIcon },
  { id: 'agencies', label: 'Agences & Top 50', icon: Building2 },
  { id: 'creditors', label: 'Créanciers', icon: Users },
  { id: 'anomalies', label: 'Anomalies', icon: AlertTriangle },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  unmatchedCount,
  agencies,
  communes,
  matchRatePct,
  totalRows,
  sourceName,
  isDemo,
  onImportCSVClick,
  onImportMappingClick,
  onLoadDemo,
  mobileOpen,
  onCloseMobile,
}) => {
  const [expandedAgency, setExpandedAgency] = React.useState<string>('');

  const sidebarBody = (
    <div className="flex h-full w-[248px] flex-col bg-[#0D3B3B] text-[#F8FAFC] select-none">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[#164E4E] px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 border border-[#10B981]/30">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 text-[#10B981]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 3v18h18" />
              <path d="M7 15l4-4 4 3 5-6" />
            </svg>
          </div>
          <span className="font-display text-[15px] font-semibold tracking-tight text-white truncate whitespace-nowrap">
            Créances Guelma
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-[#99C2C2] hover:bg-[#164E4E] hover:text-white lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Navigation principale">
        <div className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wide text-[#7BA7A7]">
          Analyse portefeuille
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0F4949] text-white'
                  : 'text-[#B2D3D3] hover:bg-[#134646] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active ? 'text-[#10B981]' : 'text-[#7BA7A7] group-hover:text-[#B2D3D3]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'anomalies' && unmatchedCount > 0 && (
                <span
                  className={`font-mono-num text-[11.5px] font-medium ${
                    active ? 'text-[#FBBF24]' : 'text-[#F59E0B]'
                  }`}
                >
                  {formatNumber(unmatchedCount)}
                </span>
              )}
            </button>
          );
        })}

        {/* Agency directory and attached communes */}
        <div className="mt-2 border-t border-[#164E4E] pt-3">
          <div className="px-2.5 pb-2 text-[11px] font-medium tracking-wide text-[#7BA7A7]">
            AGENCES & COMMUNES RATTACHÉES
          </div>
          <div className="space-y-1">
            {agencies.map((agency) => {
              const expanded = expandedAgency === agency.code;
              const agencyCommunes = communes
                .filter((commune) => commune.agencies.includes(agency.code))
                .sort((a, b) => b.amount - a.amount);
              return (
                <div key={agency.code} className="rounded-lg">
                  <button
                    type="button"
                    onClick={() => setExpandedAgency(expanded ? '' : agency.code)}
                    aria-expanded={expanded}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      expanded ? 'bg-[#134646]' : 'hover:bg-[#134646]'
                    }`}
                  >
                    {expanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#7BA7A7]" />
                    )}
                    <span
                      className="h-2 w-2 shrink-0 rounded-sm"
                      style={{ backgroundColor: agencyAccentColor(agency.code) }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-[#E6F2F2]">
                        {agency.label}
                      </span>
                      <span className="block text-[10.5px] text-[#8EB8B8]">
                        {agencyCommunes.length} communes · {formatNumber(agency.clientsCount)} débiteurs
                      </span>
                    </span>
                    <span className="shrink-0 font-mono-num text-[10.5px] text-[#B2D3D3]">
                      {formatMoney(agency.amount)}
                    </span>
                  </button>
                  {expanded && (
                    <div className="ml-5 border-l border-[#286060] py-1 pl-2">
                      {agencyCommunes.length === 0 ? (
                        <p className="px-2 py-1.5 text-[11px] text-[#8EB8B8]">
                          Aucune commune rattachée
                        </p>
                      ) : (
                        agencyCommunes.map((commune) => (
                          <div
                            key={commune.code}
                            className="flex items-start justify-between gap-2 rounded-md px-2 py-1.5"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-[11.5px] text-[#D5E7E7]">
                                {commune.name}
                              </span>
                              <span className="block text-[10px] text-[#80AAAA]">
                                {formatNumber(commune.clients)} débiteurs · {formatNumber(commune.claims)} créances
                              </span>
                            </span>
                            <span className="shrink-0 pt-0.5 font-mono-num text-[10px] text-[#A9CACA]">
                              {formatMoney(commune.amount)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Data actions */}
        <div className="pt-5">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wide text-[#7BA7A7]">
            Sources & référentiels
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onImportCSVClick();
                onCloseMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#B2D3D3] transition-colors hover:bg-[#134646] hover:text-white whitespace-nowrap"
            >
              <Upload className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>Charger portefeuille CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onImportMappingClick();
                onCloseMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#B2D3D3] transition-colors hover:bg-[#134646] hover:text-white whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#7BA7A7]" />
              <span>Table agences (.xlsx)</span>
            </button>
            {!isDemo && (
              <button
                type="button"
                onClick={() => {
                  onLoadDemo();
                  onCloseMobile();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#B2D3D3] transition-colors hover:bg-[#134646] hover:text-white whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-[#7BA7A7]" />
                <span>Revenir à l’aperçu démo</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Bottom local dataset summary */}
      <div className="border-t border-[#164E4E] p-4">
        <div className="rounded-lg bg-[#0A2E2E] border border-[#164E4E] p-3">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="font-medium text-white truncate" title={sourceName}>
              {sourceName}
            </span>
            <span className="font-mono-num text-[11px] text-[#10B981] shrink-0">
              {matchRatePct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#164E4E]">
            <div
              className="h-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, matchRatePct))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#8EB8B8]">
            <span>{formatNumber(totalRows)} lignes</span>
            <span>Session locale</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:shrink-0">{sidebarBody}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
};
