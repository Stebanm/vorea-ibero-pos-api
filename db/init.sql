-- ============================================
-- TABLA DE TENANTS
-- ============================================

CREATE TABLE IF NOT EXISTS tenants (

    tenant_id UUID PRIMARY KEY,
    tenant_name VARCHAR(120) NOT NULL,
    tenant_description VARCHAR(225) NOT NULL,
    tenant_slug VARCHAR(120) NOT NULL,
    tenant_nit VARCHAR(20) NOT NULL,
    tenant_is_active BOOLEAN NOT NULL DEFAULT TRUE,
    tenant_is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    tenant_created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    tenant_updated_at TIMESTAMP NOT NULL DEFAULT NOW()

);

-- ============================================
-- ÍNDICES ÚNICOS PARA TENANTS NO ELIMINADOS
-- ============================================

CREATE UNIQUE INDEX tenants_tenant_slug_unique_active
ON tenants (tenant_slug)
WHERE tenant_is_deleted = FALSE;

CREATE UNIQUE INDEX tenants_tenant_nit_unique_active
ON tenants (tenant_nit)
WHERE tenant_is_deleted = FALSE;

-- ============================================
-- TABLA DE BRANCHES
-- ============================================
-- Una sucursal eliminada no se borra: se marca con branch_is_deleted, porque
-- users, cash_sessions y orders la siguen referenciando.
CREATE TABLE IF NOT EXISTS branches (
    branch_id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    branch_name VARCHAR(120) NOT NULL,
    branch_address VARCHAR(225) NOT NULL,
    branch_phone VARCHAR(20) NOT NULL,
    branch_city VARCHAR(120) NOT NULL,
    branch_department VARCHAR(120) NOT NULL,
    branch_is_active BOOLEAN NOT NULL DEFAULT TRUE,
    branch_is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    branch_created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    branch_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_branch_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- El nombre es único dentro de cada negocio, sin distinguir mayúsculas.
-- Las sucursales eliminadas no cuentan: su nombre queda libre.
CREATE UNIQUE INDEX IF NOT EXISTS uq_branches_name_tenant_lower
ON branches (
    tenant_id,
    LOWER(branch_name)
)
WHERE branch_is_deleted = FALSE;


-- ============================================
-- ROLES Y USUARIOS
-- ============================================
-- Los roles van primero porque los usuarios los referencian.


-- ============================================
-- TABLA DE ROLES
-- ============================================
CREATE TABLE IF NOT EXISTS roles (
    rol_id UUID PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(20) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================
-- ROLES FIJOS DEL SISTEMA
-- ============================================
-- Los códigos son los mismos de RolCodeEnum. Cuáles son administrativos y
-- cuáles operativos lo decide el dominio, no la base.
--
-- Ids fijos para que volver a correr el archivo no duplique nada.
INSERT INTO roles (rol_id, code, name)
VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'OWNER', 'Dueño'),
    ('550e8400-e29b-41d4-a716-446655440002', 'ADMIN', 'Administrador'),
    ('550e8400-e29b-41d4-a716-446655440003', 'SUPERVISOR', 'Supervisor'),
    ('550e8400-e29b-41d4-a716-446655440005', 'CASHIER', 'Cajero'),
    ('550e8400-e29b-41d4-a716-446655440006', 'WAITER', 'Mesero'),
    ('550e8400-e29b-41d4-a716-446655440007', 'KITCHEN', 'Cocina')
ON CONFLICT (rol_id) DO NOTHING;


-- ============================================
-- TIPO ENUM PARA EL SEXO DEL USUARIO
-- ============================================
-- El nombre del tipo sigue la convención de TypeORM
-- (<tabla>_<columna>_enum) para que coincida con el modelo.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_type WHERE typname = 'users_sex_enum'
    ) THEN
        CREATE TYPE users_sex_enum AS ENUM ('MALE', 'FEMALE');
    END IF;
END
$$;


