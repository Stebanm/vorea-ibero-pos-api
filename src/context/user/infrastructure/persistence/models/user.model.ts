import { Column, Entity, PrimaryColumn } from "typeorm";

import { VALIDATION_DEFAULTS } from "@/shared";
import { UserSexEnum } from "../../../domain";


@Entity({ name: "users" })
export class UserModel {
  @PrimaryColumn({ name: "user_id", type: "uuid" })
  userId!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "branch_id", type: "uuid", nullable: true })
  branchId!: string | null;

  @Column({ name: "rol_id", type: "uuid" })
  rolId!: string;

  @Column({ 
    name: "username", 
    type: "varchar", 
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_USER_NAME 
  })
  userName!: string;

  @Column({ 
    name: "email", 
    type: "varchar", 
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_EMAIL, 
    nullable: true 
  })
  email!: string | null;

  @Column({ 
    name: "password", 
    type: "varchar", 
    length: VALIDATION_DEFAULTS.PASSWORD_LIMITS.HASH_MAX_LENGTH 
  })
  password!: string;

  @Column({ 
    name: "first_name", 
    type: "varchar", 
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME 
  })
  firstName!: string;

  @Column({
    name: "second_name",
    type: "varchar",
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME,
    nullable: true,
  })
  secondName!: string | null;

  @Column({ 
    name: "first_last_name", 
    type: "varchar", 
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME 
  })
  firstLastName!: string;

  @Column({
    name: "second_last_name",
    type: "varchar",
    length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_NAME,
    nullable: true,
  })
  secondLastName!: string | null;

  @Column({ name: "birth_date", type: "date" })
  birthDate!: string;

  @Column({ name: "sex", type: "enum", enum: UserSexEnum })
  sex!: UserSexEnum;

  @Column({ name: "phone", type: "varchar", length: VALIDATION_DEFAULTS.USER.MAX_LENGTH_PHONE })
  phone!: string | null;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive!: boolean;

  @Column({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @Column({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
