export const createMockClient = (results = []) => {
    const queries = [];
    const calls = [];
    const queue = [...results];
    
    class Client {
        async connect() {
            calls.push('connect');
        }
        
        async query({text, values}) {
            queries.push({
                text,
                values,
            });
            
            const result = queue.shift();
            
            if (result instanceof Error)
                throw result;
            
            return {
                rows: [],
                fields: [],
                rowCount: 0,
                ...result,
            };
        }
        
        async end() {
            calls.push('end');
        }
    }
    
    return {
        Client,
        queries,
        calls,
    };
};
