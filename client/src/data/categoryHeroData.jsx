import React from 'react';

// Bespoke Heritage Motifs (SVGs inspired by Indian architectural crafts & Yellow Verandah style)
export const ChhatriMotif = ({ color = "#d48b72", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Kalash & Finial Spire */}
    <path d="M50 2 L50 14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="50" cy="8" r="2.5" fill={color} />
    <path d="M46 14 C46 12 54 12 54 14 L52 18 L48 18 Z" fill={color} />
    
    {/* Chhatri Dome */}
    <path d="M22 42 C22 23 35 18 50 18 C65 18 78 23 78 42 Z" fill="#faede8" stroke={color} strokeWidth="1.6" />
    <path d="M50 18 L50 42" stroke={color} strokeWidth="1.2" strokeDasharray="1.5 1.5" />
    <path d="M36 21 C37 28 39 37 40 42" stroke={color} strokeWidth="1" strokeDasharray="1.5 1.5" />
    <path d="M64 21 C63 28 61 37 60 42" stroke={color} strokeWidth="1" strokeDasharray="1.5 1.5" />
    
    {/* Scalloped Eaves / Chhajja */}
    <path d="M18 42 C20 45 25 45 27 42 C29 45 34 45 36 42 C38 45 43 45 45 42 C47 45 53 45 55 42 C57 45 62 45 64 42 C66 45 71 45 73 42 C75 45 80 45 82 42" stroke={color} strokeWidth="1.5" fill="none" />
    <rect x="18" y="44" width="64" height="3" fill={color} rx="1" />
    
    {/* Pillars & Archway */}
    <rect x="25" y="47" width="4" height="42" fill={color} />
    <rect x="71" y="47" width="4" height="42" fill={color} />
    <rect x="37" y="47" width="2.5" height="42" fill={color} opacity="0.65" />
    <rect x="60.5" y="47" width="2.5" height="42" fill={color} opacity="0.65" />
    
    {/* Cusped Center Arch */}
    <path d="M29 65 C34 56 42 54 50 54 C58 54 66 56 71 65" stroke={color} strokeWidth="1.4" fill="none" />
    
    {/* Decorative Beaded Plinth Base */}
    <rect x="16" y="89" width="68" height="3" fill={color} rx="1" />
    <g stroke={color} strokeWidth="1.2">
      <circle cx="21" cy="98" r="2" />
      <circle cx="28" cy="98" r="2" />
      <circle cx="35" cy="98" r="2" />
      <circle cx="42" cy="98" r="2" />
      <circle cx="50" cy="98" r="2" />
      <circle cx="58" cy="98" r="2" />
      <circle cx="65" cy="98" r="2" />
      <circle cx="72" cy="98" r="2" />
      <circle cx="79" cy="98" r="2" />
    </g>
    <rect x="14" y="104" width="72" height="3" fill={color} rx="1.5" />
  </svg>
);

export const HaveliDoorMotif = ({ color = "#8f6c4a", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Outer Carved Architrave */}
    <rect x="15" y="10" width="70" height="98" rx="2" stroke={color} strokeWidth="2" fill="#f9f5f0" />
    <rect x="22" y="17" width="56" height="84" stroke={color} strokeWidth="1.4" fill="none" />
    
    {/* Cusped Top Arch / Transom Lintel */}
    <path d="M22 36 C32 26 42 24 50 24 C58 24 68 26 78 36" stroke={color} strokeWidth="1.6" fill="none" />
    <line x1="50" y1="17" x2="50" y2="101" stroke={color} strokeWidth="1.8" />
    
    {/* Coffered Panels on Left Shutter */}
    <rect x="26" y="38" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="36" cy="46" r="2" fill={color} />
    <rect x="26" y="58" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="36" cy="66" r="2" fill={color} />
    <rect x="26" y="78" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="36" cy="86" r="2" fill={color} />
    
    {/* Coffered Panels on Right Shutter */}
    <rect x="54" y="38" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="64" cy="46" r="2" fill={color} />
    <rect x="54" y="58" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="64" cy="66" r="2" fill={color} />
    <rect x="54" y="78" width="20" height="16" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="64" cy="86" r="2" fill={color} />
    
    {/* Heavy Ring Pulls */}
    <circle cx="45" cy="66" r="2.5" stroke={color} strokeWidth="1.2" />
    <circle cx="55" cy="66" r="2.5" stroke={color} strokeWidth="1.2" />
    
    {/* Carved Bottom Threshold */}
    <rect x="12" y="105" width="76" height="5" fill={color} rx="1.5" />
  </svg>
);

