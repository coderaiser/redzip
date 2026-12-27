import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {connect} from './index.js';

const {stringify} = JSON;

const init = () => {
    const readFile = stub().resolves(stringify({
        client_id: 'abc',
    }));
    
    const writeFile = stub().resolves();
    const rename = stub().resolves();
    
    const authorize = stub().resolves({
        refresh_token: 'xyz',
    });
    
    return {
        readFile,
        writeFile,
        rename,
        authorize,
        overrides: {
            readFile,
            writeFile,
            rename,
            authorize,
        },
    };
};

test('redzip: cli connect: unsupported extension', async (t) => {
    const {overrides} = init();
    const [error] = await tryToCatch(connect, 'hello.txt', {
        ...overrides,
        authorize: undefined,
    });
    
    t.match(error.message, 'unsupported extension');
    t.end();
});

test('redzip: cli connect: unsupported extension: no read', async (t) => {
    const {readFile, overrides} = init();
    
    await tryToCatch(connect, 'hello.txt', {
        ...overrides,
        authorize: undefined,
    });
    
    t.notCalled(readFile);
    t.end();
});

test('redzip: cli connect: default overrides', async (t) => {
    const [error] = await tryToCatch(connect, 'hello.txt');
    
    t.match(error.message, 'unsupported extension');
    t.end();
});

test('redzip: cli connect: tmp path', async (t) => {
    const {writeFile, overrides} = init();
    
    await connect('hello.dropbox', overrides);
    
    const [path] = writeFile.args[0];
    
    t.equal(path, 'hello.dropbox.tmp');
    t.end();
});

test('redzip: cli connect: merge', async (t) => {
    const {writeFile, overrides} = init();
    
    await connect('hello.dropbox', overrides);
    
    const [, content] = writeFile.args[0];
    const result = JSON.parse(content);
    
    const expected = {
        client_id: 'abc',
        refresh_token: 'xyz',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: cli connect: rename', async (t) => {
    const {rename, overrides} = init();
    
    await connect('hello.dropbox', overrides);
    
    t.calledWith(rename, [
        'hello.dropbox.tmp',
        'hello.dropbox',
    ]);
    t.end();
});

test('redzip: cli connect: invalid json', async (t) => {
    const {readFile, overrides} = init();
    
    readFile.resolves('{');
    
    const [error] = await tryToCatch(connect, 'hello.dropbox', overrides);
    
    t.ok(error);
    t.end();
});

test('redzip: cli connect: invalid json: no authorize', async (t) => {
    const {
        readFile,
        authorize,
        overrides,
    } = init();
    
    readFile.resolves('{');
    
    await tryToCatch(connect, 'hello.dropbox', overrides);
    
    t.notCalled(authorize);
    t.end();
});

test('redzip: cli connect: authorize receives current', async (t) => {
    const {authorize, overrides} = init();
    
    await connect('hello.dropbox', overrides);
    
    const [current] = authorize.args[0];
    const result = current;
    
    const expected = {
        client_id: 'abc',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: cli connect: .gdrive dispatches to gdrive authorize', async (t) => {
    const {overrides} = init();
    
    overrides.readFile = stub().resolves('{}');
    
    const [error] = await tryToCatch(connect, 'world.gdrive', {
        ...overrides,
        authorize: undefined,
    });
    
    t.match(error.message, 'client_id/client_secret are missing');
    t.end();
});

test('redzip: cli connect: .dropbox dispatches to dropbox authorize', async (t) => {
    const {overrides} = init();
    
    overrides.readFile = stub().resolves('{}');
    
    const [error] = await tryToCatch(connect, 'hello.dropbox', {
        ...overrides,
        authorize: undefined,
    });
    
    t.match(error.message, 'client_id is missing');
    t.end();
});
