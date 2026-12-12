import { BranchChecker, BranchNotFoundException, Money, TenantChecker, TenantNotFoundException } from "@/shared";

import {
    CashSessionAggregate,
    CashSessionAlreadyOpenException,
    CashSessionBranchNotAllowedException,
    CashSessionPrimitives, CashSessionRepository,
    CashSessionUserWithoutBranchException,
    MAX_OPEN_CASH_SESSIONS_PER_BRANCH
} from "../../../domain";

import { OpenCashSessionApplicationParams } from "../../interfaces/cash-session.params";


export class OpenCashSessionUseCase {
    private readonly repository: CashSessionRepository;
    private readonly tenantChecker: TenantChecker;
    private readonly branchChecker: BranchChecker;


    constructor(repository: CashSessionRepository, tenantChecker: TenantChecker, branchChecker: BranchChecker) {
        this.repository = repository;
        this.tenantChecker = tenantChecker;
        this.branchChecker = branchChecker;
    }


    /**
     * Abre la caja y la devuelve tal como quedó guardada.
     * Revisa en este orden: que el negocio y la sucursal existan, que el usuario pueda abrir
     * caja en esa sucursal y que la sucursal no haya llegado al límite de cajas abiertas.
     */
    public async execute(params: OpenCashSessionApplicationParams): Promise<CashSessionPrimitives> {
        const { tenantId, branchId, userBranchId, userId, openingAmount } = params;

        await this.validateTenantAndBranch(tenantId, branchId);

        // Va antes del límite para que un usuario sin permiso reciba su propio motivo,
        // aunque la sucursal ya tenga una caja abierta. Devuelve la sucursal tal como
        // viene en el token, que es la que se usa de aquí en adelante.
        const ownBranchId = this.ensureUserCanOpenIn(branchId, userId, userBranchId);

        await this.ensureBranchBelowLimit(ownBranchId, tenantId);

        const cashSession = CashSessionAggregate.open({
            tenantId,
            branchId,
            openedBy: userId,
            openingAmount: Money.of(openingAmount)
        });

        await this.repository.save(cashSession);

        return cashSession.toPrimitives();
    }


    private async validateTenantAndBranch(tenantId: string, branchId: string): Promise<void> {
        if (!(await this.tenantChecker.exists(tenantId))) {
            throw new TenantNotFoundException(tenantId);
        }

        if (!(await this.branchChecker.existsInTenant(branchId, tenantId))) {
            throw new BranchNotFoundException(branchId);
        }
    }


    /**
     * Regla R2. Solo abre caja quien pertenece a una sucursal, y solo en esa sucursal.
     * No consulta la base, porque la sucursal del usuario ya viene en el token.
     * Si todo está bien, devuelve esa sucursal para que la caja se guarde con el UUID
     * en minúsculas aunque el cuerpo lo haya enviado en mayúsculas.
     */
    private ensureUserCanOpenIn(branchId: string, userId: string, userBranchId: string | null): string {
        // ADMIN y OWNER no tienen sucursal y por ahora no abren caja.
        if (userBranchId === null) {
            throw new CashSessionUserWithoutBranchException(userId);
        }

        // Se comparan en minúsculas porque el DTO acepta un UUID en mayúsculas,
        // mientras que el token siempre lo trae en minúsculas.
        if (userBranchId.toLowerCase() !== branchId.toLowerCase()) {
            throw new CashSessionBranchNotAllowedException(branchId, userBranchId);
        }

        return userBranchId;
    }


    /**
     * Regla R1. La sucursal no puede pasar del límite de cajas abiertas.
     * Si dos aperturas llegan al mismo tiempo, el índice uq_cash_sessions_open_branch frena la segunda.
     */
    private async ensureBranchBelowLimit(branchId: string, tenantId: string): Promise<void> {
        const openSessions = await this.repository.countOpenByBranch(branchId, tenantId);

        if (openSessions >= MAX_OPEN_CASH_SESSIONS_PER_BRANCH) {
            throw new CashSessionAlreadyOpenException(branchId);
        }
    }
}