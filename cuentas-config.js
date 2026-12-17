/* Configuración pública de cuentas (Supabase). La clave "publishable" está hecha para ir en la web: solo deja hacer
   lo que permiten las reglas de seguridad por fila (RLS). NUNCA poner acá la clave service_role ni contraseñas. */
window.AD_CUENTAS_CONFIG = {url: 'https://thgsxajlmpuppetlirfc.supabase.co', clave: 'sb_publishable_rJR3AzRgdCeLnLTQqP9ejA_pwMK96Ha',
  /* CAPTCHA de Cloudflare Turnstile (gratis): poner acá la "site key" pública cuando FAVIO active la protección en Supabase.
     Vacía = sin CAPTCHA (como hasta ahora). La clave secreta va SOLO en Supabase, nunca acá. */
  turnstile: ''};
