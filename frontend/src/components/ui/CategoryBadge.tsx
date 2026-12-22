import CategoryIcon from './CategoryIcon'

const tones: Record<string, string> = {
  utensils: 'bg-teal-50 text-teal-700',
  'shopping-bag': 'bg-rose-50 text-rose-700',
  'graduation-cap': 'bg-violet-50 text-violet-700',
  bus: 'bg-amber-50 text-amber-700',
  'gamepad-2': 'bg-blue-50 text-blue-700',
  house: 'bg-pink-50 text-pink-700',
  receipt: 'bg-slate-100 text-slate-700',
  'heart-pulse': 'bg-red-50 text-red-700',
  wallet: 'bg-emerald-50 text-emerald-700',
  gift: 'bg-sky-50 text-sky-700',
  briefcase: 'bg-indigo-50 text-indigo-700',
  coffee: 'bg-orange-50 text-orange-700',
  plane: 'bg-cyan-50 text-cyan-700',
  'paw-print': 'bg-lime-50 text-lime-700',
}

/** Biểu tượng danh mục trên nền màu riêng, để nhận ra danh mục khi lướt nhanh. */
export default function CategoryBadge({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-lg ${size < 18 ? 'size-8' : 'size-10'} ${
        tones[name] ?? 'bg-slate-100 text-slate-700'
      }`}
    >
      <CategoryIcon name={name} size={size} />
    </span>
  )
}
