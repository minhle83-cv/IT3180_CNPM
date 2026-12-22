import { type FormEvent, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { authApi } from '../../api/authApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import { useAuthStore } from '../../store/authStore'
import { getApiError } from '../../utils/apiError'
import { homePath } from '../../utils/homePath'
import { validateRegister } from './authValidation'

export default function RegisterPage() {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function clearFieldError(field: string) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (formError) setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateRegister({ fullName, email, password, confirmPassword })
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      setFormError(null)
      return
    }

    setErrors({})
    setFormError(null)
    setSubmitting(true)

    try {
      const res = await authApi.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })
      login(res.token, res.user)
      toast.success('Đăng ký tài khoản thành công')
      navigate(homePath(res.role ?? res.user.role), { replace: true })
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setErrors(err.errors)
      } else if (err.status === 409 && err.code === 'EMAIL_EXISTS') {
        setErrors({ email: err.message })
        toast.error(err.message)
      } else {
        setFormError(err.message)
        toast.error(err.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Đăng ký tài khoản</h1>
        <p className="text-sm text-slate-600">Tạo tài khoản miễn phí để bắt đầu theo dõi thu chi.</p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          label="Họ và tên"
          htmlFor="fullName"
          error={errors.fullName}
          hint="Từ 2 đến 100 ký tự"
        >
          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Nguyễn Văn A"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value)
              clearFieldError('fullName')
            }}
            aria-invalid={Boolean(errors.fullName)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="ban@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearFieldError('email')
            }}
            aria-invalid={Boolean(errors.email)}
            className={inputClass}
          />
        </FormField>

        <FormField
          label="Mật khẩu"
          htmlFor="password"
          error={errors.password}
          hint="8–64 ký tự, gồm ít nhất một chữ và một số"
        >
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Tạo mật khẩu"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                clearFieldError('password')
              }}
              aria-invalid={Boolean(errors.password)}
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <FormField label="Xác nhận mật khẩu" htmlFor="confirmPassword" error={errors.confirmPassword}>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                clearFieldError('confirmPassword')
              }}
              aria-invalid={Boolean(errors.confirmPassword)}
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-700"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-medium text-brand hover:underline">
          Đăng nhập
        </Link>
      </p>
    </section>
  )
}
