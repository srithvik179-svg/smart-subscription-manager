import { Dumbbell, Film, Laptop, Package, Smartphone } from 'lucide-react';
import { CATEGORY_META } from '../constants/categories.js';

const CATEGORY_ICONS = {
  OTT: Film,
  'Mobile Recharge': Smartphone,
  Gym: Dumbbell,
  Software: Laptop,
  Others: Package,
};

export function CategoryBadge({ category }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.Others;
  const Icon = CATEGORY_ICONS[category] || Package;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {category}
    </span>
  );
}
