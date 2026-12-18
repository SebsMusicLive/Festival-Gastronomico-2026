/// <reference types="node" />

export { };

declare global {
    namespace NodeJS {
        interface ProcessEnv {
            DATABASE_URL: string;
            GMAIL_USER: string;
            GMAIL_APP_PASSWORD: string;
            PORT?: string;
            NODE_ENV?: 'development' | 'production' | 'test';
        }
    }
}