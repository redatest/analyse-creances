import type { RawRecord } from '../types/portfolio';

// Deterministic PRNG so the preview portfolio is consistent and reproducible
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SOURCE_COMMUNES: Array<{ code5: string; weight: number; city: string }> = [
  { code5: '24901', weight: 18, city: 'GUELMA CENTRE' },
  { code5: '24801', weight: 11, city: 'GUELMA SUD' },
  { code5: '24504', weight: 9, city: 'OUED ZENATI' },
  { code5: '24725', weight: 8, city: 'BOUCHEGOUF' },
  { code5: '24426', weight: 7, city: 'HELIOPOLIS' },
  { code5: '24419', weight: 5.5, city: 'HAMMAM DEBAGH' },
  { code5: '24431', weight: 5, city: 'BOUMAHRA AHMED' },
  { code5: '24410', weight: 4.2, city: 'BELKHEIR' },
  { code5: '24418', weight: 4, city: 'GUELAAT BOUSBAA' },
  { code5: '24403', weight: 3.8, city: 'BOUATI MAHMOUD' },
  { code5: '24513', weight: 3.4, city: 'AIN MAKHLOUF' },
  { code5: '24505', weight: 3.1, city: 'TAMLOUKA' },
  { code5: '24722', weight: 2.9, city: 'HAMMAM NBAIL' },
  { code5: '24702', weight: 2.6, city: 'NECHMAYA' },
  { code5: '24420', weight: 2.5, city: 'EL FEDJOUDJ' },
  { code5: '24424', weight: 2.4, city: 'MEDJEZ AMAR' },
  { code5: '24714', weight: 2.2, city: 'AIN BEN BEIDA' },
  { code5: '24730', weight: 2.1, city: 'MEDJEZ SFA' },
  { code5: '24411', weight: 2.0, city: 'BENDJERRAH' },
  { code5: '24715', weight: 1.8, city: 'KHEZARA' },
  { code5: '24532', weight: 1.7, city: 'AIN REGADA' },
  { code5: '24423', weight: 1.6, city: 'AIN LARBI' },
  { code5: '24521', weight: 1.5, city: 'BORDJ SABATH' },
  { code5: '24416', weight: 1.4, city: 'BENI MEZLINE' },
  { code5: '24733', weight: 1.4, city: 'OUED CHEHAM' },
  { code5: '24706', weight: 1.3, city: 'OUED FRAGHA' },
  { code5: '24709', weight: 1.2, city: 'DAHOUARA' },
  { code5: '24717', weight: 1.2, city: 'BOUHACHANA' },
  { code5: '24528', weight: 1.1, city: 'ROKNIA' },
  { code5: '24707', weight: 1.1, city: 'AIN SANDEL' },
  { code5: '24434', weight: 1.0, city: 'DJEBALLAH KHEMISSI' },
  { code5: '24508', weight: 1.0, city: 'RAS EL AGBA' },
  { code5: '24512', weight: 0.9, city: 'BOUHAMDANE' },
  { code5: '24529', weight: 0.9, city: 'SALAOUA ANNOUNA' },
  { code5: '24427', weight: 0.9, city: 'HOUARI BOUMEDIENE' },
];

const CORPORATE_NAMES = [
  'SARL SEYBOUSE AGRO-INDUSTRIE',
  'EURL MAOUNA TRAVAUX PUBLICS',
  'SPA MOULINS DE GUELMA',
  'SARL EST DISTRIBUTION ALIMENTAIRE',
  'ETS BENALI MATERIAUX DE CONSTRUCTION',
  'CLINIQUE PRIVEE EL CHIFA',
  'HOTEL THERMAL LES OLIVIERS',
  'SARL FRIGORIFIQUE ZENATI',
  'EURL HYDRO-EQUIPEMENT EST',
  'COOPERATIVE AGRICOLE SEYBOUSE',
  'SARL PLASTIQUE & EMBALLAGES 24',
  'COMPLEXE MINOTERIE BOUCHEGOUF',
  'EURL TRANSPORT LOGISTIQUE NORD',
  'SARL BRIQUETERIE HELIOPOLIS',
  'ENTREPRISE BATIMENT & GENIE CIVIL 24',
  'GROUPE TEXTILE NORD-EST',
  'LABORATOIRE ANALYSES MEDICALES GUELMA',
  'SARL LAITERIE DE LA MAOUNA',
  'ETS COMMERCIAL MEROUANI & FILS',
  'EURL MAINTENANCE INDUSTRIELLE EST',
];

