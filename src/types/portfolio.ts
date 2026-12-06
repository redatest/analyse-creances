export type DashboardTab = 'overview' | 'map' | 'agencies' | 'agency-communes' | 'creditors' | 'anomalies';

export interface GeoCommune {
  code: string;
  name: string;
  name_ar?: string;
  lat: number;
  lon: number;
}

export interface GeoPolygonGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface GeoCommuneFeature {
  type: 'Feature';
  properties: {
    ons_code: string;
    wilaya_code?: string;
    name_fr?: string;
    name_ar?: string;
    population?: number;
  };
  geometry: GeoPolygonGeometry;
}

export interface GuelmaGeoData {
  wilaya: {
    code: string;
    name: string;
    geometry: GeoPolygonGeometry;
  };
  communes: GeoCommune[];
}

export interface RawRecord {
  client: string;
  name: string;
  address: string;
  ref: string;
  amount: number;
  claims: number;
}

export interface MappingResult {
  mapCodes: Map<string, string>;
  mapAgencies: Map<string, string>;
  communeAgencies: Map<string, Set<string>>;
  count: number;
  ignored: number;
  agenciesCount: number;
  ignoredLabels: string[];
}

export interface CommuneAggregate {
  code: string;
  name: string;
  name_ar?: string;
  lat: number;
  lon: number;
  amount: number;
  claims: number;
  lines: number;
  clients: number;
  agencies: string[];
}

export interface AgencyAggregate {
  code: string;
  label: string;
  amount: number;
  claims: number;
  clientsCount: number;
  communesCount: number;
  sharePct: number;
}

export interface CreditorAggregate {
  identity: string;
  client: string;
  name: string;
  amount: number;
  claims: number;
  lines: number;
  communes: string[];
  communeCodes: string[];
  agencies: string[];
  references: string[];
  billingGroups: string[];
}

export interface UnmatchedRecord {
  client: string;
  name: string;
  ref: string;
  address: string;
  amount: number;
  claims: number;
  reason: string;
}

export interface PortfolioSummary {
  portfolioTotal: number;
  matchedAmount: number;
  unmatchedAmount: number;
  matchedRows: number;
  unmatchedRows: number;
  totalRows: number;
  matchedClaims: number;
  totalClaims: number;
  matchedDebtors: number;
  averagePerDebtor: number;
  matchRatePct: number;
  communeAggregates: CommuneAggregate[];
  agencyAggregates: AgencyAggregate[];
  unmatchedRecords: UnmatchedRecord[];
}

export interface CreditorFilters {
  search: string;
  billingGroup: string;
  communeCode: string;
  agencyCode: string;
  claimsMin: string;
  claimsMax: string;
  amountMin: string;
  amountMax: string;
  sort: 'amount' | 'count' | 'name';
}
