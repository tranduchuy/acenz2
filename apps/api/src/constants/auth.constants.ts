/** bcrypt hashes are always 60 characters; anything else stored in `password_hash` is unusable. */
export const BCRYPT_HASH_LENGTH = 60;

/**
 * A valid bcrypt hash of a random value nobody knows. Compared against when the email is unknown,
 * so that path costs the same time as a wrong password.
 */
export const DUMMY_HASH = "$2b$10$JodWC0RCUDvpfcQfC9ASQ.m5AEhjJBJQuBs9YEVnb49cEDQ9qRCO6";

/** bcrypt cost for new password hashes; `DUMMY_HASH` uses the same cost. */
export const BCRYPT_COST = 10;

/** Forgot password: at most this many requests per email in the rolling window. */
export const PASSWORD_RESET_REQUESTS_PER_EMAIL_LIMIT = 2;

/** The rolling window for that limit : 24 hours */
export const PASSWORD_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;

/** How long a reset link stays valid : 2 hours */
export const PASSWORD_RESET_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
