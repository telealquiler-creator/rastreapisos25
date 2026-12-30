import { PropertyListing } from '../types';
import { getListingSubTypeLabel } from './listingFilters';

// Existing 5 bedroom-only illustrations for Habitación listings
import bedroomSingleNordic from '../assets/images/bedroom_single_nordic_1798385721674.jpg';
import bedroomDoubleMed from '../assets/images/bedroom_double_med_1798385722931.jpg';
import bedroomSingleClassic from '../assets/images/bedroom_single_classic_1798385724152.jpg';
import bedroomDoubleModern from '../assets/images/bedroom_double_modern_1798385724357.jpg';
import bedroomSingleBoho from '../assets/images/bedroom_single_boho_1798385724657.jpg';

// Existing apartment / attic / studio illustrations
import sketchPisoSharedLiving from '../assets/images/sketch_rp7_shared_living_1798378402387.jpg';
import sketchPisoDiningLounge from '../assets/images/sketch_rp14_dining_lounge_1798378916891.jpg';
import sketchAticoTerrace from '../assets/images/sketch_rp8_attic_terrace_1798378402567.jpg';
import sketchAticoSunny from '../assets/images/sketch_rp15_sunny_terrace_1798378916920.jpg';
import sketchEstudioMinimal from '../assets/images/sketch_rp9_minimal_studio_1798378402072.jpg';

// Newly generated typology-specific sketches & variants
import sketchPisoLivingModern from '../assets/images/sketch_piso_living_modern_1798591458106.jpg';
import sketchDuplexStairs from '../assets/images/sketch_duplex_stairs_1798591459001.jpg';
import sketchEstudioLoft from '../assets/images/sketch_estudio_loft_1798591500862.jpg';
import sketchChaletGarden from '../assets/images/sketch_chalet_garden_1798591459717.jpg';
import sketchCasaAdosada from '../assets/images/sketch_casa_adosada_1798591460878.jpg';
import sketchGarajePlaza from '../assets/images/sketch_garaje_plaza_1798591460035.jpg';
import sketchGarajeExterior from '../assets/images/sketch_garaje_exterior_1798591500004.jpg';
import sketchTerrenoUrbano from '../assets/images/sketch_terreno_urbano_1798591478946.jpg';
import sketchTerrenoRustico from '../assets/images/sketch_terreno_rustico_1798591479506.jpg';
import sketchLocalComercial from '../assets/images/sketch_local_comercial_1798591480580.jpg';
import sketchLocalInterior from '../assets/images/sketch_local_interior_1798591500890.jpg';
import sketchOficinaModerna from '../assets/images/sketch_oficina_moderna_1798591481170.jpg';
import sketchOficinaDespacho from '../assets/images/sketch_oficina_despacho_1798591501329.jpg';
import sketchNaveIndustrial from '../assets/images/sketch_nave_industrial_1798591481774.jpg';
import sketchTrasteroEdificio from '../assets/images/sketch_trastero_edificio_1798591481620.jpg';
import sketchEdificioCompleto from '../assets/images/sketch_edificio_completo_1798591482468.jpg';

export interface SketchEntry {
  key: string;
  src: string;
}

export interface ListingSketchAssignment {
  src: string;
  flipped: boolean;
}

/**
 * Only bedroom illustrations (kept exclusively for Habitación listings).
 */
export const LISTING_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'bedroom-single-nordic', src: bedroomSingleNordic },
  { key: 'bedroom-double-med', src: bedroomDoubleMed },
  { key: 'bedroom-single-classic', src: bedroomSingleClassic },
  { key: 'bedroom-double-modern', src: bedroomDoubleModern },
  { key: 'bedroom-single-boho', src: bedroomSingleBoho },
];

export const PISO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'piso-living-modern', src: sketchPisoLivingModern },
  { key: 'piso-shared-living', src: sketchPisoSharedLiving },
  { key: 'piso-dining-lounge', src: sketchPisoDiningLounge },
];

export const ATICO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'atico-terrace', src: sketchAticoTerrace },
  { key: 'atico-sunny-terrace', src: sketchAticoSunny },
];

export const ESTUDIO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'estudio-loft', src: sketchEstudioLoft },
  { key: 'estudio-minimal', src: sketchEstudioMinimal },
];

export const DUPLEX_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'duplex-stairs', src: sketchDuplexStairs },
  { key: 'piso-living-modern', src: sketchPisoLivingModern },
  { key: 'piso-dining-lounge', src: sketchPisoDiningLounge },
];

