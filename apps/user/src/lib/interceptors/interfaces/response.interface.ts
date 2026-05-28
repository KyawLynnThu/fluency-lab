export interface MetaData {
    success: boolean;
    message: string;
    devMessage: string | Record<string, unknown> | null; // Allow devMessage to be an object
}

export interface ApiResponse<T> {
    meta: MetaData;
    body: T | null;
}

export interface ResponseData {
    message?: string;
    devMessage?: string;
    [key: string]: unknown;
}