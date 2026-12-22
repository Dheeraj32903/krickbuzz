package com.krikbuzz.security;

import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.krikbuzz.exception.UnauthorizedException;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static Optional<UserPrincipal> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof UserPrincipal principal) {
            return Optional.of(principal);
        }
        return Optional.empty();
    }

    public static Long getCurrentUserId() {
        return getCurrentUser().map(UserPrincipal::getId).orElse(null);
    }

    public static String getCurrentUserEmail() {
        return getCurrentUser().map(UserPrincipal::getEmail).orElse(null);
    }

    public static String getCurrentUserRole() {
        return getCurrentUser().map(UserPrincipal::getRole).orElse(null);
    }

    public static boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(getCurrentUserRole());
    }

    public static Long requireCurrentUserId() {
        Long id = getCurrentUserId();
        if (id == null) {
            throw new UnauthorizedException("Authentication required");
        }
        return id;
    }
}