export const PillarMotif = ({ color = "#7d5f42", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Scrolled Corinthian Capital */}
    <rect x="28" y="12" width="44" height="6" fill={color} rx="1" />
    <path d="M26 18 C26 25 36 26 40 26 C44 26 46 22 50 22 C54 22 56 26 60 26 C64 26 74 25 74 18" stroke={color} strokeWidth="1.8" fill="none" />
    <circle cx="32" cy="22" r="3.5" stroke={color} strokeWidth="1.2" />
    <circle cx="68" cy="22" r="3.5" stroke={color} strokeWidth="1.2" />
    
    {/* Capital Collar */}
    <rect x="33" y="27" width="34" height="4" fill={color} rx="1" />
    
    {/* Fluted Column Shaft */}
    <rect x="36" y="31" width="28" height="60" stroke={color} strokeWidth="1.4" fill="#faf6f0" />
    <line x1="42" y1="31" x2="42" y2="91" stroke={color} strokeWidth="1" strokeDasharray="2 2" />
    <line x1="47" y1="31" x2="47" y2="91" stroke={color} strokeWidth="1.2" />
    <line x1="53" y1="31" x2="53" y2="91" stroke={color} strokeWidth="1.2" />
    <line x1="58" y1="31" x2="58" y2="91" stroke={color} strokeWidth="1" strokeDasharray="2 2" />
    
    {/* Diamond Plinth Relief */}
    <rect x="34" y="70" width="32" height="21" stroke={color} strokeWidth="1.2" fill="none" />
    <path d="M50 72 L62 80 L50 88 L38 80 Z" stroke={color} strokeWidth="1" fill="#f2e8dc" />
    
    {/* Stepped Base Pedestal */}
    <rect x="32" y="91" width="36" height="5" fill={color} rx="1" />
    <rect x="28" y="96" width="44" height="6" stroke={color} strokeWidth="1.4" fill="#f8f4ee" />
    <rect x="24" y="102" width="52" height="6" fill={color} rx="1.5" />
  </svg>
);

export const JhulaMotif = ({ color = "#a66844", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Ceiling Beam */}
    <rect x="15" y="12" width="70" height="6" fill={color} rx="1.5" />
    
    {/* Brass Chain Links */}
    <g stroke={color} strokeWidth="1.3">
      <line x1="28" y1="18" x2="28" y2="68" strokeDasharray="3 3" />
      <line x1="72" y1="18" x2="72" y2="68" strokeDasharray="3 3" />
      <circle cx="28" cy="42" r="3" fill="#faede8" />
      <circle cx="72" cy="42" r="3" fill="#faede8" />
      <circle cx="28" cy="62" r="3" fill="#faede8" />
      <circle cx="72" cy="62" r="3" fill="#faede8" />
    </g>
    
    {/* Carved Swing Plank & Backrest */}
    <path d="M22 68 C22 55 35 52 50 52 C65 52 78 55 78 68 Z" stroke={color} strokeWidth="1.6" fill="#fcf6f0" />
    <path d="M30 68 C35 60 65 60 70 68" stroke={color} strokeWidth="1.2" fill="none" />
    <rect x="18" y="68" width="64" height="12" rx="2" fill={color} />
    
    {/* Brocade Cushion Pattern */}
    <rect x="22" y="70" width="56" height="8" rx="1" fill="#f7ede6" />
    <line x1="36" y1="70" x2="36" y2="78" stroke={color} strokeWidth="0.8" />
    <line x1="50" y1="70" x2="50" y2="78" stroke={color} strokeWidth="0.8" />
    <line x1="64" y1="70" x2="64" y2="78" stroke={color} strokeWidth="0.8" />
    
    {/* Bottom Brass Bell Charms */}
    <circle cx="28" cy="85" r="2.5" fill={color} />
    <circle cx="42" cy="85" r="2.5" fill={color} />
    <circle cx="50" cy="85" r="2.5" fill={color} />
    <circle cx="58" cy="85" r="2.5" fill={color} />
    <circle cx="72" cy="85" r="2.5" fill={color} />
  </svg>
);

