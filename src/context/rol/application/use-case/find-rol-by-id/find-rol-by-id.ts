import { RolId, RolNotFoundException, RolRepository, RolResponse } from "../../../domain";


export class FindRolByIdUseCase {
    constructor(private readonly repository: RolRepository) { }

    public async execute(rolId: string): Promise<RolResponse> {
        const rol = await this.repository.findRolById(RolId.create(rolId).value);

        if (!rol) {
            throw new RolNotFoundException(rolId);
        }

        return rol;
    };
}