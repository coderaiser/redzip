import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {authorize} from '#gdrive/auth';

const URL = 'https://google.test/authorize';
const current = {
    client_id: 'a',
    client_secret: 'b',
};

const init = (overrides = {}) => {
    const generateAuthUrl = stub().returns(URL);
    const getToken = stub().resolves({
        tokens: {
            refresh_token: 'xyz',
        },
    });
    
    const constructed = stub();
    
    class OAuth2 {
        constructor(...args) {
            constructed(...args);
            this.generateAuthUrl = generateAuthUrl;
            this.getToken = getToken;
        }
    }
    const log = stub();
    const open = stub().resolves();
    
    return {
        generateAuthUrl,
        getToken,
        constructed,
        log,
        open,
        overrides: {
            OAuth2,
            open,
            getPort: () => 1337,
            waitForCode: stub().resolves('code'),
            log,
            ...overrides,
        },
    };
};

test('redzip: gdrive auth: no credentials', async (t) => {
    const [error] = await tryToCatch(authorize, {});
    
    t.match(error.message, 'client_id/client_secret are missing');
    t.end();
});

test('redzip: gdrive auth: no current', async (t) => {
    const [error] = await tryToCatch(authorize);
    
    t.match(error.message, 'client_id/client_secret are missing');
    t.end();
});

test('redzip: gdrive auth: no client_secret', async (t) => {
    const [error] = await tryToCatch(authorize, {
        client_id: 'a',
    });
    
    t.match(error.message, 'client_id/client_secret are missing');
    t.end();
});

test('redzip: gdrive auth: constructor', async (t) => {
    const {constructed, overrides} = init();
    
    await authorize(current, overrides);
    
    t.calledWith(constructed, [
        'a',
        'b',
        'http://localhost:1337/',
    ]);
    t.end();
});

test('redzip: gdrive auth: log url', async (t) => {
    const {log, overrides} = init();
    
    await authorize(current, overrides);
    
    t.calledWith(log, [`Open this URL in your browser to continue: ${URL}`]);
    t.end();
});

test('redzip: gdrive auth: open url', async (t) => {
    const {open, overrides} = init();
    
    await authorize(current, overrides);
    
    t.calledWith(open, [URL]);
    t.end();
});

test('redzip: gdrive auth: generateAuthUrl options', async (t) => {
    const {
        generateAuthUrl,
        overrides,
    } = init();
    
    await authorize(current, overrides);
    const args = [{
        access_type: 'offline',
        prompt: 'consent',
        scope: ['https://www.googleapis.com/auth/drive'],
    }];
    
    t.calledWith(generateAuthUrl, args);
    t.end();
});

test('redzip: gdrive auth: refresh_token', async (t) => {
    const {getToken, overrides} = init();
    const result = await authorize(current, overrides);
    
    const expected = [
        {
            refresh_token: 'xyz',
        }, ['code'],
    ];
    
    t.deepEqual([result, getToken.args[0]], expected);
    t.end();
});

test('redzip: gdrive auth: open fails', async (t) => {
    const {overrides} = init({
        open: () => Promise.reject(Error('no display')),
    });
    
    const result = await authorize(current, overrides);
    
    const expected = {
        refresh_token: 'xyz',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive auth: waitForCode rejects', async (t) => {
    const {overrides} = init({
        waitForCode: () => Promise.reject(Error('access_denied')),
    });
    
    const [error] = await tryToCatch(authorize, current, overrides);
    
    t.equal(error.message, 'access_denied');
    t.end();
});

test('redzip: gdrive auth: waitForCode rejects: no getToken', async (t) => {
    const {getToken, overrides} = init({
        waitForCode: () => Promise.reject(Error('access_denied')),
    });
    
    await tryToCatch(authorize, current, overrides);
    
    t.notCalled(getToken);
    t.end();
});
