import { Column, Entity, PrimaryColumn } from "typeorm";
import { VALIDATION_DEFAULTS } from "@/shared";


@Entity("order_items")
export class OrderItemModel {
    @PrimaryColumn({ name: "order_item_id", type: "uuid" })
    orderItemId!: string;

    @Column({ name: "order_id", type: "uuid" })
    orderId!: string;

    @Column({ name: "product_id", type: "uuid" })
    productId!: string;

    @Column({
        name: "product_name",
        type: "varchar",
        length: VALIDATION_DEFAULTS.NAME.MAX_LENGTH
    })
    productName!: string;

    @Column({
        name: "unit_price",
        type: "numeric",
        precision: 12,
        scale: 2
    })
    unitPrice!: string;

    @Column({ name: "quantity", type: "smallint" })
    quantity!: number;

    @Column({
        name: "line_total",
        type: "numeric",
        precision: 12,
        scale: 2
    })
    lineTotal!: string;

    @Column({
        name: "notes",
        type: "varchar",
        length: VALIDATION_DEFAULTS.ORDER.MAX_LENGTH_ITEM_NOTES,
        nullable: true
    })
    notes!: string | null;
}