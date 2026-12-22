import { type FormEvent, useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { userApi } from '../../api/userApi'
import FormField, { inputClass } from '../../components/form/FormField'
import Button from '../../components/ui/Button'
import ErrorState from '../../components/ui/ErrorState'
import PageHeader from '../../components/ui/PageHeader'
import Spinner from '../../components/ui/Spinner'
import { useAuthStore } from '../../store/authStore'
import type { User } from '../../types/common'
import { getApiError } from '../../utils/apiError'
import { formatDateTime } from '../../utils/format'
import { validateChangePassword, validateProfile } from '../auth/authValidation'

export default function ProfilePage() {
  const setUser = useAuthStore((state) => state.setUser)
  const setToken = useAuthStore((state) => state.setToken)

  const [profile, setProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [fullName, setFullName] = useState('')
  const [alertThreshold, setAlertThreshold] = useState('80')
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})
  const [profileFormError, setProfileFormError] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [passwordFormError, setPasswordFormError] = useState<string | null>(null)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    let cancelled = false
    userApi
      .getMe()
      .then((data) => {
        if (cancelled) return
        setProfile(data)
        setFullName(data.fullName)
        setAlertThreshold(String(data.alertThreshold))
        setUser(data)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoadError(getApiError(error).message)
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [setUser, reloadKey])

  function handleRetry() {
    setLoading(true)
    setLoadError(null)
    setReloadKey((prev) => prev + 1)
  }

  function clearProfileError(field: string) {
    setProfileErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (profileFormError) setProfileFormError(null)
  }

  function clearPasswordError(field: string) {
    setPasswordErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    if (passwordFormError) setPasswordFormError(null)
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateProfile({ fullName, alertThreshold })
    if (Object.keys(clientErrors).length > 0) {
      setProfileErrors(clientErrors)
      setProfileFormError(null)
      return
    }

    setProfileErrors({})
    setProfileFormError(null)
    setSavingProfile(true)

    try {
      const updated = await userApi.updateMe({
        fullName: fullName.trim(),
        alertThreshold: Number(alertThreshold.trim()),
      })
      setProfile(updated)
      setFullName(updated.fullName)
      setAlertThreshold(String(updated.alertThreshold))
      setUser(updated)
      toast.success('Đã cập nhật thông tin cá nhân')
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setProfileErrors(err.errors)
      } else {
        setProfileFormError(err.message)
        toast.error(err.message)
      }
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clientErrors = validateChangePassword({
      currentPassword,
      newPassword,
      confirmPassword,
    })
    if (Object.keys(clientErrors).length > 0) {
      setPasswordErrors(clientErrors)
      setPasswordFormError(null)
      return
    }

    setPasswordErrors({})
    setPasswordFormError(null)
    setSavingPassword(true)

    try {
      const res = await userApi.changePassword({ currentPassword, newPassword })
      // Lưu ngay token mới để người dùng không bị đăng xuất khi backend tăng token_version.
      setToken(res.token)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Đổi mật khẩu thành công')
    } catch (error) {
      const err = getApiError(error)
      if (err.status === 400 && Object.keys(err.errors).length > 0) {
        setPasswordErrors(err.errors)
      } else if (err.status === 409 && err.code === 'WRONG_PASSWORD') {
        setPasswordErrors({ currentPassword: err.message })
        toast.error(err.message)
      } else {
        setPasswordFormError(err.message)
        toast.error(err.message)
      }
    } finally {
      setSavingPassword(false)
    }
  }

  if (loading) return <Spinner />

  if (loadError || !profile) {
    return (
      <section>
        <PageHeader title="Hồ sơ cá nhân" />
        <ErrorState message={loadError ?? 'Không thể tải thông tin hồ sơ'} onRetry={handleRetry} />
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <PageHeader title="Hồ sơ cá nhân" />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">Thông tin cá nhân</h2>
            <p className="text-sm text-slate-600">Cập nhật họ tên hiển thị và ngưỡng cảnh báo chi tiêu.</p>
          </div>

          <dl className="grid gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Email</dt>
              <dd className="break-all font-medium text-slate-900">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Vai trò</dt>
              <dd className="font-medium text-slate-900">
                {profile.role === 'ADMIN' ? 'Quản trị viên' : 'Người dùng'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Ngày tham gia</dt>
              <dd className="font-medium text-slate-900">{formatDateTime(profile.createdAt)}</dd>
            </div>
          </dl>

          {profileFormError && (
            <div
              role="alert"
              className="rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
            >
              {profileFormError}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
            <FormField
              label="Họ và tên"
              htmlFor="fullName"
              error={profileErrors.fullName}
              hint="Từ 2 đến 100 ký tự"
            >
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value)
                  clearProfileError('fullName')
                }}
                aria-invalid={Boolean(profileErrors.fullName)}
                className={inputClass}
              />
            </FormField>

            <FormField
              label="Ngưỡng cảnh báo ngân sách (%)"
              htmlFor="alertThreshold"
              error={profileErrors.alertThreshold}
              hint="1–99%, mặc định 80%. Áp dụng từ lần kiểm tra tiếp theo."
            >
              <input
                id="alertThreshold"
                name="alertThreshold"
                type="number"
                min={1}
                max={99}
                step={1}
                value={alertThreshold}
                onChange={(e) => {
                  setAlertThreshold(e.target.value)
                  clearProfileError('alertThreshold')
                }}
                aria-invalid={Boolean(profileErrors.alertThreshold)}
                className={inputClass}
              />
            </FormField>

            <Button type="submit" loading={savingProfile} className="w-full sm:w-auto">
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
          </form>
        </div>

        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">Đổi mật khẩu</h2>
            <p className="text-sm text-slate-600">
              Sau khi đổi mật khẩu, các thiết bị khác sẽ cần đăng nhập lại.
            </p>
          </div>

          {passwordFormError && (
            <div
              role="alert"
              className="rounded-lg border border-expense/30 bg-expense/5 px-3 py-2 text-sm text-expense"
            >
              {passwordFormError}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <FormField
              label="Mật khẩu hiện tại"
              htmlFor="currentPassword"
              error={passwordErrors.currentPassword}
            >
              <div className="relative">
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showCurrentPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu hiện tại"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value)
                    clearPasswordError('currentPassword')
                  }}
                  aria-invalid={Boolean(passwordErrors.currentPassword)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  aria-label={showCurrentPassword ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-700"
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <FormField
              label="Mật khẩu mới"
              htmlFor="newPassword"
              error={passwordErrors.newPassword}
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
                    clearPasswordError('newPassword')
                  }}
                  aria-invalid={Boolean(passwordErrors.newPassword)}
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

            <FormField
              label="Xác nhận mật khẩu mới"
              htmlFor="confirmPassword"
              error={passwordErrors.confirmPassword}
            >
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
                    clearPasswordError('confirmPassword')
                  }}
                  aria-invalid={Boolean(passwordErrors.confirmPassword)}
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

            <Button type="submit" loading={savingPassword} className="w-full sm:w-auto">
              {savingPassword ? 'Đang đổi mật khẩu...' : 'Đổi mật khẩu'}
            </Button>
          </form>
        </div>
      </div>
    </section>
  )
}
