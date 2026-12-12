import { Injectable } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";

import { RolRepository } from "@/context/rol/domain/rol.repository";
import { UserAggregate, UserId, UserName, UserRepository, UserRolNotFoundException } from "@/context/user/domain";
import { AuthUserCredentials, AuthUserFinder } from "../../../application";


/**
 * Conecta el login con el módulo de usuarios.
 *
 * Su trabajo es traducir en las dos direcciones: valida los textos crudos que
 * maneja el login con los value objects del dominio de usuarios antes de
 * buscar, y devuelve el agregado aplanado en la vista mínima que el login
 * necesita. Gracias a esto la capa de aplicación de auth no conoce el agregado
 * de usuario.
 */
@Injectable()
export class AuthUserFinderAdapter implements AuthUserFinder {
    constructor(
        private readonly usersRepository: UserRepository,
        private readonly rolesRepository: RolRepository,
        private readonly logger: PinoLogger
    ) {
        this.logger.setContext(AuthUserFinderAdapter.name);
    }


    public async findByUserId(tenantId: string, userId: string): Promise<AuthUserCredentials | null> {
        let user: UserId;

        try {
            user = UserId.create(userId);
        } catch (error: unknown) {
            // Que no exista y que llegue con un formato imposible se
            // responden igual hacia arriba, y así debe seguir. Pero son cosas
            // distintas, porque lo segundo es un identificador mal construido y
            // sin esta línea se investigaba como si el usuario se hubiera
            // borrado.
            this.logger.debug({ userId, err: error }, 'El identificador de usuario no es válido: se responde como inexistente');

            return null;
        }

        const findUserId = await this.usersRepository.findById(user.value, tenantId);

        return findUserId ?
            this.toUserCredentials(findUserId)
            : null
    }


    public async findByUserName(tenantId: string, userName: string): Promise<AuthUserCredentials | null> {
        let name: UserName;

        try {
            name = UserName.create(userName);
        } catch (error: unknown) {
            // Un username con caracteres especiales no permitidos hace fallar el value object.
            // Aquí eso significa "no existe".
            this.logger.debug({ userName, err: error }, 'El nombre de usuario no es válido: se responde como inexistente');

            return null;
        }

        // Ojo con el try de arriba: cubre solo el value object. Si se cae la consulta o
        // el armado del agregado (un hash inválido en la BD, por ejemplo) queremos que el
        // error salga a la luz, no que parezca un usuario que no existe.
        const findUser = await this.usersRepository.findByUserName(name.value, tenantId);

        return findUser ?
            this.toUserCredentials(findUser)
            : null;
    }


    /**
     * Aplana el agregado a la vista que usa el login. Se copian solo los campos
     * que hacen falta para autenticar; todo lo demás del usuario se queda en su
     * propio módulo.
     *
     * El agregado solo conoce el id y el código de su rol, así que el nombre se
     * lee del módulo de roles.
     */
    private async toUserCredentials(user: UserAggregate): Promise<AuthUserCredentials> {
        const primitives = user.toPrimitives();
        const rol = await this.rolesRepository.findRolById(primitives.rolId);

        if (!rol) {
            throw new UserRolNotFoundException(primitives.rolId);
        }

        return {
            userId: primitives.userId,
            tenantId: primitives.tenantId,
            branchId: primitives.branchId,
            rolName: rol.name,
            rolCode: primitives.rolCode,
            userName: primitives.userName,
            firstName: primitives.firstName,
            secondName: primitives.secondName,
            firstLastName: primitives.firstLastName,
            secondLastName: primitives.secondLastName,
            sex: primitives.sex,
            passwordHash: primitives.password,
            isActive: primitives.isActive,
        }
    }
}
