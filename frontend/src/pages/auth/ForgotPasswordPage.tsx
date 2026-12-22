import { type FormEvent, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { authApi } from '../../api/authApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import { getApiError } from '../../utils/apiError'
import { validateForgotPassword } from './authValidation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateForgotPassword({ email })
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      setFormError(null)
      return
    }

    setErrors({})
    setFormError(null)
    setSubmitting(true)

    try {
      const res = await authApi.forgotPassword({ email: email.trim() })
      setSuccessMessage(res.message)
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

  if (successMessage) {
    return (
      <section className="space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-10 w-10 text-income" aria-hidden />
          <h1 className="text-xl font-semibold text-slate-900">Đã gửi yêu cầu</h1>
          <p className="text-sm text-slate-600">{successMessage}</p>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              setSuccessMessage(null)
              setFormError(null)
              setErrors({})
            }}
          >
            Gửi lại yêu cầu
          </Button>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Quên mật khẩu</h1>
        <p className="text-sm text-slate-600">
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu (có hiệu lực trong 30 phút).
        </p>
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
              if (errors.email) setErrors({})
              if (formError) setFormError(null)
            }}
            aria-invalid={Boolean(errors.email)}
            className={inputClass}
          />
        </FormField>

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? 'Đang gửi...' : 'Gửi liên kết đặt lại mật khẩu'}
        </Button>
      </form>

      <p className="text-center text-sm text-slate-600">
        <Link to="/login" className="font-medium text-brand hover:underline">
          Quay lại đăng nhập
        </Link>
      </p>
    </section>
  )
}
