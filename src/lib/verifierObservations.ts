import {
  FilterState,
  ListingVerificationRecord,
  VerificationProofImage,
} from '../types';
import { isWhatsAppReplyProof } from './verifierActions';

export const VERIFIER_OBSERVATIONS_MAX_LEN = 1000;

export interface VerifierObservationPreset {
  id: string;
  label: string;
  text: string;
}

export const VERIFIER_OBSERVATION_PRESETS: ReadonlyArray<VerifierObservationPreset> = [
  {
    id: 'student_male',
    label: 'Solo estudiante chico',
    text: 'Solo estudiante chico.',
  },
  {
    id: 'student_female',
    label: 'Solo estudiante chica',
    text: 'Solo estudiante chica.',
  },
  {
    id: 'worker_male',
    label: 'Solo trabajador chico',
    text: 'Solo trabajador chico.',
  },
  {
    id: 'worker_female',
    label: 'Solo trabajadora chica',
    text: 'Solo trabajadora chica.',
  },
  {
    id: 'freelancers',
    label: 'Admite autónomos',
    text: 'Admite autónomos.',
  },
];

export interface VerifierObservationGroup {
  id: string;
  title: string;
  presets: ReadonlyArray<VerifierObservationPreset>;
}

/**
 * Exhaustive categorized presets shown ONLY inside the normal (full)
 * verification form — never in the quick verification flow.
 */
