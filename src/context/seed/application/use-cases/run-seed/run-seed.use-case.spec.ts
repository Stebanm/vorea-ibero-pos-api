import { DomainEvent } from '@/shared';
import { UserAggregate } from '@/context/user/domain';

import { SEED_TENANTS } from '../../data/seed.data';
import { RunSeedUseCase } from './run-seed.use-case';


/**
 * Pruebas del seed con repositorios falsos.
 *
 * No revisan los datos uno por uno, porque cambian cada vez que alguien edita
 * seed.data.ts. Revisan lo que no debe romperse: que se borre antes de crear,
 * y que la regla de rol y sucursal se cumpla.
 */

const ROLES = [
    { rolId: '550e8400-e29b-41d4-a716-446655440001', code: 'OWNER', name: 'Dueño' },
    { rolId: '550e8400-e29b-41d4-a716-446655440002', code: 'ADMIN', name: 'Administrador' },
    { rolId: '550e8400-e29b-41d4-a716-446655440003', code: 'SUPERVISOR', name: 'Supervisor' },
    { rolId: '550e8400-e29b-41d4-a716-446655440005', code: 'CASHIER', name: 'Cajero' },
    { rolId: '550e8400-e29b-41d4-a716-446655440006', code: 'WAITER', name: 'Mesero' },
    { rolId: '550e8400-e29b-41d4-a716-446655440007', code: 'KITCHEN', name: 'Cocina' },
];


const buildHarness = () => {
    const calls: string[] = [];
    const savedUsers: UserAggregate[] = [];
    const publishedEvents: DomainEvent[] = [];
    let sequence = 0;

    const removeTenantsBySlug = jest.fn(async () => { calls.push('clean'); });
    const saveTenant = jest.fn(async () => { calls.push('tenant'); });

    const useCase = new RunSeedUseCase(
        { removeTenantsBySlug },
        { save: saveTenant } as never,
        { save: jest.fn() } as never,
        { listRoles: jest.fn().mockResolvedValue(ROLES) } as never,
        { save: jest.fn(async (user: UserAggregate) => { savedUsers.push(user); }) } as never,
        { hash: jest.fn().mockResolvedValue('$argon2id$hash-de-prueba'), verify: jest.fn() },
        { save: jest.fn() } as never,
        { save: jest.fn(), nextSkuSequence: jest.fn(async () => ++sequence) } as never,
        { publish: jest.fn(async (events: ReadonlyArray<DomainEvent>) => { publishedEvents.push(...events); }) },
    );

    return { useCase, calls, removeTenantsBySlug, savedUsers, publishedEvents };
};


describe('RunSeedUseCase', () => {
    // Sin el borrado previo, la segunda llamada chocaría con los slugs y NIT únicos.
    it('borra los negocios de prueba antes de crear el primero', async () => {
        const { useCase, calls, removeTenantsBySlug } = buildHarness();

        await useCase.execute();

        expect(calls[0]).toBe('clean');
        expect(removeTenantsBySlug).toHaveBeenCalledWith(SEED_TENANTS.map((tenant) => tenant.slug));
    });

    it('crea todos los negocios y uno de ellos con una sola sucursal', async () => {
        const { useCase } = buildHarness();

        const summary = await useCase.execute();

        expect(summary).toHaveLength(SEED_TENANTS.length);
        expect(summary.some((tenant) => tenant.branches.length === 1)).toBe(true);
    });

    // El dominio rechaza un administrativo con sucursal o un operativo sin ella.
    it('deja sin sucursal a los administrativos y con sucursal a los operativos', async () => {
        const { useCase, savedUsers } = buildHarness();

        await useCase.execute();

        expect(savedUsers.length).toBeGreaterThan(0);

        for (const user of savedUsers) {
            const { branchId } = user.toPrimitives();

            expect(branchId === null).toBe(user.getRolCode().isAdministrative());
        }
    });
});
