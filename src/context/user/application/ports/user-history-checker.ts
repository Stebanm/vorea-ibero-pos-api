/**
 * Dice si el usuario ya dejó rastro en la operación del negocio: cajas que abrió o cerró,
 * órdenes que creó o movió de estado, o pagos que registró. Ese historial no se puede
 * perder, así que mientras exista el usuario no se borra.
 */
export abstract class UserHistoryChecker {
  abstract hasHistory(userId: string, tenantId: string): Promise<boolean>;
}
