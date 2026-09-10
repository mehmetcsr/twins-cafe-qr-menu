// Cloudflare's runtime types expose Response.json() as unknown. API payloads are
// validated at their route boundaries, so keep the familiar web-platform shape.
interface Body {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json(): Promise<any>;
}
