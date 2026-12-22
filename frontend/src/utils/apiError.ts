import axios from 'axios'

export type ApiError = { status: number; code: string; message: string; errors: Record<string, string> }

/** Đổi mọi lỗi bắt được trong catch về một dạng. status = 0 là không kết nối được máy chủ. */
export function getApiError(error: unknown): ApiError {
  if (axios.isAxiosError<Partial<ApiError>>(error) && error.response) {
    const { status, data } = error.response
    return {
      status,
      code: data?.code ?? 'UNKNOWN',
      message: data?.message ?? 'Có lỗi xảy ra, vui lòng thử lại',
      errors: data?.errors ?? {},
    }
  }
  return { status: 0, code: 'NETWORK_ERROR', message: 'Không kết nối được máy chủ', errors: {} }
}
