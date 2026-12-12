import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createDrive} from './index.js';

const isDriveMatch = ([name]) => name === 'drive';
const fixturePath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const mount = (clientId = 'id', clientSecret = 'secret', refreshToken = 'token') => JSON.stringify({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
});

const createTools = () => {
    const calls = [];
    
    class OAuth2 {
        constructor(clientId, clientSecret) {
            calls.push(['new', clientId, clientSecret]);
        }
        
        setCredentials(credentials) {
            calls.push(['setCredentials', credentials]);
        }
    }
    const drive = (options) => {
        calls.push(['drive', options.version]);
        return {
            auth: options.auth,
        };
    };
    
    return {
        calls,
        OAuth2,
        drive,
        cache: new Map(),
    };
};

const create = (tools, data, extra = {}) => createDrive(fixturePath, {
    ...tools,
    readFile: stub().resolves(data),
    ...extra,
});

test('redzip: gdrive: create-drive: create OAuth2 client and drive', async (t) => {
    const tools = createTools();
    
    await create(tools, mount('a', 'b', 'c'));
    
    const expected = [
        ['new', 'a', 'b'],
        ['setCredentials', {
            refresh_token: 'c',
        }],
        ['drive', 'v3'],
    ];
    
    t.deepEqual(tools.calls, expected);
    t.end();
});

test('redzip: gdrive: create-drive: pass the OAuth2 client to drive', async (t) => {
    const tools = createTools();
    const result = await create(tools, mount());
    
    t.equal(result.auth.constructor, tools.OAuth2);
    t.end();
});

test('redzip: gdrive: create-drive: same credentials give one client', async (t) => {
    const tools = createTools();
    
    const first = await create(tools, mount());
    const second = await create(tools, mount());
    
    t.equal(first, second);
    t.end();
});

test('redzip: gdrive: create-drive: same credentials run the factory once', async (t) => {
    const tools = createTools();
    
    await create(tools, mount());
    await create(tools, mount());
    
    const result = tools.calls.filter(isDriveMatch).length;
    
    t.equal(result, 1);
    t.end();
});

test('redzip: gdrive: create-drive: other refresh_token gives other client', async (t) => {
    const tools = createTools();
    
    const first = await create(tools, mount('id', 'secret', 'one'));
    const second = await create(tools, mount('id', 'secret', 'two'));
    
    t.notEqual(first, second);
    t.end();
});

test('redzip: gdrive: create-drive: other client_id gives other client', async (t) => {
    const tools = createTools();
    
    const first = await create(tools, mount('one', 'secret', 'token'));
    const second = await create(tools, mount('two', 'secret', 'token'));
    
    t.notEqual(first, second);
    t.end();
});

test('redzip: gdrive: create-drive: other client_secret gives other client', async (t) => {
    const tools = createTools();
    
    const first = await create(tools, mount('id', 'one', 'token'));
    const second = await create(tools, mount('id', 'two', 'token'));
    
    t.notEqual(first, second);
    t.end();
});

test('redzip: gdrive: create-drive: two mount paths with the same credentials share a client', async (t) => {
    const tools = createTools();
    const readFile = async () => mount();
    
    const first = await createDrive('/one.gdrive', {
        ...tools,
        readFile,
    });
    
    const second = await createDrive('/two.gdrive', {
        ...tools,
        readFile,
    });
    
    t.equal(first, second);
    t.end();
});

test('redzip: gdrive: create-drive: limit removes the oldest client', async (t) => {
    const tools = createTools();
    const extra = {
        limit: 2,
    };
    
    await create(tools, mount('A'), extra);
    await create(tools, mount('B'), extra);
    await create(tools, mount('C'), extra);
    
    const before = tools.calls.length;
    
    await create(tools, mount('C'), extra);
    await create(tools, mount('B'), extra);
    
    const cached = tools.calls.length - before;
    
    await create(tools, mount('A'), extra);
    
    const rebuilt = tools.calls.length - before - cached;
    const result = {
        size: tools.cache.size,
        cached,
        rebuilt,
    };
    
    const expected = {
        size: 2,
        cached: 0,
        rebuilt: 3,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: create-drive: a cache hit does not change the order', async (t) => {
    const tools = createTools();
    const extra = {
        limit: 2,
    };
    
    await create(tools, mount('A'), extra);
    await create(tools, mount('B'), extra);
    await create(tools, mount('A'), extra);
    await create(tools, mount('C'), extra);
    
    const before = tools.calls.length;
    
    await create(tools, mount('B'), extra);
    
    const result = tools.calls.length - before;
    
    t.equal(result, 0);
    t.end();
});

test('redzip: gdrive: create-drive: default overrides give a real client without a request', async (t) => {
    const result = await createDrive(fixturePath);
    
    t.equal(typeof result.files.list, 'function');
    t.end();
});

test('redzip: gdrive: create-drive: bad mount file', async (t) => {
    const tools = createTools();
    const [error] = await tryToCatch(create, tools, '{');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});
