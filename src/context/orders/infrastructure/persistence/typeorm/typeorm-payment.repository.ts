import { InjectRepository } from "@nestjs/typeorm";
import { Repository, SelectQueryBuilder } from "typeorm";

import { Paginated } from "@/interfaces";

import { PaymentRepository } from "../../../domain";
import { ListPaymentsFilters, PaymentListItem } from "../../../application";
import { PaymentModel } from "../model/payment.model";


/** Consulta de pagos para el listado de caja. No escribe: los pagos se guardan con su orden. */
export class TypeOrmPaymentRepository extends PaymentRepository {
    private readonly paymentRepository: Repository<PaymentModel>;


    constructor(
        @InjectRepository(PaymentModel)
        paymentRepository: Repository<PaymentModel>,
    ) {
        super();
        this.paymentRepository = paymentRepository;
    }


    public async list(filters: ListPaymentsFilters): Promise<Paginated<PaymentListItem>> {
        const { tenantId, pageNumber, pageSize } = filters;

        const query = this.paymentRepository
            .createQueryBuilder("payment")
            .where("payment.tenantId = :tenantId", { tenantId });

        this.applyFilters(query, filters);

        // El id desempata para que el orden sea estable entre páginas.
        const [rows, total] = await query
            .orderBy("payment.createdAt", "DESC")
            .addOrderBy("payment.paymentId", "ASC")
            .skip((pageNumber - 1) * pageSize)
            .take(pageSize)
            .getManyAndCount();

        return {
            rows: rows.map((row) => this.toListItem(row)),
            pageNumber,
            pageSize,
            total
        };
    }


    private toListItem(model: PaymentModel): PaymentListItem {
        return {
            paymentId: model.paymentId,
            tenantId: model.tenantId,
            branchId: model.branchId,
            orderId: model.orderId,
            cashSessionId: model.cashSessionId,
            status: model.status,
            method: model.method,
            amount: model.amount,
            amountReceived: model.amountReceived,
            changeGiven: model.changeGiven,
            reference: model.reference,
            createdBy: model.createdBy,
            createdAt: model.createdAt,
            updatedAt: model.updatedAt,
        };
    }


    private applyFilters(query: SelectQueryBuilder<PaymentModel>, filters: ListPaymentsFilters): void {
        const { branchId, cashSessionId, orderId, method, status, startDate, endDate } = filters;

        if (branchId) {
            query.andWhere("payment.branchId = :branchId", { branchId });
        }

        if (cashSessionId) {
            query.andWhere("payment.cashSessionId = :cashSessionId", { cashSessionId });
        }

        if (orderId) {
            query.andWhere("payment.orderId = :orderId", { orderId });
        }

        if (method) {
            query.andWhere("payment.method = :method", { method });
        }

        if (status) {
            query.andWhere("payment.status = :status", { status });
        }

        if (startDate) {
            query.andWhere("DATE(payment.createdAt) >= :startDate", { startDate });
        }

        if (endDate) {
            query.andWhere("DATE(payment.createdAt) <= :endDate", { endDate });
        }
    }
}
