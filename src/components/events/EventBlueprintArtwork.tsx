import type { VisualModelType } from '../../types/robofiesta';

interface EventBlueprintArtworkProps {
  visualType: VisualModelType;
  heroImage?: string;
  eventName: string;
}

export function EventBlueprintArtwork({
  visualType,
  heroImage,
  eventName,
}: EventBlueprintArtworkProps) {
  if (heroImage) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0A0E16]">
        <img
          src={heroImage}
          alt={eventName}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080A0F]/90 via-[#080A0F]/25 to-transparent" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#0F1623] via-[#0B101A] to-[#080B11] flex items-center justify-center p-4">
      <svg
        viewBox="0 0 220 140"
        className="h-full w-full max-w-[200px] text-cyan-400/80 transition-transform duration-300 group-hover:scale-105"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${visualType}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" stroke="rgba(148,163,184,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="220" height="140" fill={`url(#grid-${visualType})`} />

        {renderBlueprintVector(visualType)}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-[#080A0F]/85 via-transparent to-transparent" />
    </div>
  );
}

function renderBlueprintVector(type: VisualModelType) {
  switch (type) {
    case 'code-battle':
    case 'bug-squash':
      return (
        <g strokeWidth="1.6">
          <rect x="42" y="24" width="136" height="92" rx="6" stroke="#38BDF8" fill="rgba(6,182,212,0.06)" />
          <path d="M74 56 L58 70 L74 84" stroke="#22D3EE" />
          <path d="M146 56 L162 70 L146 84" stroke="#22D3EE" />
          <path d="M118 48 L102 92" stroke="#F59E0B" />
          <circle cx="110" cy="70" r="34" stroke="rgba(148,163,184,0.3)" strokeDasharray="4 4" />
        </g>
      );
    case 'ctf':
      return (
        <g strokeWidth="1.6">
          <polygon points="110,18 164,48 164,96 110,124 56,96 56,48" stroke="#38BDF8" fill="rgba(6,182,212,0.06)" />
          <rect x="92" y="64" width="36" height="28" rx="4" stroke="#F59E0B" />
          <path d="M98 64 V54 A12 12 0 0 1 122 54 V64" stroke="#22D3EE" />
          <circle cx="110" cy="78" r="4" fill="#F59E0B" />
        </g>
      );
    case 'save-the-egg':
      return (
        <g strokeWidth="1.6">
          <polygon points="110,18 162,108 58,108" stroke="#38BDF8" fill="rgba(6,182,212,0.06)" />
          <line x1="110" y1="18" x2="110" y2="108" stroke="rgba(148,163,184,0.4)" strokeDasharray="3 3" />
          <ellipse cx="110" cy="74" rx="14" ry="19" stroke="#F59E0B" fill="rgba(245,158,11,0.12)" />
        </g>
      );
    case 'waste-drift':
      return (
        <g strokeWidth="1.6">
          <ellipse cx="64" cy="52" rx="26" ry="20" stroke="#F59E0B" fill="rgba(245,158,11,0.1)" />
          <rect x="76" y="72" width="84" height="20" rx="4" stroke="#38BDF8" />
          <circle cx="92" cy="98" r="14" stroke="#CBD5E1" />
          <circle cx="146" cy="98" r="14" stroke="#CBD5E1" />
          <path d="M40 82 H18" stroke="#22D3EE" strokeDasharray="3 3" />
        </g>
      );
    case 'bgmi':
    case 'valorant':
    case 'free-fire':
      return (
        <g strokeWidth="1.6">
          <circle cx="110" cy="70" r="40" stroke="#38BDF8" strokeDasharray="6 4" />
          <circle cx="110" cy="70" r="18" stroke="#F59E0B" />
          <line x1="110" y1="18" x2="110" y2="42" stroke="#22D3EE" />
          <line x1="110" y1="98" x2="110" y2="122" stroke="#22D3EE" />
          <line x1="58" y1="70" x2="82" y2="70" stroke="#22D3EE" />
          <line x1="138" y1="70" x2="162" y2="70" stroke="#22D3EE" />
        </g>
      );
    case 'chess':
      return (
        <g strokeWidth="1.6">
          <rect x="62" y="96" width="96" height="16" rx="2" stroke="#CBD5E1" />
          <path d="M94 96 L98 54 L88 42 H132 L122 54 L126 96" stroke="#38BDF8" fill="rgba(6,182,212,0.08)" />
          <path d="M110 22 V42 M102 30 H118" stroke="#F59E0B" />
        </g>
      );
    case 'clash-royale':
      return (
        <g strokeWidth="1.6">
          <rect x="52" y="42" width="36" height="68" stroke="#38BDF8" />
          <rect x="132" y="42" width="36" height="68" stroke="#38BDF8" />
          <line x1="88" y1="86" x2="132" y2="86" stroke="#CBD5E1" strokeWidth="3" />
          <polygon points="110,24 122,48 98,48" stroke="#F59E0B" fill="rgba(245,158,11,0.15)" />
        </g>
      );
    case 'fifa':
      return (
        <g strokeWidth="1.6">
          <rect x="44" y="28" width="132" height="84" rx="4" stroke="#38BDF8" />
          <line x1="110" y1="28" x2="110" y2="112" stroke="rgba(148,163,184,0.45)" />
          <circle cx="110" cy="70" r="18" stroke="#22D3EE" />
          <polygon points="110,59 120,66 116,78 104,78 100,66" stroke="#F59E0B" />
        </g>
      );
    case 'minecraft':
      return (
        <g strokeWidth="1.6">
          <polygon points="110,22 154,46 110,70 66,46" stroke="#38BDF8" fill="rgba(6,182,212,0.12)" />
          <polygon points="66,46 110,70 110,118 66,94" stroke="#CBD5E1" />
          <polygon points="154,46 110,70 110,118 154,94" stroke="#22D3EE" />
        </g>
      );
    case 'ipl-auction':
    case 'moneyball':
    case 'tech-auction':
      return (
        <g strokeWidth="1.6">
          <rect x="64" y="92" width="92" height="16" rx="3" stroke="#CBD5E1" />
          <rect x="86" y="36" width="44" height="22" rx="3" transform="rotate(-18 108 47)" stroke="#F59E0B" fill="rgba(245,158,11,0.1)" />
          <line x1="112" y1="54" x2="146" y2="88" stroke="#38BDF8" strokeWidth="2.4" />
        </g>
      );
    case 'treasure-hunt':
    default:
      return (
        <g strokeWidth="1.6">
          <circle cx="110" cy="70" r="42" stroke="#38BDF8" />
          <polygon points="110,32 122,70 110,108 98,70" stroke="#F59E0B" fill="rgba(245,158,11,0.14)" />
          <circle cx="110" cy="70" r="5" fill="#22D3EE" />
        </g>
      );
  }
}
