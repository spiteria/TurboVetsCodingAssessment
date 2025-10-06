import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
export interface DbConfig {
    connectionString?: string;
    host?: string;
    port?: number;
    user?: string;
    password?: string;
    database?: string;
    ssl?: boolean;
}
export declare function getPool(config?: DbConfig): Pool;
export declare function withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
export declare function query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>>;
export declare function migrate(): Promise<void>;
export declare function closePool(): Promise<void>;
export declare const database: {
    getPool: typeof getPool;
    withClient: typeof withClient;
    query: typeof query;
    migrate: typeof migrate;
    closePool: typeof closePool;
};
export default database;
