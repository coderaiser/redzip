import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {getToken} from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: get-token: valid file', async (t) => {
    const token = await getToken(fixturePath);
    const expected = 'fake-token';
    
    t.equal(token, expected);
    t.end();
});

test('redzip: dropbox: get-token: invalid json', async (t) => {
    const readFile = stub().resolves('{');
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: json null', async (t) => {
    const readFile = stub().resolves('null');
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: no token key', async (t) => {
    const readFile = stub().resolves('{}');
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: empty token', async (t) => {
    const readFile = stub().resolves('{"token":""}');
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: non-string token', async (t) => {
    const readFile = stub().resolves('{"token":5}');
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: missing file', async (t) => {
    const missingPath = new URL('../fixture/nope.dropbox', import.meta.url).pathname;
    const [error] = await tryToCatch(getToken, missingPath);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
