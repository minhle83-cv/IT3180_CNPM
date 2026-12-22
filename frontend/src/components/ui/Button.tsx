import type { ComponentProps } from 'react'

const styles = {
  primary: 'bg-brand text-white shadow-sm hover:bg-brand-dark',
  secondary: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
  danger: 'bg-expense text-white hover:opacity-90',
}

type Props = ComponentProps<'button'> & { variant?: keyof typeof styles; loading?: boolean }

export default function Button({
  variant = 'primary',
  loading = false,
  type = 'button',
  disabled,
  className = '',
  ...props
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`inline-flex items-center justify-center min-h-10 gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  )
}
