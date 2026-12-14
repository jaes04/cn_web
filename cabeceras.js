// El archivo _headers de Cloudflare Pages. Se genera al compilar porque la dirección de la API,
// la única externa a la que la web puede conectarse, cambia con cada despliegue.
export function cabeceras(urlApi = null) {
  const origen = urlApi && /^https?:/.test(urlApi) ? ` ${new URL(urlApi).origin}` : "";
  const politica = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    // data: son los iconos pequeños, que van dentro del propio código.
    `img-src 'self' data:${origen}`,
    `connect-src 'self'${origen}`,
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return `/*
  Content-Security-Policy: ${politica}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
`;
}
