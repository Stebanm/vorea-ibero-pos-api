import { InvalidUserPasswordException } from '../exceptions/user-exceptions';
import { UserPlainPassword } from './user-plain-password.value-object';


describe('UserPlainPassword', () => {
    it('acepta una contraseña con el largo mínimo', () => {
        expect(UserPlainPassword.create('Abcdefg1').expose()).toBe('Abcdefg1');
    });


    it('acepta una contraseña con el largo máximo', () => {
        const password = 'Aa1' + 'x'.repeat(61);

        expect(UserPlainPassword.create(password).expose()).toBe(password);
    });


    it('rechaza una contraseña más corta que el mínimo', () => {
        expect(() => UserPlainPassword.create('Abcdef1')).toThrow(InvalidUserPasswordException);
    });


    it('rechaza una contraseña más larga que el máximo', () => {
        expect(() => UserPlainPassword.create('Aa1' + 'x'.repeat(62))).toThrow(InvalidUserPasswordException);
    });


    it.each([
        ['sin mayúscula', 'abcdefg1'],
        ['sin minúscula', 'ABCDEFG1'],
        ['sin número', 'Abcdefgh'],
    ])('rechaza una contraseña %s', (_caso, password) => {
        expect(() => UserPlainPassword.create(password)).toThrow(InvalidUserPasswordException);
    });
});