export const VERIFIER_FULL_OBSERVATION_GROUPS: ReadonlyArray<VerifierObservationGroup> = [
  {
    id: 'perfil',
    title: 'Perfil de inquilino',
    presets: [
      { id: 'student_male', label: 'Solo estudiante chico', text: 'Solo estudiante chico.' },
      { id: 'student_female', label: 'Solo estudiante chica', text: 'Solo estudiante chica.' },
      { id: 'students_only', label: 'Solo estudiantes', text: 'Solo estudiantes.' },
      { id: 'no_students', label: 'No admite estudiantes', text: 'No admite estudiantes.' },
      { id: 'erasmus', label: 'Admite Erasmus', text: 'Admite estudiantes Erasmus.' },
      { id: 'worker_male', label: 'Solo trabajador chico', text: 'Solo trabajador chico.' },
      { id: 'worker_female', label: 'Solo trabajadora chica', text: 'Solo trabajadora chica.' },
      { id: 'workers_only', label: 'Solo trabajadores', text: 'Solo trabajadores.' },
      { id: 'freelancers', label: 'Admite autónomos', text: 'Admite autónomos.' },
      { id: 'females_only', label: 'Solo chicas', text: 'Solo chicas.' },
      { id: 'males_only', label: 'Solo chicos', text: 'Solo chicos.' },
      { id: 'couples_yes', label: 'Admite parejas', text: 'Admite parejas.' },
      { id: 'couples_no', label: 'No admite parejas', text: 'No admite parejas.' },
      { id: 'families_yes', label: 'Admite familias / niños', text: 'Admite familias y niños.' },
      { id: 'children_no', label: 'No admite niños', text: 'No admite niños.' },
      { id: 'foreign_passport', label: 'Admite extranjeros (pasaporte)', text: 'Admite extranjeros con pasaporte / sin NIE.' },
      { id: 'single_person', label: 'Solo una persona', text: 'Solo para una persona.' },
      { id: 'age_range', label: 'Edad 18–35 años', text: 'Preferencia edad entre 18 y 35 años.' },
    ],
  },
  {
    id: 'disponibilidad',
    title: 'Disponibilidad y visitas',
    presets: [
      { id: 'avail_now', label: 'Entrada inmediata', text: 'Disponible ya (entrada inmediata).' },
      { id: 'visit_now', label: 'Se puede visitar ya', text: 'Se puede visitar ya.' },
      { id: 'visit_video', label: 'Permite videollamada', text: 'Permite visita por videollamada.' },
      { id: 'visit_weekdays', label: 'Visitas entre semana', text: 'Visitas solo entre semana.' },
      { id: 'visit_weekends', label: 'Visitas fines de semana', text: 'Visitas solo fines de semana.' },
      { id: 'visit_morning', label: 'Visitas por la mañana', text: 'Visitas solo por la mañana.' },
      { id: 'visit_afternoon', label: 'Visitas por la tarde', text: 'Visitas solo por la tarde.' },
      { id: 'long_term', label: 'Larga temporada', text: 'Alquiler de larga temporada.' },
      { id: 'short_term', label: 'Temporal / por meses', text: 'Alquiler temporal por meses.' },
      { id: 'min_1y', label: 'Mínimo 1 año', text: 'Estancia mínima de 1 año.' },
      { id: 'min_6m', label: 'Mínimo 6 meses', text: 'Estancia mínima de 6 meses.' },
      { id: 'min_3m', label: 'Mínimo 3 meses', text: 'Estancia mínima de 3 meses.' },
      { id: 'reserve_deposit', label: 'Pide señal para reservar', text: 'Pide reserva o señal para guardar la vivienda.' },
    ],
  },
  {
    id: 'gastos',
    title: 'Gastos, fianza y precio',
    presets: [
      { id: 'bills_included', label: 'Gastos incluidos', text: 'Gastos incluidos (agua, luz, gas y WiFi).' },
      { id: 'bills_separate', label: 'Gastos aparte', text: 'Gastos aparte (no incluidos en el precio).' },
      { id: 'wifi_inc', label: 'WiFi incluido', text: 'WiFi incluido.' },
      { id: 'water_inc', label: 'Agua incluida', text: 'Agua incluida.' },
      { id: 'community_inc', label: 'Comunidad incluida', text: 'Gastos de comunidad incluidos.' },
      { id: 'ibi_inc', label: 'IBI incluido', text: 'IBI incluido.' },
      { id: 'deposit_1', label: '1 mes de fianza', text: '1 mes de fianza.' },
      { id: 'deposit_2', label: '2 meses de fianza', text: '2 meses de fianza.' },
      { id: 'no_agency_fee', label: 'Sin comisión (particular)', text: 'Sin comisión de agencia (trato directo con particular).' },
      { id: 'price_neg', label: 'Precio negociable', text: 'Precio negociable.' },
      { id: 'price_fixed', label: 'Precio no negociable', text: 'Precio no negociable.' },
      { id: 'pay_bank', label: 'Pago por transferencia', text: 'Pago mensual por transferencia bancaria.' },
      { id: 'pay_advance', label: 'Admite pago por adelantado', text: 'Admite pago trimestral / semestral por adelantado.' },
    ],
  },
  {
    id: 'normas',
    title: 'Normas y convivencia',
    presets: [
      { id: 'pets_yes', label: 'Admite mascotas', text: 'Admite mascotas.' },
      { id: 'pets_no', label: 'No admite mascotas', text: 'No admite mascotas.' },
      { id: 'smoking_yes', label: 'Se puede fumar', text: 'Se permite fumar.' },
      { id: 'smoking_no', label: 'No se puede fumar', text: 'No se permite fumar.' },
      { id: 'empadron_yes', label: 'Permite empadronamiento', text: 'Permite empadronamiento.' },
      { id: 'empadron_no', label: 'No permite empadronamiento', text: 'No permite empadronamiento.' },
      { id: 'guests_yes', label: 'Admite visitas', text: 'Admite visitas.' },
      { id: 'no_overnight', label: 'Sin visitas a dormir', text: 'No permite visitas a dormir.' },
      { id: 'no_parties', label: 'No admite fiestas', text: 'No admite fiestas.' },
      { id: 'quiet_env', label: 'Ambiente tranquilo', text: 'Ambiente tranquilo y silencioso.' },
      { id: 'young_env', label: 'Ambiente joven', text: 'Ambiente joven / estudiantes.' },
      { id: 'owner_lives', label: 'Vive con el propietario', text: 'Convivencia con el propietario en la vivienda.' },
      { id: 'owner_away', label: 'Sin propietario en casa', text: 'Sin propietario viviendo en la vivienda.' },
    ],
  },
  {
    id: 'equipamiento',
    title: 'Equipamiento y vivienda',
    presets: [
      { id: 'furnished', label: 'Amueblado', text: 'Vivienda amueblada.' },
      { id: 'unfurnished', label: 'Sin amueblar', text: 'Sin amueblar.' },
      { id: 'kitchen_eq', label: 'Cocina equipada', text: 'Cocina equipada.' },
      { id: 'ac', label: 'Aire acondicionado', text: 'Con aire acondicionado.' },
      { id: 'heating', label: 'Calefacción', text: 'Con calefacción.' },
      { id: 'terrace', label: 'Terraza / balcón', text: 'Con terraza o balcón.' },
      { id: 'elevator_yes', label: 'Con ascensor', text: 'Con ascensor.' },
      { id: 'elevator_no', label: 'Sin ascensor', text: 'Sin ascensor.' },
      { id: 'garage', label: 'Garaje / parking', text: 'Incluye plaza de garaje / parking.' },
      { id: 'storage', label: 'Trastero', text: 'Incluye trastero.' },
      { id: 'pool', label: 'Piscina', text: 'Con piscina.' },
      { id: 'double_bed', label: 'Cama doble', text: 'Cama doble / matrimonio.' },
      { id: 'private_bath', label: 'Baño privado', text: 'Baño privado.' },
      { id: 'shared_bath', label: 'Baño compartido', text: 'Baño compartido.' },
      { id: 'exterior', label: 'Exterior y luminoso', text: 'Exterior y luminoso.' },
      { id: 'interior', label: 'Interior', text: 'Da a patio interior.' },
      { id: 'door_lock', label: 'Cerradura en puerta', text: 'Habitación con cerradura en la puerta.' },
      { id: 'renovated', label: 'Recién reformado', text: 'Recién reformado.' },
    ],
  },
  {
    id: 'documentacion',
    title: 'Documentación y control',
    presets: [
      { id: 'owner_confirmed', label: 'Particular confirmado', text: 'Particular confirmado por el verificador.' },
      { id: 'agency_detected', label: 'Es inmobiliaria / agencia', text: 'Atención: es inmobiliaria / agencia, no particular.' },
      { id: 'already_rented', label: 'Ya alquilado / retirado', text: 'El propietario indica que ya está alquilado.' },
      { id: 'no_answer_phone', label: 'Teléfono no responde', text: 'Teléfono no responde / salta buzón.' },
      { id: 'req_payroll', label: 'Pide nóminas y contrato', text: 'Pide nómina y contrato indefinido.' },
      { id: 'req_3_payrolls', label: 'Pide últimas 3 nóminas', text: 'Pide últimas 3 nóminas.' },
      { id: 'req_work_life', label: 'Pide vida laboral', text: 'Pide informe de vida laboral.' },
      { id: 'req_income_tax', label: 'Pide declaración renta', text: 'Pide declaración de la renta.' },
      { id: 'req_enrollment', label: 'Pide matrícula (est.)', text: 'Pide carta de matrícula de estudios.' },
      { id: 'req_ref', label: 'Pide referencias', text: 'Pide referencias de alquiler anterior.' },
      { id: 'guarantor_ok', label: 'Admite avalista', text: 'Admite avalista o aval bancario.' },
      { id: 'insurance_ok', label: 'Seguro de impago', text: 'Requiere pasar seguro de impago.' },
      { id: 'written_contract', label: 'Contrato por escrito', text: 'Hace contrato legal por escrito.' },
      { id: 'no_invoice', label: 'Sin factura / informal', text: 'Sin factura ni contrato formalizado.' },
    ],
  },
];

