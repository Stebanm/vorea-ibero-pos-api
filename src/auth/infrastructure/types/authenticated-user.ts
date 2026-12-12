import { Request } from "express";

import { RolCodeEnum } from "@/shared";

export interface AuthenticatedUser {
    userId: string;
    tenantId: string;
    branchId: string | null;
    /** Rol del usuario al iniciar o renovar la sesión. Los casos de uso que limitan por rol lo reciben del controlador. */
    rolCode: RolCodeEnum;
    sessionId: string;
}



export interface RequestWithUser extends Request {
    user?: AuthenticatedUser;
}



export interface AccessTokenPayload {
    sub?: unknown;
    tenantId: unknown;
    branchId?: unknown;
    rolCode?: unknown;
    jti: unknown;
}