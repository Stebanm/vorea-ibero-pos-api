import { UserPrimitives } from "../../domain";


export interface UserReassignApplicationParams {
    tenantId: string;
    userId: string;
    rolId: string;
    branchId: string | null;
}


export interface UserChangePasswordApplicationParams {
    tenantId: string;
    requesterId: string;
    userId: string;
    currentPassword?: string;
    newPassword: string;
}



export interface UserDeleteApplicationParams {
    tenantId: string;
    requesterId: string;
    userId: string;
}


export interface UserUpdateApplicationParams extends Partial<
    Omit<
        UserPrimitives,
        "userId" | "tenantId" | "branchId" | "rolId" | "rolCode" | "password" | "isActive" | "createdAt" | "updatedAt"
    >
> {
    userId: string;
    tenantId: string;
};


export interface RolFinderResponse {
    rolId: string;
    code: string;
    name: string;
    createdAt: Date; 
    updatedAt: Date;
}