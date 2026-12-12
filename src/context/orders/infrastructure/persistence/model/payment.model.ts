import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

import { PaymentMethod, VALIDATION_DEFAULTS } from "@/shared";
import { PaymentStatus } from "../../../domain";


@Entity("payments")
export class PaymentModel {
    @PrimaryColumn({ name: "payment_id", type: "uuid" })
    paymentId!: string;

    @Column({ name: "tenant_id", type: "uuid" })
    tenantId!: string;

    @Column({ name: "branch_id", type: "uuid" })
    branchId!: string;

    @Column({ name: "order_id", type: "uuid" })
    orderId!: string;

    @Column({ name: "cash_session_id", type: "uuid" })
    cashSessionId!: string;

    @Column({
        name: "status",
        type: "varchar",
        length: VALIDATION_DEFAULTS.STATUS_MAX_LENGTH
    })
    status!: PaymentStatus;

    @Column({
        name: "method",
        type: "varchar",
        length: VALIDATION_DEFAULTS.PAYMENT.MAX_LENGTH_METHOD
    })
    method!: PaymentMethod;

    @Column({ name: "amount", type: "numeric", precision: 12, scale: 2 })
    amount!: string;

    @Column({ name: "amount_received", type: "numeric", precision: 12, scale: 2, nullable: true })
    amountReceived!: string | null;

    @Column({ name: "change_given", type: "numeric", precision: 12, scale: 2, nullable: true })
    changeGiven!: string | null;

    @Column({
        name: "reference",
        type: "varchar",
        length: VALIDATION_DEFAULTS.PAYMENT.MAX_LENGTH_REFERENCE,
        nullable: true
    })
    reference!: string | null;

    @Column({ name: "created_by", type: "uuid" })
    createdBy!: string;

    @CreateDateColumn({ name: "created_at", type: "timestamptz" })
    createdAt!: Date;

    @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
    updatedAt!: Date;
}