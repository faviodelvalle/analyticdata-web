# Billing internacional: arquitectura, no contratación
No cobrar dinero de apuestas. Cobrar únicamente una membresía de software informativo con descripción íntegra del producto al proveedor y autorización cuando corresponda. No simular domicilio, entidad ni giro comercial.

## Opciones de proveedor
| Proveedor | Evidencia | Decisión |
|---|---|---|
| Mercado Pago | documentación argentina de Suscripciones API, tarjetas y checkout | candidato Argentina; confirmar rubro y cuenta por país, sin asumir cobro transfronterizo |
| Stripe | disponibilidad depende del país del comercio; EE.UU. y Brasil figuran en listado | candidato si entidad legal real está en país admitido; Argentina y China continental no figuran en la lista de comercios para Payments consultada; Hong Kong aparece separadamente |
| PayPal | política de actividades con aprobación previa incluye facilitación de juegos | solicitar revisión de AD, recurrencia y retiros por país; no activar sin consentimiento |
| Paddle/MoR | disponibilidad de países y AUP de betting-related products | no considerarlo aprobado; alto riesgo de rechazo si producto es relacionado a apuestas |
| Alipay/WeChat Pay | wallets habituales; Alipay vía Stripe exige aprobación para recurrencia; WeChat Pay vía Stripe figura como pago de un solo uso, no asumirse recurrente | evaluación legal y del adquirente, no pagos activos |
| Proveedores locales alternativos | VERIFICAR por país y entidad | cotizar e investigar sin alta ni depósitos |
## Modelo de entitlement separado de proveedor
regions(id, legal_status, features_allowed, billing_enabled, evidence_id, reviewed_at)
billing_profiles(user_id, country, currency, provider_customer_id, tax_region)
price_books(product_id, region_id, currency, amount_minor, period, tax_mode, effective_date, active)
subscriptions(provider, external_id, user_id, plan_id, status, period_end, cancellation_at, version)
payment_events(provider, event_id, verified_at, status, processed_at, event_hash)
entitlements(user_id, scope, source, valid_until, status)
audit_log(actor, operation, at, reason)
No almacenar tarjeta, CVV ni credenciales. Usar checkout alojado, firma de webhooks, idempotencia por proveedor/evento, consultar fuente autorizada, manejo de duplicados y eventos fuera de orden, conciliación, devolución/cancelación, precio+moneda+impuestos visibles y renovación consentida. No activar acceso solo por redirección del frontend.
## Localización
Idioma independiente de moneda, residencia, zona horaria y territorio contractual. es-AR, es, pt-BR, en-US, zh-Hans, otras. Intl.NumberFormat/DateTimeFormat o equivalente existente. Guardar UTC y mostrar hora local, selector de zona. Nombres originales y alias traducidos revisados; no traducir IDs ni nombres de clubes arbitrariamente. Formatos CNY, USD, ARS, BRL etc con código visible. No convertir precios dinámicos sin política aprobada. Traducción de términos, privacidad y soporte profesional.
## Policy de despliegue
Por defecto billing_enabled=false donde no haya revisión registrada. Permitir fuentes y funcionalidades solo según alcance autorizado; controles backend (no meramente ocultar botones). Para China, modo investigación interno, no lanzamiento. Solicitar resolución documental de legal, contractual, fiscal y pagos. Jamás eludir límites geográficos.
