import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
} from "@nestjs/common";

import { Paginated } from "@/interfaces";
import { ResponseMessage } from "@/infrastructure";
import { type AuthenticatedUser, CurrentUser } from "@/auth/infrastructure";

import { UserListResponse } from "../../domain";
import {
  ChangeUserPasswordUseCase,
  CreateUserUseCase,
  DeleteUserUseCase,
  ListUsersUseCase,
  ReassignUserUseCase,
  ToggleUserStatusUseCase,
  UpdateUserUseCase,
} from "../../application";

import { ChangeUserPasswordDto } from "./dto/change-user-password.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { DeleteUserDto } from "./dto/delete-user.dto";
import { ReassignUserDto } from "./dto/reassign-user.dto";
import { SearchUsersDto } from "./dto/search-users.dto";
import { ToggleUserStatusDto } from "./dto/toggle-user-status.dto";
import { UpdateUserDto } from "./dto/update-user.dto";


@Controller("user")
export class UserController {
  private readonly listUsers: ListUsersUseCase;
  private readonly createUser: CreateUserUseCase;
  private readonly updateUser: UpdateUserUseCase;
  private readonly changeUserPassword: ChangeUserPasswordUseCase;
  private readonly toggleUserStatus: ToggleUserStatusUseCase;
  private readonly reassignUser: ReassignUserUseCase;
  private readonly deleteUser: DeleteUserUseCase;


  constructor(
    listUsers: ListUsersUseCase,
    createUser: CreateUserUseCase,
    updateUser: UpdateUserUseCase,
    changeUserPassword: ChangeUserPasswordUseCase,
    toggleUserStatus: ToggleUserStatusUseCase,
    reassignUser: ReassignUserUseCase,
    deleteUser: DeleteUserUseCase,
  ) {
    this.listUsers = listUsers;
    this.createUser = createUser;
    this.updateUser = updateUser;
    this.changeUserPassword = changeUserPassword;
    this.toggleUserStatus = toggleUserStatus;
    this.reassignUser = reassignUser;
    this.deleteUser = deleteUser;
  }


  @Get()
  public async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SearchUsersDto,
  ): Promise<Paginated<UserListResponse>> {
    return this.listUsers.execute({ ...query, tenantId: user.tenantId });
  }


  @Post()
  @ResponseMessage("Usuario creado exitosamente.")
  public async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateUserDto,
  ): Promise<void> {
    // Los campos opcionales que no llegan se guardan vacíos
    await this.createUser.execute({
      ...dto,
      tenantId: user.tenantId,
      branchId: dto.branchId ?? null,
      email: dto.email ?? null,
      secondName: dto.secondName ?? null,
      secondLastName: dto.secondLastName ?? null,
      phone: dto.phone ?? null,
    });
  }


  @Patch("update")
  @ResponseMessage("Usuario actualizado exitosamente.")
  public async update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateUserDto,
  ): Promise<void> {
    await this.updateUser.execute({ ...dto, tenantId: user.tenantId });
  }


  @Patch("password")
  @ResponseMessage("Contraseña actualizada exitosamente.")
  public async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangeUserPasswordDto,
  ): Promise<void> {
    await this.changeUserPassword.execute({
      ...dto,
      tenantId: user.tenantId,
      requesterId: user.userId,
    });
  }


  @Patch("status")
  @ResponseMessage("Estado del usuario actualizado exitosamente.")
  public async toggleStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ToggleUserStatusDto,
  ): Promise<void> {
    await this.toggleUserStatus.execute(dto.userId, user.tenantId);
  }


  @Patch("reassign")
  @ResponseMessage("Usuario reasignado exitosamente.")
  public async reassign(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReassignUserDto,
  ): Promise<void> {
    await this.reassignUser.execute({
      ...dto,
      tenantId: user.tenantId,
      branchId: dto.branchId ?? null,
    });
  }


  @Delete("delete")
  @ResponseMessage("Usuario eliminado exitosamente.")
  public async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DeleteUserDto,
  ): Promise<void> {
    await this.deleteUser.execute({
      tenantId: user.tenantId,
      requesterId: user.userId,
      userId: dto.userId,
    });
  }
}
