import { type FormEvent, useState } from 'react'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { authApi } from '../../api/authApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import { getApiError } from '../../utils/apiError'
import { validateResetPassword } from './authValidation'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [tokenInvalid, setTokenInvalid] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function clearFieldError(field: string) {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (formError) setFormError(null)
    if (tokenInvalid) setTokenInvalid(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateResetPassword({ newPassword, confirmPassword })
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      setFormError(null)
      return
    }

    setErrors({})
    setFormError(null)
    setTokenInvalid(false)
    setSubmitting(true)

    try {
      const res = await authApi.resetPassword({ token, newPassword })
      setSuccessMessage(res.message)
      toast.success(res.message)
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setErrors(err.errors)
      } else if (err.status === 409 && err.code === 'RESET_TOKEN_INVALID') {
        setTokenInvalid(true)
        setFormError(err.message)
        toast.error(err.message)
      } else {
        setFormError(err.message)
        toast.error(err.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return (
      <section className="space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">Liên kết không hợp lệ</h1>
          <p className="text-sm text-slate-600">
            Liên kết đặt lại mật khẩu bị thiếu mã xác nhận hoặc không đúng định dạng.
          </p>
        </div>

        <div
          role="alert"
          className="rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
        >
          Vui lòng yêu cầu gửi lại liên kết đặt lại mật khẩu mới.
        </div>

        <div className="flex flex-col gap-2">
          <Link
            to="/forgot-password"
            className="inline-flex w-full items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Yêu cầu liên kết mới
          </Link>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </section>
    )
  }

  if (successMessage) {
    return (
      <section className="space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="h-10 w-10 text-income" aria-hidden />
          <h1 className="text-xl font-semibold text-slate-900">Đặt lại mật khẩu thành công</h1>
          <p className="text-sm text-slate-600">{successMessage}</p>
        </div>

        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
        >
          Đăng nhập ngay
        </Link>
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Đặt lại mật khẩu</h1>
        <p className="text-sm text-slate-600">Tạo mật khẩu mới cho tài khoản FinTrack của bạn.</p>
      </div>

      {formError && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
        >
          <p>{formError}</p>
          {tokenInvalid && (
            <Link to="/forgot-password" className="inline-block font-medium text-brand hover:underline">
              Yêu cầu liên kết đặt lại mật khẩu mới
            </Link>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          label="Mật khẩu mới"
          htmlFor="newPassword"
          error={errors.newPassword}
          hint="8–64 ký tự, gồm ít nhất một chữ và một số"
        >
          <div className="relative">
            <input
              id="newPassword"
              name="newPassword"
              type={showNewPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Nhập mật khẩu mới"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value)
                clearFieldError('newPassword')
              }}
              aria-invalid={Boolean(errors.newPassword)}
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-700"
            >
              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <FormField label="Xác nhận mật khẩu mới" htmlFor="confirmPassword" error={errors.confirmPassword}>
          <div className="relative">
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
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
          {submitting ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}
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
