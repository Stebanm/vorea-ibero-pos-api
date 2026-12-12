import { RolResponse } from "../../../domain";
import { RolModel } from "../models/rol.model";


export class RolMapper {
    public toResponse(model: RolModel): RolResponse {
        const { rolId, code, name, createdAt, updatedAt } = model;

        return {
            rolId,
            code,
            name,
            createdAt,
            updatedAt,
        };
    }


    public toResponseList(models: RolModel[]): RolResponse[] {
        return models.map(this.toResponse);
    }
};