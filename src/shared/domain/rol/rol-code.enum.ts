/**
 * Roles fijos del sistema (tables/users.sql). Viven en la carpeta compartida porque
 * los usan varios contextos (usuarios, roles, auth) sin depender entre sí.
 */
export enum RolCodeEnum {
    Owner = "OWNER",
    Admin = "ADMIN",
    Supervisor = "SUPERVISOR",
    Cashier = "CASHIER",
    Waiter = "WAITER",
    Kitchen = "KITCHEN",
}
