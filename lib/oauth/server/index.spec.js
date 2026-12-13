import {createServer} from 'node:http';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {getPort, waitForCode} from '#oauth/server';

const getFreePort = () => new Promise((resolve) => {
    const server = createServer();
    
    server.listen(0, () => {
        const {port} = server.address();
        
        server.close(() => resolve(port));
    });
});

const request = async (url) => {
    const [error] = await tryToCatch(fetch, url);
    
    if (error)
        return await request(url);
};

const init = async ({url}) => {
    const server = {
        listen: stub(),
        close: stub(),
    };
    
    const res = {
        end: stub(),
    };
    
    const createServer = stub().returns(server);
    
    const promise = waitForCode({
        port: 1337,
        createServer,
    });
    
    const [handler] = createServer.args[0];
    
    handler({url}, res);
    
    const result = await tryToCatch(() => promise);
    
    return {
        server,
        res,
        promise,
        result,
    };
};

test('redzip: oauth server: getPort: default', (t) => {
    const result = getPort({});
    const expected = 1337;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: getPort: process.env', (t) => {
    const result = typeof getPort();
    const expected = 'number';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: getPort: env', (t) => {
    const result = getPort({
        REDZIP_PORT: '4000',
    });
    
    const expected = 4000;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: getPort: empty', (t) => {
    const result = getPort({
        REDZIP_PORT: '',
    });
    
    const expected = 1337;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: waitForCode: listen', (t) => {
    const server = {
        listen: stub(),
        close: stub(),
    };
    
    const createServer = stub().returns(server);
    
    waitForCode({
        port: 4000,
        createServer,
    });
    
    t.calledWith(server.listen, [4000]);
    t.end();
});

test('redzip: oauth server: waitForCode: default port and createServer', (t) => {
    const server = {
        listen: stub(),
        close: stub(),
    };
    
    const createServer = stub().returns(server);
    
    waitForCode({
        createServer,
    });
    
    t.calledWith(server.listen, [
        getPort(),
    ]);
    t.end();
});

test('redzip: oauth server: waitForCode: real server', async (t) => {
    const port = await getFreePort();
    const promise = waitForCode({
        port,
    });
    
    await request(`http://localhost:${port}/?code=real`);
    const result = await promise;
    const expected = 'real';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: handler: resolves code', async (t) => {
    const {promise} = await init({
        url: '/?code=abc123',
    });
    
    const result = await promise;
    const expected = 'abc123';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: oauth server: handler: res.end authorized', async (t) => {
    const {res} = await init({
        url: '/?code=abc123',
    });
    
    t.calledWith(res.end, ['<html><body>redzip: authorized. You can close this tab.</body></html>']);
    t.end();
});

test('redzip: oauth server: handler: server.close', async (t) => {
    const {server} = await init({
        url: '/?code=abc123',
    });
    
    t.calledOnce(server.close);
    t.end();
});

test('redzip: oauth server: handler: rejects with error', async (t) => {
    const {result} = await init({
        url: '/?error=access_denied',
    });
    
    const [error] = result;
    
    t.equal(error.message, 'access_denied');
    t.end();
});

test('redzip: oauth server: handler: res.end authorization failed', async (t) => {
    const {res} = await init({
        url: '/?error=access_denied',
    });
    
    t.calledWith(res.end, ['<html><body>redzip: authorization failed: access_denied. You can close this tab.</body></html>']);
    t.end();
});
