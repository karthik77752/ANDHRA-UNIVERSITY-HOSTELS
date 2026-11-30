// Warm, multi-layered, realistic hand-crafted SVG icon models

export function StudentIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Stacked textbooks */}
      <rect x="12" y="42" width="40" height="10" rx="3" fill="#B84A39" />
      <rect x="15" y="44" width="34" height="6" rx="1.5" fill="#FAF6EE" />
      <rect x="14" y="34" width="36" height="9" rx="2.5" fill="#1E3A5F" />
      <rect x="17" y="36" width="30" height="5" rx="1" fill="#E8E1D1" />
      {/* Graduation mortarboard */}
      <polygon points="32,10 58,21 32,32 6,21" fill="#162238" stroke="#0F1829" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="32,12 53,21 32,30 11,21" fill="#233659" />
      <path d="M18 26v8c0 3.5 6.3 6 14 6s14-2.5 14-6v-8l-14 6-14-6z" fill="#162238" />
      {/* Gold button & tassel */}
      <circle cx="32" cy="21" r="2.8" fill="#C9A227" />
      <path d="M32 21c10 2 18 5 18 11v6" stroke="#D9B43A" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="50" cy="40" rx="2.5" ry="4" fill="#C9A227" />
    </svg>
  );
}

export function EmployeeIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Briefcase handle */}
      <path d="M23 18v-4a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v4" stroke="#4A3222" strokeWidth="4" strokeLinecap="round" />
      {/* Leather body */}
      <rect x="8" y="18" width="48" height="36" rx="6" fill="#6F4A33" />
      <rect x="10" y="20" width="44" height="32" rx="4.5" fill="#84583D" />
      {/* Top flap */}
      <path d="M8 24a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v9c0 2.2-1.8 4-4 4H12c-2.2 0-4-1.8-4-4v-9z" fill="#9A6849" />
      <path d="M12 37h40" stroke="#5A3A27" strokeWidth="2" />
      {/* Brass clasps */}
      <rect x="27" y="32" width="10" height="9" rx="2" fill="#C9A227" stroke="#8F6E12" strokeWidth="1.2" />
      <circle cx="32" cy="36.5" r="1.6" fill="#5A3A27" />
      {/* Corner leather guards */}
      <path d="M8 46a8 8 0 0 0 8 8H8v-8z" fill="#5A3A27" />
      <path d="M56 46a8 8 0 0 1-8 8h8v-8z" fill="#5A3A27" />
    </svg>
  );
}

export function HostelRoomIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Wooden headboard & legs */}
      <rect x="8" y="18" width="6" height="34" rx="2" fill="#6F4A33" />
      <rect x="50" y="28" width="6" height="24" rx="2" fill="#6F4A33" />
      <rect x="12" y="22" width="38" height="14" rx="2" fill="#8C5E42" />
      {/* Mattress */}
      <rect x="12" y="34" width="40" height="10" rx="3" fill="#FAF6EE" stroke="#DDD4C0" strokeWidth="1.5" />
      {/* Soft pillow */}
      <rect x="14" y="27" width="14" height="8" rx="4" fill="#FFFFFF" stroke="#D8CEBA" strokeWidth="1.2" />
      {/* Cozy blanket */}
      <path d="M27 33h24a3 3 0 0 1 3 3v8H27V33z" fill="#2E9E5B" />
      <path d="M27 33h6v11h-6V33z" fill="#C9A227" />
      {/* Wooden frame base */}
      <rect x="8" y="42" width="48" height="6" rx="2" fill="#5C3B28" />
    </svg>
  );
}

