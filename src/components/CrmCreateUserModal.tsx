import { FormEvent, useEffect, useMemo, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import {
  CrmUserRecord,
  USER_ROLE_LABELS,
  UserPlan,
  UserRole,
} from '../types';
import { generateReferralCode, getAllowedChildRoles } from '../lib/crm';

interface CrmCreateUserModalProps {
  open: boolean;
  viewerRole: UserRole;
  viewerUid: string;
  allVisibleUsers: CrmUserRecord[];
  defaultParentId?: string;
  onClose: () => void;
  onCreate: (
    entry: CrmUserRecord,
    openConditionsAfter: boolean
  ) => void;
}

export function CrmCreateUserModal({
  open,
  viewerRole,
  viewerUid,
  allVisibleUsers,
  defaultParentId,
  onClose,
  onCreate,
}: CrmCreateUserModalProps) {
  const allowedRoles = useMemo(
    () => getAllowedChildRoles(viewerRole),
    [viewerRole]
  );

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredProvince, setPreferredProvince] = useState('Valencia');
  const [taxId, setTaxId] = useState('');
  const [role, setRole] = useState<UserRole>(allowedRoles[0] || 'cliente');
  const [plan, setPlan] = useState<UserPlan>('freemium');
  const [parentId, setParentId] = useState(defaultParentId || viewerUid);
  const [openConditionsAfter, setOpenConditionsAfter] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setDisplayName('');
    setEmail('');
    setPhone('');
    setPreferredProvince('Valencia');
    setTaxId('');
    setPlan('freemium');
    setOpenConditionsAfter(false);
    const parentCandidate = defaultParentId || viewerUid;
    setParentId(parentCandidate);
    const parentObj = allVisibleUsers.find((u) => u.uid === parentCandidate);
    const parentAllowed = parentObj
      ? getAllowedChildRoles(parentObj.role)
      : allowedRoles;
    setRole(
      parentAllowed.find((r) => allowedRoles.includes(r)) ||
        allowedRoles[0] ||
        'cliente'
    );
  }, [open, defaultParentId, viewerUid, allVisibleUsers, allowedRoles]);

  if (!open) return null;

  const eligibleParents = allVisibleUsers.filter(
    (u) => u.role !== 'cliente'
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      setError('Introduce el nombre del usuario.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Introduce un correo electrónico válido.');
      return;
    }
    if (allVisibleUsers.some((u) => u.email.toLowerCase() === cleanEmail)) {
      setError('Ya existe un usuario con ese correo electrónico en la red.');
      return;
    }

    const parent = allVisibleUsers.find((u) => u.uid === parentId);
    const allowedForEffectiveParent = parent
      ? getAllowedChildRoles(parent.role)
      : allowedRoles;
    const effectiveRole: UserRole =
      viewerRole === 'central'
        ? role
        : allowedForEffectiveParent.includes(role)
        ? role
        : allowedRoles.includes(role)
        ? role
        : allowedRoles[0] || 'cliente';
    const resolvedDistributorId =
      effectiveRole === 'distribuidor'
        ? ''
        : parent?.role === 'distribuidor'
        ? parent.uid
        : parent?.distributorId || '';

    const nowIso = new Date().toISOString();
    const uid = `crm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record: CrmUserRecord = {
      uid,
      displayName: cleanName.slice(0, 120),
      email: cleanEmail.slice(0, 200),
      phone: phone.trim().slice(0, 40),
      preferredProvince: preferredProvince.trim().slice(0, 80) || 'Valencia',
      taxId: taxId.trim().slice(0, 40),
      billingAddress: '',
      role: effectiveRole,
      plan: effectiveRole === 'cliente' ? plan : 'premium',
      status: 'activo',
      parentId: parent ? parent.uid : '',
      distributorId: resolvedDistributorId,
      referralCode: generateReferralCode(cleanName, uid),
      invitedBy: parent ? parent.displayName : 'Central',
      createdAt: nowIso,
      lastLoginAt: nowIso,
      loginCount: 0,
      loginHistory: [],
      totalPaid: 0,
      invoicesCount: 0,
      pendingInvoicesCount: 0,
      unlockedCount: 0,
      unlockCredits: 0,
      favoritesCount: 0,
      contactedCount: 0,
      noAnswerCount: 0,
      discardedCount: 0,
      unavailableCount: 0,
      rejectedCount: 0,
      rentedCount: 0,
      invoices: [],
      customConditions: null,
      crmNotes: [],
      visitAppointments: [],
      isPendingInvite: true,
      source: 'directory',
    };

    onCreate(record, openConditionsAfter);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06143d]/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Dar de alta nuevo usuario en CRM"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#d6dee8] bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#e2e8f0] px-6 py-4">
          <div className="flex items-center gap-2 text-[#06143d]">
            <UserPlus className="h-4 w-4 text-[#ff4d36]" />
            <h2 className="text-base font-extrabold">
              Alta de usuario en la red
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f4f6f9] hover:text-[#06143d]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-bold text-[#06143d]">
                Nombre completo / Empresa
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej.: Inmobiliaria Levante"
                className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
                required
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-bold text-[#06143d]">
                Correo electrónico
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@dominio.com"
                className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-[#06143d]">Teléfono</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="600 000 000"
                className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-[#06143d]">Provincia</span>
              <input
                type="text"
                value={preferredProvince}
                onChange={(e) => setPreferredProvince(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-[#06143d]">
                Tipo / nivel
              </span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 w-full rounded-lg border border-[#d6dee8] bg-white px-3 py-2 text-sm font-semibold text-[#06143d] focus:border-[#06143d] focus:outline-none"
              >
                {allowedRoles.map((r) => (
                  <option key={r} value={r}>
                    {r === 'central'
                      ? 'Coadministrador (Central)'
                      : USER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>

            {role === 'cliente' ? (
              <label className="block">
                <span className="text-xs font-bold text-[#06143d]">
                  Plan inicial
                </span>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as UserPlan)}
                  className="mt-1 w-full rounded-lg border border-[#d6dee8] bg-white px-3 py-2 text-sm font-semibold text-[#06143d] focus:border-[#06143d] focus:outline-none"
                >
                  <option value="freemium">Freemium</option>
                  <option value="premium">Premium</option>
                </select>
              </label>
            ) : (
              <label className="block">
                <span className="text-xs font-bold text-[#06143d]">
                  DNI / NIF / CIF
                </span>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Opcional"
                  className="mt-1 w-full rounded-lg border border-[#d6dee8] px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
                />
              </label>
            )}

            <label className="block sm:col-span-2">
              <span className="text-xs font-bold text-[#06143d]">
                Asignar debajo de (superior en jerarquía)
              </span>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d6dee8] bg-white px-3 py-2 text-sm text-[#06143d] focus:border-[#06143d] focus:outline-none"
              >
                {eligibleParents.map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.displayName} ({USER_ROLE_LABELS[p.role]})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {viewerRole === 'central' && (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#334155]">
              <input
                type="checkbox"
                checked={openConditionsAfter}
                onChange={(e) => setOpenConditionsAfter(e.target.checked)}
                className="h-4 w-4 accent-[#ff4d36]"
              />
              <span>
                Abrir «Configurar condiciones» al crear este usuario para
                definir su % personalizado.
              </span>
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#e2e8f0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-[#d6dee8] bg-white px-4 text-xs font-bold text-[#475569] hover:bg-[#f4f6f9]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-[#ff4d36] px-5 text-xs font-extrabold text-white hover:bg-[#e63e28]"
            >
              Guardar en CRM
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
