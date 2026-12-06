import React, { useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type {
  CommuneAggregate,
  GeoCommuneFeature,
  GeoPolygonGeometry,
} from '../types/portfolio';
import {
  agencyAccentColor,
  agencyDisplay,
  agencyLabel,
  agencyMapFill,
  formatMoney,
  formatNumber,
} from '../utils/portfolioEngine';

interface GuelmaMapProps {
  communes: CommuneAggregate[];
  features: GeoCommuneFeature[];
  wilayaGeometry: GeoPolygonGeometry;
  selectedCommuneCode: string;
  selectedAgencyCode: string;
  onSelectCommune: (code: string) => void;
  mode: 'agency' | 'heat';
  onModeChange?: (mode: 'agency' | 'heat') => void;
  compact?: boolean;
}

function heatFill(value: number, max: number): string {
  const t = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  // Clean slate-white -> mint -> emerald -> deep teal
  const stops = [
    [241, 245, 249], // #F1F5F9
    [209, 250, 229], // #D1FAE5
    [110, 231, 183], // #6EE7B7
    [16, 185, 129],  // #10B981
    [13, 59, 59],    // #0D3B3B
  ];
  const pos = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(pos));
  const f = pos - i;
  const rgb = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * f));
  return `rgb(${rgb.join(',')})`;
}

