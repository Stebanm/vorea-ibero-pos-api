import { Paginated } from "@/interfaces";

import { CashSessionAggregate } from "./cash-sessions.aggregate";
import { CashSessionDetail, SearchCashSessionsFilters } from "./interfaces/cash-session.domain";


export abstract class CashSessionRepository {
    abstract save(session: CashSessionAggregate): Promise<void>;
    /** Cierra la caja solo si sigue abierta. Responde false si otro cierre llegó primero. */
    abstract close(session: CashSessionAggregate): Promise<boolean>;
    abstract findById(cashSessionId: string, tenantId: string): Promise<CashSessionAggregate | null>;

    /** La caja con los nombres de quien abrió y de quien cerró. El cierre la usa para responder el registro. */
    abstract findDetailById(cashSessionId: string, tenantId: string): Promise<CashSessionDetail | null>;

    /** La caja abierta de un usuario. Con la regla R2 tiene como máximo una. */
    abstract findOpenByUser(userId: string, tenantId: string): Promise<CashSessionAggregate | null>;

    /** Cuántas cajas abiertas tiene la sucursal. La apertura lo compara con MAX_OPEN_CASH_SESSIONS_PER_BRANCH. */
    abstract countOpenByBranch(branchId: string, tenantId: string): Promise<number>;

    abstract findOpenDetailByBranch(branchId: string, tenantId: string): Promise<CashSessionDetail | null>;
    abstract findOpenDetailByUser(userId: string, tenantId: string): Promise<CashSessionDetail | null>;
    abstract list(filters: SearchCashSessionsFilters): Promise<Paginated<CashSessionDetail>>;
}