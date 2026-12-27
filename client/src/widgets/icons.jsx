import {
  Gem, Ruler, Truck, ShieldCheck, Hammer, Award, Layers, Sparkles, Factory, Clock, Phone, Mail, MapPin, Star, House,
  Building2, Paintbrush, Wrench, Mountain, Diamond, Users, HeartHandshake, Handshake, Globe, Leaf, Box, CircleCheck,
  Palette, Scissors, Drill, Construction, Crown, Gauge, Lightbulb, ThumbsUp, Package, Headphones, Calendar, Target,
} from 'lucide-react';

/** Curated icon set available to the client in widgets (key → component). */
export const ICONS = {
  gem: Gem, diamond: Diamond, crown: Crown, ruler: Ruler, truck: Truck, shield: ShieldCheck, hammer: Hammer, award: Award,
  layers: Layers, sparkles: Sparkles, factory: Factory, clock: Clock, phone: Phone, mail: Mail, pin: MapPin, star: Star,
  home: House, building: Building2, brush: Paintbrush, wrench: Wrench, mountain: Mountain, users: Users,
  care: HeartHandshake, handshake: Handshake, globe: Globe, leaf: Leaf, box: Box, check: CircleCheck, palette: Palette,
  scissors: Scissors, drill: Drill, construction: Construction, gauge: Gauge, idea: Lightbulb, like: ThumbsUp,
  package: Package, support: Headphones, calendar: Calendar, target: Target,
};

export function Icon({ name, ...props }) {
  const C = ICONS[name] || Gem;
  return <C {...props} />;
}

/* Minimal brand icons (lucide no longer ships brand logos). */
const S = ({ children, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="1em" height="1em" {...p}>
    {children}
  </svg>
);

export const SOCIAL = {
  facebook: (p) => (
    <S {...p}>
      <path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" />
    </S>
  ),
  instagram: (p) => (
    <S {...p}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </S>
  ),
  x: (p) => (
    <S {...p}>
      <path d="M4 4l16 16M20 4 4 20" />
    </S>
  ),
  youtube: (p) => (
    <S {...p}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" />
    </S>
  ),
  linkedin: (p) => (
    <S {...p}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M7.5 10.5V17M7.5 7.2v.1M11.5 17v-6.5M11.5 13.5c0-2 1.2-3 2.7-3s2.3 1 2.3 3V17" />
    </S>
  ),
  tiktok: (p) => (
    <S {...p}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.2 4 5 4.3" />
    </S>
  ),
  whatsapp: (p) => (
    <S {...p}>
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8a4.5 4.5 0 0 1-2.3-2.3l.8-1-1-2z" />
    </S>
  ),
};
