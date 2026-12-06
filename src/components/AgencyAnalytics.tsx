import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type {
  AgencyAggregate,
  CommuneAggregate,
  MappingResult,
  RawRecord,
} from '../types/portfolio';
import {
  agencyAccentColor,
  agencyDisplay,
  exportToCSV,
  formatCompactMoney,
  formatMoney,
  formatNumber,
  getScopedCreditors,
} from '../utils/portfolioEngine';

interface AgencyAnalyticsProps {
  agencies: AgencyAggregate[];
  communes: CommuneAggregate[];
  records: RawRecord[];
  mapping: MappingResult;
  selectedAgencyCode: string;
  selectedCommuneCode: string;
  onSelectAgency: (code: string) => void;
  onSelectCommune: (code: string) => void;
  showTop50?: boolean;
}

export const AgencyAnalytics: React.FC<AgencyAnalyticsProps> = ({
  agencies,
  communes,
  records,
  mapping,
  selectedAgencyCode,
  selectedCommuneCode,
  onSelectAgency,
  onSelectCommune,
  showTop50 = true,
}) => {
  const [topAgencyCode, setTopAgencyCode] = useState<string>('');
  const [topAgencyOrder, setTopAgencyOrder] = useState<'amount_desc' | 'amount_asc' | 'claims_desc'>(
    'amount_desc'
  );
  const [topCommuneCode, setTopCommuneCode] = useState<string>('');
  const [topCommuneOrder, setTopCommuneOrder] = useState<
    'amount_desc' | 'amount_asc' | 'claims_desc'
  >('amount_desc');

  const activeAgencyForTop = topAgencyCode || selectedAgencyCode || agencies[0]?.code || '';
  const activeCommuneForTop = topCommuneCode || selectedCommuneCode || communes[0]?.code || '';

  const maxAgencyAmount = Math.max(1, ...agencies.map((a) => a.amount));
  const top10Communes = useMemo(
    () => [...communes].sort((a, b) => b.amount - a.amount).slice(0, 10),
    [communes]
  );
  const maxCommuneAmount = Math.max(1, ...top10Communes.map((c) => c.amount));

  const top50Agency = useMemo(() => {
    const list = getScopedCreditors(records, mapping, 'agency', activeAgencyForTop);
    return [...list]
      .sort((a, b) => {
        if (topAgencyOrder === 'claims_desc') return b.claims - a.claims || b.amount - a.amount;
        if (topAgencyOrder === 'amount_asc') return a.amount - b.amount;
        return b.amount - a.amount;
      })
      .slice(0, 50);
  }, [records, mapping, activeAgencyForTop, topAgencyOrder]);

  const top50Commune = useMemo(() => {
    const list = getScopedCreditors(records, mapping, 'commune', activeCommuneForTop);
    return [...list]
      .sort((a, b) => {
        if (topCommuneOrder === 'claims_desc') return b.claims - a.claims || b.amount - a.amount;
        if (topCommuneOrder === 'amount_asc') return a.amount - b.amount;
        return b.amount - a.amount;
      })
      .slice(0, 50);
  }, [records, mapping, activeCommuneForTop, topCommuneOrder]);

  const handleExportAgencies = () => {
    exportToCSV(
      'analyse_creances_par_agence.csv',
      ['Code agence', 'Libellé', 'Communes', 'Débiteurs', 'Créances', 'Montant DA', 'Part %'],
      agencies.map((a) => [
        a.code,
        a.label,
        a.communesCount,
        a.clientsCount,
        a.claims,
        a.amount.toFixed(2),
        a.sharePct.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Progress Bars + Agency Detail Table */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Horizontal progress bars card */}
        <article className="xl:col-span-5 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
            Répartition par agence & Top 10 communes
          </h2>
          <p className="text-[12.5px] text-[#64748B]">
            Cliquez sur une barre pour filtrer le tableau et la carte
          </p>

          {/* Agency bars */}
          <div className="mt-4">
            <div className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Secteurs d’agence
            </div>
            <div className="space-y-2.5">
              {agencies.map((a) => {
                const isSelected = selectedAgencyCode === a.code;
                return (
                  <button
                    key={a.code}
                    type="button"
                    onClick={() => onSelectAgency(isSelected ? '' : a.code)}
                    className={`block w-full text-left rounded-md px-2 py-1.5 transition-colors ${
                      isSelected ? 'bg-[#ECFDF5]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[#1E293B]">
                        {a.label}{' '}
                        <span className="font-mono-num text-[11.5px] text-[#64748B]">
                          ({a.code})
                        </span>
                      </span>
                      <span className="font-mono-num text-[12.5px] font-semibold text-[#1E293B]">
                        {formatCompactMoney(a.amount)} · {a.sharePct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${(a.amount / maxAgencyAmount) * 100}%`,
                          backgroundColor: agencyAccentColor(a.code),
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Top 10 Communes bars */}
          <div className="mt-5 border-t border-[#E2E8F0] pt-4">
            <div className="mb-2.5 text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Top 10 des communes
            </div>
            <div className="space-y-2">
              {top10Communes.map((c) => {
                const isSelected = selectedCommuneCode === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => onSelectCommune(isSelected ? '' : c.code)}
                    className={`grid w-full grid-cols-[120px_1fr_92px] items-center gap-3 rounded-md px-2 py-1 text-left transition-colors ${
                      isSelected ? 'bg-[#ECFDF5]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="truncate text-[12.5px] font-medium text-[#1E293B]">
                      {c.name}
                    </span>
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
                      <div
                        className="h-full bg-[#10B981] transition-all duration-300"
                        style={{ width: `${(c.amount / maxCommuneAmount) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-mono-num text-[12px] text-[#1E293B]">
                      {formatCompactMoney(c.amount)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        {/* Agency Detail Table */}
        <article className="xl:col-span-7 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
                Synthèse par secteur d’agence
              </h2>
              <p className="text-[12.5px] text-[#64748B]">
                Ventilation des montants, volume de créances, communes couvertes et part du risque
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportAgencies}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#64748B]" />
              <span>Exporter agences</span>
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="bg-[#F8FAFC] text-[11.5px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3.5 py-2.5">Agence</th>
                  <th className="px-3.5 py-2.5 text-right">Communes</th>
                  <th className="px-3.5 py-2.5 text-right">Débiteurs</th>
                  <th className="px-3.5 py-2.5 text-right">Créances</th>
                  <th className="px-3.5 py-2.5 text-right">Montant (DA)</th>
                  <th className="px-3.5 py-2.5 text-right">Part</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {agencies.map((a) => {
                  const isSelected = selectedAgencyCode === a.code;
                  return (
                    <tr
                      key={a.code}
                      onClick={() => onSelectAgency(isSelected ? '' : a.code)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#ECFDF5]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 font-medium text-[#1E293B]">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: agencyAccentColor(a.code) }}
                          />
                          <span>{agencyDisplay(a.code)}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num text-[#64748B]">
                        {formatNumber(a.communesCount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num text-[#1E293B]">
                        {formatNumber(a.clientsCount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num text-[#1E293B]">
                        {formatNumber(a.claims)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#1E293B]">
                        {formatMoney(a.amount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-num text-[#10B981] font-medium">
                        {a.sharePct.toFixed(2)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3 text-[12.5px]">
            <div>
              <span className="text-[#64748B]">Agences actives</span>
              <div className="mt-0.5 font-mono-num text-[15px] font-semibold text-[#1E293B]">
                {agencies.length} / 5 secteurs
              </div>
            </div>
            <div>
              <span className="text-[#64748B]">Secteur principal</span>
              <div className="mt-0.5 font-semibold text-[#1E293B]">
                {agencies[0] ? `${agencies[0].label} (${agencies[0].sharePct.toFixed(1)}%)` : '—'}
              </div>
            </div>
            <div>
              <span className="text-[#64748B]">Commune principale</span>
              <div className="mt-0.5 font-semibold text-[#1E293B]">
                {top10Communes[0]
                  ? `${top10Communes[0].name} (${formatCompactMoney(top10Communes[0].amount)})`
                  : '—'}
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* Row 2: Top 50 by Agency & Top 50 by Commune */}
      {showTop50 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Top 50 par Agence */}
          <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
                Top 50 créanciers par agence
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={activeAgencyForTop}
                  onChange={(e) => setTopAgencyCode(e.target.value)}
                  aria-label="Choisir une agence"
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] focus:border-[#10B981] focus:outline-none"
                >
                  {agencies.map((a) => (
                    <option key={a.code} value={a.code}>
                      {agencyDisplay(a.code)}
                    </option>
                  ))}
                </select>
                <select
                  value={topAgencyOrder}
                  onChange={(e) =>
                    setTopAgencyOrder(
                      e.target.value as 'amount_desc' | 'amount_asc' | 'claims_desc'
                    )
                  }
                  aria-label="Trier le Top 50 agence"
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] focus:border-[#10B981] focus:outline-none"
                >
                  <option value="amount_desc">Montant ↓</option>
                  <option value="amount_asc">Montant ↑</option>
                  <option value="claims_desc">Créances ↓</option>
                </select>
              </div>
            </div>

            <div className="mt-3 max-h-[340px] overflow-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="sticky top-0 bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2 w-8">#</th>
                    <th className="px-3 py-2">N° client</th>
                    <th className="px-3 py-2">Créancier</th>
                    <th className="px-3 py-2 text-right">Créances</th>
                    <th className="px-3 py-2 text-right">Montant (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {top50Agency.map((row, idx) => (
                    <tr key={`${row.client}-${idx}`} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2 font-mono-num text-[#64748B]">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono-num text-[#64748B]">{row.client}</td>
                      <td className="px-3 py-2 max-w-[190px] truncate font-medium text-[#1E293B]">
                        {row.name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num text-[#1E293B]">
                        {formatNumber(row.claims)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num font-semibold text-[#1E293B]">
                        {formatMoney(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          {/* Top 50 par Commune */}
          <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
                Top 50 créanciers par commune
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={activeCommuneForTop}
                  onChange={(e) => setTopCommuneCode(e.target.value)}
                  aria-label="Choisir une commune"
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] focus:border-[#10B981] focus:outline-none"
                >
                  {communes.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={topCommuneOrder}
                  onChange={(e) =>
                    setTopCommuneOrder(
                      e.target.value as 'amount_desc' | 'amount_asc' | 'claims_desc'
                    )
                  }
                  aria-label="Trier le Top 50 commune"
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] focus:border-[#10B981] focus:outline-none"
                >
                  <option value="amount_desc">Montant ↓</option>
                  <option value="amount_asc">Montant ↑</option>
                  <option value="claims_desc">Créances ↓</option>
                </select>
              </div>
            </div>

            <div className="mt-3 max-h-[340px] overflow-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="sticky top-0 bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2 w-8">#</th>
                    <th className="px-3 py-2">N° client</th>
                    <th className="px-3 py-2">Créancier</th>
                    <th className="px-3 py-2 text-right">Créances</th>
                    <th className="px-3 py-2 text-right">Montant (DA)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {top50Commune.map((row, idx) => (
                    <tr key={`${row.client}-${idx}`} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2 font-mono-num text-[#64748B]">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono-num text-[#64748B]">{row.client}</td>
                      <td className="px-3 py-2 max-w-[190px] truncate font-medium text-[#1E293B]">
                        {row.name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num text-[#1E293B]">
                        {formatNumber(row.claims)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num font-semibold text-[#1E293B]">
                        {formatMoney(row.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