export const MirrorMotif = ({ color = "#9c6843", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Jharokha Window Crest */}
    <path d="M30 18 C38 10 62 10 70 18 L74 24 L26 24 Z" stroke={color} strokeWidth="1.5" fill="#f5ece4" />
    <circle cx="50" cy="14" r="2" fill={color} />
    
    {/* Outer Jharokha Frame */}
    <rect x="20" y="24" width="60" height="74" rx="2" stroke={color} strokeWidth="1.8" fill="#faf6f0" />
    
    {/* Multi-Foil Scalloped Arch */}
    <path d="M30 52 C30 38 40 32 50 32 C60 32 70 38 70 52 L70 82 L30 82 Z" stroke={color} strokeWidth="1.6" fill="#ffffff" />
    
    {/* Reflective Mirror Lines */}
    <line x1="42" y1="44" x2="36" y2="68" stroke={color} strokeWidth="1" opacity="0.4" />
    <line x1="52" y1="42" x2="44" y2="72" stroke={color} strokeWidth="1.2" opacity="0.4" />
    <line x1="62" y1="44" x2="54" y2="70" stroke={color} strokeWidth="1" opacity="0.4" />
    
    {/* Jharokha Balcony Sill & Corbel Brackets */}
    <rect x="18" y="88" width="64" height="4" fill={color} rx="1" />
    <path d="M26 92 L30 104 L22 104 Z" fill={color} />
    <path d="M50 92 L54 104 L46 104 Z" fill={color} />
    <path d="M74 92 L78 104 L70 104 Z" fill={color} />
  </svg>
);

export const AlmirahMotif = ({ color = "#7a593d", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Crown Cornice */}
    <rect x="18" y="14" width="64" height="6" fill={color} rx="1" />
    <path d="M22 14 L28 8 L72 8 L78 14 Z" stroke={color} strokeWidth="1.4" fill="#f7efe8" />
    
    {/* Cabinet Body */}
    <rect x="22" y="20" width="56" height="80" stroke={color} strokeWidth="1.8" fill="#faf6f2" />
    <line x1="50" y1="20" x2="50" y2="100" stroke={color} strokeWidth="1.6" />
    
    {/* Beveled Glazed Panes */}
    <rect x="26" y="24" width="20" height="26" stroke={color} strokeWidth="1" rx="1" fill="#ffffff" />
    <rect x="54" y="24" width="20" height="26" stroke={color} strokeWidth="1" rx="1" fill="#ffffff" />
    <rect x="26" y="54" width="20" height="24" stroke={color} strokeWidth="1" rx="1" fill="#ffffff" />
    <rect x="54" y="54" width="20" height="24" stroke={color} strokeWidth="1" rx="1" fill="#ffffff" />
    
    {/* Lower Drawers */}
    <rect x="26" y="82" width="20" height="14" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="36" cy="89" r="1.5" fill={color} />
    <rect x="54" y="82" width="20" height="14" stroke={color} strokeWidth="1" rx="1" />
    <circle cx="64" cy="89" r="1.5" fill={color} />
    
    {/* Bun Feet */}
    <circle cx="26" cy="103" r="3" fill={color} />
    <circle cx="74" cy="103" r="3" fill={color} />
  </svg>
);

export const DecorMotif = ({ color = "#bf7554", size = 80 }) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115" fill="none" xmlns="http://www.w3.org/2000/svg" className="heritage-hero-motif">
    {/* Temple Mandapam Shikhara Spire */}
    <path d="M50 6 L50 16" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="50" cy="12" r="2.5" fill={color} />
    <path d="M38 32 C42 20 50 16 50 16 C50 16 58 20 62 32 Z" stroke={color} strokeWidth="1.5" fill="#fcedea" />
    <rect x="32" y="32" width="36" height="4" fill={color} rx="1" />
    
    {/* Sanctum Alcove & Sacred Bell */}
    <rect x="26" y="36" width="48" height="52" stroke={color} strokeWidth="1.8" rx="2" fill="#faf6f0" />
    <path d="M34 56 C34 44 42 40 50 40 C58 40 66 44 66 56 L66 82 L34 82 Z" stroke={color} strokeWidth="1.4" fill="#ffffff" />
    
    {/* Hanging Temple Bell */}
    <line x1="50" y1="40" x2="50" y2="52" stroke={color} strokeWidth="1" />
    <path d="M46 56 C46 52 54 52 54 56 L56 62 L44 62 Z" fill={color} />
    <circle cx="50" cy="64" r="1.5" fill={color} />
    
    {/* Uruli Basin Base */}
    <path d="M22 92 C22 102 34 106 50 106 C66 106 78 102 78 92 Z" stroke={color} strokeWidth="1.6" fill="#f6ece4" />
    <ellipse cx="50" cy="92" rx="28" ry="4" stroke={color} strokeWidth="1.4" fill="#ffffff" />
    <circle cx="50" cy="92" r="2" fill={color} />
  </svg>
);

