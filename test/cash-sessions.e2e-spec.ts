/**
 * `@nestjs/jwt` solo publica ESM y ts-jest no transpila node_modules. El
 * controlador lo arrastra por el barrel de auth, aunque aquí no se use. Ese
 * barrel también carga AuthModule, que llama a JwtModule.registerAsync al
 * declararse, así que el doble necesita ese método aunque el módulo no se monte.
 */
jest.mock('@nestjs/jwt', () => ({
    JwtModule: { registerAsync: () => ({ module: class { } }) },
    JwtService: class { },
    TokenExpiredError: class extends Error { },
}));

import { CanActivate, ExecutionContext, INestApplication, Injectable, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import request from 'supertest';

import { AuthenticatedUser, RequestWithUser } from '@/auth/infrastructure/types';
import { RolCodeEnum } from '@/shared/domain/rol/rol-code.enum';
import { OrdersModule } from '@/context/orders/orders.module';
import { AllExceptionsFilter } from '@/infrastructure/http/all-exceptions.filter';
import { ResponseInterceptor } from '@/infrastructure/http/response.interceptor';
import { buildLoggerParams } from '@/infrastructure/logging/logger.config';

import { createTemporaryDatabase, TemporaryDatabase } from './support/temporary-database';


/**
 * Resumen de caja contra Postgres de verdad.
 *
 * Las pruebas unitarias cubren las reglas con dobles. Estas cubren lo que solo se ve
 * con la base: que las consultas del lector sumen bien los pagos de cada medio, que
 * no mezclen cajas ni negocios, y que la ruta responda con el formato acordado.
 *
 * Los pagos se crean cobrando por el API, igual que en la caja real. Por eso se monta
 * OrdersModule, que ya trae CashSessionsModule.
 */

const TENANT_A = '11111111-1111-4111-8111-111111111111';
const TENANT_B = '22222222-2222-4222-8222-222222222222';

/** Cajera de Centro, dueña de CASH_CENTRO. */
const USER_A = 'a0000000-0000-4000-8000-000000000001';
/** Cajera de Norte, dueña de CASH_NORTE. */
const USER_NORTE = 'a0000000-0000-4000-8000-000000000002';
/** Cajera del negocio B. */
const USER_B = 'b0000000-0000-4000-8000-000000000001';

const BRANCH_CENTRO = 'a1000000-0000-4000-8000-000000000001';
const BRANCH_NORTE = 'a1000000-0000-4000-8000-000000000002';
const BRANCH_OF_B = 'b1000000-0000-4000-8000-000000000001';

const CASH_CENTRO = 'a2000000-0000-4000-8000-000000000001';
const CASH_NORTE = 'a2000000-0000-4000-8000-000000000002';
const CASH_OF_B = 'b2000000-0000-4000-8000-000000000001';

const BURGER = 'a3000000-0000-4000-8000-000000000001';

const CASHIER_ROLE = '550e8400-e29b-41d4-a716-446655440005';


/** Los usuarios que puede simular el guardia. Cada uno pertenece a su sucursal. */
const TEST_USERS = {
    centro: { userId: USER_A, tenantId: TENANT_A, branchId: BRANCH_CENTRO, rolCode: RolCodeEnum.Cashier, sessionId: 'ses-1' },
    norte: { userId: USER_NORTE, tenantId: TENANT_A, branchId: BRANCH_NORTE, rolCode: RolCodeEnum.Cashier, sessionId: 'ses-2' },
} satisfies Record<string, AuthenticatedUser>;

type TestUser = keyof typeof TEST_USERS;

/**
 * Sustituye al JwtAuthGuard: deja en la petición el usuario que traería el token.
 * Por defecto es la cajera de Centro. Una prueba puede pedir otro con el encabezado
 * x-test-user, que solo existe en estas pruebas.
 */
@Injectable()
class FakeJwtGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const req = context.switchToHttp().getRequest<RequestWithUser>();
        const requested = req.headers['x-test-user'];

        req.user = typeof requested === 'string' && requested in TEST_USERS
            ? TEST_USERS[requested as TestUser]
            : TEST_USERS.centro;

        return true;
    }
}


/** Una hamburguesa de 18.000. Cada cobro del ayudante vende una. */
const ONE_BURGER = { branchId: BRANCH_CENTRO, items: [{ productId: BURGER, quantity: 1 }] };