/**
 * Formats an ISO YYYY-MM-DD date string into Spanish DD/MM/YYYY for the
 * "Se puede visitar a partir del ..." editable observation preset.
 */
export function formatIsoDateToSpanishShort(isoDate?: string): string {
  const trimmed = (isoDate || '').trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 'X día';
  const [, yyyy, mm, dd] = match;
  return `${dd}/${mm}/${yyyy}`;
}

export function buildVisitFromPresetText(isoDate?: string): string {
  const dayLabel = formatIsoDateToSpanishShort(isoDate);
  return `Se puede visitar a partir del ${dayLabel}.`;
}

export function buildAvailableFromPresetText(isoDate?: string): string {
  const dayLabel = formatIsoDateToSpanishShort(isoDate);
  return `Disponible para entrar desde el ${dayLabel}.`;
}

function normalizeObservationLine(line: string): string {
  return line.trim().toLowerCase().replace(/[.]+$/, '');
}

/**
 * Checks whether an exact preset line is already present (line-by-line match,
 * preventing substring collisions like "Admite mascotas" vs "No admite mascotas").
 */
export function isObservationPresetIncluded(
  currentText: string,
  presetText: string
): boolean {
  const target = normalizeObservationLine(presetText);
  if (!target) return false;
  return currentText
    .split(/\r?\n/)
    .some((line) => normalizeObservationLine(line) === target);
}

/**
 * Appends a preset observation line cleanly into the editable textarea without
 * duplicating an identical line. Users can freely modify the resulting text.
 */
