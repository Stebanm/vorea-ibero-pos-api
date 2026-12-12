import { RolRepository, RolResponse } from "../../../domain";


export class ListRolesUseCase {
    constructor(private readonly repository: RolRepository) {}

    public async execute(): Promise<RolResponse[]> {
        return await this.repository.listRoles();
    };
}