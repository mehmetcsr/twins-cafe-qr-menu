declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    FILES: R2Bucket | KVNamespace;
    ADMIN_ALLOWED_EMAILS?: string;
    ADMIN_PASSWORD_HASH?: string;
    ADMIN_SESSION_SECRET?: string;
    ADMIN_STANDALONE?: string;
  }
}
