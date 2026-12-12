import { AggregateRoot, RolCode } from "@/shared";

import { UserCreatedEvent } from "./events/user-created.event";
import { CreateUserDomainParams, UserDomainConstructorParams, UserPrimitives, UserUpdatedDomainParams } from "./interfaces/user.domain";
import { UserBirthDate, UserEmail, UserId, UserName, UserHashedPassword, UserPhone, UserSex, UserPersonName } from "./value-object";
import {
  AdministrativeUserCannotBelongToBranchException,
  EmptyUpdateException,
  OperationalUserRequiresBranchException,
  UserAlreadyActiveException,
  UserAlreadyInactiveException,
} from "./exceptions/user-exceptions";


export class UserAggregate extends AggregateRoot<UserId> {
  private readonly tenantId: string;
  private branchId: string | null;
  private rolId: string;
  private rolCode: RolCode;
  private userName: UserName;
  private email: UserEmail | null;
  private password: UserHashedPassword;
  private firstName: UserPersonName;
  private secondName: UserPersonName | null;
  private firstLastName: UserPersonName;
  private secondLastName: UserPersonName | null;
  private birthDate: UserBirthDate;
  private sex: UserSex;
  private phone: UserPhone | null;
  private isActive: boolean;
  private readonly createdAt: Date;
  private updatedAt: Date;


  private constructor(params: UserDomainConstructorParams) {
    super(params.userId);

    this.tenantId = params.tenantId;
    this.branchId = params.branchId;
    this.rolId = params.rolId;
    this.rolCode = params.rolCode;
    this.userName = params.userName;
    this.email = params.email;
    this.password = params.password;
    this.firstName = params.firstName;
    this.secondName = params.secondName;
    this.firstLastName = params.firstLastName;
    this.secondLastName = params.secondLastName;
    this.birthDate = params.birthDate;
    this.sex = params.sex;
    this.phone = params.phone;
    this.isActive = params.isActive;
    this.createdAt = params.createdAt;
    this.updatedAt = params.updatedAt;
  }


  public static create(params: CreateUserDomainParams): UserAggregate {
    const now = new Date();

    this.ensureBranchMatchesRol(params.rolCode, params.branchId);

    const user = new UserAggregate({
      ...params,
      userId: UserId.generate(),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    user.registerEvent(
      new UserCreatedEvent({
        userId: user.id,
        tenantId: user.tenantId,
        branchId: user.branchId,
        rolCode: user.rolCode,
      }),
    );

    return user;
  }


  public toPrimitives(): UserPrimitives {
    return {
      userId: this.id.value,
      tenantId: this.tenantId,
      branchId: this.branchId,
      rolId: this.rolId,
      rolCode: this.rolCode.value,
      userName: this.userName.value,
      email: this.email?.value ?? null,
      password: this.password.value,
      firstName: this.firstName.value,
      secondName: this.secondName?.value ?? null,
      firstLastName: this.firstLastName.value,
      secondLastName: this.secondLastName?.value ?? null,
      birthDate: this.birthDate.value,
      sex: this.sex.value,
      phone: this.phone?.value ?? null,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }


  public static fromPrimitives(primitives: UserPrimitives): UserAggregate {
    return new UserAggregate({
      userId: UserId.create(primitives.userId),
      tenantId: primitives.tenantId,
      branchId: primitives.branchId,
      rolId: primitives.rolId,
      rolCode: RolCode.create(primitives.rolCode),
      userName: UserName.create(primitives.userName),
      email: primitives.email ? UserEmail.create(primitives.email) : null,
      password: UserHashedPassword.fromHash(primitives.password),
      firstName: UserPersonName.create(primitives.firstName),
      secondName: UserPersonName.createOptional(primitives.secondName),
      firstLastName: UserPersonName.create(primitives.firstLastName),
      secondLastName: UserPersonName.createOptional(primitives.secondLastName),
      birthDate: UserBirthDate.create(primitives.birthDate),
      sex: UserSex.create(primitives.sex),
      phone: primitives.phone ? UserPhone.create(primitives.phone) : null,
      isActive: primitives.isActive,
      createdAt: primitives.createdAt,
      updatedAt: primitives.updatedAt,
    });
  }


  public getRolCode(): RolCode {
    return this.rolCode;
  }


  public getUserName(): UserName {
    return this.userName;
  }


  public getEmail(): UserEmail | null {
    return this.email;
  }


  public getPassword(): UserHashedPassword {
    return this.password;
  }


  public getIsActive(): boolean {
    return this.isActive;
  }


  public update(params: UserUpdatedDomainParams): void {
    const hasChanges = Object.values(params).some((value) => value !== undefined);

    if (!hasChanges) {
      throw new EmptyUpdateException();
    }

    this.applyUpdateChange(params);
    this.touch();
  }


  public changePassword(password: UserHashedPassword): void {
    this.password = password;
    this.touch();
  }


  public reassign(rolId: string, rolCode: RolCode, branchId: string | null): void {
    UserAggregate.ensureBranchMatchesRol(rolCode, branchId);

    this.rolId = rolId;
    this.rolCode = rolCode;
    this.branchId = branchId;
    this.touch();
  }


  public activate(): void {
    if (this.isActive) {
      throw new UserAlreadyActiveException();
    }

    this.isActive = true;
    this.touch();
  }


  public deactivate(): void {
    if (!this.isActive) {
      throw new UserAlreadyInactiveException();
    }

    this.isActive = false;
    this.touch();
  }


  private applyUpdateChange(params: UserUpdatedDomainParams): void {
    if (params.userName !== undefined) this.userName = params.userName;
    if (params.email !== undefined) this.email = params.email;
    if (params.firstName !== undefined) this.firstName = params.firstName;
    if (params.secondName !== undefined) this.secondName = params.secondName;
    if (params.firstLastName !== undefined) this.firstLastName = params.firstLastName;
    if (params.secondLastName !== undefined) this.secondLastName = params.secondLastName;
    if (params.birthDate !== undefined) this.birthDate = params.birthDate;
    if (params.sex !== undefined) this.sex = params.sex;
    if (params.phone !== undefined) this.phone = params.phone;
  }


  private touch(): void {
    this.updatedAt = new Date();
  }


  private static ensureBranchMatchesRol(rolCode: RolCode, branchId: string | null): void {
    if (rolCode.requiresBranch() && branchId === null) {
      throw new OperationalUserRequiresBranchException();
    }

    if (!rolCode.requiresBranch() && branchId !== null) {
      throw new AdministrativeUserCannotBelongToBranchException();
    }
  }
}
