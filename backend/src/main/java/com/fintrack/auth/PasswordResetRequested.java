package com.fintrack.auth;

/** token là bản thô, chỉ đi vào email, không lưu ở đâu khác. */
record PasswordResetRequested(String email, String fullName, String token) {}
