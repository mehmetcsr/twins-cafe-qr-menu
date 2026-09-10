// Cloudflare's runtime types expose Response.json() as unknown. API payloads are
// validated at their route boundaries, so keep the familiar web-platform shape.
interface Body {
  json(): Promise<any>;
}
