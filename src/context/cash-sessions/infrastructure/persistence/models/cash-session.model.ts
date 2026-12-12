import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";
import { VALIDATION_DEFAULTS } from "@/shared";

import { CashSessionStatus } from "../../../domain";


@Entity("cash_sessions")
export class CashSessionModel {
    @PrimaryColumn({ name: "cash_session_id", type: "uuid" })
    cashSessionId!: string;

    @Column({ name: "tenant_id", type: "uuid" })
    tenantId!: string;

    @Column({ name: "branch_id", type: "uuid" })
    branchId!: string;

    @Column({ name: "status", type: "varchar", length: VALIDATION_DEFAULTS.STATUS_MAX_LENGTH })
    status!: CashSessionStatus;

    @Column({ name: "opening_amount", type: "numeric", precision: 12, scale: 2 })
    openingAmount!: string;

    @Column({ name: "opened_by", type: "uuid" })
    openedBy!: string;

    @Column({ name: "opened_at", type: "timestamptz" })
    openedAt!: Date;

    @Column({ name: "closed_by", type: "uuid", nullable: true })
    closedBy!: string | null;

    @Column({ name: "closed_at", type: "timestamptz", nullable: true })
    closedAt!: Date | null;

    @Column({ name: "expected_amount", type: "numeric", precision: 12, scale: 2, nullable: true })
    expectedAmount!: string | null;

    @Column({ name: "counted_amount", type: "numeric", precision: 12, scale: 2, nullable: true })
    countedAmount!: string | null;

    @Column({ name: "difference", type: "numeric", precision: 12, scale: 2, nullable: true })
    difference!: string | null;

    @Column({ name: "notes", type: "varchar", length: VALIDATION_DEFAULTS.CASH_SESSION.MAX_LENGTH_NOTES, nullable: true })
    notes!: string | null;

    @CreateDateColumn({ name: "created_at", type: "timestamptz" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
    updatedAt!: Date;
}