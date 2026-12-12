import { Controller, Get, Param } from "@nestjs/common";
import { FindRolByIdUseCase, ListRolesUseCase } from "../../application";


@Controller("rol")
export class RolController {
    private readonly listRolesUseCase: ListRolesUseCase;
    private readonly findRolByIdUseCase: FindRolByIdUseCase;


    constructor(
        listRoles: ListRolesUseCase,
        findRolById: FindRolByIdUseCase,
    ) {
        this.listRolesUseCase = listRoles;
        this.findRolByIdUseCase = findRolById;
    }


    @Get()
    public async listRoles() {
        return await this.listRolesUseCase.execute();
    }


    @Get(":rolId")
    public async findRolById(@Param("rolId") rolId: string) {
        return await this.findRolByIdUseCase.execute(rolId);
    }
}