import {
  CannotDeleteOwnUserException,
  UserHasHistoryException,
  UserNotFoundException,
} from "@/context/user/domain/exceptions/user-exceptions";

import { DeleteUserUseCase } from "./delete-user.use-case";


const TENANT_ID = "550e8400-e29b-41d4-a716-446655440000";
const USER_ID = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b";
const ADMIN_ID = "7a2b3c4d-5e6f-4a70-8b9c-0d1e2f3a4b5c";

/** Al caso de uso solo le importa el id del usuario, así que basta con un objeto que lo tenga. */
const userFound = { id: { value: USER_ID } };

/** Arma el caso de uso con dobles de sus dos dependencias. */
const build = (user: unknown, hasHistory = false) => {
  const findById = jest.fn().mockResolvedValue(user);
  const remove = jest.fn().mockResolvedValue(undefined);
  const checkHistory = jest.fn().mockResolvedValue(hasHistory);

  const useCase = new DeleteUserUseCase(
    { findById, delete: remove } as never,
    { hasHistory: checkHistory },
  );

  return { useCase, findById, remove, checkHistory };
};

const params = { tenantId: TENANT_ID, requesterId: ADMIN_ID, userId: USER_ID };


describe("DeleteUserUseCase", () => {
  it("borra al usuario cuando existe y no tiene movimientos", async () => {
    const { useCase, remove, checkHistory } = build(userFound);

    await useCase.execute(params);

    expect(checkHistory).toHaveBeenCalledWith(USER_ID, TENANT_ID);
    expect(remove).toHaveBeenCalledWith(USER_ID, TENANT_ID);
  });

  it("rechaza que un usuario se elimine a sí mismo sin consultar nada", async () => {
    const { useCase, findById, remove } = build(userFound);

    await expect(
      useCase.execute({ ...params, requesterId: USER_ID.toUpperCase() }),
    ).rejects.toBeInstanceOf(CannotDeleteOwnUserException);

    expect(findById).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("responde que no existe cuando el usuario no es del negocio", async () => {
    const { useCase, checkHistory, remove } = build(null);

    await expect(useCase.execute(params)).rejects.toBeInstanceOf(UserNotFoundException);

    expect(checkHistory).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("no borra a un usuario con cajas, órdenes o pagos a su nombre", async () => {
    const { useCase, remove } = build(userFound, true);

    await expect(useCase.execute(params)).rejects.toBeInstanceOf(UserHasHistoryException);

    expect(remove).not.toHaveBeenCalled();
  });
});
