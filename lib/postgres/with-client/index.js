import pg from 'pg';
import {tryToCatch} from 'try-to-catch';
import {types} from '../values/index.js';

export const withClient = async (config, {readOnly}, fn, overrides = {}) => {
    const {Client = pg.Client} = overrides;
    
    const client = new Client({
        connectionString: config.url,
    });
    
    const query = async (text, values) => await client.query({
        text,
        values,
        types,
    });
    
    const transaction = async () => {
        await query(readOnly ? 'BEGIN TRANSACTION READ ONLY' : 'BEGIN');
        const [error, result] = await tryToCatch(fn, query);
        
        if (error) {
            await tryToCatch(query, 'ROLLBACK');
            throw error;
        }
        
        await query('COMMIT');
        
        return result;
    };
    
    const run = async () => {
        await client.connect();
        return await transaction();
    };
    
    const [error, result] = await tryToCatch(run);
    
    await client.end();
    
    if (error)
        throw error;
    
    return result;
};
