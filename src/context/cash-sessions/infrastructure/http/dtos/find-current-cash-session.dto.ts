import { IsUUID } from "class-validator";


export class FindCurrentCashSessionDto {
    @IsUUID()
    branchId!: string;
}