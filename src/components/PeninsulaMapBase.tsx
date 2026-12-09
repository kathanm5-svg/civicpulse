/**
 * Shared stylized SVG vector base map of the Peninsula neighborhood (800 x 520).
 * Used both on the main interactive map and inside the Report Issue coordinate picker.
 */
export function PeninsulaMapBase() {
  return (
    <g>
      {/* Background blocks */}
      <rect x="0" y="0" width="800" height="520" fill="#f1f5f9" />

      {/* Maple Park green space */}
      <path
        d="M475 35 L765 35 L765 245 L510 245 Q475 245 475 210 Z"
        fill="#dcfce7"
        stroke="#86efac"
        strokeWidth="2"
      />
      {/* Park walking trails */}
      <path
        d="M505 225 C555 170, 610 175, 650 110 C675 70, 725 80, 745 55"
        fill="none"
        stroke="#4ade80"
        strokeWidth="3"
        strokeDasharray="6 5"
      />
      <circle cx="545" cy="118" r="24" fill="#bbf7d0" stroke="#86efac" strokeWidth="1.5" />

      {/* Cedar Creek waterway */}
      <path
        d="M0 365 C150 350, 220 420, 385 405 C530 390, 620 455, 800 430 L800 455 C615 480, 525 415, 385 430 C215 445, 145 375, 0 390 Z"
        fill="#bae6fd"
      />

      {/* School Zone & Civic Square plazas */}
      <rect
        x="110"
        y="65"
        width="160"
        height="100"
        rx="12"
        fill="#e0f2fe"
        stroke="#7dd3fc"
        strokeWidth="1.5"
      />
      <rect
        x="305"
        y="240"
        width="135"
        height="95"
        rx="12"
        fill="#ede9fe"
        stroke="#c4b5fd"
        strokeWidth="1.5"
      />

      {/* Major Horizontal Streets */}
      <g stroke="#ffffff" strokeLinecap="round">
        <line x1="0" y1="95" x2="475" y2="95" strokeWidth="10" />
        <line x1="0" y1="185" x2="475" y2="185" strokeWidth="10" />
        <line x1="0" y1="265" x2="800" y2="265" strokeWidth="14" />
        <line x1="0" y1="340" x2="800" y2="340" strokeWidth="10" />
        <line x1="0" y1="470" x2="800" y2="470" strokeWidth="12" />
      </g>

      {/* Major Vertical Avenues */}
      <g stroke="#ffffff" strokeLinecap="round">
        <line x1="115" y1="0" x2="115" y2="520" strokeWidth="10" />
        <line x1="245" y1="0" x2="245" y2="520" strokeWidth="12" />
        <line x1="405" y1="0" x2="405" y2="520" strokeWidth="14" />
        <line x1="565" y1="245" x2="565" y2="520" strokeWidth="10" />
        <line x1="705" y1="245" x2="705" y2="520" strokeWidth="10" />
      </g>

      {/* Subtle street centerlines for primary corridors */}
      <g stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="8 6">
        <line x1="0" y1="265" x2="800" y2="265" />
        <line x1="405" y1="0" x2="405" y2="520" />
      </g>

      {/* Protected Bikeway Corridor along Cedar Creek */}
      <path
        d="M35 352 C160 342, 235 408, 395 393 C535 380, 620 442, 775 420"
        fill="none"
        stroke="#2563eb"
        strokeWidth="3"
        strokeDasharray="5 4"
        opacity="0.7"
      />

      {/* Landmark & Street Labels */}
      <g fill="#475569" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">
        <text x="190" y="112" textAnchor="middle" fill="#0369a1">
          LINCOLN ELEMENTARY
        </text>
        <text x="190" y="126" textAnchor="middle" fontSize="9.5" fill="#0284c7">
          School Zone
        </text>

        <text x="625" y="92" textAnchor="middle" fill="#15803d" fontSize="12">
          MAPLE PARK
        </text>
        <text x="625" y="107" textAnchor="middle" fontSize="9.5" fill="#16a34a">
          Playgrounds &amp; East Trail
        </text>

        <text x="372" y="286" textAnchor="middle" fill="#6d28d9">
          MIDTOWN CIVIC SQUARE
        </text>
        <text x="372" y="300" textAnchor="middle" fontSize="9.5" fill="#7c3aed">
          Community Center
        </text>

        <text x="640" y="422" fill="#0284c7" fontSize="10">
          Cedar Creek &amp; Bikeway
        </text>
      </g>

      {/* Street Name Labels */}
      <g fill="#64748b" fontSize="10" fontWeight="600" fontFamily="Inter, sans-serif">
        <text x="18" y="269">OAK ST</text>
        <text x="18" y="344">EL CAMINO</text>
        <text x="18" y="474">SOUTH AVE</text>
        <text x="253" y="24">4TH AVE</text>
        <text x="414" y="24">5TH ST</text>
      </g>
    </g>
  );
}
