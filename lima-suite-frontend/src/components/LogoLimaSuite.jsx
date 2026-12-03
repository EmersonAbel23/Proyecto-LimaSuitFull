export default function LogoLimaSuite({ size = 80 }) {
  return (
    <div className="text-center select-none">
      <svg width={size} height={size} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Corona */}
        <path d="M40 30L46 18L60 26L74 18L80 30H40Z" fill="#D4AF37" />
        {/* Aro exterior */}
        <circle cx="60" cy="68" r="38" stroke="#D4AF37" strokeWidth="3" strokeDasharray="4 3" />
        <circle cx="60" cy="68" r="31" stroke="#D4AF37" strokeWidth="2" />
        {/* Monograma LS */}
        <text x="60" y="76" textAnchor="middle" fill="#D4AF37" fontSize="26" fontFamily="DM Sans, Manrope, sans-serif" fontWeight="700">
          LS
        </text>
      </svg>
      <div className="brand-font text-gold fw-bold mt-1" style={{ fontSize: size > 90 ? '1.35rem' : '1rem' }}>
        LIMA SUITE
      </div>
      <div className="text-muted" style={{ fontSize: '0.62rem', letterSpacing: '2px' }}>
        HOSPEDAJE - JACUZZI
      </div>
    </div>
  );
}
