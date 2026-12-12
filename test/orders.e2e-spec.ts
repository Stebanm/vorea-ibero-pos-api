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
 * Órdenes contra Postgres de verdad.
 *
 * Las pruebas unitarias cubren las reglas de los casos de uso con dobles; estas
 * cubren lo que solo se ve con la base: que la orden y su pago se guarden juntos
 * o no se guarde nada, el consecutivo por negocio, incluso con cobros simultáneos,
 * los precios copiados a cada línea, que todo filtre por negocio, que el listado
 * pagine y traiga los productos y el pago de cada orden, y que dos cajeros
 * cambiando la misma orden a la vez no la pisen.
 *
 * Corren sobre una base temporal con el esquema real de db/init.sql, que se crea
 * al empezar y se borra al terminar. Necesitan el contenedor de Postgres arriba.
 */

const TENANT_A = '11111111-1111-4111-8111-111111111111';
const TENANT_B = '22222222-2222-4222-8222-222222222222';

const USER_A = 'a0000000-0000-4000-8000-000000000001';
const USER_B = 'b0000000-0000-4000-8000-000000000001';
/** Cajera de Norte, dueña de la caja CASH_NORTE. */
const USER_NORTE = 'a0000000-0000-4000-8000-000000000002';
/** Cajero de Sur, sin caja abierta. Sirve para probar el 1506. */
const USER_SUR = 'a0000000-0000-4000-8000-000000000003';

/** Centro y Norte tienen caja abierta; Sur no. */
const BRANCH_CENTRO = 'a1000000-0000-4000-8000-000000000001';
const BRANCH_NORTE = 'a1000000-0000-4000-8000-000000000002';
const BRANCH_SUR = 'a1000000-0000-4000-8000-000000000003';
const BRANCH_OF_B = 'b1000000-0000-4000-8000-000000000001';

const CASH_CENTRO = 'a2000000-0000-4000-8000-000000000001';
const CASH_NORTE = 'a2000000-0000-4000-8000-000000000002';
const CASH_OF_B = 'b2000000-0000-4000-8000-000000000001';

const BURGER = 'a3000000-0000-4000-8000-000000000001';
const SODA = 'a3000000-0000-4000-8000-000000000002';
const INACTIVE_PRODUCT = 'a3000000-0000-4000-8000-000000000003';
const PRODUCT_OF_B = 'b3000000-0000-4000-8000-000000000001';

const ORDER_OF_B = 'b4000000-0000-4000-8000-000000000001';

const CASHIER_ROLE = '550e8400-e29b-41d4-a716-446655440005';

/** Los usuarios que puede simular el guardia. Cada uno pertenece a su sucursal. */
const TEST_USERS = {
    centro: { userId: USER_A, tenantId: TENANT_A, branchId: BRANCH_CENTRO, rolCode: RolCodeEnum.Cashier, sessionId: 'ses-1' },
    norte: { userId: USER_NORTE, tenantId: TENANT_A, branchId: BRANCH_NORTE, rolCode: RolCodeEnum.Cashier, sessionId: 'ses-2' },
    sur: { userId: USER_SUR, tenantId: TENANT_A, branchId: BRANCH_SUR, rolCode: RolCodeEnum.Cashier, sessionId: 'ses-3' },
    /** Cocina de Norte. Solo sirve para probar el rol: se rechaza antes de tocar la base. */
    cocinaNorte: { userId: USER_NORTE, tenantId: TENANT_A, branchId: BRANCH_NORTE, rolCode: RolCodeEnum.Kitchen, sessionId: 'ses-4' },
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

        // Si el encabezado no llega o no corresponde a nadie, se usa la cajera de Centro.
        req.user = typeof requested === 'string' && requested in TEST_USERS
            ? TEST_USERS[requested as TestUser]
            : TEST_USERS.centro;

        return true;
    }
}

const ORDER_BODY = {
    branchId: BRANCH_CENTRO,
    customerName: 'Camila',
    items: [
        { productId: BURGER, quantity: 2, notes: 'sin cebolla' },
        { productId: SODA, quantity: 1 },
    ],
};

/** Total de ORDER_BODY: 2 × 18000 + 1 × 4500 = 40500. Con 50000 en efectivo las vueltas son 9500. */
const CASH_PAYMENT = { method: 'CASH', amountReceived: '50000' };

