import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {authorize} from '#dropbox/auth';

const URL = 'https://dropbox.test/authorize';

const init = (overrides = {}) => {
    const getAuthenticationUrl = stub().resolves(URL);
    const getAccessTokenFromCode = stub().resolves({
        result: {
            refresh_token: 'xyz',
        },
    });
    
    const constructed = stub();
    
    class DropboxAuth {
        constructor(options) {
            constructed(options);
            this.getAuthenticationUrl = getAuthenticationUrl;
            this.getAccessTokenFromCode = getAccessTokenFromCode;
        }
    }
    const log = stub();
    const open = stub().resolves();
    const getPort = stub().returns(1337);
    const waitForCode = stub().resolves('code');
    
    return {
        getAuthenticationUrl,
        getAccessTokenFromCode,
        constructed,
        log,
        open,
        overrides: {
            DropboxAuth,
            open,
            getPort,
            waitForCode,
            log,
            ...overrides,
        },
    };
};

test('redzip: dropbox auth: no client_id', async (t) => {
    const [error] = await tryToCatch(authorize, {});
    
    t.match(error.message, 'client_id is missing');
    t.end();
});

test('redzip: dropbox auth: no current', async (t) => {
    const [error] = await tryToCatch(authorize);
    
    t.match(error.message, 'client_id is missing');
    t.end();
});

test('redzip: dropbox auth: log url', async (t) => {
    const {log, overrides} = init();
    
    await authorize({client_id: 'abc'}, overrides);
    
    t.calledWith(log, [`Open this URL in your browser to continue: ${URL}`]);
    t.end();
});

test('redzip: dropbox auth: open url', async (t) => {
    const {open, overrides} = init();
    
    await authorize({client_id: 'abc'}, overrides);
    
    t.calledWith(open, [URL]);
    t.end();
});

test('redzip: dropbox auth: constructor', async (t) => {
    const {constructed, overrides} = init();
    
    await authorize({client_id: 'abc'}, overrides);
    const args = [{
        clientId: 'abc',
    }];
    
    t.calledWith(constructed, args);
    t.end();
});

test('redzip: dropbox auth: redirect uri from port', async (t) => {
    const {
        getAuthenticationUrl,
        overrides,
    } = init({
        getPort: () => 4000,
    });
    
    await authorize({client_id: 'abc'}, overrides);
    
    const [redirectUri] = getAuthenticationUrl.args[0];
    
    t.equal(redirectUri, 'http://localhost:4000/');
    t.end();
});

test('redzip: dropbox auth: code exchange', async (t) => {
    const {
        getAccessTokenFromCode,
        overrides,
    } = init();
    
    await authorize({client_id: 'abc'}, overrides);
    
    t.calledWith(getAccessTokenFromCode, [
        'http://localhost:1337/',
        'code',
    ]);
    t.end();
});

test('redzip: dropbox auth: refresh_token', async (t) => {
    const {overrides} = init();
    const result = await authorize({client_id: 'abc'}, overrides);
    
    const expected = {
        refresh_token: 'xyz',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox auth: open fails', async (t) => {
    const {overrides} = init({
        open: () => Promise.reject(Error('no display')),
    });
    
    const result = await authorize({client_id: 'abc'}, overrides);
    
    const expected = {
        refresh_token: 'xyz',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox auth: waitForCode rejects', async (t) => {
    const {overrides} = init({
        waitForCode: () => Promise.reject(Error('access_denied')),
    });
    
    const [error] = await tryToCatch(authorize, {client_id: 'abc'}, overrides);
    
    t.equal(error.message, 'access_denied');
    t.end();
});

test('redzip: dropbox auth: waitForCode rejects: no exchange', async (t) => {
    const {
        getAccessTokenFromCode,
        overrides,
    } = init({
        waitForCode: () => Promise.reject(Error('access_denied')),
    });
    
    await tryToCatch(authorize, {client_id: 'abc'}, overrides);
    
    t.notCalled(getAccessTokenFromCode);
    t.end();
});
