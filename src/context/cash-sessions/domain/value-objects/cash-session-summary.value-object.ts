import { Money, PAYMENT_METHODS, PaymentMethod } from "@/shared";

import { CashSessionSummaryPrimitives, CashSessionTotals, CountAndTotal, MethodTotalObject } from "../interfaces/cash-session.domain";


/**
 * El cuadre de un turno de caja. Es el único lugar donde se calcula cuánto efectivo
 * debería haber en el cajón, así que el resumen y el cierre siempre dan la misma cifra.
 *
 * Se arma desde el agregado con session.summarize(totales), que le pone la base inicial.
 */
export class CashSessionSummary {
    private readonly openingAmount: Money;
    private readonly byMethod: Record<PaymentMethod, MethodTotalObject>;
    private readonly pendingOrders: MethodTotalObject;


    private constructor(openingAmount: Money, byMethod: Record<PaymentMethod, MethodTotalObject>, pendingOrders: MethodTotalObject) {
        this.openingAmount = openingAmount;
        this.byMethod = byMethod;
        this.pendingOrders = pendingOrders;
    }


    /** Arma el cuadre a partir de la base inicial y de lo que trajo la base de datos. */
    public static from(openingAmount: Money, totals: CashSessionTotals): CashSessionSummary {
        const currency = openingAmount.currency;
        const byMethod = CashSessionSummary.emptyMethods(currency);

        // Cada fila reemplaza el cero de su medio. Un medio que no está en PaymentMethod se ignora,
        // aunque no debería llegar nunca porque la tabla payments solo acepta esos valores.
        for (const row of totals.payments) {
            if (CashSessionSummary.isKnownMethod(row.method)) {
                byMethod[row.method] = { count: row.count, total: Money.of(row.total, currency) };
            }
        }

        const pendingOrders = {
            count: totals.pendingOrders.count,
            total: Money.of(totals.pendingOrders.total, currency),
        };

        return new CashSessionSummary(openingAmount, byMethod, pendingOrders);
    }


    /** Lo que entró al cajón por ventas en efectivo. */
    public get cashSalesAmount(): Money {
        return this.byMethod[PaymentMethod.Cash].total;
    }


    /** La fórmula del cuadre: la base inicial más el efectivo de las ventas. */
    public get expectedAmount(): Money {
        return this.openingAmount.add(this.cashSalesAmount);
    }


    /** Cuántas órdenes se tomaron en la caja y siguen sin cobrar. */
    public get pendingOrdersCount(): number {
        return this.pendingOrders.count;
    }


    public toPrimitives(): CashSessionSummaryPrimitives {
        const methods = Object.values(this.byMethod);

        // El total de ventas suma todos los medios, no solo el efectivo.
        const salesTotal = methods.reduce((sum, method) => sum.add(method.total), Money.zero(this.openingAmount.currency));
        const salesCount = methods.reduce((sum, method) => sum + method.count, 0);

        return {
            openingAmount: this.openingAmount.getAmount(),
            sales: {
                count: salesCount,
                total: salesTotal.getAmount(),
                byMethod: CashSessionSummary.methodsToPrimitives(this.byMethod),
            },
            cash: {
                salesAmount: this.cashSalesAmount.getAmount(),
                expectedAmount: this.expectedAmount.getAmount(),
            },
            pendingOrders: {
                count: this.pendingOrders.count,
                total: this.pendingOrders.total.getAmount(),
            },
        };
    }


    /** Todos los medios en cero. Así la respuesta siempre trae una clave por medio, aunque no haya ventas. */
    private static emptyMethods(currency: string): Record<PaymentMethod, MethodTotalObject> {
        return CashSessionSummary.mapMethods(() => ({ count: 0, total: Money.zero(currency) }));
    }


    /** Pasa cada medio de Money a texto con dos decimales. */
    private static methodsToPrimitives(
        byMethod: Record<PaymentMethod, MethodTotalObject>
    ): Record<PaymentMethod, CountAndTotal> {
        return CashSessionSummary.mapMethods((method) => ({
            count: byMethod[method].count,
            total: byMethod[method].total.getAmount(),
        }));
    }


    /**
     * Arma un objeto con una clave por cada medio de PaymentMethod. Se recorre el enum en lugar
     * de escribir las claves a mano, así un medio nuevo aparece solo en el resumen.
     */
    private static mapMethods<T>(build: (method: PaymentMethod) => T): Record<PaymentMethod, T> {
        // fromEntries no sabe que las claves son exactamente los medios del enum, por eso el "as".
        return Object.fromEntries(PAYMENT_METHODS.map((method) => [method, build(method)])) as Record<PaymentMethod, T>;
    }


    /** Le confirma a TypeScript que el texto que vino de la base es uno de los medios de PaymentMethod. */
    private static isKnownMethod(method: string): method is PaymentMethod {
        return (PAYMENT_METHODS as readonly string[]).includes(method);
    }
}