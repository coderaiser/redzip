import {createServer as _createServer} from 'node:http';
import process from 'node:process';

const DEFAULT_PORT = 1337;

export const getPort = (env = process.env) => Number(env.REDZIP_PORT) || DEFAULT_PORT;

export const waitForCode = (overrides = {}) => {
    const {
        port = getPort(),
        createServer = _createServer,
    } = overrides;
    
    return new Promise((resolve, reject) => {
        const server = createServer((req, res) => {
            const url = new URL(req.url, `http://localhost:${port}`);
            const code = url.searchParams.get('code');
            const error = url.searchParams.get('error');
            
            res.end(toHtml(error));
            server.close();
            
            if (error)
                return reject(Error(error));
            
            resolve(code);
        });
        
        server.listen(port);
    });
};

function toHtml(error) {
    if (error)
        return `<html><body>redzip: authorization failed: ${error}. You can close this tab.</body></html>`;
    
    return '<html><body>redzip: authorized. You can close this tab.</body></html>';
}
