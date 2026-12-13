import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";

import { DataSource } from "typeorm";

import { UserHistoryChecker } from "../../../application/ports/user-history-checker";


/**
 * Busca con SQL en las tablas de cajas, órdenes y pagos, que son de otros módulos.
 * Se leen directo porque esos módulos ya dependen de usuarios y no al revés.
 */
@Injectable()
export class UserHistoryCheckerAdapter implements UserHistoryChecker {
  private readonly dataSource: DataSource;


  constructor(@InjectDataSource() dataSource: DataSource) {
    this.dataSource = dataSource;
  }


  public async hasHistory(userId: string, tenantId: string): Promise<boolean> {
    const [row]: { has_history: boolean }[] = await this.dataSource.query(
      `SELECT EXISTS (
                SELECT 1 FROM cash_sessions
                WHERE tenant_id = $1 AND (opened_by = $2 OR closed_by = $2)
              )
              OR EXISTS (
                SELECT 1 FROM orders
                WHERE tenant_id = $1
                  AND (created_by = $2 OR ready_by = $2 OR delivered_by = $2 OR cancelled_by = $2)
              )
              OR EXISTS (
                SELECT 1 FROM payments
                WHERE tenant_id = $1 AND created_by = $2
              ) AS has_history`,
      [tenantId, userId],
    );

    return row?.has_history === true;
  }
}
