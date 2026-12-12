import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";


@Entity("roles")
export class RolModel {
  @PrimaryColumn({ name: "rol_id", type: "uuid" })
  rolId!: string;

  @Column({ name: "code", type: "varchar", length: 20, unique: true })
  code!: string;

  @Column({ name: "name", type: "varchar", length: 20, unique: true, })
  name!: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;
}
