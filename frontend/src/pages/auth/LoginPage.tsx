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
import { validateLogin } from './authValidation'

export default function LoginPage() {
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
    const clientErrors = validateLogin({ email, password })
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      setFormError(null)
      return
    }

    setErrors({})
    setFormError(null)
    setSubmitting(true)

    try {
      const res = await authApi.login({ email: email.trim(), password })
      login(res.token, res.user)
      toast.success('Đăng nhập thành công')
      navigate(homePath(res.role ?? res.user.role), { replace: true })
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setErrors(err.errors)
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
        <h1 className="text-xl font-semibold text-slate-900">Đăng nhập</h1>
        <p className="text-sm text-slate-600">Quản lý thu chi và ngân sách cá nhân của bạn.</p>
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

        <FormField label="Mật khẩu" htmlFor="password" error={errors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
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

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-brand hover:underline">
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-medium text-brand hover:underline">
          Đăng ký ngay
        </Link>
      </p>
    </section>
  )
}
