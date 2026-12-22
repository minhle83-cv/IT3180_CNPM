package com.fintrack.common.security;

import java.util.Optional;

/** Module user cài đặt, nhờ vậy common không phụ thuộc user. */
public interface AuthUserLoader {
    Optional<AuthUser> loadById(long userId);
}
