import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {getCredentials} from './index.js';

const fixturePath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const getError = async (data) => {
    const readFile = stub().resolves(data);
    const [error] = await tryToCatch(getCredentials, fixturePath, {
        readFile,
    });
    
    return error;
};

test('redzip: gdrive: get-credentials: valid file', async (t) => {
    const result = await getCredentials(fixturePath);
    
    const expected = {
        clientId: 'fake-client-id',
        clientSecret: 'fake-client-secret',
        refreshToken: 'fake-refresh-token',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: get-credentials: extra keys are not returned', async (t) => {
    const readFile = async () => JSON.stringify({
        client_id: 'a',
        client_secret: 'b',
        refresh_token: 'c',
        other: 'd',
    });
    
    const result = await getCredentials(fixturePath, {
        readFile,
    });
    
    const expected = {
        clientId: 'a',
        clientSecret: 'b',
        refreshToken: 'c',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: get-credentials: invalid json', async (t) => {
    const error = await getError('{');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: json null', async (t) => {
    const error = await getError('null');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: no client_id', async (t) => {
    const error = await getError('{"client_secret":"b","refresh_token":"c"}');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: no client_secret', async (t) => {
    const error = await getError('{"client_id":"a","refresh_token":"c"}');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: no refresh_token', async (t) => {
    const error = await getError('{"client_id":"a","client_secret":"b"}');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: empty value', async (t) => {
    const error = await getError('{"client_id":"","client_secret":"b","refresh_token":"c"}');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: value is not a string', async (t) => {
    const error = await getError('{"client_id":5,"client_secret":"b","refresh_token":"c"}');
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: gdrive: get-credentials: error message and path', async (t) => {
    const error = await getError('{');
    
    const result = {
        message: error.message,
        path: error.path,
    };
    
    const expected = {
        message: `EINVAL: invalid gdrive credentials file, read '${fixturePath}'`,
        path: fixturePath,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: get-credentials: readFile error passes through', async (t) => {
    const readFile = stub().rejects(Error('boom'));
    
    const [error] = await tryToCatch(getCredentials, fixturePath, {
        readFile,
    });
    
    t.equal(error.message, 'boom');
    t.end();
});
