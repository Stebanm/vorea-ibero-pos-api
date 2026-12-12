import { SetMetadata } from "@nestjs/common";

export const RESPONSE_MESSAGE_KEY = 'response_message';
export const ResponseMessage = (message: string) => SetMetadata(RESPONSE_MESSAGE_KEY, message);

export const EMPTY_RESPONSE_MESSAGE_KEY = 'empty_response_message';
/** Mensaje de la respuesta INFO cuando la consulta no trae nada. Sin él dice "No se encontraron resultados." */
export const EmptyResponseMessage = (message: string) => SetMetadata(EMPTY_RESPONSE_MESSAGE_KEY, message);
