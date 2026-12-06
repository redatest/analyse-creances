import React from 'react';
import { Download, Menu, RotateCcw, Upload } from 'lucide-react';
import type { DashboardTab } from '../types/portfolio';

interface TopBarProps {
  activeTab: DashboardTab;
  selectedCommuneName?: string;
  selectedAgencyLabel?: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onImportCSVClick: () => void;
  onExportPrimary: () => void;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<DashboardTab, string> = {
  overview: 'Vue d’ensemble',
  map: 'Cartographie & Communes',
  agencies: 'Agences & Top 50',
  creditors: 'Détail des créanciers',
  anomalies: 'Contrôle & Anomalies',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  selectedCommuneName,
  selectedAgencyLabel,
  hasActiveFilters,
  onResetFilters,
  onImportCSVClick,
  onExportPrimary,
  onOpenMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
      {/* Left: Mobile trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-[#E2E8F0] p-2 text-[#1E293B] hover:bg-[#F8FAFC] lg:hidden"
          aria-label="Ouvrir la navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-[13.5px] min-w-0">
          <span className="hidden sm:inline text-[#64748B] whitespace-nowrap">
            Wilaya 24 · Guelma
          </span>
          <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-[15px] font-semibold text-[#1E293B] truncate whitespace-nowrap">
            {TAB_TITLES[activeTab]}
          </h1>
          {(selectedCommuneName || selectedAgencyLabel) && (
            <>
              <span className="text-[#CBD5E1] hidden md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline text-[13px] font-medium text-[#10B981] truncate whitespace-nowrap">
                {[selectedAgencyLabel, selectedCommuneName].filter(Boolean).join(' · ')}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Clean primary actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-medium text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#1E293B] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Réinitialiser</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExportPrimary}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1E293B] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#64748B]" />
          <span>Exporter CSV</span>
        </button>

        <button
          type="button"
          onClick={onImportCSVClick}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#059669] whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Importer CSV</span>
        </button>
      </div>
    </header>
  );
};