// Comprehensive Collection Data for Every Category / Filter
export const categoryHeroData = {
  all: {
    val: "all",
    label: "All Heritage Pieces",
    tagline: "Bespoke Design Made With Love",
    heading: "The Manduva Logillu Heritage Collection",
    motif: ChhatriMotif,
    motifColor: "#c97d65",
    description: "Bring home soulful charm with our handmade heritage furniture collection. Restored from historic Rajput havelis and Telangana courtyard estates, each piece combines generational authenticity and timeless creativity. Perfect for accentuating living rooms, porticos, or sprawling farmhouses, these one-of-a-kind masterworks lend a warm, grounded touch to modern spaces. Discover Indian heritage furniture that transforms ordinary rooms into living architectural sanctuaries.",
    keywords: "Indian heritage furniture",
    heroImage: "/images/catalog/manduva-code-5.jpg"
  },
  doors: {
    val: "doors",
    label: "Haveli Doors & Windows",
    tagline: "Bespoke Design Made With Love",
    heading: "Grand Haveli Portals & Fortified Gates",
    motif: HaveliDoorMotif,
    motifColor: "#8f6c4a",
    description: "Bring home monumental majesty with our hand-carved haveli doors and entrance gates. Handcrafted from solid Burma teak and centuries-old seasoned timber, each piece features hand-forged brass floral bosses, heavy armor strapping, and carved floral jaali architraves. Perfect for statement villa entrances, resort lobbies, and courtyard gateways, these rare heirlooms celebrate royal Indian architecture. Discover traditional haveli doors that transform ordinary spaces into majestic grand entrances.",
    keywords: "traditional haveli doors",
    heroImage: "/images/doors/manduva-door-7.jpg"
  },
  totems: {
    val: "totems",
    label: "Tribal Totems & Pillars",
    tagline: "Bespoke Design Made With Love",
    heading: "Ancestral Totems & Courtyard Pillars",
    motif: PillarMotif,
    motifColor: "#7a5c3e",
    description: "Bring home sculptural reverence with our hand-carved ancestral totems and courtyard teakwood pillars. Chiseled by generational tribal artisans and haveli woodcarvers, each column features fluted shafts, lotus capitals, and rich weathered patinas. Perfect for framing verandahs, open courtyards, or curated gallery corners, these monumental sculptures ground your space in ancient lore. Discover hand-carved architectural pillars that transform ordinary rooms into temples of art.",
    keywords: "hand-carved architectural pillars",
    heroImage: "/images/doors/manduva-door-1.jpg"
  },
  swings: {
    val: "swings",
    label: "Courtyard Swings (Jhula)",
    tagline: "Bespoke Design Made With Love",
    heading: "Courtyard Jhula & Royal Oonjal",
    motif: JhulaMotif,
    motifColor: "#a66844",
    description: "Bring home meditative stillness with our handcrafted courtyard swings and royal oonjals. Suspended by solid cast brass peacock and elephant chains, each swing is carved from mature teak with comfortable upholstered broad seating. Perfect for tranquil verandahs, poolside pergolas, or spacious living halls, these heirloom swings invite relaxed conversation. Discover handcrafted Indian swings that transform everyday living into serene courtyard poetry.",
    keywords: "handcrafted Indian swings",
    heroImage: "/images/product-jhula.jpg"
  },
  almirah: {
    val: "almirah",
    label: "Showcase Almirahs",
    tagline: "Bespoke Design Made With Love",
    heading: "Showcase Almirahs & Glazed Armoires",
    motif: AlmirahMotif,
    motifColor: "#7d5a3c",
    description: "Bring home regal grandeur with our solid teakwood showcase almirahs and glazed armoires. Featuring hand-turned dentil cornices, fluted side pilasters, and beveled glass doors, each armoire offers magnificent display storage for rare ceramics and dinnerware. Perfect for formal dining spaces and curated bedrooms, these majestic cupboards preserve timeless craftsmanship. Discover vintage haveli almirahs that transform storage into a gallery of heritage.",
    keywords: "vintage haveli almirahs",
    heroImage: "/images/product-almirah.jpg"
  },
  mirrors: {
    val: "mirrors",
    label: "Vintage Mirrors",
    tagline: "Where Heritage Meets Contemporary",
    heading: "Antique Mirrors & Bespoke Wall Frames",
    motif: ChhatriMotif,
    motifColor: "#d98d77",
    description: "Discover elegance in reflection with antique mirror frames and bespoke wall frames. These wood-framed masterpieces blend vintage charm and craftsmanship, ideal for entryways, bedrooms, or living areas. From intricate carvings to distressed finishes, each frame & mirror serves as both a functional piece and a stylish decor accent steeped in heritage.",
    keywords: "antique mirror frames",
    heroImage: "/images/product-mirror.jpg"
  },
  sofas: {
    val: "sofas",
    label: "Sofa Sets",
    tagline: "Bespoke Design Made With Love",
    heading: "Heritage Sofas & Courtyard Daybeds",
    motif: JhulaMotif,
    motifColor: "#8f6c4a",
    description: "Bring home generous hospitality with our handcrafted wooden sofas, diwans, and courtyard settees. Built with traditional mortise-and-tenon joinery, breathable woven cane panels, and plush custom upholstery, each seating piece celebrates relaxed royal comfort. Perfect for welcoming living lounges and sunlit verandahs, these timeless seats invite leisurely afternoons. Discover solid teakwood heritage sofas that transform home seating into an embrace of warmth.",
    keywords: "solid teakwood heritage sofas",
    heroImage: "/images/product-sofa.jpg"
  },
  tables: {
    val: "tables",
    label: "Dining Tables",
    tagline: "Bespoke Design Made With Love",
    heading: "Farmhouse Dining & Gathering Tables",
    motif: PillarMotif,
    motifColor: "#6c4e33",
    description: "Bring home the joy of shared feasts with our solid teakwood dining tables and low haveli coffee tables. Celebrating live-edge timber grains, heavy pedestal legs, and hand-forged brass braces, each table is engineered to anchor generations of festive family celebrations. Perfect for spacious farmhouse dining halls and cozy lounge settings, these tables age with graceful beauty. Discover handcrafted teak dining tables that transform dining into a cherished family ritual.",
    keywords: "handcrafted teak dining tables",
    heroImage: "/images/product-table.jpg"
  },
  chairs: {
    val: "chairs",
    label: "Chairs & Rockers",
    tagline: "Bespoke Design Made With Love",
    heading: "Planter's Chairs & Chettinad Rockers",
    motif: ChhatriMotif,
    motifColor: "#916744",
    description: "Bring home relaxed elegance with our authentic planter's easy chairs, woven cane armchairs, and carved dining chairs. Engineered with ergonomic back inclines, hand-turned baluster legs, and natural woven rattan, each seat offers effortless tropical comfort. Perfect for reading corners, open porticos, or study rooms, these chairs embody timeless colonial and South Indian craftsmanship. Discover artisan wooden chairs that transform simple moments into restful indulgence.",
    keywords: "artisan wooden chairs",
    heroImage: "/images/product-chair.jpg"
  },
  cabinets: {
    val: "cabinets",
    label: "Cabinets & Damchiya",
    tagline: "Bespoke Design Made With Love",
    heading: "Damchiya Bridal Chests & Sideboards",
    motif: HaveliDoorMotif,
    motifColor: "#845e3f",
    description: "Bring home historical fascination with our authentic Kathiawadi Damchiya dowry chests and carved sideboard credenzas. Encrusted with geometric chip carvings, tiny mirror inlays, and guardian horsehead brackets, each chest carries generations of bridal folklore. Perfect for dining storage, entryway statement consoles, or living room focal points, these characterful credenzas command attention. Discover antique Damchiya chests that transform functional storage into living folklore.",
    keywords: "antique Damchiya chests",
    heroImage: "/images/product-damchiya.jpg"
  },
  shelves: {
    val: "shelves",
    label: "Bookshelves",
    tagline: "Bespoke Design Made With Love",
    heading: "Architectural Bookcases & Display Etagères",
    motif: AlmirahMotif,
    motifColor: "#75543a",
    description: "Bring home dignified order with our solid teak open bookshelves and multi-tier library etagères. Handcrafted with traditional pegged joinery, scalloped side aprons, and generous shelf depths, each bookcase gracefully holds treasured literature and artisanal ceramics. Perfect for home libraries, executive studies, or living room alcoves, these sturdy shelves lend architectural permanence. Discover solid wood bookshelves that transform personal collections into curated art.",
    keywords: "solid wood bookshelves",
    heroImage: "/images/product-shelf.jpg"
  },
  decor: {
    val: "decor",
    label: "Decor & Temple Shrines",
    tagline: "Bespoke Design Made With Love",
    heading: "Temple Shrines & Sacred Haveli Decor",
    motif: DecorMotif,
    motifColor: "#c07757",
    description: "Bring home sacred tranquility with our hand-carved pooja mandapams, cast bronze urulis, tribal brass oil lamps, and devotional artworks. Sanctified by ancient artistic rituals and crafted by hereditary temple artisans, each sacred piece radiates serene harmony and peace. Perfect for dedicated prayer alcoves, entrance water features, and meditation spaces, these divine accents elevate every room. Discover Indian sacred decor that transforms daily life into an uplifting sanctuary.",
    keywords: "Indian sacred decor",
    heroImage: "/images/catalog/manduva-code-20.jpg"
  }
};

export default categoryHeroData;
