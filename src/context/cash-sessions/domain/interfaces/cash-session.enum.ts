export enum CashSessionStatus {
    Open = "OPEN",
    Closed = "CLOSED",
}


export const CASH_SESSION_STATUSES: readonly CashSessionStatus[] = Object.values(CashSessionStatus);
