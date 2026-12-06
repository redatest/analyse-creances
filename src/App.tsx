import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import defaultMappingRows from './data/default-mapping.json';
import { generateAnonymizedPreviewRecords } from './data/demoPortfolio';
import communesGeoJson from './data/guelma-communes.json';
import guelmaGeoJson from './data/guelma-geo.json';
import { AgencyAnalytics } from './components/AgencyAnalytics';
import { CommuneDetailPanel } from './components/CommuneDetailPanel';
import { CreditorsTable } from './components/CreditorsTable';
import { GuelmaMap } from './components/GuelmaMap';
import { KpiStrip } from './components/KpiStrip';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type {
  CreditorFilters,
  DashboardTab,
  GeoCommuneFeature,
  GuelmaGeoData,
  MappingResult,
  RawRecord,
} from './types/portfolio';
import {
  agencyDisplay,
  buildMappingFromRows,
  computePortfolioSummary,
  agencyAccentColor,
  exportToCSV,
  extractBillingGroup,
  getFilteredCreditors,
  parseMappingFile,
  parsePortfolioCSV,
} from './utils/portfolioEngine';

const geoData = guelmaGeoJson as unknown as GuelmaGeoData;
const communeFeatures = (
  communesGeoJson as unknown as { features: GeoCommuneFeature[] }
).features;

