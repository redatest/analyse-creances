import React from 'react';
import type { PortfolioSummary } from '../types/portfolio';
import { formatCompactMoney, formatMoney, formatNumber } from '../utils/portfolioEngine';

interface KpiStripProps {
  summary: PortfolioSummary;
  onInspectAnomalies?: () => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ summary, onInspectAnomalies }) => {
  const unmatchedPct =
    summary.portfolioTotal > 0
      ? (summary.unmatchedAmount / summary.portfolioTotal) * 100
      : 0;
  const matchedAmountPct =
    summary.portfolioTotal > 0
      ? (summary.matchedAmount / summary.portfolioTotal) * 100
      : 0;
  const activeCommunesCount = summary.communeAggregates.filter((c) => c.amount > 0).length;
  const topAgency = summary.agencyAggregates[0];

  return (
    <section
      aria-label="Indicateurs clés du portefeuille"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
    >
      {/* 1. Montant du portefeuille */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Montant du portefeuille</span>
          <span className="font-mono-num text-[12px] text-[#64748B]">
            {formatNumber(summary.totalRows)} lignes
          </span>
        </div>
        <div
          className="mt-2 font-mono-num text-[22px] font-semibold tracking-tight text-[#1E293B]"
          title={formatMoney(summary.portfolioTotal)}
        >
          {formatMoney(summary.portfolioTotal)}
        </div>
        <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
          <div
            className="bg-[#10B981]"
            style={{ width: `${Math.min(100, matchedAmountPct)}%` }}
          />
          <div
            className="bg-[#F59E0B]"
            style={{ width: `${Math.min(100, unmatchedPct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#64748B]">
          <span>Total du fichier CSV</span>
          <span className="font-mono-num text-[#10B981] font-medium">
            {matchedAmountPct.toFixed(1)}% ventilé
          </span>
        </div>
      </article>

      {/* 2. Montant réparti par commune */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Montant réparti par commune</span>
          <span className="font-mono-num text-[12px] font-semibold text-[#10B981]">
            {summary.matchRatePct.toFixed(1)}% des lignes
          </span>
        </div>
        <div
          className="mt-2 font-mono-num text-[22px] font-semibold tracking-tight text-[#1E293B]"
          title={formatMoney(summary.matchedAmount)}
        >
          {formatMoney(summary.matchedAmount)}
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
          <div
            className="h-full bg-[#10B981] transition-all duration-300"
            style={{ width: `${Math.min(100, summary.matchRatePct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#64748B]">
          <span>Ventilé sur {activeCommunesCount} communes</span>
          <span className="font-mono-num">{formatNumber(summary.matchedRows)} lignes</span>
        </div>
      </article>

      {/* 3. Montant hors communes identifiées */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Montant hors communes identifiées</span>
          {summary.unmatchedRows > 0 && onInspectAnomalies ? (
            <button
              type="button"
              onClick={onInspectAnomalies}
              className="text-[12px] font-medium text-[#0D3B3B] underline decoration-[#CBD5E1] underline-offset-2 hover:text-[#10B981]"
            >
              Diagnostiquer
            </button>
          ) : (
            <span className="text-[12px] font-medium text-[#10B981]">Conforme</span>
          )}
        </div>
        <div
          className={`mt-2 font-mono-num text-[22px] font-semibold tracking-tight ${
            summary.unmatchedAmount > 0 ? 'text-[#B45309]' : 'text-[#1E293B]'
          }`}
          title={formatMoney(summary.unmatchedAmount)}
        >
          {formatMoney(summary.unmatchedAmount)}
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-sm bg-[#F1F5F9]">
          <div
            className="h-full bg-[#F59E0B]"
            style={{ width: `${Math.min(100, unmatchedPct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-[#64748B]">
          <span>Hors référentiel Guelma</span>
          <span className="font-mono-num">{formatNumber(summary.unmatchedRows)} lignes</span>
        </div>
      </article>

      {/* 4. Débiteurs répartis par commune */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Débiteurs répartis par commune</span>
          <span className="text-[12px] text-[#64748B]">Clients distincts</span>
        </div>
        <div className="mt-2 font-mono-num text-[22px] font-semibold tracking-tight text-[#1E293B]">
          {formatNumber(summary.matchedDebtors)}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[12px] text-[#64748B]">
          <span>Couverture agences</span>
          <span className="font-mono-num font-medium text-[#1E293B]">
            {summary.agencyAggregates.length} secteurs actifs
          </span>
        </div>
      </article>

      {/* 5. Nombre de créances */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Nombre de créances</span>
          <span className="text-[12px] text-[#64748B]">Total déclaré</span>
        </div>
        <div className="mt-2 font-mono-num text-[22px] font-semibold tracking-tight text-[#1E293B]">
          {formatNumber(summary.totalClaims)}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[12px] text-[#64748B]">
          <span>Affectées / hors référentiel</span>
          <span className="font-mono-num font-medium text-[#1E293B]">
            {formatNumber(summary.matchedClaims)} /{' '}
            {formatNumber(summary.totalClaims - summary.matchedClaims)}
          </span>
        </div>
      </article>

      {/* 6. Montant moyen / client */}
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[#64748B]">Montant moyen / client</span>
          <span className="text-[12px] text-[#64748B]">Sur montant réparti par commune</span>
        </div>
        <div
          className="mt-2 font-mono-num text-[22px] font-semibold tracking-tight text-[#1E293B]"
          title={formatMoney(summary.averagePerDebtor)}
        >
          {formatMoney(summary.averagePerDebtor)}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[12px] text-[#64748B]">
          <span>1er secteur</span>
          <span className="font-mono-num font-medium text-[#1E293B]">
            {topAgency
              ? `${topAgency.label} (${formatCompactMoney(topAgency.amount)})`
              : '—'}
          </span>
        </div>
      </article>
    </section>
  );
};
