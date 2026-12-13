import { CatalogEntryResponse, ErrorCategory, ResponseStatus } from "@/utils";

import { VALIDATION_DEFAULTS } from "./validation.constants";



/**
 * Catálogo central de respuestas.
 * Rangos: 0xxx éxito · 1xxx validación · 2xxx recurso · 9xxx sistema.
 * El "message" es genérico y seguro: nunca expone datos internos.
 */
export const RESPONSE_CATALOG: Record<string, CatalogEntryResponse> = {
    '0000': { status: ResponseStatus.Success, category: ErrorCategory.Validation, message: 'Operación exitosa.' },
    '0001': { status: ResponseStatus.Info, category: ErrorCategory.Validation, message: 'No se encontraron resultados.' },
    '0002': { status: ResponseStatus.Info, category: ErrorCategory.Validation, message: 'Sucursal no encontrada. ' },
    '0003': { status: ResponseStatus.Info, category: ErrorCategory.Validation, message: 'Tenant no encontrado ' },
    '0004': { status: ResponseStatus.Success, category: ErrorCategory.Validation, message: 'Rol creado exitosamente.' },
    '0005': { status: ResponseStatus.Success, category: ErrorCategory.Validation, message: 'Rol actualizado exitosamente.' },

    // 1xxx — validación / reglas de dominio
    '1000': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Los datos enviados no son válidos.' },
    '1001': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'Necesitas iniciar sesión para hacer esto.' },
    '1002': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El costo ingresado no es válido.' },
    '1004': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La operación monetaria no es válida.' },
    '1005': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre del tenant no es válido.' },
    '1006': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El NIT del tenant no es válido.' },
    '1007': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El slug del tenant no es válido.' },
    '1008': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La descripción del tenant no es válida.' },
    '1009': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre de la sucursal no es válido.' },
    '1010': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La dirección de la sucursal no es válida.' },
    '1011': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El teléfono de la sucursal no es válido.' },
    '1012': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La ciudad de la sucursal no es válida.' },
    '1013': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El departamento de la sucursal no es válido.' },
    '1014': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El identificador no es válido.' },
    '1015': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La cantidad ingresada no es válida.' },
    '1016': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El precio debe ser mayor que 0.' },
    '1017': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El código del rol no es válido.' },
    '1018': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre del rol no es válido.' },
    '1019': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre de usuario no es válido.' },
    '1020': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El correo electrónico no es válido.' },
    '1021': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: `La contraseña debe tener entre ${VALIDATION_DEFAULTS.PASSWORD_LIMITS.MIN_LENGTH} y ${VALIDATION_DEFAULTS.PASSWORD_LIMITS.MAX_LENGTH} caracteres, con al menos una mayúscula, una minúscula y un número.` },
    '1022': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El apellido del usuario no es válido.' },
    '1023': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La fecha de nacimiento no es válida.' },
    '1024': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El sexo del usuario no es válido.' },
    '1025': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El teléfono del usuario no es válido.' },
    '1027': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Un usuario con rol administrativo no puede pertenecer a una sucursal.' },
    '1028': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Un usuario con rol operativo debe pertenecer a una sucursal.' },
    '1029': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre completo del usuario no es válido.' },
    '1030': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'No se proporcionaron datos para actualizar el usuario.' },
    '1031': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Debe enviar al menos un campo para actualizar la sucursal.' },
    '1032': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El valor enviado es igual al actual de la sucursal.' },
    '1033': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La contraseña actual no es correcta.' },
    '1034': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'No estás autorizado para cambiar la contraseña de este usuario.' },
    '1035': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El estado enviado no es válido.' },
    '1036': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El registro ya se encuentra en ese estado.' },
    '1037': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El cambio de estado no está permitido.' },


    // 11xx - Autenticación
    '1100': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'Las credenciales proporcionadas no son válidas.' },
    '1101': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'La cuenta se encuentra inactiva. Ponte en contacto con un administrador.' },
    '1102': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'El negocio se encuentra inactivo. Ponte en contacto con un administrador.' },

    // Sesión / refresh token. Los tres comparten mensaje a propósito: en los tres
    // casos lo único que puede hacer el cliente es volver al login, y distinguirlos
    // hacia afuera solo le diría a un atacante qué tan cerca estuvo.
    '1104': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'La sesión no es válida. Vuelve a iniciar sesión.' },
    '1105': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'La sesión no es válida. Vuelve a iniciar sesión.' },
    '1106': { status: ResponseStatus.Error, category: ErrorCategory.Unauthorized, message: 'La sesión no es válida. Vuelve a iniciar sesión.' },

    // Autenticado, pero apuntando a otro negocio. No es 401: volver al login no
    // arreglaría nada.
    '1107': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'No tienes acceso a los datos de este negocio.' },
    '1109': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'La petición no viene de un origen permitido.' },
    '1110': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'No tienes permiso para realizar esta acción.' },

    '1202': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El NIT del tenant ya se encuentra registrado.' },
    '1203': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El slug del tenant ya se encuentra registrado.' },
    '1204': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El nombre del tenant ya se encuentra registrado.' },
    '1205': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El tenant indicado no existe.' },
    '1206': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El nombre de la sucursal ya se encuentra registrado.' },
    '1207': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'La sucursal indicada no existe.' },
    '1208': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El nombre del rol ya se encuentra registrado.' },
    '1209': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El código del rol ya se encuentra registrado.' },
    '1210': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El rol indicado no existe.' },
    '1211': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El nombre de usuario ya se encuentra registrado.' },
    '1212': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El correo electrónico ya se encuentra registrado.' },
    '1213': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El usuario ya se encuentra activo.' },
    '1214': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El usuario ya se encuentra inactivo.' },
    '1215': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El usuario indicado no existe.' },
    '1216': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La sucursal ya se encuentra desactivada.' },
    '1217': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La sucursal ya se encuentra activa.' },
    '1218': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El usuario tiene movimientos registrados y no se puede eliminar. Desactívalo para conservar su historial.' },
    '1219': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'No puedes eliminar tu propia cuenta.' },

    // Rangos de códigos de error del módulo de productos. Cada parte tiene 20
    // códigos para crecer. Los del 1421 al 1440 y del 1461 al 1499 quedan libres.
    // Productos: 1400 - 1420
    '1400': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'No se ha encontrado información del producto solicitado.' },
    '1401': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre del producto es inválido.' },
    '1402': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Ya existe un producto registrado con ese nombre.' },
    '1403': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'No se pudo obtener el siguiente valor de la secuencia de SKU.' },
    '1404': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El producto ya se encuentra inactivo.' },
    '1405': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El producto ya se encuentra activo.' },
    '1406': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El producto fue eliminado y no se puede modificar.' },
    '1407': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El margen de beneficio debe ser mayor que 0 y menor que 100.' },
    '1408': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'No se encontraron cambios para actualizar el producto.' },
    '1409': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El negocio es obligatorio para buscar productos.' },
    '1411': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El precio de venta no corresponde al margen objetivo.' },
    '1412': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El margen objetivo debe ser mayor o igual a 0 y menor que 100.' },

    // Categorías: 1441 - 1460
    '1441': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'No se encontró la categoría.' },
    '1442': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Ya existe una categoría registrada con ese nombre.' },
    '1443': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La categoría ya se encuentra activada.' },
    '1444': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La categoría ya se encuentra desactivada.' },
    '1445': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre de la categoría debe tener al menos 2 caracteres.' },
    '1446': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre de la categoría debe tener como máximo 40 caracteres.' },
    '1447': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La descripción de la categoría debe tener como máximo 250 caracteres.' },
    '1448': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'No es posible eliminar la categoría porque tiene productos asociados.' },
    '1449': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La categoría fue eliminada y no se puede modificar.' },
    '1450': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La descripción de la categoría debe tener al menos 2 caracteres.' },

    // Caja: 1500 - 1519. 1506 y 1507 los lanza el cobro, pero el motivo del rechazo es la caja.
    '1500': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Esta sucursal ya tiene una caja abierta. Ciérrala antes de abrir otra.' },
    '1501': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'La caja indicada no existe.' },
    '1502': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Esta caja ya fue cerrada.' },
    '1503': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Las notas del cierre pueden tener como máximo 250 caracteres.' },
    // 409 porque la petición era válida, pero la caja cambió mientras se contaba. El panel vuelve a pedir el resumen.
    '1504': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El efectivo esperado cambió mientras contabas. Revisa el resumen y vuelve a contar.' },
    // 400 porque al cierre le falta un dato que se puede corregir sin recargar nada.
    '1505': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El conteo no cuadra. Escribe una nota que explique la diferencia antes de cerrar.' },
    // 409 porque cobrar sí está permitido, pero el estado actual del usuario lo impide: no tiene caja abierta.
    '1506': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'No tienes una caja abierta. Abre tu caja antes de cobrar.' },
    '1507': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Tu caja está abierta en otra sucursal. Cobra desde la sucursal de tu caja.' },
    // 403 porque se sabe quién es el usuario y aun así no puede hacerlo, aunque lo intente de nuevo.
    '1508': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'Esta caja la abrió otra persona. Solo quien la abrió puede verla o cerrarla.' },
    '1509': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'Solo puedes abrir caja en la sucursal a la que perteneces.' },
    '1510': { status: ResponseStatus.Error, category: ErrorCategory.Forbidden, message: 'Tu usuario no está asignado a una sucursal, así que no puede abrir caja.' },

    // Órdenes: 1520 - 1549
    '1520': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'La orden indicada no existe.' },
    '1522': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Uno de los productos no está disponible en esta sucursal.' },
    '1523': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'Ese localizador ya lo tiene otra orden activa de la sucursal. Entrega otro.' },
    '1524': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La orden no puede pasar a ese estado. Puede que alguien más ya la haya cambiado.' },
    '1526': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La orden ya está pagada y no se puede cancelar.' },
    '1528': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Escribe el motivo de la cancelación, máximo 200 caracteres.' },
    '1530': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La sucursal tiene órdenes sin pagar. Cóbralas antes de cerrar la caja.' },
    '1531': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El localizador debe ser un número entre 1 y 99.' },
    '1532': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La orden debe tener al menos un producto.' },
    '1533': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La cantidad de cada producto debe ser un número entero entre 1 y 99.' },
    '1534': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Las notas superan el largo permitido.' },
    '1535': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'El nombre del cliente puede tener como máximo 60 caracteres.' },
    '1538': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La orden está cancelada y no se puede cobrar.' },

    // Pagos (viven dentro de la orden): 1550 - 1569. 1558 - 1560 quedan para la anulación de pagos.
    '1553': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'La orden ya tiene un pago.' },
    '1555': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Escribe cuánto efectivo entregó el cliente. Debe cubrir el total de la orden.' },
    '1556': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Lo recibido solo aplica a efectivo, y la referencia solo a tarjeta o transferencia.' },
    '1557': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'La referencia del pago puede tener como máximo 40 caracteres.' },
    '1558': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El pago no se puede anular porque la orden ya se entregó o la caja ya se cerró.' },
    '1559': { status: ResponseStatus.Error, category: ErrorCategory.Validation, message: 'Escribe el motivo de la anulación, máximo 200 caracteres.' },
    '1560': { status: ResponseStatus.Error, category: ErrorCategory.Conflict, message: 'El pago ya está anulado. Puede que alguien más lo haya anulado.' },


    // 2xxx — recurso
    '2000': { status: ResponseStatus.Error, category: ErrorCategory.NotFound, message: 'El recurso solicitado no existe.' },
    '2001': { status: ResponseStatus.Warn, category: ErrorCategory.Conflict, message: 'El item ya se encuentra registrado.' },

    // 9xxx — sistema
    '9001': { status: ResponseStatus.Error, category: ErrorCategory.Unavailable, message: 'No se pudo procesar la contraseña del usuario. Contacta al administrador.' },
    '9999': { status: ResponseStatus.Error, category: ErrorCategory.Unavailable, message: 'Ocurrió un error inesperado. Intente más tarde.' },
};