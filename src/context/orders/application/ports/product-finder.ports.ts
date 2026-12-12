import { ProductFinderResponseAdapter } from "../interfaces/order.params";


export abstract class ProductFinder {
    public abstract findById(id: string, tenantId: string): Promise<ProductFinderResponseAdapter | null> 
}