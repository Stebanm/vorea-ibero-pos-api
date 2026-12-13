import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, SelectQueryBuilder } from "typeorm";

import { Paginated } from "@/interfaces";

import { UserAggregate, UserListFilters, UserListResponse, UserRepository } from "../../../domain";
import { UserMapper } from "../mappers/user.mapper";
import { UserModel } from "../models/user.model";
import { UserRolRow } from "../models/user-rol.row";


@Injectable()
export class TypeOrmUserRepository extends UserRepository {
  private readonly userRepository: Repository<UserModel>;


  constructor(
    @InjectRepository(UserModel)
    userRepository: Repository<UserModel>,
  ) {
    super()
    this.userRepository = userRepository;
  }


  public async save(user: UserAggregate): Promise<void> {
    await this.userRepository.save(UserMapper.toModel(user));
  }


  public async findById(userId: string, tenantId: string): Promise<UserAggregate | null> {
    const query = this.queryWithRol(tenantId)
      .andWhere("user.userId = :userId", { userId });

    return this.findOne(query);
  }


  public async findByUserName(userName: string, tenantId: string): Promise<UserAggregate | null> {
    const query = this.queryWithRol(tenantId)
      .andWhere("LOWER(user.userName) = LOWER(:userName)", { userName });

    return this.findOne(query);
  }


  public async findByEmail(email: string, tenantId: string): Promise<UserAggregate | null> {
    const query = this.queryWithRol(tenantId)
      .andWhere("LOWER(user.email) = LOWER(:email)", { email });

    return this.findOne(query);
  }


  public async list(params: UserListFilters): Promise<Paginated<UserListResponse>> {
    const { tenantId, pageNumber, pageSize } = params;

    const query = this.queryWithRol(tenantId);
    this.applyFilters(query, params);

    // Cada usuario tiene un solo rol, así que el join no repite filas y se pagina en la misma consulta
    query
      .orderBy("user.createdAt", "DESC")
      .addOrderBy("user.userId", "DESC")
      .offset((pageNumber - 1) * pageSize)
      .limit(pageSize);

    const [{ entities, raw }, total] = await Promise.all([
      query.getRawAndEntities<UserRolRow>(),
      query.getCount(),
    ]);

    return {
      rows: UserMapper.toResponseList(entities, raw),
      pageNumber,
      pageSize,
      total,
    };
  }


  public async update(user: UserAggregate): Promise<void> {
    // El negocio y la fecha de creación no cambian, y el código del rol no es una columna de users
    const { userId, tenantId, createdAt, rolCode, ...changes } = user.toPrimitives();

    await this.userRepository.update({ userId, tenantId }, changes);
  }


  /** Las sesiones del usuario se borran en cascada desde la base. */
  public async delete(userId: string, tenantId: string): Promise<void> {
    await this.userRepository.delete({ userId, tenantId });
  }


  /** Ejecuta la consulta y devuelve el primer usuario con el código de su rol, o null si no hay ninguno. */
  private async findOne(query: SelectQueryBuilder<UserModel>): Promise<UserAggregate | null> {
    const { entities, raw } = await query.getRawAndEntities<UserRolRow>();

    const model = entities[0];
    const rol = raw[0];

    return model && rol ? UserMapper.toAggregate(model, rol.rol_code) : null;
  }


  /**
   * Usuarios del negocio con el código y el nombre de su rol, en una sola consulta.
   * La tabla roles se une por su nombre porque este módulo no conoce el modelo de roles.
   */
  private queryWithRol(tenantId: string): SelectQueryBuilder<UserModel> {
    return this.userRepository
      .createQueryBuilder("user")
      .innerJoin("roles", "rol", "rol.rol_id = user.rolId")
      .addSelect("rol.code", "rol_code")
      .addSelect("rol.name", "rol_name")
      .where("user.tenantId = :tenantId", { tenantId });
  }


  /** Agrega solo los filtros que llegaron. */
  private applyFilters(query: SelectQueryBuilder<UserModel>, params: UserListFilters): void {
    const { userId, branchId, rolId, text, sex, isActive, updatedAt } = params;

    if (userId) {
      query.andWhere("user.userId = :userId", { userId });
    }

    if (branchId) {
      query.andWhere("user.branchId = :branchId", { branchId });
    }

    if (rolId) {
      query.andWhere("user.rolId = :rolId", { rolId });
    }

    // Busca en los nombres, los apellidos, el nombre de usuario o el correo
    if (text) {
      query.andWhere(
        `(LOWER(user.firstName) LIKE LOWER(:text) OR
        LOWER(user.secondName) LIKE LOWER(:text) OR
        LOWER(user.firstLastName) LIKE LOWER(:text) OR
        LOWER(user.secondLastName) LIKE LOWER(:text) OR
        LOWER(user.userName) LIKE LOWER(:text) OR
        LOWER(user.email) LIKE LOWER(:text))`,
        { text: `%${text}%` },
      );
    }

    if (sex !== undefined) {
      query.andWhere("user.sex = :sex", { sex });
    }

    if (isActive !== undefined) {
      query.andWhere("user.isActive = :isActive", { isActive });
    }

    if (updatedAt) {
      query.andWhere("DATE(user.updatedAt) = :updatedAt", { updatedAt });
    }
  }
}
