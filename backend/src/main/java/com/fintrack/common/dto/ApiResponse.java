package com.fintrack.common.dto;

/** Vỏ của mọi phản hồi thành công: { "data": ... }. */
public record ApiResponse<T>(T data) {
    public static <T> ApiResponse<T> of(T data) {
        return new ApiResponse<>(data);
    }
}
