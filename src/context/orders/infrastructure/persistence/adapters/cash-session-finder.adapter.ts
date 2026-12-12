import { Injectable } from "@nestjs/common";

import { CashSessionRepository } from "../../../../cash-sessions/domain";
import { CashSessionFinder, CashSessionFinderResponseAdapter } from "../../../application";


@Injectable()
export class CashSessionFinderAdapter implements CashSessionFinder {
    private readonly repository: CashSessionRepository;


    constructor(repository: CashSessionRepository) {
        this.repository = repository;
    }


    public async findOpenByUser(userId: string, tenantId: string): Promise<CashSessionFinderResponseAdapter | null> {
        const cashSession = await this.repository.findOpenByUser(userId, tenantId);

        if (!cashSession) return null;

        // El cobro solo necesita estos dos datos, así que no recibe el agregado completo de otro módulo.
        const { cashSessionId, branchId } = cashSession.toPrimitives();

        return { cashSessionId, branchId };
    }

}