const STREET_PREFIXES = ['CITE', 'RUE', 'LOTISSEMENT', 'ZONE INDUSTRIELLE', 'BOULEVARD', 'AVENUE'];
const BILLING_GROUPS = ['14', '21', '25', '32', '41', '50'];

export function generateAnonymizedPreviewRecords(): RawRecord[] {
  const rand = mulberry32(24012026);
  const records: RawRecord[] = [];

  // Build weighted lookup
  const totalWeight = SOURCE_COMMUNES.reduce((acc, c) => acc + c.weight, 0);
  const pickCommune = () => {
    let target = rand() * totalWeight;
    for (const c of SOURCE_COMMUNES) {
      target -= c.weight;
      if (target <= 0) return c;
    }
    return SOURCE_COMMUNES[0];
  };

  // Generate 720 anonymized debtors (mix of corporate & residential), 1 to 14 invoices each
  for (let i = 1; i <= 720; i++) {
    const loc = pickCommune();
    const isCorporate = i <= 78 || rand() < 0.14;
    const clientId = `${isCorporate ? '1201C' : '1217P'}${String(100000 + i * 17).slice(0, 6)}`;
    const clientName =
      i <= CORPORATE_NAMES.length
        ? CORPORATE_NAMES[i - 1]
        : isCorporate
        ? `SARL COMPTE PRO #${String(i).padStart(4, '0')}`
        : `COMPTE PARTICULIER #${String(1000 + i)}`;

    const group = BILLING_GROUPS[Math.floor(rand() * BILLING_GROUPS.length)];
    const ref = `${loc.code5}${group}${String(Math.floor(10000000 + rand() * 89999999))}`;
    const address = `${STREET_PREFIXES[Math.floor(rand() * STREET_PREFIXES.length)]} N°${Math.floor(1 + rand() * 95)} ${loc.city}`;

    const invoiceCount = isCorporate ? Math.floor(2 + rand() * 11) : Math.floor(1 + rand() * 5);

    for (let j = 0; j < invoiceCount; j++) {
      const baseAmount = isCorporate
        ? 45000 + Math.pow(rand(), 1.6) * 1450000
        : 1200 + Math.pow(rand(), 1.8) * 68000;

      records.push({
        client: clientId,
        name: clientName,
        address,
        ref,
        amount: Math.round(baseAmount * 100) / 100,
        claims: 1,
      });
    }
  }

  // Add ~38 realistic unmatched anomaly lines for quality diagnostics
  const anomalySpecs = [
    { ref: '245001415100112', addr: 'ZONE LIMITROPHE AIN ABID' },
    { ref: '242082500031400', addr: 'SECTEUR BOUHADJAR' },
    { ref: '243101800041205', addr: 'ANCIEN CODE BOUCHEGOUF' },
    { ref: '', addr: 'ADRESSE NON GEOLOCALISEE GUELMA' },
  ];

  for (let k = 1; k <= 38; k++) {
    const spec = anomalySpecs[k % anomalySpecs.length];
    records.push({
      client: `1299A${String(50000 + k * 13)}`,
      name: `COMPTE ANOMALIE #${String(k).padStart(3, '0')}`,
      address: spec.addr,
      ref: spec.ref,
      amount: Math.round((8500 + rand() * 145000) * 100) / 100,
      claims: 1,
    });
  }

  return records;
}
