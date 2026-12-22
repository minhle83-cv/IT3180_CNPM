import axios, { type AxiosRequestConfig } from 'axios'
import { useAuthStore } from '../store/authStore'
import { getApiError } from '../utils/apiError'

const axiosClient = axios.create({ baseURL: '/api' })

axiosClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

axiosClient.interceptors.response.use(undefined, (error: unknown) => {
  const { status, code } = getApiError(error)
  const url = axios.isAxiosError(error) ? (error.config?.url ?? '') : ''
  // Đăng nhập sai cũng trả 401 nhưng không phải hết phiên. Xóa token thì PrivateRoute tự đưa về /login.
  if (!url.startsWith('/auth/') && (status === 401 || code === 'ACCOUNT_LOCKED')) {
    useAuthStore.getState().logout()
  }
  return Promise.reject(error)
})

/** Gọi API và trả thẳng phần "data". Chỉ dùng trong thư mục api/. */
export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await axiosClient.request<{ data: T }>(config)
  return response.data?.data
}

/** Tải file, vd. CSV. Không dùng link thường vì link không gửi được token. */
export async function requestFile(config: AxiosRequestConfig): Promise<Blob> {
  const response = await axiosClient.request<Blob>({ ...config, responseType: 'blob' })
  return response.data
}
