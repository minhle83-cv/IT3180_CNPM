import {
  Briefcase,
  Bus,
  CircleEllipsis,
  Coffee,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  PawPrint,
  Plane,
  Receipt,
  ShoppingBag,
  Tag,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

// Khóa là giá trị cột categories.icon. Nhập từng icon để không kéo cả thư viện vào bản build.
const icons: Record<string, LucideIcon> = {
  utensils: Utensils,
  'shopping-bag': ShoppingBag,
  'graduation-cap': GraduationCap,
  bus: Bus,
  'gamepad-2': Gamepad2,
  house: House,
  receipt: Receipt,
  'heart-pulse': HeartPulse,
  wallet: Wallet,
  gift: Gift,
  briefcase: Briefcase,
  coffee: Coffee,
  plane: Plane,
  'paw-print': PawPrint,
  tag: Tag,
  ellipsis: CircleEllipsis,
}

/** Danh sách cho ô chọn biểu tượng. */
export const categoryIconNames = Object.keys(icons)

export default function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = icons[name] ?? Tag
  return <Icon size={size} aria-hidden />
}
