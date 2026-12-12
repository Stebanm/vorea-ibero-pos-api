import { DomainEvent } from "@/shared";
import { UserCreatedEventParams } from "../interfaces/user.domain";


export class UserCreatedEvent extends DomainEvent {
  public readonly eventName = "user.created";

  public readonly userId: string;
  public readonly tenantId: string;
  public readonly branchId: string | null;
  public readonly rolCode: string;

  constructor(params: UserCreatedEventParams) {
    const { userId, tenantId, branchId, rolCode } = params;

    super();
    this.userId = userId.value;
    this.tenantId = tenantId;
    this.branchId = branchId ?? null;
    this.rolCode = rolCode.value;
  }
}