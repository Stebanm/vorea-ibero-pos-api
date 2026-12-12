import { Paginated } from "@/interfaces";

import { ListPaymentsFilters, PaymentListItem } from "../application/interfaces/payment.params";


/** Solo lectura. Los pagos se escriben únicamente a través de la orden. */
export abstract class PaymentRepository {
    abstract list(filters: ListPaymentsFilters): Promise<Paginated<PaymentListItem>>;
}