const INITIAL_FILTERS: CreditorFilters = {
  search: '',
  billingGroup: '',
  communeCode: '',
  agencyCode: '',
  claimsMin: '',
  claimsMax: '',
  amountMin: '',
  amountMax: '',
  sort: 'amount',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [mapping, setMapping] = useState<MappingResult>(() =>
    buildMappingFromRows(defaultMappingRows as unknown[][], geoData.communes)
  );
  const [records, setRecords] = useState<RawRecord[]>(() =>
    generateAnonymizedPreviewRecords()
  );
  const [sourceName, setSourceName] = useState('Aperçu anonymisé (Guelma)');
  const [isDemo, setIsDemo] = useState(true);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [mapMode, setMapMode] = useState<'agency' | 'heat'>('agency');
  // Sélections cartographiques indépendantes des filtres du tableau des créanciers.
  const [selectedCommuneCode, setSelectedCommuneCode] = useState('');
  const [selectedAgencyCode, setSelectedAgencyCode] = useState('');
  const [filters, setFilters] = useState<CreditorFilters>(INITIAL_FILTERS);

  const csvInputRef = useRef<HTMLInputElement>(null);
  const xlsxInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(
    () => computePortfolioSummary(records, geoData.communes, mapping),
    [records, mapping]
  );

  const filteredCreditors = useMemo(
    () => getFilteredCreditors(records, geoData.communes, mapping, filters),
    [records, mapping, filters]
  );

  const billingGroups = useMemo(
    () =>
      [...new Set(records.map((r) => extractBillingGroup(r.ref)).filter(Boolean))].sort(),
    [records]
  );

  const selectedCommuneObj = useMemo(
    () => summary.communeAggregates.find((c) => c.code === selectedCommuneCode) || null,
    [summary.communeAggregates, selectedCommuneCode]
  );

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.billingGroup ||
      filters.communeCode ||
      filters.agencyCode ||
      filters.claimsMin ||
      filters.claimsMax ||
      filters.amountMin ||
      filters.amountMax
  );

  const handleSelectCommune = (code: string) => {
    setSelectedCommuneCode(code);
  };

  const handleSelectAgency = (code: string) => {
    setSelectedAgencyCode(code);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelectedCommuneCode('');
    setSelectedAgencyCode('');
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parsePortfolioCSV(text);
      setRecords(parsed.records);
      setSourceName(file.name);
      setIsDemo(false);
      setFilters(INITIAL_FILTERS);
      setBannerFeedback({
        type: 'success',
        message: `${file.name} chargé localement · ${parsed.records.length.toLocaleString(
          'fr-FR'
        )} lignes (${parsed.formatLabel}).`,
      });
    } catch (err) {
      setBannerFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Erreur lors de la lecture du CSV.',
      });
    }
  };

  const handleImportMapping = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const nextMapping = await parseMappingFile(file, geoData.communes);
      setMapping(nextMapping);
      setBannerFeedback({
        type: 'success',
        message: `Référentiel mis à jour (${file.name}) · ${nextMapping.count} codes commune et ${nextMapping.agenciesCount} agences.`,
      });
    } catch (err) {
      setBannerFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erreur lors de la lecture du classeur de correspondance.',
      });
    }
  };

  const handleLoadDemo = () => {
    setRecords(generateAnonymizedPreviewRecords());
    setSourceName('Aperçu anonymisé (Guelma)');
    setIsDemo(true);
    setFilters(INITIAL_FILTERS);
    setBannerFeedback({
      type: 'success',
      message: 'Jeu de démonstration anonymisé rechargé (34 communes · 5 agences).',
    });
  };

  const handlePrimaryExport = () => {
    exportToCSV(
      'analyse_creanciers_guelma.csv',
      ['Numéro client', 'Créancier', 'Commune(s)', 'Agence(s)', 'Créances', 'Montant DA'],
      filteredCreditors.map((x) => [
        x.client,
        x.name,
        x.communes.join(', '),
        x.agencies.map(agencyDisplay).join(', '),
        x.claims,
        x.amount.toFixed(2),
      ])
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      {/* Hidden local file inputs */}
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,.txt"
        onChange={handleImportCSV}
        className="hidden"
      />
      <input
        ref={xlsxInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleImportMapping}
        className="hidden"
      />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unmatchedCount={summary.unmatchedRows}
        matchRatePct={summary.matchRatePct}
        totalRows={summary.totalRows}
        sourceName={sourceName}
        isDemo={isDemo}
        onImportCSVClick={() => csvInputRef.current?.click()}
        onImportMappingClick={() => xlsxInputRef.current?.click()}
        onLoadDemo={handleLoadDemo}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeTab={activeTab}
          selectedCommuneName={selectedCommuneObj?.name}
          selectedAgencyLabel={
            selectedAgencyCode ? agencyDisplay(selectedAgencyCode) : undefined
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          onImportCSVClick={() => csvInputRef.current?.click()}
          onExportPrimary={handlePrimaryExport}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 p-4 sm:p-5">
          {/* Optional contextual feedback banner */}
          {bannerFeedback && (
            <div
              className={`flex items-center justify-between gap-3 rounded-[10px] border px-4 py-2.5 text-[13px] ${
                bannerFeedback.type === 'error'
                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                  : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {bannerFeedback.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                )}
                <span className="truncate">{bannerFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerFeedback(null)}
                className="text-[12px] font-medium underline underline-offset-2 shrink-0"
              >
                Masquer
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              <KpiStrip
                summary={summary}
                onInspectAnomalies={() => setActiveTab('anomalies')}
              />

              <section className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-stretch">
                <article className="xl:col-span-7 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <GuelmaMap
                    communes={summary.communeAggregates}
                    features={communeFeatures}
                    wilayaGeometry={geoData.wilaya.geometry}
                    selectedCommuneCode={selectedCommuneCode}
                    selectedAgencyCode={selectedAgencyCode}
                    onSelectCommune={handleSelectCommune}
                    mode={mapMode}
                    onModeChange={setMapMode}
                  />
                </article>

                <article className="xl:col-span-5 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <CommuneDetailPanel
                    commune={selectedCommuneObj}
                    allCommunes={summary.communeAggregates}
                    records={records}
                    mapping={mapping}
                    onSelectCommune={handleSelectCommune}
                  />
                </article>
              </section>

              <AgencyAnalytics
                agencies={summary.agencyAggregates}
                communes={summary.communeAggregates}
                records={records}
                mapping={mapping}
                selectedAgencyCode={selectedAgencyCode}
                selectedCommuneCode={selectedCommuneCode}
                onSelectAgency={handleSelectAgency}
                onSelectCommune={handleSelectCommune}
                showTop50={false}
              />

              <CreditorsTable
                creditors={filteredCreditors}
                unmatchedRecords={summary.unmatchedRecords}
                communes={summary.communeAggregates}
                agencies={summary.agencyAggregates}
                billingGroups={billingGroups}
                filters={filters}
                onFiltersChange={setFilters}
                mode="creditors"
              />
            </>
          )}

          {/* CARTOGRAPHY TAB */}
          {activeTab === 'map' && (
            <>
              <section className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-stretch">
                <article className="xl:col-span-7 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <GuelmaMap
                    communes={summary.communeAggregates}
                    features={communeFeatures}
                    wilayaGeometry={geoData.wilaya.geometry}
                    selectedCommuneCode={selectedCommuneCode}
                    selectedAgencyCode={selectedAgencyCode}
                    onSelectCommune={handleSelectCommune}
                    mode="agency"
                  />
                </article>
                <article className="xl:col-span-5 rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <CommuneDetailPanel
                    commune={selectedCommuneObj}
                    allCommunes={summary.communeAggregates}
                    records={records}
                    mapping={mapping}
                    onSelectCommune={handleSelectCommune}
                  />
                </article>
              </section>

              <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <GuelmaMap
                  communes={summary.communeAggregates}
                  features={communeFeatures}
                  wilayaGeometry={geoData.wilaya.geometry}
                  selectedCommuneCode={selectedCommuneCode}
                  selectedAgencyCode={selectedAgencyCode}
                  onSelectCommune={handleSelectCommune}
                  mode="heat"
                  compact
                />
              </article>
            </>
          )}

          {/* AGENCIES & ATTACHED COMMUNES TAB */}
          {activeTab === 'agency-communes' && (
                          <section className="rounded-[10px] border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="mb-4">
                              <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
                                Agences et communes rattachées
                              </h2>
                              <p className="text-[12.5px] text-[#64748B]">
                                Répartition des communes selon leur agence de rattachement
                              </p>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                              {summary.agencyAggregates.map((agency) => {
                                const agencyCommunes = summary.communeAggregates
                                  .filter((commune) => commune.agencies.includes(agency.code))
                                  .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
                                return (
                                  <article
                                    key={agency.code}
                                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                                  >
                                    <div className="mb-2 flex items-center gap-2">
                                      <span
                                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                        style={{ backgroundColor: agencyAccentColor(agency.code) }}
                                      />
                                      <h3 className="text-[13px] font-semibold text-[#1E293B]">
                                        {agency.label}
                                      </h3>
                                    </div>
                                    {agencyCommunes.length > 0 ? (
                                      <ul className="space-y-1 border-l border-[#CBD5E1] pl-3">
                                        {agencyCommunes.map((commune) => (
                                          <li key={commune.code} className="text-[12.5px] text-[#475569]">
                                            {commune.name}
                                          </li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <p className="text-[12px] text-[#94A3B8]">
                                        Aucune commune rattachée
                                      </p>
                                    )}
                                  </article>
                                );
                              })}
                            </div>
                          </section>
          )}

          {/* AGENCIES & TOP 50 TAB */}
          {activeTab === 'agencies' && (
            <AgencyAnalytics
              agencies={summary.agencyAggregates}
              communes={summary.communeAggregates}
              records={records}
              mapping={mapping}
              selectedAgencyCode={selectedAgencyCode}
              selectedCommuneCode={selectedCommuneCode}
              onSelectAgency={handleSelectAgency}
              onSelectCommune={handleSelectCommune}
              showTop50
            />
          )}

          {/* CREDITORS TAB */}
          {activeTab === 'creditors' && (
            <CreditorsTable
              creditors={filteredCreditors}
              unmatchedRecords={summary.unmatchedRecords}
              communes={summary.communeAggregates}
              agencies={summary.agencyAggregates}
              billingGroups={billingGroups}
              filters={filters}
              onFiltersChange={setFilters}
              mode="creditors"
            />
          )}

          {/* ANOMALIES TAB */}
          {activeTab === 'anomalies' && (
            <CreditorsTable
              creditors={filteredCreditors}
              unmatchedRecords={summary.unmatchedRecords}
              communes={summary.communeAggregates}
              agencies={summary.agencyAggregates}
              billingGroups={billingGroups}
              filters={filters}
              onFiltersChange={setFilters}
              mode="anomalies"
            />
          )}

          {/* Clean quiet footer */}
          <footer className="border-t border-[#E2E8F0] pt-4 pb-2 text-[12px] text-[#64748B] flex flex-wrap items-center justify-between gap-2">
            <span>
              Wilaya 24 · Guelma · Traitement analytique local dans le navigateur (aucun téléversement serveur)
            </span>
            <span>
              Référentiels : redatest/algeria-geo · dz-geodata (OSM/ODbL)
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
