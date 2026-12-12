import { CashSessionDetail, CashSessionStatus, CashSessionSummaryPrimitives } from "../../domain";

interface CashSessionRequester {
    userId: string;
    tenantId: string;
}


export interface OpenCashSessionApplicationParams extends CashSessionRequester {
    /** La sucursal donde se quiere abrir la caja. Llega en el cuerpo de la petición. */
    branchId: string;
    openingAmount: string;

    /**
     * La sucursal a la que pertenece el usuario, tomada del token y nunca del cuerpo.
     * Es null para ADMIN y OWNER, que no están ligados a una sucursal.
     */
    userBranchId: string | null;
}


export interface CloseCashSessionApplicationParams extends CashSessionRequester {
    cashSessionId: string;
    countedAmount: string;

    /**
     * El esperado que la cajera vio en el resumen. 
     * Si ya no coincide con el actual, el cierre se rechaza (1504).
     */
    expectedAmount: string;
    notes?: string | undefined;
}


/** El registro del cierre, con la caja como quedó guardada, los nombres y las ventas del turno. */
export interface CloseCashSessionResponse extends CashSessionDetail {
    sales: CashSessionSummaryPrimitives["sales"];
}


export interface FindCurrentCashSessionApplicationParams extends Omit<CashSessionRequester, "userId"> {
    branchId: string;
}


export type FindUserOpenCashSessionApplicationParams = CashSessionRequester;


export interface GetCashSessionSummaryApplicationParams extends CashSessionRequester {
    cashSessionId: string;
}


/** El resumen como sale en GET cash-sessions/:cashSessionId/summary. */
export interface CashSessionSummaryResponse extends CashSessionSummaryPrimitives {
    cashSessionId: string;
    /** Abierta o cerrada. El resumen funciona igual en los dos casos. */
    status: CashSessionStatus;
    /** Cuándo se calculó. Sirve para avisarle a la cajera si la cifra que ve ya tiene un rato. */
    calculatedAt: Date;
}