export const CASA_CHALET_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'chalet-garden', src: sketchChaletGarden },
  { key: 'casa-adosada', src: sketchCasaAdosada },
];

export const CASA_ADOSADA_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'casa-adosada', src: sketchCasaAdosada },
  { key: 'chalet-garden', src: sketchChaletGarden },
];

export const CASA_CAMPO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'chalet-garden', src: sketchChaletGarden },
  { key: 'terreno-rustico', src: sketchTerrenoRustico },
];

export const GARAJE_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'garaje-plaza', src: sketchGarajePlaza },
  { key: 'garaje-exterior', src: sketchGarajeExterior },
];

export const TERRENO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'terreno-urbano', src: sketchTerrenoUrbano },
  { key: 'terreno-rustico', src: sketchTerrenoRustico },
];

export const LOCAL_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'local-comercial', src: sketchLocalComercial },
  { key: 'local-interior', src: sketchLocalInterior },
];

export const OFICINA_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'oficina-moderna', src: sketchOficinaModerna },
  { key: 'oficina-despacho', src: sketchOficinaDespacho },
];

export const NAVE_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'nave-industrial', src: sketchNaveIndustrial },
];

export const TRASTERO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'trastero-edificio', src: sketchTrasteroEdificio },
];

export const EDIFICIO_SKETCHES: ReadonlyArray<SketchEntry> = [
  { key: 'edificio-completo', src: sketchEdificioCompleto },
];

export const SKETCHES_BY_SUBTYPE: Record<string, ReadonlyArray<SketchEntry>> = {
  'Habitación': LISTING_SKETCHES,
  'Piso': PISO_SKETCHES,
  'Apartamento': PISO_SKETCHES,
  'Ático': ATICO_SKETCHES,
  'Estudio': ESTUDIO_SKETCHES,
  'Dúplex': DUPLEX_SKETCHES,
  'Casa / Chalet': CASA_CHALET_SKETCHES,
  'Casa adosada': CASA_ADOSADA_SKETCHES,
  'Casa de campo': CASA_CAMPO_SKETCHES,
  'Garaje / Parking': GARAJE_SKETCHES,
  'Terreno / Parcela': TERRENO_SKETCHES,
  'Local comercial': LOCAL_SKETCHES,
  'Oficina': OFICINA_SKETCHES,
  'Nave industrial': NAVE_SKETCHES,
  'Trastero': TRASTERO_SKETCHES,
  'Edificio': EDIFICIO_SKETCHES,
};

export function getSketchPoolForListing(
  listing?: Pick<PropertyListing, 'type' | 'rawPropertyType' | 'description' | 'listingUrl' | 'operation' | 'price'>
): ReadonlyArray<SketchEntry> {
  if (!listing) return PISO_SKETCHES;
  const subType = getListingSubTypeLabel(listing);
  return SKETCHES_BY_SUBTYPE[subType] || PISO_SKETCHES;
}

function hashId(id: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Alternates horizontal mirroring so consecutive cards of the same typology
 * face opposite directions for visual variety.
 */
export function shouldFlipSketch(index: number): boolean {
  return index % 2 === 1;
}

/**
 * Cycles cleanly through each property typology's dedicated illustration pool
 * (bedrooms strictly for Habitación, living rooms for Piso/Apartamento,
 * garages for Garaje/Parking, land plots for Terreno/Parcela, etc.).
 */
export function assignListingSketches(
  listings: ReadonlyArray<PropertyListing>
): Map<string, ListingSketchAssignment> {
  const result = new Map<string, ListingSketchAssignment>();
  const counterBySubType = new Map<string, number>();

  listings.forEach((listing) => {
    const subType = getListingSubTypeLabel(listing);
    const pool = SKETCHES_BY_SUBTYPE[subType] || PISO_SKETCHES;
    const subIndex = counterBySubType.get(subType) ?? 0;
    counterBySubType.set(subType, subIndex + 1);
    const sketch = pool[subIndex % pool.length];
    result.set(listing.id, {
      src: sketch.src,
      flipped: shouldFlipSketch(subIndex),
    });
  });

  return result;
}

export function getFallbackSketch(
  listingId: string,
  listing?: Pick<PropertyListing, 'type' | 'rawPropertyType' | 'description' | 'listingUrl' | 'operation' | 'price'>
): string {
  const pool = getSketchPoolForListing(listing);
  return pool[hashId(listingId) % pool.length].src;
}