export const GuelmaMap: React.FC<GuelmaMapProps> = ({
  communes,
  features,
  wilayaGeometry,
  selectedCommuneCode,
  selectedAgencyCode,
  onSelectCommune,
  mode,
  onModeChange,
  compact = false,
}) => {
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<{
    commune: CommuneAggregate;
    x: number;
    y: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const W = 1000;
  const H = 680;

  const projection = useMemo(() => {
    const pad = 34;
    const cosLat = Math.cos((36.35 * Math.PI) / 180);
    const coords: number[][] = [];
    const collect = (v: unknown) => {
      if (Array.isArray(v)) {
        if (typeof v[0] === 'number' && typeof v[1] === 'number') {
          coords.push([v[0], v[1]]);
        } else {
          v.forEach(collect);
        }
      }
    };
    features.forEach((f) => collect(f.geometry.coordinates));
    const minLon = Math.min(...coords.map((p) => p[0]));
    const maxLon = Math.max(...coords.map((p) => p[0]));
    const minLat = Math.min(...coords.map((p) => p[1]));
    const maxLat = Math.max(...coords.map((p) => p[1]));
    const gw = (maxLon - minLon) * cosLat;
    const gh = maxLat - minLat;
    const scale = Math.min((W - 2 * pad) / gw, (H - 2 * pad) / gh);
    const ox = (W - gw * scale) / 2;
    const oy = (H - gh * scale) / 2;

    const project = (p: [number, number]) => ({
      x: ox + (p[0] - minLon) * cosLat * scale,
      y: oy + (maxLat - p[1]) * scale,
    });

    const ringPath = (ring: number[][]) =>
      ring
        .map((p, i) => {
          const q = project([p[0], p[1]]);
          return `${i === 0 ? 'M' : 'L'}${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
        })
        .join(' ') + ' Z';

    const geometryPath = (geom: GeoPolygonGeometry) => {
      const polys =
        geom.type === 'Polygon'
          ? [geom.coordinates as number[][][]]
          : (geom.coordinates as number[][][][]);
      return polys.map((poly) => poly.map(ringPath).join(' ')).join(' ');
    };

    return { project, geometryPath };
  }, [features]);

  const communeByCode = useMemo(
    () => new Map(communes.map((c) => [c.code, c])),
    [communes]
  );

  const maxAmount = useMemo(
    () => Math.max(1, ...communes.map((c) => c.amount)),
    [communes]
  );

  const agenciesList = useMemo(() => {
    const set = new Set<string>();
    communes.forEach((c) => c.agencies.forEach((a) => set.add(a)));
    return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [communes]);

  const wilayaOutlinePath = useMemo(
    () => projection.geometryPath(wilayaGeometry),
    [projection, wilayaGeometry]
  );

  const viewBox = useMemo(() => {
    const w = W / zoom;
    const h = H / zoom;
    const x = (W - w) / 2;
    const y = (H - h) / 2;
    return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [zoom]);

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    setZoom((z) => Math.max(1, Math.min(5, Number((z * factor).toFixed(2)))));
  };

  const handlePointer = (c: CommuneAggregate, e: React.PointerEvent) => {
    setHovered({ commune: c, x: e.clientX, y: e.clientY });
  };

  return (
    <div className="flex flex-col">
      {/* Header controls inside map card */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[17px] font-semibold text-[#1E293B]">
            {mode === 'agency'
              ? 'Carte des secteurs d’agence'
              : 'Carte thermique des créances'}
          </h2>
          <p className="text-[12.5px] text-[#64748B]">
            {mode === 'agency'
              ? '34 communes · Couleurs par agence et cercles proportionnels aux montants'
              : 'Intensité du montant cumulé par commune · Cliquez pour filtrer'}
          </p>
        </div>

        {onModeChange && (
          <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => onModeChange('agency')}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                mode === 'agency'
                  ? 'bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              Secteurs
            </button>
            <button
              type="button"
              onClick={() => onModeChange('heat')}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                mode === 'heat'
                  ? 'bg-white text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              Thermique
            </button>
          </div>
        )}
      </div>

      {/* Map viewport */}
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] ${
          compact ? 'h-[400px]' : 'h-[490px]'
        }`}
      >
        <div className="absolute right-3 top-3 z-10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(5, Number((z * 1.25).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#1E293B] shadow-xs hover:bg-[#F8FAFC]"
            aria-label="Zoom avant"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z * 0.8).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#1E293B] shadow-xs hover:bg-[#F8FAFC]"
            aria-label="Zoom arrière"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#1E293B] shadow-xs hover:bg-[#F8FAFC]"
            aria-label="Réinitialiser le zoom"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <svg
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          onWheel={handleWheel}
          className="h-full w-full cursor-pointer select-none"
          role="img"
          aria-label="Carte des 34 communes de la wilaya de Guelma"
        >
          {/* Communes */}
          {features.map((f) => {
            const code = String(f.properties.ons_code).padStart(4, '0');
            const c = communeByCode.get(code);
            if (!c) return null;

            const isSelected = selectedCommuneCode === code;
            const agencyMatch =
              !selectedAgencyCode || c.agencies.includes(selectedAgencyCode);
            const singleAgency = c.agencies.length === 1 ? c.agencies[0] : null;
            const fill =
              mode === 'heat'
                ? heatFill(c.amount, maxAmount)
                : singleAgency
                ? agencyMapFill(singleAgency)
                : c.agencies.length > 1
                ? '#E2E8F0'
                : '#F1F5F9';

            const labelPoint = projection.project([c.lon, c.lat]);
            const name = f.properties.name_fr || c.name;

            return (
              <g
                key={code}
                opacity={agencyMatch ? 1 : 0.25}
                onPointerEnter={(e) => handlePointer(c, e)}
                onPointerMove={(e) => handlePointer(c, e)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => onSelectCommune(isSelected ? '' : code)}
              >
                <path
                  d={projection.geometryPath(f.geometry)}
                  fill={fill}
                  stroke={isSelected ? '#0D3B3B' : '#94A3B8'}
                  strokeWidth={isSelected ? 2.4 : 0.9}
                  className="transition-opacity duration-150 hover:opacity-90"
                />
                <text
                  x={labelPoint.x}
                  y={labelPoint.y + (mode === 'agency' && c.amount > 0 ? -9 : 3)}
                  textAnchor="middle"
                  className="pointer-events-none fill-[#1E293B] text-[9.5px] font-medium"
                  style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                >
                  {name}
                </text>
              </g>
            );
          })}

          {/* Proportional circles in agency mode */}
          {mode === 'agency' &&
            communes.map((c) => {
              if (c.amount <= 0) return null;
              const p = projection.project([c.lon, c.lat]);
              const r = 3 + Math.sqrt(c.amount / maxAmount) * 10;
              const singleAgency = c.agencies.length === 1 ? c.agencies[0] : null;
              const fill = singleAgency ? agencyAccentColor(singleAgency) : '#475569';
              const agencyMatch =
                !selectedAgencyCode || c.agencies.includes(selectedAgencyCode);
              const isSelected = selectedCommuneCode === c.code;

              return (
                <circle
                  key={`dot-${c.code}`}
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={fill}
                  fillOpacity={agencyMatch ? 0.85 : 0.15}
                  stroke={isSelected ? '#0D3B3B' : '#FFFFFF'}
                  strokeWidth={isSelected ? 2 : 1.2}
                  className="cursor-pointer transition-transform duration-150"
                  onPointerEnter={(e) => handlePointer(c, e)}
                  onPointerMove={(e) => handlePointer(c, e)}
                  onPointerLeave={() => setHovered(null)}
                  onClick={() => onSelectCommune(isSelected ? '' : c.code)}
                />
              );
            })}

          {/* Wilaya outer boundary */}
          <path
            d={wilayaOutlinePath}
            fill="none"
            stroke="#0D3B3B"
            strokeWidth={2}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B]">
        {mode === 'agency' ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {agenciesList.map((a) => (
              <span key={a} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: agencyAccentColor(a) }}
                />
                <span className="text-[#1E293B] font-medium">{agencyLabel(a)}</span>
                <span className="font-mono-num text-[#64748B]">({a})</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#CBD5E1]" />
              <span>Multi-agences</span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <span>Faible</span>
            <div
              className="h-2.5 w-36 rounded-xs border border-[#E2E8F0]"
              style={{
                background:
                  'linear-gradient(90deg, #F1F5F9 0%, #D1FAE5 25%, #6EE7B7 55%, #10B981 80%, #0D3B3B 100%)',
              }}
            />
            <span>Élevé</span>
          </div>
        )}
        <span className="text-[11.5px] text-[#64748B]">Wilaya 24 · Guelma</span>
      </div>

      {/* Floating Tooltip */}
      {hovered && (
        <div
          className="pointer-events-none fixed z-50 w-64 rounded-lg border border-[#164E4E] bg-[#0D3B3B] p-3 text-[#F8FAFC] shadow-lg"
          style={{
            left: Math.min(window.innerWidth - 270, Math.max(10, hovered.x + 14)),
            top: Math.min(window.innerHeight - 165, Math.max(10, hovered.y + 14)),
          }}
        >
          <div className="font-display text-[13.5px] font-semibold text-white">
            {hovered.commune.name}
          </div>
          <div className="mt-0.5 text-[11.5px] text-[#99C2C2]">
            {hovered.commune.agencies.length
              ? hovered.commune.agencies.map(agencyDisplay).join(', ')
              : 'Agence non définie'}
          </div>
          <div className="mt-2.5 space-y-1 border-t border-[#164E4E] pt-2 text-[12px]">
            <div className="flex justify-between">
              <span className="text-[#B2D3D3]">Montant cumulé</span>
              <span className="font-mono-num font-semibold text-white">
                {formatMoney(hovered.commune.amount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B2D3D3]">Créances</span>
              <span className="font-mono-num text-white">
                {formatNumber(hovered.commune.claims)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B2D3D3]">Lignes CSV</span>
              <span className="font-mono-num text-white">
                {formatNumber(hovered.commune.lines)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B2D3D3]">Débiteurs distincts</span>
              <span className="font-mono-num text-white">
                {formatNumber(hovered.commune.clients)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