/** Los negocios, sucursales, usuarios, cajas y productos que usan todas las pruebas. */
const insertFixtures = async (db: TemporaryDatabase): Promise<void> => {
    await db.query(
        `INSERT INTO tenants (tenant_id, tenant_name, tenant_description, tenant_slug, tenant_nit)
         VALUES ($1, 'Negocio A', 'Pruebas', 'negocio-a', '900000001'),
                ($2, 'Negocio B', 'Pruebas', 'negocio-b', '900000002')`,
        [TENANT_A, TENANT_B],
    );

    await db.query(
        `INSERT INTO branches (branch_id, tenant_id, branch_name, branch_address, branch_phone, branch_city, branch_department)
         VALUES ($1, $4, 'Centro', 'Calle 1', '3000000001', 'Cali', 'Valle'),
                ($2, $4, 'Norte', 'Calle 2', '3000000002', 'Cali', 'Valle'),
                ($3, $5, 'Centro B', 'Calle 4', '3000000004', 'Bogotá', 'Cundinamarca')`,
        [BRANCH_CENTRO, BRANCH_NORTE, BRANCH_OF_B, TENANT_A, TENANT_B],
    );

    await db.query(
        `INSERT INTO users (user_id, tenant_id, branch_id, rol_id, username, password, first_name, first_last_name, birth_date, sex)
         VALUES ($1, $4, $5, $7, 'cajero.a', 'hash', 'Laura', 'Gómez', '1996-03-14', 'FEMALE'),
                ($2, $4, $6, $7, 'cajero.norte', 'hash', 'Valentina', 'Ríos', '1995-07-02', 'FEMALE'),
                ($3, $8, $9, $7, 'cajero.b', 'hash', 'Sofía', 'Arango', '1997-01-29', 'FEMALE')`,
        [USER_A, USER_NORTE, USER_B, TENANT_A, BRANCH_CENTRO, BRANCH_NORTE, CASHIER_ROLE, TENANT_B, BRANCH_OF_B],
    );

    // Cada caja la abrió la cajera de su sucursal, con 100.000 de base.
    await db.query(
        `INSERT INTO cash_sessions (cash_session_id, tenant_id, branch_id, status, opening_amount, opened_by, opened_at)
         VALUES ($1, $4, $5, 'OPEN', 100000, $7, NOW()),
                ($2, $4, $6, 'OPEN', 100000, $8, NOW()),
                ($3, $9, $10, 'OPEN', 100000, $11, NOW())`,
        [CASH_CENTRO, CASH_NORTE, CASH_OF_B, TENANT_A, BRANCH_CENTRO, BRANCH_NORTE, USER_A, USER_NORTE, TENANT_B, BRANCH_OF_B, USER_B],
    );

    await db.query(
        `INSERT INTO product_category (category_id, tenant_id, name)
         VALUES ('a5000000-0000-4000-8000-000000000001', $1, 'Comidas')`,
        [TENANT_A],
    );

    await db.query(
        `INSERT INTO product (product_id, tenant_id, product_category_id, product_name, product_base_price, product_cost, profit_margin, product_status, product_sku_seq)
         VALUES ($1, $2, 'a5000000-0000-4000-8000-000000000001', 'Hamburguesa', 18000, 9000, 30, 'ACTIVE', 'SKU-A-1')`,
        [BURGER, TENANT_A],
    );
};


