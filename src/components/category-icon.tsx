import {
  BookOpen,
  Car,
  CookingPot,
  Cpu,
  Dumbbell,
  Footprints,
  HeartPulse,
  Music,
  Package,
  Paperclip,
  PawPrint,
  Puzzle,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Sprout,
  type LucideProps,
} from 'lucide-react';

/** One icon per known category slug; anything else gets a parcel. Static components only. */
export function CategoryIcon({ slug, ...props }: { slug: string } & LucideProps) {
  switch (slug) {
    case 'automotive':
      return <Car {...props} />;
    case 'beauty':
      return <Sparkles {...props} />;
    case 'books':
      return <BookOpen {...props} />;
    case 'clothing':
      return <Shirt {...props} />;
    case 'electronics':
      return <Cpu {...props} />;
    case 'garden':
      return <Sprout {...props} />;
    case 'grocery':
      return <ShoppingBasket {...props} />;
    case 'health':
      return <HeartPulse {...props} />;
    case 'home-kitchen':
      return <CookingPot {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'office-supplies':
      return <Paperclip {...props} />;
    case 'pet-supplies':
      return <PawPrint {...props} />;
    case 'shoes':
      return <Footprints {...props} />;
    case 'sports-and-outdoors':
      return <Dumbbell {...props} />;
    case 'toys-and-games':
      return <Puzzle {...props} />;
    default:
      return <Package {...props} />;
  }
}
