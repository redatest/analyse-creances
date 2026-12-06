import * as XLSX from 'xlsx';
import type {
  AgencyAggregate,
  CommuneAggregate,
  CreditorAggregate,
  CreditorFilters,
  GeoCommune,
  MappingResult,
  PortfolioSummary,
  RawRecord,
  UnmatchedRecord,
} from '../types/portfolio';

export const AGENCY_NAMES: Record<string, string> = {
  '121': 'Guelma',
  '123': 'Oued-Zenati',
  '125': 'Bouchegouf',
  '127': 'Héliopolis',
  '129': 'Maouna',
};

export const AGENCY_COLORS: Record<string, string> = {
  '121': '#10B981', // Emerald primary
  '123': '#0D9488', // Deep Teal
  '125': '#0284C7', // Crisp Sky Blue
  '127': '#F59E0B', // Warm Amber
  '129': '#6366F1', // Indigo Slate
};

export const AGENCY_FILLS: Record<string, string> = {
  '121': '#D1FAE5', // Emerald 100
  '123': '#CCFBF1', // Teal 100
  '125': '#E0F2FE', // Sky 100
  '127': '#FEF3C7', // Amber 100
  '129': '#E0E7FF', // Indigo 100
};

const COMMUNE_ALIASES: Record<string, string> = {
  nechmay1: '2402',
  insandal: '2407',
  ainsandal: '2407',
  ouedfragha: '2406',
  bordjsabath: '2421',
  hammamnbail: '2422',
  benimezineancien: '2416',
  elfedjoudjancien: '2420',
  boumahraancien: '2431',
  bouchegoufinden: '2425',
  djeballakhemis: '2434',
  khezara: '2415',
  bendjerrah: '2411',
  guelma2: '2401',
  salaouaannouna: '2429',
  houariboumedie: '2427',
};

export function agencyLabel(code: string): string {
  const clean = String(code ?? '').trim();
  return AGENCY_NAMES[clean] || `Agence ${clean}`;
}

export function agencyDisplay(code: string): string {
  const clean = String(code ?? '').trim();
  return `${agencyLabel(clean)} (${clean})`;
}

export function agencyAccentColor(code: string): string {
  return AGENCY_COLORS[String(code)] || '#64748B';
}

export function agencyMapFill(code: string): string {
  return AGENCY_FILLS[String(code)] || '#E2E8F0';
}

export function formatNumber(n: number, maxDigits = 0): string {
  return Number(n || 0).toLocaleString('fr-FR', {
    useGrouping: true,
    maximumFractionDigits: maxDigits,
  });
}

export function formatMoney(n: number): string {
  return `${Number(n || 0).toLocaleString('fr-FR', {
    useGrouping: true,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} DA`;
}