-- ============================================
-- TABLA DE USERS
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY,

    tenant_id UUID NOT NULL,

    -- Los roles operativos llevan sucursal y los administrativos no. Esa regla
    -- la valida el dominio al crear y al reasignar el usuario; aquí la columna
    -- solo admite las dos formas.
    branch_id UUID NULL,

    rol_id UUID NOT NULL,

    -- Nombre de usuario con el que se inicia sesión
    username VARCHAR(30) NOT NULL,

    email VARCHAR(120) NULL,

    -- Hash de la contraseña, nunca el texto plano
    password VARCHAR(255) NOT NULL,

    -- El segundo nombre y el segundo apellido son opcionales
    first_name VARCHAR(30) NOT NULL,
    second_name VARCHAR(30) NULL,
    first_last_name VARCHAR(30) NOT NULL,
    second_last_name VARCHAR(30) NULL,

    birth_date DATE NOT NULL,
    sex users_sex_enum NOT NULL,
    phone VARCHAR(20) NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_users_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants(tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_users_branch
        FOREIGN KEY (branch_id)
        REFERENCES branches(branch_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_users_rol
        FOREIGN KEY (rol_id)
        REFERENCES roles(rol_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_users_tenant
    ON users (tenant_id);

CREATE INDEX IF NOT EXISTS idx_users_branch
    ON users (branch_id);

CREATE INDEX IF NOT EXISTS idx_users_rol
    ON users (rol_id);

-- Usuarios activos de una sucursal
CREATE INDEX IF NOT EXISTS idx_users_tenant_branch_active
    ON users (tenant_id, branch_id)
    WHERE is_active;

-- El correo no se repite dentro del negocio, sin importar mayúsculas.
-- Como es opcional, solo se indexan los usuarios que lo tienen.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_tenant_lower
    ON users (tenant_id, LOWER(email))
    WHERE email IS NOT NULL;

-- El nombre de usuario no se repite dentro del negocio, sin importar mayúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_tenant_lower
    ON users (tenant_id, LOWER(username));


-- --------------------------------------------------------------------------
-- Secuencia para el consecutivo del SKU de los productos (PRD-0001, PRD-0002, ...)
-- --------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS product_sku_seq START 1;


-- ============================================
-- CATEGORÍAS Y PRODUCTOS
-- ============================================
-- Las categorías van primero porque los productos las referencian.


-- ============================================
-- TABLA DE CATEGORÍAS DE PRODUCTO
-- ============================================
CREATE TABLE IF NOT EXISTS product_category (
    category_id UUID PRIMARY KEY,

    tenant_id UUID NOT NULL
        REFERENCES tenants(tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    name VARCHAR(40) NOT NULL,
    description VARCHAR(250),
    status VARCHAR(12) NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED', 'DELETED')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_category_tenant
    ON product_category (tenant_id);

-- El nombre no se repite dentro del negocio, sin importar mayúsculas.
-- Las eliminadas no cuentan, así el nombre queda libre para reusarlo.
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_category_name_tenant_lower
    ON product_category (tenant_id, LOWER(name))
    WHERE status <> 'DELETED';


-- ============================================
-- SECUENCIA PARA SKU DE PRODUCTOS
-- ============================================
CREATE SEQUENCE IF NOT EXISTS product_sku_seq
    START WITH 1
    INCREMENT BY 1;


-- ============================================
-- TABLA DE PRODUCTOS
-- ============================================
CREATE TABLE IF NOT EXISTS product (
    product_id UUID PRIMARY KEY,

    tenant_id UUID NOT NULL
        REFERENCES tenants(tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    product_category_id UUID NOT NULL
        REFERENCES product_category(category_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    product_name VARCHAR(120) NOT NULL,
    product_description TEXT,
    product_base_price NUMERIC(12,2) NOT NULL,
    -- El precio tiene que dejar profit_margin sobre este costo; lo valida la API.
    product_cost NUMERIC(12,2) NOT NULL,
    profit_margin NUMERIC(5,2) NOT NULL,
    product_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (product_status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED', 'DELETED')),
    product_img_url TEXT,
    product_sku_seq VARCHAR(50) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_tenant
    ON product (tenant_id);

CREATE INDEX IF NOT EXISTS idx_product_category
    ON product (product_category_id);

CREATE INDEX IF NOT EXISTS idx_product_name
    ON product (product_name);


-- ============================================
-- TABLA DE CASH_SESSIONS
-- ============================================
-- Una sesión es un turno de caja de una sucursal: se abre con un monto inicial
-- y se cierra con el arqueo. Los campos del cierre quedan en NULL mientras la
-- caja esté abierta.
CREATE TABLE IF NOT EXISTS cash_sessions (
    cash_session_id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    branch_id UUID NOT NULL,
    status VARCHAR(12) NOT NULL,
    opening_amount NUMERIC(12, 2) NOT NULL,
    opened_by UUID NOT NULL,
    opened_at TIMESTAMPTZ NOT NULL,
    closed_by UUID NULL,
    closed_at TIMESTAMPTZ NULL,
    expected_amount NUMERIC(12, 2) NULL,
    counted_amount NUMERIC(12, 2) NULL,
    difference NUMERIC(12, 2) NULL,
    notes VARCHAR(250) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_cash_sessions_status
        CHECK (status IN ('OPEN', 'CLOSED')),

    CONSTRAINT fk_cash_session_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_cash_session_branch
        FOREIGN KEY (branch_id)
        REFERENCES branches (branch_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_cash_session_opened_by
        FOREIGN KEY (opened_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_cash_session_closed_by
        FOREIGN KEY (closed_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT
);

-- Una sola caja abierta por sucursal. El caso de uso ya lo revisa, pero si dos
-- peticiones abren la caja al mismo tiempo, la base es la que frena la segunda.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cash_sessions_open_branch
ON cash_sessions (branch_id)
WHERE status = 'OPEN';

-- El listado filtra por negocio y ordena de la más reciente a la más antigua.
CREATE INDEX IF NOT EXISTS idx_cash_sessions_tenant_opened
ON cash_sessions (tenant_id, opened_at DESC);


-- ============================================
-- TABLAS DE ÓRDENES
-- ============================================
-- Una orden es el pedido de un cliente en una sucursal. Se cobra al pedir y queda
-- ligada a la caja de quien la cobra.


-- Un contador por negocio. La aplicación le suma uno dentro de la misma
-- transacción que guarda la orden, así el consecutivo no se repite ni deja huecos.
CREATE TABLE IF NOT EXISTS tenant_order_counters (
    tenant_id UUID PRIMARY KEY,
    last_number INTEGER NOT NULL,

    CONSTRAINT fk_tenant_order_counters_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);


CREATE TABLE IF NOT EXISTS orders (
    order_id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    branch_id UUID NOT NULL,
    cash_session_id UUID NULL,
    order_number INTEGER NOT NULL,
    buzzer_number SMALLINT NULL,
    customer_name VARCHAR(60) NULL,
    notes VARCHAR(250) NULL,
    fulfillment_status VARCHAR(12) NOT NULL,
    payment_status VARCHAR(10) NOT NULL,
    total NUMERIC(12, 2) NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ready_by UUID NULL,
    ready_at TIMESTAMPTZ NULL,
    delivered_by UUID NULL,
    delivered_at TIMESTAMPTZ NULL,
    cancelled_by UUID NULL,
    cancelled_at TIMESTAMPTZ NULL,
    cancel_reason VARCHAR(200) NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- En qué va la preparación. El pago va aparte, en payment_status.
    CONSTRAINT chk_orders_fulfillment_status
        CHECK (fulfillment_status IN ('PENDING', 'READY', 'DELIVERED', 'CANCELLED')),

    -- Si la orden ya está pagada. Es un eje aparte de la preparación.
    CONSTRAINT chk_orders_payment_status
        CHECK (payment_status IN ('UNPAID', 'PAID')),

    -- Una orden pagada siempre tiene la caja que la cobró.
    CONSTRAINT chk_orders_paid_has_cash_session
        CHECK (payment_status <> 'PAID' OR cash_session_id IS NOT NULL),

    CONSTRAINT chk_orders_total
        CHECK (total >= 0),

    CONSTRAINT chk_orders_buzzer_number
        CHECK (buzzer_number BETWEEN 1 AND 99),

    CONSTRAINT fk_orders_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_branch
        FOREIGN KEY (branch_id)
        REFERENCES branches (branch_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_cash_session
        FOREIGN KEY (cash_session_id)
        REFERENCES cash_sessions (cash_session_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_created_by
        FOREIGN KEY (created_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_ready_by
        FOREIGN KEY (ready_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_delivered_by
        FOREIGN KEY (delivered_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_orders_cancelled_by
        FOREIGN KEY (cancelled_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT
);

-- El consecutivo es por negocio y compartido entre sus sucursales.
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_tenant_number
ON orders (tenant_id, order_number);

-- La pantalla del cajero lista por sucursal y estado, de la más antigua a la más nueva.
CREATE INDEX IF NOT EXISTS idx_orders_branch_status_created
ON orders (branch_id, fulfillment_status, created_at);

-- El cierre de caja va a sumar las órdenes de su sesión.
CREATE INDEX IF NOT EXISTS idx_orders_cash_session
ON orders (cash_session_id);

-- Las órdenes por cobrar se buscan por sucursal: en el listado y al cerrar la caja.
CREATE INDEX IF NOT EXISTS idx_orders_branch_payment_status
ON orders (branch_id, payment_status);


-- Cada producto de la orden con el nombre y el precio copiados del momento de
-- la venta, para que el historial no cambie si después se edita el producto.
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    product_id UUID NOT NULL,
    product_name VARCHAR(120) NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    quantity SMALLINT NOT NULL,
    line_total NUMERIC(12, 2) NOT NULL,
    notes VARCHAR(120) NULL,

    CONSTRAINT chk_order_items_quantity
        CHECK (quantity BETWEEN 1 AND 99),

    CONSTRAINT chk_order_items_amounts
        CHECK (unit_price >= 0 AND line_total >= 0),

    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id)
        REFERENCES orders (order_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_order_items_product
        FOREIGN KEY (product_id)
        REFERENCES product (product_id)
        ON DELETE RESTRICT
);

-- Postgres no indexa las llaves foráneas por su cuenta. Sin este índice, cargar
-- los productos de una orden o de una página de órdenes recorre toda la tabla.
CREATE INDEX IF NOT EXISTS idx_order_items_order
ON order_items (order_id);


-- ============================================
-- TABLA DE PAGOS
-- ============================================
-- El pago es parte de la orden: solo se escribe junto con ella, en la misma
-- transacción que la guarda. El módulo de órdenes es su único dueño.

CREATE TABLE IF NOT EXISTS payments (
    payment_id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    branch_id UUID NOT NULL,
    order_id UUID NOT NULL,
    cash_session_id UUID NOT NULL,
    status VARCHAR(12) NOT NULL,
    method VARCHAR(12) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    amount_received NUMERIC(12, 2) NULL,
    change_given NUMERIC(12, 2) NULL,
    reference VARCHAR(40) NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- La anulación ya queda permitida para no tener que tocar la tabla
    CONSTRAINT chk_payments_status
        CHECK (status IN ('PAID', 'VOIDED')),

    CONSTRAINT chk_payments_method
        CHECK (method IN ('CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'TRANSFER')),

    CONSTRAINT chk_payments_amount
        CHECK (amount >= 0),

    -- Lo mismo que revisa el agregado: en efectivo lo recibido cubre el monto y
    -- no hay referencia; con los demás métodos no hay recibido ni vueltas.
    CONSTRAINT chk_payments_details_match_method
        CHECK (
            (method = 'CASH'
                AND amount_received IS NOT NULL
                AND amount_received >= amount
                AND change_given = amount_received - amount
                AND reference IS NULL)
            OR
            (method <> 'CASH'
                AND amount_received IS NULL
                AND change_given IS NULL)
        ),

    CONSTRAINT fk_payments_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_payments_branch
        FOREIGN KEY (branch_id)
        REFERENCES branches (branch_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_payments_order
        FOREIGN KEY (order_id)
        REFERENCES orders (order_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_payments_cash_session
        FOREIGN KEY (cash_session_id)
        REFERENCES cash_sessions (cash_session_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_payments_created_by
        FOREIGN KEY (created_by)
        REFERENCES users (user_id)
        ON DELETE RESTRICT
);

-- Un solo pago vigente por orden. El caso de uso ya lo revisa, pero si
-- cajeros cobran la misma orden a la vez, la base es la que frena el segundo.
-- Un pago anulado no cuenta, así la orden se puede volver a cobrar.
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_order_paid
ON payments (order_id)
WHERE status = 'PAID';

-- El listado filtra por negocio y ordena del más reciente al más antiguo.
CREATE INDEX IF NOT EXISTS idx_payments_tenant_created
ON payments (tenant_id, created_at DESC);

-- El cierre de caja va a sumar los pagos en efectivo de su sesión.
CREATE INDEX IF NOT EXISTS idx_payments_cash_session
ON payments (cash_session_id);


-- ============================================
-- TABLA DE SESIONES
-- ============================================
CREATE TABLE IF NOT EXISTS sessions (
    session_id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    refresh_token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    revocation_reason VARCHAR(20),
    replaced_by_session_id UUID,
    ip_address INET,
    user_agent VARCHAR(512),

    CONSTRAINT chk_sessions_revocation CHECK (
        (revoked_at IS NULL AND revocation_reason IS NULL) OR
        (revoked_at IS NOT NULL AND revocation_reason IS NOT NULL)
    )
);


-- ============================================
-- Índices y claves foráneas
-- ============================================
--
-- Van sueltos y no dentro del CREATE TABLE a propósito: el script de arriba lleva
-- IF NOT EXISTS, así que en una base que ya tenga la tabla se saltaría entero y
-- nunca llegarían. Escritos así, este archivo se puede volver a correr sobre una
-- base existente y solo añade lo que falte.
-- ============================================

-- La usa revokeAllByUser, que se dispara al detectar un reúso de token y al dar
-- de baja a un usuario o a un negocio. Sin ella es un recorrido completo de la
-- tabla, que crece una fila por cada login Y por cada renovación.
CREATE INDEX IF NOT EXISTS idx_sessions_user_active
    ON sessions (user_id)
    WHERE revoked_at IS NULL;

-- Para encontrar rápido lo que ya no sirve a la hora de limpiar.
CREATE INDEX IF NOT EXISTS idx_sessions_expires
    ON sessions (expires_at)
    WHERE revoked_at IS NULL;

-- Postgres no indexa solo las columnas que apuntan a otra tabla, y esta hace
-- falta para que el ON DELETE SET NULL de abajo no tenga que recorrerlo todo.
CREATE INDEX IF NOT EXISTS idx_sessions_replaced_by
    ON sessions (replaced_by_session_id)
    WHERE replaced_by_session_id IS NOT NULL;


DO $$
BEGIN
    -- Las sesiones son subordinadas del usuario: si el usuario se va, se van con
    -- él. Es el único CASCADE del esquema, y aquí tiene sentido porque una sesión
    -- sin dueño no significa nada.
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_sessions_user') THEN
        ALTER TABLE sessions ADD CONSTRAINT fk_sessions_user
            FOREIGN KEY (user_id) REFERENCES users (user_id)
            ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;

    -- RESTRICT, igual que el resto del esquema: un negocio con sesiones abiertas
    -- no se borra por accidente.
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_sessions_tenant') THEN
        ALTER TABLE sessions ADD CONSTRAINT fk_sessions_tenant
            FOREIGN KEY (tenant_id) REFERENCES tenants (tenant_id)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;

    /*
     * La cadena de rotación apuntando a sesiones reales.
     *
     * DEFERRABLE INITIALLY DEFERRED es obligatorio: al renovar se marca primero la
     * sesión anterior (dejando ya escrito el id de su sucesora) y solo después se
     * inserta esa sucesora. Ese orden es deliberado —así quien pierde la carrera
     * ni siquiera llega a insertar—, y con una FK inmediata el UPDATE fallaría por
     * apuntar a una fila que todavía no existe. Diferida, se comprueba al cerrar
     * la transacción, cuando las dos filas ya están.
     *
     * ON DELETE SET NULL para que la limpieza de sesiones viejas no se tropiece
     * con la cadena: si se borra una sucesora, su predecesora se queda sin puntero
     * en vez de bloquear el borrado.
     */
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_sessions_replaced_by') THEN
        ALTER TABLE sessions ADD CONSTRAINT fk_sessions_replaced_by
            FOREIGN KEY (replaced_by_session_id) REFERENCES sessions (session_id)
            ON DELETE SET NULL
            DEFERRABLE INITIALLY DEFERRED;
    END IF;
END
$$;
