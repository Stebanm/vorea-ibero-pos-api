/**
 * Cuántas cajas puede tener abiertas una sucursal al mismo tiempo (regla R1).
 *
 * Hoy la regla la cumplen dos cosas a la vez. El caso de uso de apertura revisa si
 * ya hay una caja abierta y responde 1500, y el índice único
 * uq_cash_sessions_open_branch de db/init.sql frena la
 * segunda apertura si dos peticiones llegan juntas.
 *
 * Subir este número no basta para permitir más cajas. Hay que cambiar también ese
 * índice y la forma en que el caso de uso cuenta las cajas abiertas, porque hoy
 * solo pregunta si existe una.
 */
export const MAX_OPEN_CASH_SESSIONS_PER_BRANCH = 1;