export function formatCompactMoney(n: number): string {
  const val = Number(n || 0);
  if (val >= 1_000_000_000) {
    return `${(val / 1_000_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Md DA`;
  }
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} M DA`;
  }
  return formatMoney(val);
}

export function norm(s: unknown): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0621-\u064a]/g, '');
}

export function cleanCode(v: unknown): string {
  return String(v ?? '')
    .trim()
    .replace(/\.0$/, '')
    .replace(/[^0-9]/g, '');
}

export function parseNumeric(s: unknown): number {
  let t = String(s ?? '')
    .replace(/\s/g, '')
    .replace(/[^0-9,.-]/g, '');
  if (t.includes(',') && t.includes('.')) {
    if (t.lastIndexOf(',') > t.lastIndexOf('.')) {
      t = t.replace(/\./g, '').replace(',', '.');
    } else {
      t = t.replace(/,/g, '');
    }
  } else if (t.includes(',')) {
    const p = t.split(',');
    if (p.length > 2 || p[p.length - 1].length === 3) {
      t = t.replace(/,/g, '');
    } else {
      t = t.replace(',', '.');
    }
  }
  return Number(t) || 0;
}

export function extractBillingGroup(ref: string): string {
  const digits = cleanCode(ref);
  return digits.length >= 7 ? digits.slice(5, 7) : '';
}

function parseRawCSVRows(source: string): string[][] {
  const s = source.replace(/^\uFEFF/, '');
  const out: string[][] = [];
  let row: string[] = [];
  let v = '';
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (q && s[i + 1] === '"') {
        v += '"';
        i++;
      } else {
        q = !q;
      }
    } else if ((c === ',' || c === ';' || c === '\t') && !q) {
      row.push(v);
      v = '';
    } else if ((c === '\n' || c === '\r') && !q) {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(v);
      if (row.some((x) => x.trim())) out.push(row);
      row = [];
      v = '';
    } else {
      v += c;
    }
  }
  row.push(v);
  if (row.some((x) => x.trim())) out.push(row);
  return out;
}

/**
 * Supports standard CSVs AND wrapped single-column exports like new source.csv
 * where each full line is enclosed in outer quotes with doubled inner quotes.
 */
export function parseCSV(source: string): string[][] {
  const rows = parseRawCSVRows(source);
  if (
    rows.length >= 2 &&
    rows[0].length === 1 &&
    (rows[0][0].includes(',"') || rows[0][0].includes(';"'))
  ) {
    return rows.flatMap((r) => parseRawCSVRows(r[0]));
  }
  return rows;
}

function findCol(headers: string[], terms: string[], exclude: string[] = []): number {
  const n = headers.map((x) => norm(x));
  const t = terms.map(norm);
  const ex = exclude.map(norm);
  const exact = n.findIndex((x) => t.includes(x) && !ex.some((e) => x.includes(e)));
  if (exact >= 0) return exact;
  return n.findIndex((x) => t.some((y) => x.includes(y)) && !ex.some((e) => x.includes(e)));
}

export function parsePortfolioCSV(text: string): {
  records: RawRecord[];
  formatLabel: string;
} {
  const rows = parseCSV(text);
  if (rows.length < 2) {
    throw new Error('Fichier CSV vide ou illisible.');
  }
  const h = rows[0];
  // Les champs de statut, état facture, dates de paiement/annulation,
  // mode de règlement et actions sont volontairement ignorés.
  const ci = findCol(h, ['code client', 'numero client', 'numéro client']);
  // Prioriser le véritable intitulé du créancier. Une colonne « Client »
  // peut en réalité contenir le type de client (ex. « Compte particulier »).
  const explicitNameIdx = findCol(
    h,
    ['intitulé client', 'intitule client', 'nom client', 'nom du client', 'raison sociale'],
    ['code', 'type', 'catégorie', 'categorie', 'segment']
  );
  const ni = explicitNameIdx >= 0
    ? explicitNameIdx
    : findCol(h, ['client'], ['code', 'type', 'catégorie', 'categorie', 'segment']);
  const ri = findCol(h, ['referance', 'référence', 'reference', 'référence lieux', 'reference lieux']);
  const ai = findCol(h, ['montant', 'montant (en da)']);
  const di = findCol(h, ['adresse lieux', 'adresse']);
  const claimsIdx = findCol(h, ['nombre creance', 'nombre de creances', 'nb creance']);

  if (ai < 0 || ri < 0) {
    throw new Error('Colonnes « Référence » ou « Montant » introuvables dans le CSV.');
  }
  if (ci < 0) {
    throw new Error('Colonne « Code client / Numéro client » introuvable dans le CSV.');
  }

  const isAggregatedFormat = claimsIdx >= 0;
  const records: RawRecord[] = [];

  for (const r of rows.slice(1)) {
    if (!r.some((v) => String(v ?? '').trim())) continue;
    const claimsVal = isAggregatedFormat ? Math.max(1, Math.round(parseNumeric(r[claimsIdx]))) : 1;

    records.push({
      client: String(r[ci] ?? '').trim(),
      name: ni >= 0 ? String(r[ni] ?? '').trim() : 'Client non renseigné',
      address: di >= 0 ? String(r[di] ?? '').trim() : '',
      ref: String(r[ri] ?? '').trim(),
      amount: parseNumeric(r[ai]),
      claims: claimsVal,
    });
  }

  if (!records.length) {
    throw new Error('Aucune ligne exploitable détectée dans le fichier CSV.');
  }

  return {
    records,
    formatLabel: isAggregatedFormat ? 'Format agrégé (Portefeuille)' : 'Format factures détaillées',
  };
}

export function buildMappingFromRows(rows: unknown[][], communes: GeoCommune[]): MappingResult {
  if (rows.length < 2) {
    throw new Error('Le fichier de correspondance commune/agence est vide.');
  }
  const headers = rows[0].map((v) => String(v ?? ''));
  const codeIndex = findCol(headers, ['code commune'], ['agence']);
  const labelIndex = findCol(headers, ['libelle', 'libellé', 'nom commune'], ['code', 'agence']);
  const agencyIndex = findCol(headers, ['code agence', 'code agence source', 'agence']);

  if (codeIndex < 0 || labelIndex < 0 || codeIndex === labelIndex) {
    throw new Error(`Colonnes CODE COMMUNE / LIBELLE absentes. En-têtes : ${headers.join(' | ')}`);
  }
  if (agencyIndex < 0) {
    throw new Error(`Colonne CODE AGENCE absente. En-têtes : ${headers.join(' | ')}`);
  }

  const byName = new Map(communes.map((g) => [norm(g.name), g.code]));
  const validGeoCodes = new Set(communes.map((g) => g.code));

  const mapCodes = new Map<string, string>();
  const mapAgencies = new Map<string, string>();
  const communeAgencies = new Map<string, Set<string>>();
  const ignoredLabels: string[] = [];
  let ignored = 0;

  for (const row of rows.slice(1)) {
    const sourceCode = cleanCode(row[codeIndex]).padStart(5, '0');
    const rawLabel = String(row[labelIndex] ?? '').trim();
    const label = norm(rawLabel);
    if (!sourceCode || sourceCode === '00000') continue;

    const target = byName.get(label) || COMMUNE_ALIASES[label];
    if (target && validGeoCodes.has(target)) {
      mapCodes.set(sourceCode, target);
      const agency = cleanCode(row[agencyIndex]);
      if (agency) {
        mapAgencies.set(sourceCode, agency);
        if (!communeAgencies.has(target)) {
          communeAgencies.set(target, new Set());
        }
        communeAgencies.get(target)!.add(agency);
      }
    } else {
      ignored++;
      if (rawLabel) ignoredLabels.push(`${sourceCode} (${rawLabel})`);
    }
  }

  if (!mapCodes.size) {
    throw new Error('Aucune commune du classeur n’a pu être associée aux 34 communes de Guelma.');
  }

  return {
    mapCodes,
    mapAgencies,
    communeAgencies,
    count: mapCodes.size,
    ignored,
    agenciesCount: new Set(mapAgencies.values()).size,
    ignoredLabels,
  };
}

export async function parseMappingFile(file: File, communes: GeoCommune[]): Promise<MappingResult> {
  let rows: unknown[][];
  if (/\.csv$/i.test(file.name)) {
    rows = parseCSV(await file.text());
  } else {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
  }
  return buildMappingFromRows(rows, communes);
}

export function computePortfolioSummary(
  records: RawRecord[],
  communes: GeoCommune[],
  mapping: MappingResult
): PortfolioSummary {
  const validGeoCodes = new Set(communes.map((g) => g.code));
  const sums = new Map<
    string,
    {
      amount: number;
      claims: number;
      lines: number;
      clients: Set<string>;
    }
  >();
  const agencySums = new Map<
    string,
    {
      amount: number;
      claims: number;
      clients: Set<string>;
      communes: Set<string>;
    }
  >();
  const matchedClients = new Set<string>();
  const unmatchedRecords: UnmatchedRecord[] = [];

  let portfolioTotal = 0;
  let matchedAmount = 0;
  let unmatchedAmount = 0;
  let unmatchedRows = 0;
  let matchedClaims = 0;
  let totalClaims = 0;

  for (const r of records) {
    portfolioTotal += r.amount;
    totalClaims += r.claims;

    const raw = cleanCode(r.ref).slice(0, 5).padStart(5, '0');
    const code = mapping.mapCodes.get(raw) || null;
    if (!code || !validGeoCodes.has(code)) {
      unmatchedRows++;
      unmatchedAmount += r.amount;
      unmatchedRecords.push({
        client: r.client,
        name: r.name,
        ref: r.ref,
        address: r.address,
        amount: r.amount,
        claims: r.claims,
        reason: r.ref ? `Code source ${raw} absent du référentiel` : 'Référence Lieux vide',
      });
      continue;
    }

    matchedAmount += r.amount;
    matchedClaims += r.claims;
    if (r.client) matchedClients.add(r.client);

    const cAgg = sums.get(code) || {
      amount: 0,
      claims: 0,
      lines: 0,
      clients: new Set<string>(),
    };
    cAgg.amount += r.amount;
    cAgg.claims += r.claims;
    cAgg.lines += 1;
    if (r.client) cAgg.clients.add(r.client);
    sums.set(code, cAgg);

    const agency = mapping.mapAgencies.get(raw);
    if (agency) {
      const aAgg = agencySums.get(agency) || {
        amount: 0,
        claims: 0,
        clients: new Set<string>(),
        communes: new Set<string>(),
      };
      aAgg.amount += r.amount;
      aAgg.claims += r.claims;
      if (r.client) aAgg.clients.add(r.client);
      aAgg.communes.add(code);
      agencySums.set(agency, aAgg);
    }
  }

  const communeAggregates: CommuneAggregate[] = communes.map((g) => {
    const agg = sums.get(g.code);
    const agencies = [...(mapping.communeAgencies.get(g.code) || [])].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    return {
      code: g.code,
      name: g.name,
      name_ar: g.name_ar,
      lat: g.lat,
      lon: g.lon,
      amount: agg?.amount || 0,
      claims: agg?.claims || 0,
      lines: agg?.lines || 0,
      clients: agg?.clients.size || 0,
      agencies,
    };
  });

  const agencyAggregates: AgencyAggregate[] = [...agencySums.entries()]
    .map(([code, a]) => ({
      code,
      label: agencyLabel(code),
      amount: a.amount,
      claims: a.claims,
      clientsCount: a.clients.size,
      communesCount: a.communes.size,
      sharePct: matchedAmount > 0 ? (a.amount / matchedAmount) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const totalRows = records.length;
  const matchedRows = totalRows - unmatchedRows;

  return {
    portfolioTotal,
    matchedAmount,
    unmatchedAmount,
    matchedRows,
    unmatchedRows,
    totalRows,
    matchedClaims,
    totalClaims,
    matchedDebtors: matchedClients.size,
    averagePerDebtor: matchedClients.size > 0 ? matchedAmount / matchedClients.size : 0,
    matchRatePct: totalRows > 0 ? (matchedRows / totalRows) * 100 : 0,
    communeAggregates,
    agencyAggregates,
    unmatchedRecords,
  };
}

export function getFilteredCreditors(
  records: RawRecord[],
  communes: GeoCommune[],
  mapping: MappingResult,
  filters: CreditorFilters
): CreditorAggregate[] {
  const validGeoCodes = new Set(communes.map((g) => g.code));
  const communeNames = new Map(communes.map((g) => [g.code, g.name]));
  const term = norm(filters.search);

  interface MutableItem {
    identity: string;
    client: string;
    name: string;
    amount: number;
    claims: number;
    lines: number;
    communeCodes: Set<string>;
    agencies: Set<string>;
    references: Set<string>;
    billingGroups: Set<string>;
  }

  const grouped = new Map<string, MutableItem>();

  for (const r of records) {
    const bg = extractBillingGroup(r.ref);
    if (filters.billingGroup && bg !== filters.billingGroup) continue;

    const raw = cleanCode(r.ref).slice(0, 5).padStart(5, '0');
    const commune = mapping.mapCodes.get(raw) || null;
    if (!commune || !validGeoCodes.has(commune)) continue;

    const agency = mapping.mapAgencies.get(raw) || '';
    if (filters.communeCode && commune !== filters.communeCode) continue;
    if (filters.agencyCode && agency !== filters.agencyCode) continue;

    const identity = r.client ? `id:${r.client}` : `name:${norm(r.name)}`;
    if (!identity || identity === 'name:') continue;

    const item = grouped.get(identity) || {
      identity,
      client: r.client || '—',
      name: r.name || 'Créancier sans intitulé',
      amount: 0,
      claims: 0,
      lines: 0,
      communeCodes: new Set<string>(),
      agencies: new Set<string>(),
      references: new Set<string>(),
      billingGroups: new Set<string>(),
    };

    item.amount += r.amount;
    item.claims += r.claims;
    item.lines += 1;
    item.communeCodes.add(commune);
    if (agency) item.agencies.add(agency);
    if (r.ref) item.references.add(r.ref.trim());
    if (bg) item.billingGroups.add(bg);
    if (!item.name && r.name) item.name = r.name;

    grouped.set(identity, item);
  }

  let data: CreditorAggregate[] = [...grouped.values()].map((x) => ({
    identity: x.identity,
    client: x.client,
    name: x.name,
    amount: x.amount,
    claims: x.claims,
    lines: x.lines,
    communeCodes: [...x.communeCodes],
    communes: [...x.communeCodes].map((c) => communeNames.get(c) || c).sort(),
    agencies: [...x.agencies].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    references: [...x.references].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    billingGroups: [...x.billingGroups].sort(),
  }));

  if (term) {
    data = data.filter(
      (x) =>
        norm(x.client).includes(term) ||
        norm(x.name).includes(term) ||
        x.references.some((ref) => norm(ref).includes(term))
    );
  }
  if (filters.amountMin !== '') {
    const min = parseNumeric(filters.amountMin);
    data = data.filter((x) => x.amount >= min);
  }
  if (filters.amountMax !== '') {
    const max = parseNumeric(filters.amountMax);
    data = data.filter((x) => x.amount <= max);
  }
  if (filters.claimsMin !== '') {
    const min = parseNumeric(filters.claimsMin);
    data = data.filter((x) => x.claims >= min);
  }
  if (filters.claimsMax !== '') {
    const max = parseNumeric(filters.claimsMax);
    data = data.filter((x) => x.claims <= max);
  }

  data.sort((a, b) => {
    if (filters.sort === 'name') return a.name.localeCompare(b.name, 'fr');
    if (filters.sort === 'count') return b.claims - a.claims || b.amount - a.amount;
    return b.amount - a.amount;
  });

  return data;
}

export function getScopedCreditors(
  records: RawRecord[],
  mapping: MappingResult,
  scope: 'agency' | 'commune',
  scopeCode: string
): Array<{
  client: string;
  name: string;
  amount: number;
  claims: number;
}> {
  if (!scopeCode) return [];
  const grouped = new Map<
    string,
    {
      client: string;
      name: string;
      amount: number;
      claims: number;
    }
  >();

  for (const r of records) {
    const raw = cleanCode(r.ref).slice(0, 5).padStart(5, '0');
    const commune = mapping.mapCodes.get(raw);
    const agency = mapping.mapAgencies.get(raw);
    if (!commune) continue;
    if (scope === 'agency' && agency !== scopeCode) continue;
    if (scope === 'commune' && commune !== scopeCode) continue;

    const identity = r.client ? `id:${r.client}` : `name:${norm(r.name)}`;
    if (!identity || identity === 'name:') continue;

    const item = grouped.get(identity) || {
      client: r.client || '—',
      name: r.name || 'Créancier sans intitulé',
      amount: 0,
      claims: 0,
    };
    item.amount += r.amount;
    item.claims += r.claims;
    grouped.set(identity, item);
  }

  return [...grouped.values()];
}

export function exportToCSV(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const lines = [headers, ...rows];
  const csv =
    '\uFEFF' +
    lines
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTopCommuneXLSX(
  communeName: string,
  order: 'amount' | 'claims',
  items: Array<{ client: string; name: string; claims: number; amount: number }>
) {
  const sheetData = [
    ['Rang', 'Numéro client', 'Créancier', 'Nombre de créances', 'Montant (DA)'],
    ...items.map((x, i) => [i + 1, x.client, x.name, x.claims, Number(x.amount.toFixed(2))]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws['!cols'] = [{ wch: 8 }, { wch: 16 }, { wch: 38 }, { wch: 18 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Top 100');
  const safeName = communeName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_');
  const suffix = order === 'claims' ? 'nombre_creances' : 'montant';
  XLSX.writeFile(wb, `top_100_creanciers_${safeName}_${suffix}.xlsx`);
}
