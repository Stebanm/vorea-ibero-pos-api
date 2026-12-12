import { Pagination } from "@/interfaces";
import { RolCode, RolCodeEnum } from "@/shared";

import { UserBirthDate, UserEmail, UserHashedPassword, UserId, UserName, UserPersonName, UserPhone, UserSex } from "../value-object";
import { UserSexEnum } from "./user.enum";


export interface CreateUserDomainParams {
    tenantId: string;
    branchId: string | null;
    rolId: string;
    rolCode: RolCode;
    userName: UserName;
    email: UserEmail | null;
    password: UserHashedPassword;
    firstName: UserPersonName;
    secondName: UserPersonName | null;
    firstLastName: UserPersonName;
    secondLastName: UserPersonName | null;
    birthDate: UserBirthDate;
    sex: UserSex;
    phone: UserPhone | null;
}


export interface UserDomainConstructorParams extends CreateUserDomainParams {
    userId: UserId;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}


export interface UserCreatedEventParams extends Pick<
    CreateUserDomainParams,
    "tenantId" | "branchId" | "rolCode"
> {
    userId: UserId;
}


export interface UserPrimitives {
    userId: string;
    tenantId: string;
    branchId: string | null;
    rolId: string;
    rolCode: RolCodeEnum;
    userName: string;
    email: string | null;
    password: string;
    firstName: string;
    secondName: string | null;
    firstLastName: string;
    secondLastName: string | null;
    birthDate: string;
    sex: UserSexEnum;
    phone: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}


export type UserCreatedDomainParams = Omit<
    UserPrimitives,
    "userId" | "rolCode" | "isActive" | "createdAt" | "updatedAt"
>;


export type UserUpdatedDomainParams = Partial<
    Omit<
        CreateUserDomainParams,
        "tenantId" | "branchId" | "rolId" | "rolCode" | "password"
    >
>


export interface UserListResponse extends Omit<UserPrimitives, "password"> {
    rolName: string;
}


export interface UserListFilters extends Pagination {
    tenantId: string;
    branchId?: string;
    userId?: string;
    rolId?: string;
    text?: string;
    sex?: UserSexEnum;
    isActive?: boolean;
    updatedAt?: string;
}