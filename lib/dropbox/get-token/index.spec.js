import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {getToken} from './index.js';

const {stringify} = JSON;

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
    const readFile = stub().resolves(stringify(null));
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: no token key', async (t) => {
    const readFile = stub().resolves(stringify({}));
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: empty token', async (t) => {
    const readFile = stub().resolves(stringify({
        token: '',
    }));
    
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: non-string token', async (t) => {
    const readFile = stub().resolves(stringify({
        token: 5,
    }));
    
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

test('redzip: dropbox: get-token: credentials shape resolves an access token', async (t) => {
    const readFile = stub().resolves(stringify({
        client_id: 'abc',
        refresh_token: 'xyz',
    }));
    
    const resolveAccessToken = stub().resolves('fresh-access-token');
    
    const token = await getToken(fixturePath, {
        readFile,
        resolveAccessToken,
    });
    
    t.equal(token, 'fresh-access-token');
    t.end();
});

test('redzip: dropbox: get-token: credentials shape passes clientId/refreshToken', async (t) => {
    const readFile = stub().resolves(stringify({
        client_id: 'abc',
        refresh_token: 'xyz',
    }));
    
    const resolveAccessToken = stub().resolves('fresh-access-token');
    
    await getToken(fixturePath, {
        readFile,
        resolveAccessToken,
    });
    const args = [{
        clientId: 'abc',
        refreshToken: 'xyz',
    }, {
        readFile,
        resolveAccessToken,
    }];
    
    t.calledWith(resolveAccessToken, args);
    t.end();
});

test('redzip: dropbox: get-token: credentials shape missing refresh_token falls back to token check', async (t) => {
    const readFile = stub().resolves(stringify({
        client_id: 'abc',
    }));
    
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: get-token: credentials shape: resolveAccessToken rejecting is EINVAL', async (t) => {
    const readFile = stub().resolves(stringify({
        client_id: 'abc',
        refresh_token: 'xyz',
    }));
    
    const resolveAccessToken = stub().rejects(Error('invalid_grant'));
    
    const [error] = await tryToCatch(getToken, fixturePath, {
        readFile,
        resolveAccessToken,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});
