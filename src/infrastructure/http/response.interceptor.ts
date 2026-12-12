import { Request, Response } from "express";
import { Reflector } from "@nestjs/core";
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";

import { map, Observable } from "rxjs";

import { ApiResponse } from "@/interfaces";
import { RESPONSE_CODE, ResponseStatus } from "@/utils";
import { EMPTY_RESPONSE_MESSAGE_KEY, RESPONSE_MESSAGE_KEY } from "./response-message.decorator";


@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
    constructor(
        private readonly reflector: Reflector
    ) { };

    public intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T>> {
        const httpStatus = context.switchToHttp().getResponse<Response>().statusCode;
        const message = this.reflector.get<string>(RESPONSE_MESSAGE_KEY, context.getHandler()) ?? 'Operación exitosa.';
        const emptyMessage = this.reflector.get<string>(EMPTY_RESPONSE_MESSAGE_KEY, context.getHandler()) ?? 'No se encontraron resultados.';

        /**
         * El mismo identificador que viaja en el header y que el filtro pone en
         * las respuestas de error.
         *
         * Va también en las exitosas. Si el front guarda el `traceId` de todas,
         * cuando alguien reporte "esto se guardó mal" hay por dónde empezar a
         * buscar. Limitarlo a los errores solo cubre el caso fácil, que es
         * cuando el fallo se nota.
         */
        const traceId: unknown = context.switchToHttp().getRequest<Request>().id;

        return next.handle().pipe(
            map((data) => {
                // Consulta exitosa cuyo resultado viene vacío: no es un error,
                // pero se marca como INFO para que el cliente lo distinga.
                // El sobre se anula siempre: ni un arreglo vacío ni los
                // metadatos de página sueltos le aportan algo al cliente.
                if (ResponseInterceptor.isEmptyResult(data)) {
                    return {
                        status: ResponseStatus.Info,
                        code: RESPONSE_CODE.NO_CONTENT,
                        httpStatus,
                        message: emptyMessage,
                        content: null,
                        ...(typeof traceId === 'string' ? { traceId } : {}),
                    };
                };

                return {
                    status: ResponseStatus.Success,
                    code: RESPONSE_CODE.SUCCESS,
                    httpStatus,
                    message,
                    content: (data ?? null) as T | null,
                    ...(typeof traceId === 'string' ? { traceId } : {}),
                };
            })
        );
    };


    /**
     * Vacío = null, arreglo sin elementos, o resultado paginado sin filas.
     * Null es una búsqueda que no encontró nada; los endpoints sin respuesta
     * devuelven undefined y siguen saliendo como SUCCESS.
     */
    private static isEmptyResult(data: unknown): boolean {
        if (data === null) {
            return true;
        };

        if (Array.isArray(data)) {
            return data.length === 0;
        };

        return ResponseInterceptor.isEmptyPaginated(data);
    };


    /** Resultado paginado (`rows` + metadatos) que no trajo ninguna fila. */
    private static isEmptyPaginated(data: unknown): boolean {
        if (data === null || typeof data !== 'object' || !('rows' in data)) {
            return false;
        };

        const rows = (data as { rows: unknown }).rows;
        return Array.isArray(rows) && rows.length === 0;
    };
};
