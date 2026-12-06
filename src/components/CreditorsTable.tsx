import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import type {
  AgencyAggregate,
  CommuneAggregate,
  CreditorAggregate,
  CreditorFilters,
  UnmatchedRecord,
} from '../types/portfolio';
import {
  agencyDisplay,
  agencyLabel,
  exportToCSV,
  formatMoney,
  formatNumber,
} from '../utils/portfolioEngine';

interface CreditorsTableProps {
  creditors: CreditorAggregate[];
  unmatchedRecords: UnmatchedRecord[];
  communes: CommuneAggregate[];
  agencies: AgencyAggregate[];
  billingGroups: string[];
  filters: CreditorFilters;
  onFiltersChange: (next: CreditorFilters) => void;
  mode: 'creditors' | 'anomalies';
}

const PAGE_SIZE = 40;

export const CreditorsTable: React.FC<CreditorsTableProps> = ({
  creditors,
  unmatchedRecords,
  communes,
  agencies,
  billingGroups,
  filters,
  onFiltersChange,
  mode,
}) => {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(
    1,
    Math.ceil((mode === 'creditors' ? creditors.length : unmatchedRecords.length) / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);

  const pageCreditors = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return creditors.slice(start, start + PAGE_SIZE);
  }, [creditors, safePage]);

  const pageAnomalies = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return unmatchedRecords.slice(start, start + PAGE_SIZE);
  }, [unmatchedRecords, safePage]);

  const updateFilter = <K extends keyof CreditorFilters>(key: K, value: CreditorFilters[K]) => {
    setPage(1);
    onFiltersChange({ ...filters, [key]: value });
  };

  const handleExportCreditors = () => {
    exportToCSV(
      'analyse_creanciers_guelma.csv',
      [
        'Numéro client',
        'Créancier',
        'Commune(s)',
        'Agence(s)',
        'Référence(s)',
        'Nombre de créances',
        'Montant DA',
      ],
      creditors.map((x) => [
        x.client,
        x.name,
        x.communes.join(', '),
        x.agencies.map(agencyDisplay).join(', '),
        x.references.join(', '),
        x.claims,
        x.amount.toFixed(2),
      ])
    );
  };

  const handleExportAnomalies = () => {
    exportToCSV(
      'creances_hors_communes_identifiees.csv',
      [
        'Numero Client',
        'Intitulé Client',
        'Référence Lieux',
        'Adresse lieux',
        'Montant DA',
        'Nombre Creance',
        'Diagnostic',
      ],
      unmatchedRecords.map((r) => [
        r.client,
        r.name,
        r.ref,
        r.address,
        r.amount.toFixed(2),
        r.claims,
        r.reason,
      ])
    );
  };

  if (mode === 'anomalies') {
    return (
      <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[18px] font-semibold text-[#1E293B]">
              Contrôle qualité · Créances hors communes identifiées
            </h2>
            <p className="text-[13px] text-[#64748B]">
              Lignes dont le code commune source est absent du référentiel des 34 communes de Guelma
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportAnomalies}
            disabled={unmatchedRecords.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#64748B]" />
            <span>Exporter sans commune identifiée ({formatNumber(unmatchedRecords.length)})</span>
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[#F8FAFC] text-[11.5px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-3.5 py-2.5">N° client</th>
                <th className="px-3.5 py-2.5">Intitulé</th>
                <th className="px-3.5 py-2.5">Référence lieux</th>
                <th className="px-3.5 py-2.5">Adresse</th>
                <th className="px-3.5 py-2.5">Diagnostic</th>
                <th className="px-3.5 py-2.5 text-right">Montant (DA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {pageAnomalies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#10B981] font-medium">
                    Aucune anomalie détectée : toutes les lignes sont affectées à une commune.
                  </td>
                </tr>
              ) : (
                pageAnomalies.map((r, i) => (
                  <tr key={`${r.client}-${r.ref}-${i}`} className="hover:bg-[#F8FAFC]">
                    <td className="px-3.5 py-2.5 font-mono-num text-[#64748B]">{r.client || '—'}</td>
                    <td className="px-3.5 py-2.5 font-medium text-[#1E293B] max-w-[210px] truncate">
                      {r.name || '—'}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono-num text-[#1E293B]">{r.ref || 'Vide'}</td>
                    <td className="px-3.5 py-2.5 text-[#64748B] max-w-[230px] truncate">
                      {r.address || '—'}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-[#D97706]">{r.reason}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#1E293B]">
                      {formatMoney(r.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {unmatchedRecords.length > PAGE_SIZE && (
          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={unmatchedRecords.length}
            onPageChange={setPage}
          />
        )}
      </article>
    );
  }

  return (
    <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] font-semibold text-[#1E293B]">
            Détail des créanciers
          </h2>
          <p className="text-[13px] text-[#64748B]">
            Agrégation par numéro client · {formatNumber(creditors.length)} créanciers correspondant aux filtres
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCreditors}
            disabled={creditors.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D3B3B] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#0F4949] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Exporter créanciers</span>
          </button>
          <button
            type="button"
            onClick={handleExportAnomalies}
            disabled={unmatchedRecords.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#64748B]" />
            <span>Exporter anomalies</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Rechercher créancier, N° client ou référence…"
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-[13px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={filters.communeCode}
          onChange={(e) => updateFilter('communeCode', e.target.value)}
          aria-label="Filtrer par commune"
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#1E293B] focus:border-[#10B981] focus:bg-white focus:outline-none"
        >
          <option value="">Toutes les communes</option>
          {communes.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={filters.agencyCode}
          onChange={(e) => updateFilter('agencyCode', e.target.value)}
          aria-label="Filtrer par agence"
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#1E293B] focus:border-[#10B981] focus:bg-white focus:outline-none"
        >
          <option value="">Toutes les agences</option>
          {agencies.map((a) => (
            <option key={a.code} value={a.code}>
              {agencyLabel(a.code)} ({a.code})
            </option>
          ))}
        </select>

        <select
          value={filters.sort}
          onChange={(e) =>
            updateFilter('sort', e.target.value as CreditorFilters['sort'])
          }
          aria-label="Trier les créanciers"
          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#1E293B] focus:border-[#10B981] focus:bg-white focus:outline-none"
        >
          <option value="amount">Tri : Montant ↓</option>
          <option value="count">Tri : Créances ↓</option>
          <option value="name">Tri : Créancier A–Z</option>
        </select>
      </div>

      {/* Secondary numeric range & billing group filters */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <select
          value={filters.billingGroup}
          onChange={(e) => updateFilter('billingGroup', e.target.value)}
          aria-label="Groupe de facturation"
          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#1E293B] focus:border-[#10B981] focus:outline-none"
        >
          <option value="">Groupe facturation : Tous</option>
          {billingGroups.map((g) => (
            <option key={g} value={g}>
              Groupe {g}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          value={filters.claimsMin}
          onChange={(e) => updateFilter('claimsMin', e.target.value)}
          placeholder="Créances min"
          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:outline-none"
        />
        <input
          type="number"
          min={0}
          value={filters.claimsMax}
          onChange={(e) => updateFilter('claimsMax', e.target.value)}
          placeholder="Créances max"
          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:outline-none"
        />
        <input
          type="number"
          min={0}
          value={filters.amountMin}
          onChange={(e) => updateFilter('amountMin', e.target.value)}
          placeholder="Montant min (DA)"
          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:outline-none"
        />
        <input
          type="number"
          min={0}
          value={filters.amountMax}
          onChange={(e) => updateFilter('amountMax', e.target.value)}
          placeholder="Montant max (DA)"
          className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:outline-none"
        />
      </div>

      {/* High-density Table */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="bg-[#F8FAFC] text-[11.5px] font-semibold text-[#64748B] border-b border-[#E2E8F0]">
            <tr>
              <th className="px-3.5 py-2.5">N° client</th>
              <th className="px-3.5 py-2.5">Créancier</th>
              <th className="px-3.5 py-2.5">Commune(s)</th>
              <th className="px-3.5 py-2.5">Agence(s)</th>
              <th className="px-3.5 py-2.5">Référence(s)</th>
              <th className="px-3.5 py-2.5 text-right">Créances</th>
              <th className="px-3.5 py-2.5 text-right">Montant (DA)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {pageCreditors.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                  Aucun créancier ne correspond aux critères sélectionnés.
                </td>
              </tr>
            ) : (
              pageCreditors.map((x) => (
                <tr key={x.identity} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="px-3.5 py-2.5 font-mono-num text-[12px] text-[#64748B] whitespace-nowrap">
                    {x.client}
                  </td>
                  <td
                    className="px-3.5 py-2.5 font-medium text-[#1E293B] max-w-[230px] truncate"
                    title={x.name}
                  >
                    {x.name}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#1E293B] max-w-[160px] truncate">
                    {x.communes.join(', ') || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#64748B] whitespace-nowrap">
                    {x.agencies.map(agencyDisplay).join(', ') || 'Non définie'}
                  </td>
                  <td
                    className="px-3.5 py-2.5 font-mono-num text-[12px] text-[#64748B] max-w-[160px] truncate"
                    title={x.references.join(', ')}
                  >
                    {x.references.join(', ') || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num text-[#1E293B]">
                    {formatNumber(x.claims)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-num font-semibold text-[#1E293B] whitespace-nowrap">
                    {formatMoney(x.amount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {creditors.length > PAGE_SIZE && (
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          totalItems={creditors.length}
          onPageChange={setPage}
        />
      )}
    </article>
  );
};

const PaginationBar: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (p: number) => void;
}> = ({ page, totalPages, totalItems, onPageChange }) => (
  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#64748B]">
    <span>
      Page <strong className="font-mono-num text-[#1E293B]">{page}</strong> sur{' '}
      <strong className="font-mono-num text-[#1E293B]">{totalPages}</strong> ·{' '}
      <span className="font-mono-num">{formatNumber(totalItems)}</span> éléments
    </span>
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        <span>Précédent</span>
      </button>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1E293B] hover:bg-[#F8FAFC] disabled:opacity-40"
      >
        <span>Suivant</span>
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
);
