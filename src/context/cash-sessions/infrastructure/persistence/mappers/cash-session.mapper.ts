import { CashSessionAggregate, CashSessionDetail } from "../../../domain";

import { CashSessionModel } from "../models/cash-session.model";
import { CashSessionUserNamesRow } from "../models/user-name.row";


export class CashSessionMapper {
    public static toModel(session: CashSessionAggregate): CashSessionModel {
        const primitives = session.toPrimitives();

        const model = new CashSessionModel();

        model.cashSessionId = primitives.cashSessionId;
        model.tenantId = primitives.tenantId;
        model.branchId = primitives.branchId;
        model.status = primitives.status;
        model.openingAmount = primitives.openingAmount;
        model.openedBy = primitives.openedBy;
        model.openedAt = primitives.openedAt;
        model.closedBy = primitives.closedBy;
        model.closedAt = primitives.closedAt;
        model.expectedAmount = primitives.expectedAmount;
        model.countedAmount = primitives.countedAmount;
        model.difference = primitives.difference;
        model.notes = primitives.notes;
        model.createdAt = primitives.createdAt;
        model.updatedAt = primitives.updatedAt;

        return model;
    }


    public static toDomain(model: CashSessionModel): CashSessionAggregate {
        return CashSessionAggregate.fromPrimitives({
            cashSessionId: model.cashSessionId,
            tenantId: model.tenantId,
            branchId: model.branchId,
            status: model.status,
            openingAmount: model.openingAmount,
            openedBy: model.openedBy,
            openedAt: model.openedAt,
            closedBy: model.closedBy,
            closedAt: model.closedAt,
            expectedAmount: model.expectedAmount,
            countedAmount: model.countedAmount,
            difference: model.difference,
            notes: model.notes,
            createdAt: model.createdAt,
            updatedAt: model.updatedAt,
        });
    }


    /** Pasa la sesión por el agregado para que los montos salgan con el mismo formato y le suma los nombres. */
    public static toDetail(model: CashSessionModel, names: CashSessionUserNamesRow | undefined): CashSessionDetail {
        return {
            ...CashSessionMapper.toDomain(model).toPrimitives(),
            openedByName: names?.openedByName ?? "",
            closedByName: names?.closedByName ?? null,
        };
    }
}