interface OrderRow {
    order_id: string;
    order_number: number;
    cash_session_id: string;
    created_by: string;
    fulfillment_status: string;
    total: string;
}

interface ItemRow {
    product_name: string;
    unit_price: string;
    quantity: number;
    line_total: string;
    notes: string | null;
}

interface PaymentRow {
    order_id: string;
    cash_session_id: string;
    status: string;
    method: string;
    amount: string;
    amount_received: string | null;
    change_given: string | null;
    reference: string | null;
    created_by: string;
}

interface StatusRow {
    fulfillment_status: string;
    ready_by: string | null;
    ready_at: Date | null;
    delivered_by: string | null;
    delivered_at: Date | null;
    cancelled_by: string | null;
    cancelled_at: Date | null;
    cancel_reason: string | null;
}

interface ListedOrder {
    orderId: string;
    orderNumber: number;
    branchId: string;
    items: Array<{ productName: string }>;
}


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
         VALUES ($1, $5, 'Centro', 'Calle 1', '3000000001', 'Cali', 'Valle'),
                ($2, $5, 'Norte', 'Calle 2', '3000000002', 'Cali', 'Valle'),
                ($3, $5, 'Sur', 'Calle 3', '3000000003', 'Cali', 'Valle'),
                ($4, $6, 'Centro B', 'Calle 4', '3000000004', 'Bogotá', 'Cundinamarca')`,
        [BRANCH_CENTRO, BRANCH_NORTE, BRANCH_SUR, BRANCH_OF_B, TENANT_A, TENANT_B],
    );

    await db.query(
        `INSERT INTO users (user_id, tenant_id, branch_id, rol_id, username, password, first_name, first_last_name, birth_date, sex)
         VALUES ($1, $3, $4, $6, 'cajero.a', 'hash', 'Laura', 'Gómez', '1996-03-14', 'FEMALE'),
                ($2, $5, $7, $6, 'cajero.b', 'hash', 'Sofía', 'Arango', '1997-01-29', 'FEMALE'),
                ($8, $3, $9, $6, 'cajero.norte', 'hash', 'Valentina', 'Ríos', '1995-07-02', 'FEMALE'),
                ($10, $3, $11, $6, 'cajero.sur', 'hash', 'Mateo', 'López', '1998-11-20', 'MALE')`,
        [USER_A, USER_B, TENANT_A, BRANCH_CENTRO, TENANT_B, CASHIER_ROLE, BRANCH_OF_B, USER_NORTE, BRANCH_NORTE, USER_SUR, BRANCH_SUR],
    );

    // Cada caja la abrió la cajera de su sucursal. Sur no tiene caja abierta.
    await db.query(
        `INSERT INTO cash_sessions (cash_session_id, tenant_id, branch_id, status, opening_amount, opened_by, opened_at)
         VALUES ($1, $4, $5, 'OPEN', 100000, $7, NOW()),
                ($2, $4, $6, 'OPEN', 100000, $11, NOW()),
                ($3, $8, $9, 'OPEN', 100000, $10, NOW())`,
        [CASH_CENTRO, CASH_NORTE, CASH_OF_B, TENANT_A, BRANCH_CENTRO, BRANCH_NORTE, USER_A, TENANT_B, BRANCH_OF_B, USER_B, USER_NORTE],
    );

    await db.query(
        `INSERT INTO product_category (category_id, tenant_id, name)
         VALUES ('a5000000-0000-4000-8000-000000000001', $1, 'Comidas'),
                ('b5000000-0000-4000-8000-000000000001', $2, 'Comidas')`,
        [TENANT_A, TENANT_B],
    );

    await db.query(
        `INSERT INTO product (product_id, tenant_id, product_category_id, product_name, product_base_price, product_cost, profit_margin, product_status, product_sku_seq)
         VALUES ($1, $5, 'a5000000-0000-4000-8000-000000000001', 'Hamburguesa', 18000, 9000, 30, 'ACTIVE', 'SKU-A-1'),
                ($2, $5, 'a5000000-0000-4000-8000-000000000001', 'Gaseosa', 4500, 2000, 30, 'ACTIVE', 'SKU-A-2'),
                ($3, $5, 'a5000000-0000-4000-8000-000000000001', 'Perro caliente', 12000, 6000, 30, 'INACTIVE', 'SKU-A-3'),
                ($4, $6, 'b5000000-0000-4000-8000-000000000001', 'Arepa', 8000, 3000, 30, 'ACTIVE', 'SKU-B-1')`,
        [BURGER, SODA, INACTIVE_PRODUCT, PRODUCT_OF_B, TENANT_A, TENANT_B],
    );
};


describe('Órdenes contra Postgres (e2e)', () => {
    let app: INestApplication;
    let db: TemporaryDatabase;

    beforeAll(async () => {
        db = await createTemporaryDatabase('komi_e2e_orders');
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

    beforeEach(async () => {
        await db.query('DELETE FROM payments');
        await db.query('DELETE FROM order_items');
        await db.query('DELETE FROM orders');
        await db.query('DELETE FROM tenant_order_counters');
    });


    const http = () => request(app.getHttpServer());

    /** El cobro de la caja. Por defecto lo hace la cajera de Centro, en efectivo y con 50000 recibidos. */
    const checkout = (body: Record<string, unknown> = {}, user: TestUser = 'centro') =>
        http().post('/orders/checkout').set('x-test-user', user).send({ ...ORDER_BODY, ...CASH_PAYMENT, ...body });

    const list = (query: Record<string, string | number> = {}) =>
        http().get('/orders/list').query(query);

    const changeStatus = (body: Record<string, unknown>) =>
        http().patch('/orders/status').send(body);

    const listPayments = (query: Record<string, string | number> = {}) =>
        http().get('/payments/list').query(query);

    /** Cobra una orden y devuelve su id. Queda pendiente y pagada. */
    const createPaidOrder = async (): Promise<string> => {
        const { body } = await checkout().expect(201);

        return body.content.orderId;
    };

    /**
     * Orden por cobrar escrita directo en la base. Ningún endpoint de esta entrega crea órdenes
     * sin pago; es el estado en que las dejará el mesero, y aquí sirve para probar cancelar.
     */
    const insertUnpaidOrder = async (orderNumber = 900): Promise<string> => {
        const [row] = await db.query<{ order_id: string }>(
            `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
             VALUES (gen_random_uuid(), $1, $2, $3, $4, 'PENDING', 'UNPAID', 18000, $5)
             RETURNING order_id`,
            [TENANT_A, BRANCH_CENTRO, CASH_CENTRO, orderNumber, USER_A],
        );

        return row!.order_id;
    };

    const statusInDb = async (orderId: string): Promise<StatusRow> => {
        const [row] = await db.query<StatusRow>(
            `SELECT fulfillment_status, ready_by, ready_at, delivered_by, delivered_at, cancelled_by, cancelled_at, cancel_reason
             FROM orders WHERE order_id = $1`,
            [orderId],
        );

        return row!;
    };

    const ordersInDb = () =>
        db.query<OrderRow>(
            'SELECT order_id, order_number, cash_session_id, created_by, fulfillment_status, total FROM orders ORDER BY order_number'
        );

    const paymentsInDb = () =>
        db.query<PaymentRow>(
            `SELECT order_id, cash_session_id, status, method, amount, amount_received, change_given, reference, created_by
             FROM payments ORDER BY created_at`
        );

    /** Orden del negocio B escrita directo en la base: el token es siempre del A. */
    const insertOrderOfB = async () => {
        await db.query(
            `INSERT INTO orders (order_id, tenant_id, branch_id, cash_session_id, order_number, fulfillment_status, payment_status, total, created_by)
             VALUES ($1, $2, $3, $4, 1, 'PENDING', 'PAID', 8000, $5)`,
            [ORDER_OF_B, TENANT_B, BRANCH_OF_B, CASH_OF_B, USER_B],
        );
        await db.query(
            `INSERT INTO order_items (order_item_id, order_id, product_id, product_name, unit_price, quantity, line_total)
             VALUES ('b6000000-0000-4000-8000-000000000001', $1, $2, 'Arepa', 8000, 1, 8000)`,
            [ORDER_OF_B, PRODUCT_OF_B],
        );
    };


    describe('cobrar', () => {
        it('guarda la orden pendiente y su pago juntos, y responde el número y las vueltas', async () => {
            const { body } = await checkout().expect(201);

            expect(body).toMatchObject({ status: 'SUCCESS', message: 'Venta registrada exitosamente.' });
            expect(body.content).toEqual({
                orderId: expect.any(String),
                orderNumber: 1,
                total: '40500.00',
                changeGiven: '9500.00',
            });

            const [order] = await ordersInDb();
            expect(order).toMatchObject({
                order_id: body.content.orderId,
                order_number: 1,
                cash_session_id: CASH_CENTRO,
                created_by: USER_A,
                fulfillment_status: 'PENDING',
                total: '40500.00',
            });

            expect(await paymentsInDb()).toEqual([{
                order_id: body.content.orderId,
                cash_session_id: CASH_CENTRO,
                status: 'PAID',
                method: 'CASH',
                amount: '40500.00',
                amount_received: '50000.00',
                change_given: '9500.00',
                reference: null,
                created_by: USER_A,
            }]);
        });

        it('copia el precio y el nombre del producto a cada línea', async () => {
            const orderId = await createPaidOrder();

            const items = await db.query<ItemRow>(
                `SELECT product_name, unit_price, quantity, line_total, notes
                 FROM order_items WHERE order_id = $1 ORDER BY product_name`,
                [orderId],
            );
            expect(items).toEqual([
                { product_name: 'Gaseosa', unit_price: '4500.00', quantity: 1, line_total: '4500.00', notes: null },
                { product_name: 'Hamburguesa', unit_price: '18000.00', quantity: 2, line_total: '36000.00', notes: 'sin cebolla' },
            ]);
        });

        it('con tarjeta guarda la referencia y no hay vueltas', async () => {
            const { body } = await checkout({ method: 'DEBIT_CARD', amountReceived: undefined, reference: 'APR-123' }).expect(201);

            expect(body.content.changeGiven).toBeNull();
            expect(await paymentsInDb()).toMatchObject([
                { method: 'DEBIT_CARD', amount: '40500.00', amount_received: null, change_given: null, reference: 'APR-123' },
            ]);
        });

        it('numera las órdenes con un consecutivo del negocio, compartido entre sucursales', async () => {
            await checkout().expect(201);
            await checkout({ branchId: BRANCH_NORTE }, 'norte').expect(201);
            await checkout().expect(201);

            const orders = await ordersInDb();
            expect(orders.map((order) => order.order_number)).toEqual([1, 2, 3]);
        });

        it('no repite números cuando llegan varios cobros al mismo tiempo', async () => {
            const responses = await Promise.all(Array.from({ length: 5 }, () => checkout()));

            expect(responses.map((response) => response.status)).toEqual([201, 201, 201, 201, 201]);

            const orders = await ordersInDb();
            expect(orders.map((order) => order.order_number)).toEqual([1, 2, 3, 4, 5]);
            expect(await paymentsInDb()).toHaveLength(5);
        });

        it('si el efectivo no alcanza no guarda nada y no gasta número: 1555', async () => {
            const response = await checkout({ amountReceived: '20000' });

            expect([response.status, response.body.code]).toEqual([400, '1555']);
            expect(await ordersInDb()).toEqual([]);
            expect(await paymentsInDb()).toEqual([]);

            const { body } = await checkout().expect(201);
            expect(body.content.orderNumber).toBe(1);
        });

        it.each([
            ['lo recibido con transferencia', { method: 'TRANSFER', amountReceived: '50000' }],
            ['una referencia con efectivo', { reference: 'APR-123' }],
        ])('rechaza %s sin guardar nada: 1556', async (_, body) => {
            const response = await checkout(body);

            expect([response.status, response.body.code]).toEqual([400, '1556']);
            expect(await ordersInDb()).toEqual([]);
            expect(await paymentsInDb()).toEqual([]);
        });

        it('rechaza el cobro de quien no tiene una caja abierta: 1506', async () => {
            const response = await checkout({ branchId: BRANCH_SUR }, 'sur');

            expect([response.status, response.body.code]).toEqual([409, '1506']);
            expect(await ordersInDb()).toEqual([]);
        });

        it('rechaza el cobro en una sucursal distinta a la de su caja: 1507', async () => {
            // La cajera de Centro intenta cobrar en Norte, que tiene caja abierta pero no es la suya.
            const response = await checkout({ branchId: BRANCH_NORTE });

            expect([response.status, response.body.code]).toEqual([409, '1507']);
            expect(await ordersInDb()).toEqual([]);
        });

        it('rechaza una sucursal de otro negocio: 1207', async () => {
            const response = await checkout({ branchId: BRANCH_OF_B });

            expect([response.status, response.body.code]).toEqual([404, '1207']);
            expect(await ordersInDb()).toEqual([]);
        });

        it.each([
            ['un producto inactivo', INACTIVE_PRODUCT],
            ['un producto de otro negocio', PRODUCT_OF_B],
        ])('rechaza %s: 1522', async (_, productId) => {
            const response = await checkout({ items: [{ productId, quantity: 1 }] });

            expect([response.status, response.body.code]).toEqual([400, '1522']);
            expect(await ordersInDb()).toEqual([]);
        });

        it.each([
            ['el tenantId en el body', { tenantId: TENANT_B }],
            ['una orden sin productos', { items: [] }],
            ['una cantidad de cero', { items: [{ productId: BURGER, quantity: 0 }] }],
            ['un método de pago que no existe', { method: 'BITCOIN' }],
            ['un monto recibido que no es un número', { amountReceived: 'mucho' }],
        ])('rechaza %s antes de llegar al caso de uso', async (_, body) => {
            const response = await checkout(body);

            expect([response.status, response.body.code]).toEqual([400, '1000']);
            expect(await ordersInDb()).toEqual([]);
        });
    });


    describe('listar', () => {
        it('lista solo las órdenes del negocio, de la más nueva a la más antigua y con sus productos', async () => {
            await insertOrderOfB();
            await checkout().expect(201);
            await checkout({ items: [{ productId: SODA, quantity: 3 }], amountReceived: '13500' }).expect(201);

            const { body } = await list().expect(200);

            expect(body.content).toMatchObject({ pageNumber: 1, pageSize: 20, total: 2 });

            const rows: ListedOrder[] = body.content.rows;
            expect(rows.map((row) => row.orderNumber)).toEqual([2, 1]);
            expect(rows[0]!.items.map((item) => item.productName)).toEqual(['Gaseosa']);
            expect(rows[1]!.items.map((item) => item.productName).sort()).toEqual(['Gaseosa', 'Hamburguesa']);
        });

        it('cada orden trae su pago, o null si está por cobrar', async () => {
            await insertUnpaidOrder();
            await checkout().expect(201);

            const { body } = await list().expect(200);

            const byNumber = new Map(body.content.rows.map((row: ListedOrder & { payment: unknown }) => [row.orderNumber, row]));
            expect(byNumber.get(1)).toMatchObject({ payment: { method: 'CASH', amount: '40500.00' } });
            expect(byNumber.get(900)).toMatchObject({ payment: null });
        });

        it('pagina', async () => {
            await checkout().expect(201);
            await checkout().expect(201);
            await checkout().expect(201);

            const { body } = await list({ pageNumber: 2, pageSize: 2 }).expect(200);

            expect(body.content.total).toBe(3);
            expect(body.content.rows.map((row: ListedOrder) => row.orderNumber)).toEqual([1]);
        });

        it('filtra por sucursal', async () => {
            await checkout().expect(201);
            await checkout({ branchId: BRANCH_NORTE }, 'norte').expect(201);

            const { body } = await list({ branchId: BRANCH_NORTE }).expect(200);

            expect(body.content.total).toBe(1);
            expect(body.content.rows[0]).toMatchObject({ orderNumber: 2, branchId: BRANCH_NORTE });
        });

        it('filtra por estado del pedido', async () => {
            await checkout().expect(201);
            await checkout().expect(201);
            await db.query(`UPDATE orders SET fulfillment_status = 'READY' WHERE order_number = 2`);

            const ready = await list({ fulfillmentStatus: 'READY' }).expect(200);
            const pending = await list({ fulfillmentStatus: 'PENDING' }).expect(200);

            expect(ready.body.content.rows.map((row: ListedOrder) => row.orderNumber)).toEqual([2]);
            expect(pending.body.content.rows.map((row: ListedOrder) => row.orderNumber)).toEqual([1]);
        });

        it('una página sin resultados sale como INFO', async () => {
            const { body } = await list().expect(200);

            expect(body).toMatchObject({ status: 'INFO', content: null });
        });

        it('rechaza filtrar por una sucursal de otro negocio: 1207', async () => {
            const response = await list({ branchId: BRANCH_OF_B });

            expect([response.status, response.body.code]).toEqual([404, '1207']);
        });

        it('rechaza un estado que no existe: 1000', async () => {
            const response = await list({ fulfillmentStatus: 'COOKING' });

            expect([response.status, response.body.code]).toEqual([400, '1000']);
        });
    });


    describe('consultar por id', () => {
        it('con orderId responde esa orden sola, con sus productos y su pago', async () => {
            const orderId = await createPaidOrder();

            const { body } = await list({ orderId }).expect(200);

            expect(body.content).toMatchObject({
                orderId,
                tenantId: TENANT_A,
                orderNumber: 1,
                customerName: 'Camila',
                total: '40500.00',
                payment: { method: 'CASH', amount: '40500.00', changeGiven: '9500.00', paidBy: USER_A },
            });
            expect(body.content).not.toHaveProperty('rows');
            expect(body.content).toMatchObject({
                paymentStatus: 'PAID',
                cashSessionId: CASH_CENTRO,
                payment: { cashSessionId: CASH_CENTRO },
            });
            expect(body.content.items).toHaveLength(2);
        });

        it('una orden por cobrar sale sin pago', async () => {
            const orderId = await insertUnpaidOrder();

            const { body } = await list({ orderId }).expect(200);

            expect(body.content).toMatchObject({ fulfillmentStatus: 'PENDING', paymentStatus: 'UNPAID', payment: null });
        });

        it.each([
            ['una orden de otro negocio', ORDER_OF_B],
            ['un id que no existe', 'c0000000-0000-4000-8000-000000000001'],
        ])('responde 1520 para %s', async (_, orderId) => {
            await insertOrderOfB();

            const response = await list({ orderId });

            expect([response.status, response.body.code]).toEqual([404, '1520']);
        });

        it('rechaza un orderId que no es UUID: 1000', async () => {
            const response = await list({ orderId: 'abc' });

            expect([response.status, response.body.code]).toEqual([400, '1000']);
        });
    });


    describe('cambiar estado', () => {
        it('marca como lista una orden pendiente y guarda quién lo hizo', async () => {
            const orderId = await createPaidOrder();

            const { body } = await changeStatus({ orderId, status: 'READY' }).expect(200);

            expect(body).toMatchObject({ status: 'SUCCESS', message: 'Estado de la orden actualizado exitosamente.' });
            expect(await statusInDb(orderId)).toMatchObject({
                fulfillment_status: 'READY',
                ready_by: USER_A,
                ready_at: expect.any(Date),
                delivered_at: null,
                cancelled_at: null,
            });
        });

        it('entrega una orden lista', async () => {
            const orderId = await createPaidOrder();
            await changeStatus({ orderId, status: 'READY' }).expect(200);

            await changeStatus({ orderId, status: 'DELIVERED' }).expect(200);

            expect(await statusInDb(orderId)).toMatchObject({
                fulfillment_status: 'DELIVERED',
                ready_by: USER_A,
                delivered_by: USER_A,
                delivered_at: expect.any(Date),
            });
        });

        it('cancela una orden por cobrar con su motivo', async () => {
            const orderId = await insertUnpaidOrder();

            await changeStatus({ orderId, status: 'CANCELLED', reason: '  El cliente se fue  ' }).expect(200);

            expect(await statusInDb(orderId)).toMatchObject({
                fulfillment_status: 'CANCELLED',
                cancelled_by: USER_A,
                cancelled_at: expect.any(Date),
                cancel_reason: 'El cliente se fue',
            });
        });

        it('rechaza cancelar sin motivo: 1528', async () => {
            const orderId = await insertUnpaidOrder();

            const response = await changeStatus({ orderId, status: 'CANCELLED' });

            expect([response.status, response.body.code]).toEqual([400, '1528']);
            expect((await statusInDb(orderId)).fulfillment_status).toBe('PENDING');
        });

        it.each([
            ['pendiente', []],
            ['lista', ['READY']],
        ])('rechaza cancelar una orden %s, porque ya está pagada: 1526', async (_, steps) => {
            const orderId = await createPaidOrder();
            for (const status of steps) {
                await changeStatus({ orderId, status }).expect(200);
            }
            const before = (await statusInDb(orderId)).fulfillment_status;

            const response = await changeStatus({ orderId, status: 'CANCELLED', reason: 'El cliente se fue' });

            expect([response.status, response.body.code]).toEqual([409, '1526']);
            expect((await statusInDb(orderId)).fulfillment_status).toBe(before);
        });

        it('rechaza marcar lista una orden por cobrar: 1524', async () => {
            const orderId = await insertUnpaidOrder();

            const response = await changeStatus({ orderId, status: 'READY' });

            expect([response.status, response.body.code]).toEqual([409, '1524']);
            expect((await statusInDb(orderId)).fulfillment_status).toBe('PENDING');
        });

        it('entrega directo una orden pendiente, sin pasar por lista', async () => {
            const orderId = await createPaidOrder();

            await changeStatus({ orderId, status: 'DELIVERED' }).expect(200);

            expect(await statusInDb(orderId)).toMatchObject({
                fulfillment_status: 'DELIVERED',
                ready_by: null,
                ready_at: null,
                delivered_by: USER_A,
                delivered_at: expect.any(Date),
            });
        });

        it('rechaza entregar una orden por cobrar: 1524', async () => {
            const orderId = await insertUnpaidOrder();

            const response = await changeStatus({ orderId, status: 'DELIVERED' });

            expect([response.status, response.body.code]).toEqual([409, '1524']);
            expect((await statusInDb(orderId)).fulfillment_status).toBe('PENDING');
        });

        it('rechaza entregar otra vez una orden entregada: 1524', async () => {
            const orderId = await createPaidOrder();
            await changeStatus({ orderId, status: 'DELIVERED' }).expect(200);

            const response = await changeStatus({ orderId, status: 'DELIVERED' });

            expect([response.status, response.body.code]).toEqual([409, '1524']);
        });

        it('si dos cajeros la entregan al mismo tiempo, solo uno lo logra: 1524', async () => {
            const orderId = await createPaidOrder();

            const responses = await Promise.all([
                changeStatus({ orderId, status: 'DELIVERED' }),
                changeStatus({ orderId, status: 'DELIVERED' }),
            ]);

            expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
            expect(responses.find((response) => response.status === 409)!.body.code).toBe('1524');
            expect((await statusInDb(orderId)).fulfillment_status).toBe('DELIVERED');
        });

        it('si dos cajeros la cambian al mismo tiempo, solo uno lo logra: 1524', async () => {
            const orderId = await createPaidOrder();

            const responses = await Promise.all([
                changeStatus({ orderId, status: 'READY' }),
                changeStatus({ orderId, status: 'READY' }),
            ]);

            const statuses = responses.map((response) => response.status).sort();
            expect(statuses).toEqual([200, 409]);
            expect(responses.find((response) => response.status === 409)!.body.code).toBe('1524');
            expect(await statusInDb(orderId)).toMatchObject({ fulfillment_status: 'READY', ready_by: USER_A });
        });

        it('responde 1520 para una orden de otro negocio y no la toca', async () => {
            await insertOrderOfB();

            const response = await changeStatus({ orderId: ORDER_OF_B, status: 'READY' });

            expect([response.status, response.body.code]).toEqual([404, '1520']);
            expect((await statusInDb(ORDER_OF_B)).fulfillment_status).toBe('PENDING');
        });

        it.each([
            ['pendiente a una orden pendiente', 'PENDING', []],
            ['pendiente a una orden lista', 'PENDING', ['READY']],
        ])('rechaza poner %s con 1524 y su mensaje, sin tocar la orden', async (_, status, steps) => {
            const orderId = await createPaidOrder();
            for (const step of steps) {
                await changeStatus({ orderId, status: step }).expect(200);
            }
            const before = (await statusInDb(orderId)).fulfillment_status;

            const response = await changeStatus({ orderId, status });

            expect(response.status).toBe(409);
            expect(response.body).toMatchObject({ code: '1524', message: expect.stringContaining('no puede pasar a ese estado') });
            expect((await statusInDb(orderId)).fulfillment_status).toBe(before);
        });

        it.each([
            ['un estado que no existe', { status: 'COOKING' }],
            ['un orderId que no es UUID', { orderId: 'abc', status: 'READY' }],
            ['un motivo de más de 200 caracteres', { status: 'CANCELLED', reason: 'a'.repeat(201) }],
            ['el tenantId en el body', { status: 'READY', tenantId: TENANT_B }],
        ])('rechaza %s antes de llegar al caso de uso: 1000', async (_, body) => {
            const orderId = await createPaidOrder();

            const response = await changeStatus({ orderId, ...body });

            expect([response.status, response.body.code]).toEqual([400, '1000']);
            expect((await statusInDb(orderId)).fulfillment_status).toBe('PENDING');
        });
    });


    describe('pagos', () => {
        it('lista los pagos del negocio, que solo se crean cobrando', async () => {
            const orderId = await createPaidOrder();

            const { body } = await listPayments().expect(200);

            expect(body.content.total).toBe(1);
            expect(body.content.rows[0]).toMatchObject({
                orderId,
                tenantId: TENANT_A,
                cashSessionId: CASH_CENTRO,
                method: 'CASH',
                amount: '40500.00',
                changeGiven: '9500.00',
            });
        });

        it('filtra por caja', async () => {
            await checkout().expect(201);
            await checkout({ branchId: BRANCH_NORTE }, 'norte').expect(201);

            const { body } = await listPayments({ cashSessionId: CASH_NORTE }).expect(200);

            expect(body.content.total).toBe(1);
            expect(body.content.rows[0]).toMatchObject({ cashSessionId: CASH_NORTE });
        });

        it('ya no se puede registrar un pago suelto', async () => {
            const orderId = await insertUnpaidOrder();

            await http().post('/payments/create').send({ orderId, ...CASH_PAYMENT }).expect(404);

            expect(await paymentsInDb()).toEqual([]);
        });
    });

    describe('listar por estado de pago', () => {
        /** Tres órdenes, una de cada caso: retenida sin pagar, cobrada en un paso y retenida ya cancelada. */
        const createOneOfEach = async () => {
            const retained = await insertUnpaidOrder(900);
            const { body } = await checkout().expect(201);
            const cancelled = await insertUnpaidOrder(901);
            await changeStatus({ orderId: cancelled, status: 'CANCELLED', reason: 'El cliente se fue' }).expect(200);

            return { retained, paid: body.content.orderId as string, cancelled };
        };

        const idsOf = (rows: Array<{ orderId: string }>) => rows.map((row) => row.orderId).sort();

        it('por cobrar trae las que no están pagadas, sin las canceladas', async () => {
            const { retained } = await createOneOfEach();

            const { body } = await list({ paymentStatus: 'UNPAID' }).expect(200);

            expect(idsOf(body.content.rows)).toEqual([retained]);
            expect(body.content.total).toBe(1);
        });

        it('cada orden trae su estado de pago', async () => {
            const { retained, paid } = await createOneOfEach();

            const { body } = await list().expect(200);
            const byId = new Map(body.content.rows.map((row: { orderId: string }) => [row.orderId, row]));

            expect(byId.get(retained)).toMatchObject({ paymentStatus: 'UNPAID' });
            expect(byId.get(paid)).toMatchObject({ paymentStatus: 'PAID', cashSessionId: CASH_CENTRO });
        });

        it('pagadas trae solo las cobradas', async () => {
            const { paid } = await createOneOfEach();

            const { body } = await list({ paymentStatus: 'PAID' }).expect(200);

            expect(idsOf(body.content.rows)).toEqual([paid]);
        });

        it('se combina con la sucursal y con el estado de preparación', async () => {
            const { retained } = await createOneOfEach();

            const centro = await list({ paymentStatus: 'UNPAID', branchId: BRANCH_CENTRO }).expect(200);
            const norte = await list({ paymentStatus: 'UNPAID', branchId: BRANCH_NORTE }).expect(200);
            const inKitchen = await list({ paymentStatus: 'UNPAID', fulfillmentStatus: 'PENDING' }).expect(200);

            expect(idsOf(centro.body.content.rows)).toEqual([retained]);
            expect(norte.body.content).toBeNull();
            expect(idsOf(inKitchen.body.content.rows)).toEqual([retained]);
        });

        it('si se pide un estado de preparación, manda ese: sin pagar y canceladas trae las canceladas', async () => {
            const { cancelled } = await createOneOfEach();

            const { body } = await list({ paymentStatus: 'UNPAID', fulfillmentStatus: 'CANCELLED' }).expect(200);

            expect(idsOf(body.content.rows)).toEqual([cancelled]);
        });

        it('rechaza un estado de pago que no existe: 1000', async () => {
            const response = await list({ paymentStatus: 'VOIDED' });

            expect([response.status, response.body.code]).toEqual([400, '1000']);
        });
    });
});
