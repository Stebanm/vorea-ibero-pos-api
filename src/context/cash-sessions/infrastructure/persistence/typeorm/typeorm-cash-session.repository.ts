import { InjectRepository } from "@nestjs/typeorm";
import { Repository, SelectQueryBuilder } from "typeorm";

import { Paginated } from "@/interfaces";
import { UserModel } from "@/context/user/infrastructure/persistence/models/user.model";

import { CashSessionAggregate, CashSessionDetail, CashSessionRepository, CashSessionStatus, SearchCashSessionsFilters } from "../../../domain";

import { CashSessionModel } from "../models/cash-session.model";
import { CashSessionMapper } from "../mappers/cash-session.mapper";
import { CashSessionUserNamesRow } from "../models/user-name.row";


export class TypeOrmCashSessionRepository extends CashSessionRepository {
    private readonly cashSessionRepository: Repository<CashSessionModel>;


    constructor(
        @InjectRepository(CashSessionModel)
        cashSessionRepository: Repository<CashSessionModel>
    ) {
        super()
        this.cashSessionRepository = cashSessionRepository;
    }


    public async save(session: CashSessionAggregate): Promise<void> {
        await this.cashSessionRepository.save(CashSessionMapper.toModel(session));
    }


    /** Filtra por caja abierta para que, si dos personas cierran a la vez, solo una lo logre. */
    public async close(session: CashSessionAggregate): Promise<boolean> {
        const { cashSessionId, tenantId, ...changes } = session.toPrimitives();

        const result = await this.cashSessionRepository.update(
            { cashSessionId, tenantId, status: CashSessionStatus.Open },
            changes
        );

        return result.affected === 1;
    }


    public async findById(cashSessionId: string, tenantId: string): Promise<CashSessionAggregate | null> {
        const row = await this.cashSessionRepository.findOne({
            where: {
                cashSessionId,
                tenantId
            }
        });

        return row ? CashSessionMapper.toDomain(row) : null;
    }


    /**
     * La caja abierta que abrió el usuario dentro del negocio.
     * La regla R2 garantiza una como máximo para las cajas nuevas.
     */
    public async findOpenByUser(userId: string, tenantId: string): Promise<CashSessionAggregate | null> {
        const row = await this.cashSessionRepository.findOne({
            where: {
                openedBy: userId,
                tenantId,
                status: CashSessionStatus.Open
            }
        });

        return row ? CashSessionMapper.toDomain(row) : null
    }


    /** Cuenta las cajas abiertas de la sucursal dentro del negocio. Sin cajas abiertas devuelve 0. */
    public async countOpenByBranch(branchId: string, tenantId: string): Promise<number> {
        // count arma un SELECT COUNT(*) con las mismas condiciones del where, sin traer las filas.
        return this.cashSessionRepository.count({
            where: {
                branchId,
                tenantId,
                status: CashSessionStatus.Open
            }
        });
    }


    public async findOpenDetailByBranch(branchId: string, tenantId: string): Promise<CashSessionDetail | null> {
        const query = this.createDetailQuery(tenantId)
            .andWhere("session.branchId = :branchId", { branchId })
            .andWhere("session.status = :status", { status: CashSessionStatus.Open });

        const [detail] = await this.getDetails(query);

        return detail ?? null;
    }


    /** Una caja por su id con los nombres de quien abrió y quien cerró. Sirve igual si está abierta o cerrada. */
    public async findDetailById(cashSessionId: string, tenantId: string): Promise<CashSessionDetail | null> {
        const query = this.createDetailQuery(tenantId)
            .andWhere("session.cashSessionId = :cashSessionId", { cashSessionId });

        const [detail] = await this.getDetails(query);

        return detail ?? null;
    }


    /** Toma la más reciente por si el usuario dejó cajas abiertas en dos sucursales. */
    public async findOpenDetailByUser(userId: string, tenantId: string): Promise<CashSessionDetail | null> {
        const query = this.createDetailQuery(tenantId)
            .andWhere("session.openedBy = :userId", { userId })
            .andWhere("session.status = :status", { status: CashSessionStatus.Open })
            .orderBy("session.openedAt", "DESC")
            .limit(1);

        const [detail] = await this.getDetails(query);

        return detail ?? null;
    }


    public async list(filters: SearchCashSessionsFilters): Promise<Paginated<CashSessionDetail>> {
        const { tenantId, pageNumber, pageSize } = filters;

        const query = this.createDetailQuery(tenantId);

        this.applyFilters(query, filters);

        const total = await query.getCount();

        // Cada sesión cruza con un solo usuario por lado, así que offset y limit
        // van directo al SQL sin la consulta extra que hace skip y take con joins.
        const rows = await this.getDetails(
            query
                .orderBy("session.openedAt", "DESC")
                .offset((pageNumber - 1) * pageSize)
                .limit(pageSize)
        );

        return { rows, pageNumber, pageSize, total };
    }


    /**
     * Arma la consulta de sesiones del negocio con el nombre de quien abrió y de quien cerró.
     * Quien abre siempre existe; quien cierra solo cuando la caja ya se cerró.
     */
    private createDetailQuery(tenantId: string): SelectQueryBuilder<CashSessionModel> {
        return this.cashSessionRepository
            .createQueryBuilder("session")
            .innerJoin(UserModel, "opener", "opener.userId = session.openedBy")
            .leftJoin(UserModel, "closer", "closer.userId = session.closedBy")
            .addSelect("opener.firstName || ' ' || opener.firstLastName", "openedByName")
            .addSelect("closer.firstName || ' ' || closer.firstLastName", "closedByName")
            .where("session.tenantId = :tenantId", { tenantId });
    }


    /** Ejecuta la consulta y junta cada sesión con los nombres de su fila, que salen en el mismo orden. */
    private async getDetails(query: SelectQueryBuilder<CashSessionModel>): Promise<CashSessionDetail[]> {
        const { entities, raw } = await query.getRawAndEntities<CashSessionUserNamesRow>();

        return entities.map((model, index) => CashSessionMapper.toDetail(model, raw[index]));
    }


    /** Agrega solo los filtros que llegaron. */
    private applyFilters(query: SelectQueryBuilder<CashSessionModel>, filters: SearchCashSessionsFilters): void {
        const { branchId, status, startDate, endDate } = filters;

        if (branchId) {
            query.andWhere("session.branchId = :branchId", { branchId });
        }

        if (status) {
            query.andWhere("session.status = :status", { status });
        }

        if (startDate) {
            query.andWhere("DATE(session.openedAt) >= :startDate", { startDate });
        }

        if (endDate) {
            query.andWhere("DATE(session.openedAt) <= :endDate", { endDate });
        }
    }
}