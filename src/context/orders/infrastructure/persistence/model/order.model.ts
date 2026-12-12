import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

import { VALIDATION_DEFAULTS } from "@/shared";
import { OrderFulfillmentStatus, OrderPaymentStatus } from "../../../domain";


@Entity("orders")
export class OrderModel {
    @PrimaryColumn({ name: "order_id", type: "uuid" })
    orderId!: string;

    @Column({ name: "tenant_id", type: "uuid" })
    tenantId!: string;

    @Column({ name: "branch_id", type: "uuid" })
    branchId!: string;

    @Column({ name: "cash_session_id", type: "uuid", nullable: true })
    cashSessionId!: string | null;

    @Column({ name: "order_number", type: "integer" })
    orderNumber!: number;

    @Column({ name: "buzzer_number", type: "smallint", nullable: true })
    buzzerNumber!: number | null;

    @Column({
        name: "customer_name",
        type: "varchar",
        length: VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CUSTOMER_NAME,
        nullable: true
    })
    customerName!: string | null;

    @Column({
        name: "notes",
        type: "varchar",
        length: VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_NOTES,
        nullable: true
    })
    notes!: string | null;

    @Column({
        name: "fulfillment_status",
        type: "varchar",
        length: VALIDATION_DEFAULTS.STATUS_MAX_LENGTH
    })
    fulfillmentStatus!: OrderFulfillmentStatus;

    @Column({ name: "payment_status", type: "varchar", length: 10 })
    paymentStatus!: OrderPaymentStatus;

    @Column({ name: "total", type: "numeric", precision: 12, scale: 2 })
    total!: string;

    @Column({ name: "created_by", type: "uuid" })
    createdBy!: string;

    @CreateDateColumn({ name: "created_at", type: "timestamptz" })
    createdAt!: Date;

    @Column({ name: "ready_by", type: "uuid", nullable: true })
    readyBy!: string | null;

    @Column({ name: "ready_at", type: "timestamptz", nullable: true })
    readyAt!: Date | null;

    @Column({ name: "delivered_by", type: "uuid", nullable: true })
    deliveredBy!: string | null;

    @Column({ name: "delivered_at", type: "timestamptz", nullable: true })
    deliveredAt!: Date | null;

    @Column({ name: "cancelled_by", type: "uuid", nullable: true })
    cancelledBy!: string | null;

    @Column({ name: "cancelled_at", type: "timestamptz", nullable: true })
    cancelledAt!: Date | null;

    @Column({
        name: "cancel_reason",
        type: "varchar",
        length: VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_CANCEL_REASON,
        nullable: true
    })
    cancelReason!: string | null;

    @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
    updatedAt!: Date;
}