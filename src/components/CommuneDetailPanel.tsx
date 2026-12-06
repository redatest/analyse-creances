import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, MapPin, X } from 'lucide-react';
import type { CommuneAggregate, MappingResult, RawRecord } from '../types/portfolio';
import {
  agencyDisplay,
  exportTopCommuneXLSX,
  formatMoney,
  formatNumber,
  getScopedCreditors,
} from '../utils/portfolioEngine';

interface CommuneDetailPanelProps {
  commune: CommuneAggregate | null;
  allCommunes: CommuneAggregate[];
  records: RawRecord[];
  mapping: MappingResult;
  onSelectCommune: (code: string) => void;
}

export const CommuneDetailPanel: React.FC<CommuneDetailPanelProps> = ({
  commune,
  allCommunes,
  records,
  mapping,
  onSelectCommune,
}) => {
  const [rankingMode, setRankingMode] = useState<'amount' | 'claims'>('amount');

  const topItems = useMemo(() => {
    if (!commune) return [];
    const list = getScopedCreditors(records, mapping, 'commune', commune.code);
    if (rankingMode === 'claims') {
      return [...list].sort((a, b) => b.claims - a.claims || b.amount - a.amount).slice(0, 100);
    }
    return [...list].sort((a, b) => b.amount - a.amount).slice(0, 100);
  }, [commune, records, mapping, rankingMode]);

  const sortedCommunes = useMemo(
    () => [...allCommunes].sort((a, b) => b.amount - a.amount),
    [allCommunes]
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-semibold text-[#1E293B] truncate">
            {commune ? commune.name : 'Détail de la commune'}
          </h2>
          <p className="text-[12.5px] text-[#64748B]">
            {commune
              ? `${
                  commune.agencies.length
                    ? commune.agencies.map(agencyDisplay).join(' · ')
                    : 'Agence non définie'
                }`
              : 'Sélectionnez une commune sur la carte ou dans la liste'}
          </p>
        </div>

        {commune && (
          <button
            type="button"
            onClick={() => onSelectCommune('')}
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1E293B]"
            aria-label="Effacer la sélection communale"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Quick Commune Selector */}
      <div className="mt-3">
        <select
          value={commune?.code || ''}
          onChange={(e) => onSelectCommune(e.target.value)}
          aria-label="Choisir une commune"
          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#1E293B] focus:border-[#10B981] focus:bg-white focus:outline-none"
        >
          <option value="">Choisir une commune ({allCommunes.length})…</option>
          {sortedCommunes.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} — {formatMoney(c.amount)}
            </option>
          ))}
        </select>
      </div>

      {!commune ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
          <MapPin className="h-6 w-6 text-[#64748B]" />
          <p className="mt-2.5 text-[13.5px] font-medium text-[#1E293B]">
            Aucune commune sélectionnée
          </p>
          <p className="mt-1 max-w-xs text-[12.5px] text-[#64748B]">
            Cliquez sur un polygone de la carte ou sélectionnez une commune ci-dessus pour inspecter ses indicateurs et son Top 100.
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col min-h-0">
          {/* Flat inline stats separated by hairline dividers (no nested cards) */}
          <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-y border-[#E2E8F0] py-3">
            <div className="pr-3">
              <div className="text-[11.5px] text-[#64748B]">Montant total</div>
              <div className="mt-0.5 font-mono-num text-[14.5px] font-semibold text-[#1E293B]">
                {formatMoney(commune.amount)}
              </div>
            </div>
            <div className="px-3">
              <div className="text-[11.5px] text-[#64748B]">Créances</div>
              <div className="mt-0.5 font-mono-num text-[14.5px] font-semibold text-[#1E293B]">
                {formatNumber(commune.claims)}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[11.5px] text-[#64748B]">Débiteurs</div>
              <div className="mt-0.5 font-mono-num text-[14.5px] font-semibold text-[#1E293B]">
                {formatNumber(commune.clients)}
              </div>
            </div>
          </div>

          {/* Ranking mode segmented switch + Export XLSX */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
              <button
                type="button"
                onClick={() => setRankingMode('amount')}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  rankingMode === 'amount'
                    ? 'bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                }`}
              >
                Top 100 · Montant
              </button>
              <button
                type="button"
                onClick={() => setRankingMode('claims')}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  rankingMode === 'claims'
                    ? 'bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[#64748B] hover:text-[#1E293B]'
                }`}
              >
                Top 100 · Créances
              </button>
            </div>

            <button
              type="button"
              onClick={() => exportTopCommuneXLSX(commune.name, rankingMode, topItems)}
              disabled={topItems.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Export Excel</span>
            </button>
          </div>

          {/* Compact Top 100 table */}
          <div className="mt-3 flex-1 overflow-auto rounded-lg border border-[#E2E8F0] max-h-[340px]">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead className="sticky top-0 bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-2.5 py-2 w-8">#</th>
                  <th className="px-2.5 py-2">Créancier</th>
                  <th className="px-2.5 py-2 text-right">Créances</th>
                  <th className="px-2.5 py-2 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {topItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-[#64748B]">
                      Aucun créancier enregistré dans cette commune.
                    </td>
                  </tr>
                ) : (
                  topItems.map((item, idx) => (
                    <tr key={`${item.client}-${idx}`} className="hover:bg-[#F8FAFC]">
                      <td className="px-2.5 py-2 font-mono-num text-[11.5px] text-[#64748B]">
                        {idx + 1}
                      </td>
                      <td className="px-2.5 py-2 max-w-[165px]">
                        <div className="truncate font-medium text-[#1E293B]" title={item.name}>
                          {item.name}
                        </div>
                        <div className="font-mono-num text-[11px] text-[#64748B]">
                          {item.client}
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono-num text-[#1E293B]">
                        {formatNumber(item.claims)}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono-num font-medium text-[#1E293B]">
                        {formatMoney(item.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