export function PaymentLedgerIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Leather/navy wallet & card */}
      <rect x="8" y="18" width="42" height="30" rx="5" fill="#162238" />
      <rect x="12" y="22" width="34" height="10" rx="2" fill="#263B61" />
      {/* Gold chip */}
      <rect x="15" y="25" width="7" height="5" rx="1" fill="#E6C35C" />
      {/* Receipt slip */}
      <path d="M18 12h22v14H18z" fill="#FAF6EE" stroke="#D8CEBA" strokeWidth="1.2" />
      <line x1="22" y1="16" x2="36" y2="16" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      <line x1="22" y1="20" x2="32" y2="20" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      {/* Brass/Gold Rupee Coin */}
      <circle cx="46" cy="42" r="13" fill="#C9A227" stroke="#967414" strokeWidth="2" />
      <circle cx="46" cy="42" r="9.5" fill="#E3BE4B" />
      <path d="M42 38h8M42 41h8M43 38c3 0 4.5 1.5 4.5 3s-1.5 3-4.5 3l5 5" stroke="#5A4205" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MessDiningIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Ceramic plate */}
      <circle cx="30" cy="34" r="22" fill="#E8E1D1" stroke="#CFC4AE" strokeWidth="2" />
      <circle cx="30" cy="34" r="16" fill="#FFFFFF" stroke="#E2DAC8" strokeWidth="1.5" />
      {/* Steel katori bowls with dal & curry */}
      <circle cx="24" cy="30" r="6.5" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
      <circle cx="24" cy="30" r="4.8" fill="#D97706" />
      <circle cx="37" cy="29" r="5.5" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
      <circle cx="37" cy="29" r="4" fill="#2E9E5B" />
      {/* Steamed rice mound */}
      <ellipse cx="31" cy="41" rx="8" ry="5" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.2" />
      {/* Steel spoon */}
      <ellipse cx="55" cy="21" rx="4" ry="6" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.4" />
      <path d="M55 27v24" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function DirectoryPeopleIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* ID / Directory card */}
      <rect x="8" y="14" width="48" height="36" rx="6" fill="#FAF6EE" stroke="#D5CBB5" strokeWidth="2" />
      <rect x="8" y="14" width="48" height="9" rx="4" fill="#162238" />
      {/* Person silhouette */}
      <circle cx="22" cy="33" r="5.5" fill="#C9A227" />
      <path d="M13 46c0-4.5 4-7.5 9-7.5s9 3 9 7.5" fill="#162238" />
      {/* Lines */}
      <line x1="35" y1="30" x2="49" y2="30" stroke="#162238" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="35" y1="36" x2="46" y2="36" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="35" y1="42" x2="43" y2="42" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function ClearanceStampIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Paper sheet */}
      <rect x="12" y="8" width="34" height="44" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="19" y1="18" x2="39" y2="18" stroke="#162238" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="19" y1="25" x2="35" y2="25" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="19" y1="32" x2="31" y2="32" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
      {/* Official green approval seal */}
      <circle cx="43" cy="43" r="13" fill="#2E9E5B" stroke="#1F7441" strokeWidth="2" />
      <path d="M37 43l4 4 8-8" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UploadFileIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Folder back */}
      <path d="M8 18a4 4 0 0 1 4-4h14l4 5h22a4 4 0 0 1 4 4v25a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V18z" fill="#C9A227" />
      {/* Spreadsheet sheet rising out */}
      <rect x="18" y="10" width="28" height="28" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="22" y="15" width="20" height="4" rx="1" fill="#2E9E5B" />
      <line x1="22" y1="23" x2="42" y2="23" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="22" y1="28" x2="42" y2="28" stroke="#CBD5E1" strokeWidth="2" />
      {/* Folder front */}
      <rect x="8" y="28" width="48" height="24" rx="4" fill="#E3BE4B" stroke="#B68E17" strokeWidth="1.5" />
      {/* Upload arrow badge */}
      <circle cx="32" cy="40" r="8" fill="#162238" />
      <path d="M32 44v-8m0 0l-3 3m3-3l3 3" stroke="#FAF6EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BlockBuildingIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Sandstone & brick hostel building */}
      <rect x="10" y="16" width="44" height="38" rx="3" fill="#EFE8D8" stroke="#C5B99E" strokeWidth="2" />
      <rect x="8" y="12" width="48" height="6" rx="2" fill="#B84A39" />
      {/* Windows */}
      <rect x="16" y="23" width="8" height="8" rx="1.5" fill="#162238" />
      <rect x="28" y="23" width="8" height="8" rx="1.5" fill="#162238" />
      <rect x="40" y="23" width="8" height="8" rx="1.5" fill="#162238" />
      <rect x="16" y="35" width="8" height="8" rx="1.5" fill="#162238" />
      <rect x="40" y="35" width="8" height="8" rx="1.5" fill="#162238" />
      {/* Wooden arched doorway */}
      <path d="M27 54V41a5 5 0 0 1 10 0v13H27z" fill="#6F4A33" />
      <circle cx="34.5" cy="47" r="1.2" fill="#C9A227" />
    </svg>
  );
}

export function AdminShieldIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Brass shield */}
      <path d="M32 8L12 16v14c0 13.5 8.5 23.5 20 27 11.5-3.5 20-13.5 20-27V16L32 8z" fill="#162238" stroke="#C9A227" strokeWidth="2.5" />
      {/* Padlock inside */}
      <path d="M26 29v-4a6 6 0 0 1 12 0v4" stroke="#E3BE4B" strokeWidth="3" strokeLinecap="round" />
      <rect x="22" y="29" width="20" height="15" rx="3" fill="#C9A227" />
      <circle cx="32" cy="36" r="2.2" fill="#162238" />
      <path d="M32 37.5v3" stroke="#162238" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function RulesBranchIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Wooden signpost */}
      <rect x="29" y="10" width="6" height="44" rx="2" fill="#6F4A33" />
      <path d="M12 16h30l6 5-6 5H12a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z" fill="#2E9E5B" />
      <path d="M52 30H22l-6 5 6 5h30a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2z" fill="#C9A227" />
      <ellipse cx="32" cy="54" rx="12" ry="3" fill="#D5CBB5" />
    </svg>
  );
}

export function AuditScrollIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Ledger book */}
      <rect x="12" y="10" width="36" height="44" rx="4" fill="#FAF6EE" stroke="#C5B99E" strokeWidth="2" />
      <rect x="12" y="10" width="8" height="44" rx="2" fill="#162238" />
      <line x1="25" y1="20" x2="42" y2="20" stroke="#162238" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="25" y1="27" x2="40" y2="27" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="25" y1="34" x2="36" y2="34" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
      {/* Magnifying glass */}
      <circle cx="44" cy="44" r="9" fill="#E0F2FE" stroke="#162238" strokeWidth="2.8" />
      <path d="M50.5 50.5l6 6" stroke="#6F4A33" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function CashCounterIcon({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Currency notes stack */}
      <rect x="10" y="24" width="44" height="24" rx="3" fill="#217A46" />
      <rect x="10" y="18" width="44" height="24" rx="3" fill="#2E9E5B" stroke="#1F7441" strokeWidth="1.5" />
      <rect x="14" y="22" width="36" height="16" rx="2" fill="#E6F5EC" />
      <circle cx="32" cy="30" r="6" fill="#C9A227" />
      <path d="M29.5 27.5h5M29.5 29.5h5M30 27.5c2 0 3 1 3 2s-1 2-3 2l3.5 3.5" stroke="#162238" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