export function appendObservationPreset(
  currentText: string,
  presetText: string
): string {
  const cleanPreset = presetText.trim();
  if (!cleanPreset) return currentText;

  const lines = currentText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (isObservationPresetIncluded(currentText, cleanPreset)) {
    return lines.join('\n').slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
  }

  return [...lines, cleanPreset]
    .join('\n')
    .slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
}

/**
 * Removes an exact preset line from the editable textarea when toggling a chip off.
 */
export function removeObservationPreset(
  currentText: string,
  presetText: string
): string {
  const target = normalizeObservationLine(presetText);
  if (!target) return currentText;
  return currentText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && normalizeObservationLine(line) !== target)
    .join('\n')
    .slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
}

export function countSelectedInGroup(
  currentText: string,
  group: VerifierObservationGroup
): number {
  return group.presets.reduce(
    (count, preset) => count + (isObservationPresetIncluded(currentText, preset.text) ? 1 : 0),
    0
  );
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function filterObservationGroups(
  groups: ReadonlyArray<VerifierObservationGroup>,
  activeGroupId: string,
  query: string
): VerifierObservationGroup[] {
  const q = stripAccents(query.trim());
  const scoped =
    activeGroupId === 'all' || !activeGroupId
      ? groups
      : groups.filter((g) => g.id === activeGroupId);

  if (!q) return [...scoped];

  const filtered: VerifierObservationGroup[] = [];
  for (const group of scoped) {
    const matches = group.presets.filter(
      (p) =>
        stripAccents(p.label).includes(q) || stripAccents(p.text).includes(q)
    );
    if (matches.length > 0) {
      filtered.push({ ...group, presets: matches });
    }
  }
  return filtered;
}

/**
 * Removes duplicate blank lines and clamps observation length to stay aligned
 * with Firestore security rules.
 */
export function sanitizeVerifierObservations(raw?: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
}

export function splitObservationLines(raw?: string): string[] {
  const clean = sanitizeVerifierObservations(raw);
  if (!clean) return [];
  return clean.split('\n').filter(Boolean);
}

/**
 * Returns true if the given phone string looks like a Spanish mobile phone
 * (9 digits starting with 6 or 7, optionally prefixed with +34 / 0034).
 */
export function isLikelyWhatsAppMobile(phone?: string): boolean {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return false;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('34') && digits.length === 11) {
    digits = digits.slice(2);
  }
  return digits.length === 9 && /^[67]/.test(digits);
}

export function hasOwnerReplied(
  verification?: Pick<ListingVerificationRecord, 'ownerReplied'> | null,
  proofs?: ReadonlyArray<Pick<VerificationProofImage, 'kind' | 'caption'>>
): boolean {
  if (verification?.ownerReplied === true) return true;
  if (proofs?.some((p) => isWhatsAppReplyProof(p))) return true;
  return false;
}

export function canContactViaWhatsApp(
  listing: { phoneFull?: string },
  verification?: Pick<
    ListingVerificationRecord,
    'whatsappContactable' | 'whatsappChecked' | 'templateSent'
  > | null,
  proofs?: ReadonlyArray<Pick<VerificationProofImage, 'kind'>>
): boolean {
  if (verification) {
    if (verification.whatsappContactable === false) return false;
    if (
      verification.whatsappContactable === true ||
      verification.whatsappChecked === true ||
      verification.templateSent === true
    ) {
      return true;
    }
  }
  if (proofs?.some((p) => p.kind === 'whatsapp_conversacion')) return true;
  return isLikelyWhatsAppMobile(listing.phoneFull);
}

export function matchesVerificationFilters(
  listing: { phoneFull?: string },
  verification: ListingVerificationRecord | null | undefined,
  proofs: ReadonlyArray<Pick<VerificationProofImage, 'kind' | 'caption'>> | undefined,
  filters: Pick<
    FilterState,
    'onlyVerified' | 'onlyWhatsAppContactable' | 'onlyOwnerReplies'
  >
): boolean {
  if (filters.onlyVerified && !verification) {
    return false;
  }
  if (
    filters.onlyWhatsAppContactable &&
    !canContactViaWhatsApp(listing, verification, proofs)
  ) {
    return false;
  }
  if (
    filters.onlyOwnerReplies &&
    !hasOwnerReplied(verification, proofs)
  ) {
    return false;
  }
  return true;
}
