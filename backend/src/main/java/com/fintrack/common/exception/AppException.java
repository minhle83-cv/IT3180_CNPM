package com.fintrack.common.exception;

import org.springframework.http.HttpStatus;

/** Lỗi nghiệp vụ. Mã lỗi phải có trong docs/api.md. */
public class AppException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public AppException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    /** Bản ghi không tồn tại hoặc thuộc người khác: luôn trả 404 như nhau (BR08). */
    public static AppException notFound() {
        return new AppException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy dữ liệu");
    }

    public static AppException conflict(String code, String message) {
        return new AppException(HttpStatus.CONFLICT, code, message);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
