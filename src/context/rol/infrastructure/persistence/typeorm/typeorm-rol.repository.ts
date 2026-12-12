import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { RolRepository, RolResponse } from "../../../domain";
import { RolMapper } from "../mappers/rol-mapper";
import { RolModel } from "../models/rol.model";


export class TypeOrmRolRepository extends RolRepository {
  private readonly rolRepository: Repository<RolModel>;
  private mapperRolResponse: RolMapper;


  constructor(
    @InjectRepository(RolModel)
    repository: Repository<RolModel>,
    mapper: RolMapper,
  ) {
    super()
    this.rolRepository = repository;
    this.mapperRolResponse = mapper;
  }


  public async findRolById(rolId: string): Promise<RolResponse | null> {
    const row = await this.rolRepository.findOne({
      where: { rolId },
    });

    return row ? this.mapperRolResponse.toResponse(row) : null;
  }


  public async listRoles(): Promise<RolResponse[]> {
    return this.mapperRolResponse.toResponseList(await this.rolRepository.find());
  }
}
