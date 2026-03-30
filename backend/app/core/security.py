from passlib.context import CryptContext
import bcrypt
import hashlib

# Keep passlib on pbkdf2 only. Legacy bcrypt hashes are verified via bcrypt directly.
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

def hash_password(password: str) -> str:
    # passlib expects a text string; trim and limit to 72 chars (bcrypt limit)
    pw = password.strip()
    if len(pw) > 72:
        pw = pw[:72]
    return pwd_context.hash(pw)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    raw_pw = plain_password or ""
    normalized_pw = raw_pw.strip()

    # Try likely legacy variants for compatibility.
    candidates = [raw_pw, normalized_pw]
    # De-duplicate while preserving order.
    candidates = list(dict.fromkeys(candidates))

    # Legacy hashes from older versions may use bcrypt ($2a/$2b/$2y).
    # Verify those with bcrypt directly to avoid passlib backend issues.
    if hashed_password and hashed_password.startswith(("$2a$", "$2b$", "$2y$")):
        for candidate in candidates:
            # bcrypt effectively considers the first 72 bytes.
            check_values = [candidate]
            if len(candidate) > 72:
                check_values.append(candidate[:72])

            # Legacy app version hashed SHA-256(password) with bcrypt.
            # Keep this for backward compatibility with existing DB rows.
            sha256_hex = hashlib.sha256(candidate.encode("utf-8")).hexdigest()
            check_values.append(sha256_hex)

            for check_pw in list(dict.fromkeys(check_values)):
                try:
                    if bcrypt.checkpw(check_pw.encode("utf-8"), hashed_password.encode("utf-8")):
                        return True
                except Exception:
                    continue
        return False

    for candidate in candidates:
        # Keep previous behavior for non-bcrypt hashes.
        check_pw = candidate[:72] if len(candidate) > 72 else candidate
        try:
            if pwd_context.verify(check_pw, hashed_password):
                return True
        except Exception:
            continue
    return False