describe('Resumen de caja contra Postgres (e2e)', () => {
    let app: INestApplication;
    let db: TemporaryDatabase;

    beforeAll(async () => {
        db = await createTemporaryDatabase('komi_e2e_cash_sessions');
        await insertFixtures(db);

        const moduleRef = await Test.createTestingModule({
            imports: [
                EventEmitterModule.forRoot(),
                LoggerModule.forRoot(
                    buildLoggerParams({ level: 'silent', pretty: false, logRequestPayload: false }),
                ),
                TypeOrmModule.forRoot({
                    type: 'postgres',
                    ...db.connection,
                    database: db.name,
                    autoLoadEntities: true,
                    synchronize: false,
                }),
                OrdersModule,
            ],
            providers: [
                { provide: APP_GUARD, useClass: FakeJwtGuard },
                { provide: APP_FILTER, useClass: AllExceptionsFilter },
                { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
            ],
        }).compile();

        app = moduleRef.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
        await app.init();
    });

    afterAll(async () => {
        await app?.close();
        await db?.drop();
    });

    // Cada prueba arranca sin ventas y con las tres cajas abiertas.
    beforeEach(async () => {
        await db.query('DELETE FROM payments');
        await db.query('DELETE FROM order_items');
        await db.query('DELETE FROM orders');
        await db.query('DELETE FROM tenant_order_counters');
        await db.query(
            `UPDATE cash_sessions
             SET status = 'OPEN', closed_by = NULL, closed_at = NULL, expected_amount = NULL,
                 counted_amount = NULL, difference = NULL, notes = NULL`,
        );
    });


    const http = () => request(app.getHttpServer());

    /** Pide el resumen de una caja. El id va en la query, como en GET cash-sessions/summary?cashSessionId=... */
    const summary = (cashSessionId: string, user: TestUser = 'centro') =>
        http().get('/cash-sessions/summary').query({ cashSessionId }).set('x-test-user', user);

    /** Cobra una hamburguesa en la caja de la cajera de Centro con el medio de pago que se indique. */
    const sell = (payment: Record<string, unknown>) =>
        http().post('/orders/checkout').set('x-test-user', 'centro').send({ ...ONE_BURGER, ...payment }).expect(201);


    it('sin ventas responde la base como esperado y los cuatro medios en cero', async () => {
        const { body } = await summary(CASH_CENTRO).expect(200);

        expect(body.content).toEqual({
            cashSessionId: CASH_CENTRO,
            status: 'OPEN',
            openingAmount: '100000.00',
            sales: {
                count: 0,
                total: '0.00',
                byMethod: {
                    CASH: { count: 0, total: '0.00' },
                    DEBIT_CARD: { count: 0, total: '0.00' },
                    CREDIT_CARD: { count: 0, total: '0.00' },
                    TRANSFER: { count: 0, total: '0.00' },
                },
            },
            cash: { salesAmount: '0.00', expectedAmount: '100000.00' },
            pendingOrders: { count: 0, total: '0.00' },
            calculatedAt: expect.any(String),
        });
    });


    it('suma cada medio por separado y al esperado solo le suma el efectivo', async () => {
        // Dos en efectivo con billete de 20.000: al cajón entran 18.000 por cada una, no 20.000.
        await sell({ method: 'CASH', amountReceived: '20000' });
        await sell({ method: 'CASH', amountReceived: '20000' });
        await sell({ method: 'DEBIT_CARD', reference: 'APR-1' });
        await sell({ method: 'TRANSFER', reference: 'TRF-1' });

        const { body } = await summary(CASH_CENTRO).expect(200);

        expect(body.content.sales).toEqual({
            count: 4,
            total: '72000.00',
            byMethod: {
                CASH: { count: 2, total: '36000.00' },
                DEBIT_CARD: { count: 1, total: '18000.00' },
                CREDIT_CARD: { count: 0, total: '0.00' },
                TRANSFER: { count: 1, total: '18000.00' },
            },
        });
        expect(body.content.cash).toEqual({ salesAmount: '36000.00', expectedAmount: '136000.00' });
    });


    it('no cuenta los pagos de otra caja', async () => {
        await sell({ method: 'CASH', amountReceived: '18000' });

        // La caja de Norte no tuvo ventas, aunque Centro sí.
        const { body } = await summary(CASH_NORTE, 'norte').expect(200);

        expect(body.content.sales.count).toBe(0);
        expect(body.content.cash.expectedAmount).toBe('100000.00');
    });


    it('cuenta las órdenes que siguen por cobrar', async () => {
        // El API todavía no deja tomar una orden sin cobrarla, así que se inserta directo en la base.
        await db.query(
            `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
             VALUES ('a4000000-0000-4000-8000-000000000001', $1, $2, $3, 1, 'PENDING', 'UNPAID', 25000, $4)`,
            [TENANT_A, BRANCH_CENTRO, CASH_CENTRO, USER_A],
        );

        const { body } = await summary(CASH_CENTRO).expect(200);

        expect(body.content.pendingOrders).toEqual({ count: 1, total: '25000.00' });
        // Una orden por cobrar no es una venta: no cambia el esperado.
        expect(body.content.cash.expectedAmount).toBe('100000.00');
    });


    it('sigue respondiendo cuando la caja ya está cerrada', async () => {
        await sell({ method: 'CASH', amountReceived: '18000' });
        await http().post('/cash-sessions/close').set('x-test-user', 'centro')
            .send({ cashSessionId: CASH_CENTRO, countedAmount: '118000', expectedAmount: '118000' }).expect(201);

        const { body } = await summary(CASH_CENTRO).expect(200);

        expect(body.content).toMatchObject({ status: 'CLOSED', cash: { expectedAmount: '118000.00' } });
    });


    it('no le muestra la caja a otra cajera: 1508', async () => {
        const response = await summary(CASH_CENTRO, 'norte');

        expect([response.status, response.body.code]).toEqual([403, '1508']);
    });


    it('responde que no existe la caja de otro negocio: 1501', async () => {
        const response = await summary(CASH_OF_B);

        expect([response.status, response.body.code]).toEqual([404, '1501']);
    });


    it('responde que no existe una caja inventada: 1501', async () => {
        const response = await summary('a2000000-0000-4000-8000-000000000099');

        expect([response.status, response.body.code]).toEqual([404, '1501']);
    });


    it('rechaza un id que no es UUID antes de llegar al caso de uso', async () => {
        const response = await summary('caja-1');

        expect(response.status).toBe(400);
    });


    it('rechaza la petición si no llega el id de la caja', async () => {
        const response = await http().get('/cash-sessions/summary').set('x-test-user', 'centro');

        expect(response.status).toBe(400);
    });


    describe('Cierre', () => {
        /** Cierra la caja de Centro con lo que contó la cajera y el esperado que vio en el resumen. */
        const close = (body: Record<string, unknown>, user: TestUser = 'centro') =>
            http().post('/cash-sessions/close').set('x-test-user', user).send({ cashSessionId: CASH_CENTRO, ...body });


        it('responde el registro del cierre con los nombres, la diferencia y las ventas', async () => {
            await sell({ method: 'CASH', amountReceived: '20000' });
            await sell({ method: 'TRANSFER', reference: 'TRF-1' });

            const { body } = await close({ countedAmount: '117000', expectedAmount: '118000' }).expect(201);

            expect(body.content).toMatchObject({
                cashSessionId: CASH_CENTRO,
                status: 'CLOSED',
                openingAmount: '100000.00',
                expectedAmount: '118000.00',
                countedAmount: '117000.00',
                difference: '-1000.00',
                openedBy: USER_A,
                openedByName: expect.stringContaining('Laura'),
                closedBy: USER_A,
                closedByName: expect.stringContaining('Laura'),
                closedAt: expect.any(String),
                sales: {
                    count: 2,
                    total: '36000.00',
                    byMethod: {
                        CASH: { count: 1, total: '18000.00' },
                        DEBIT_CARD: { count: 0, total: '0.00' },
                        CREDIT_CARD: { count: 0, total: '0.00' },
                        TRANSFER: { count: 1, total: '18000.00' },
                    },
                },
            });
        });


        it('guarda en la base lo mismo que responde', async () => {
            await sell({ method: 'CASH', amountReceived: '18000' });

            await close({ countedAmount: '118000', expectedAmount: '118000' }).expect(201);

            const [row] = await db.query(
                `SELECT status, expected_amount, counted_amount, difference, closed_by
                 FROM cash_sessions WHERE cash_session_id = $1`,
                [CASH_CENTRO],
            );
            expect(row).toMatchObject({
                status: 'CLOSED',
                expected_amount: '118000.00',
                counted_amount: '118000.00',
                difference: '0.00',
                closed_by: USER_A,
            });
        });


        it('no deja que otra cajera cierre la caja y la caja sigue abierta: 1508', async () => {
            const response = await close({ countedAmount: '100000', expectedAmount: '100000' }, 'norte');

            expect([response.status, response.body.code]).toEqual([403, '1508']);
            const { body } = await summary(CASH_CENTRO).expect(200);
            expect(body.content.status).toBe('OPEN');
        });


        it('rechaza el cierre si entró efectivo después de que la cajera vio el resumen: 1504', async () => {
            // La cajera ve 100.000 de esperado y, mientras cuenta, se cobra una hamburguesa en efectivo.
            await sell({ method: 'CASH', amountReceived: '18000' });

            const response = await close({ countedAmount: '100000', expectedAmount: '100000' });

            expect([response.status, response.body.code]).toEqual([409, '1504']);
            const { body } = await summary(CASH_CENTRO).expect(200);
            expect(body.content).toMatchObject({ status: 'OPEN', cash: { expectedAmount: '118000.00' } });
        });


        it('no cierra si quedan órdenes por cobrar, aunque el esperado tampoco coincida: 1530', async () => {
            await db.query(
                `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
                 VALUES ('a4000000-0000-4000-8000-000000000002', $1, $2, $3, 1, 'PENDING', 'UNPAID', 25000, $4)`,
                [TENANT_A, BRANCH_CENTRO, CASH_CENTRO, USER_A],
            );

            const response = await close({ countedAmount: '100000', expectedAmount: '1' });

            expect([response.status, response.body.code]).toEqual([409, '1530']);
        });


        it('un segundo cierre responde que la caja ya está cerrada: 1502', async () => {
            await close({ countedAmount: '100000', expectedAmount: '100000' }).expect(201);

            const response = await close({ countedAmount: '100000', expectedAmount: '100000' });

            expect([response.status, response.body.code]).toEqual([409, '1502']);
        });


        it('rechaza el cierre si no llega el esperado que vio la cajera', async () => {
            const response = await close({ countedAmount: '100000' });

            expect(response.status).toBe(400);
            const { body } = await summary(CASH_CENTRO).expect(200);
            expect(body.content.status).toBe('OPEN');
        });


        it('rechaza un esperado que no tiene forma de monto', async () => {
            const response = await close({ countedAmount: '100000', expectedAmount: 'cien mil' });

            expect(response.status).toBe(400);
        });
    });

    describe('Órdenes por cobrar de la sucursal', () => {
        /** Una orden sin pagar y sin caja, escrita directo en la base: ningún endpoint las crea. */
        const insertUnpaidOrder = async (branchId: string, orderNumber: number, userId: string): Promise<string> => {
            const [row] = await db.query<{ order_id: string }>(
                `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
                 VALUES (gen_random_uuid(), $1, $2, NULL, $3, 'PENDING', 'UNPAID', 18000, $4)
                 RETURNING order_id`,
                [TENANT_A, branchId, orderNumber, userId],
            );

            return row!.order_id;
        };

        const closeCentro = (countedAmount: string, expectedAmount: string) =>
            http().post('/cash-sessions/close').set('x-test-user', 'centro')
                .send({ cashSessionId: CASH_CENTRO, countedAmount, expectedAmount });

        it('una orden sin pagar y sin caja cuenta en la caja de su sucursal y bloquea el cierre: 1530', async () => {
            await insertUnpaidOrder(BRANCH_CENTRO, 1, USER_A);

            const { body } = await summary(CASH_CENTRO).expect(200);
            const response = await closeCentro('100000', '100000');

            expect(body.content.pendingOrders).toEqual({ count: 1, total: '18000.00' });
            expect(body.content.cash.expectedAmount).toBe('100000.00');
            expect([response.status, response.body.code]).toEqual([409, '1530']);
            expect(response.body.message).toBe('La sucursal tiene órdenes sin pagar. Cóbralas antes de cerrar la caja.');
        });

        it('las órdenes sin pagar de otra sucursal no cuentan', async () => {
            await insertUnpaidOrder(BRANCH_NORTE, 1, USER_NORTE);

            const centro = await summary(CASH_CENTRO).expect(200);
            const norte = await summary(CASH_NORTE, 'norte').expect(200);

            expect(centro.body.content.pendingOrders.count).toBe(0);
            expect(norte.body.content.pendingOrders.count).toBe(1);
        });

        it('una orden cancelada no cuenta como por cobrar', async () => {
            await db.query(
                `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
                 VALUES ('a4000000-0000-4000-8000-000000000003', $1, $2, NULL, 1, 'CANCELLED', 'UNPAID', 25000, $3)`,
                [TENANT_A, BRANCH_CENTRO, USER_A],
            );

            const { body } = await summary(CASH_CENTRO).expect(200);

            expect(body.content.pendingOrders).toEqual({ count: 0, total: '0.00' });
            await closeCentro('100000', '100000').expect(201);
        });
    });
});
