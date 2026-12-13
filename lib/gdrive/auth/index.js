import {tryToCatch} from 'try-to-catch';
import {auth as _auth} from '@googleapis/drive';
import _open from 'open';
import {
    waitForCode as _waitForCode,
    getPort as _getPort,
} from '#oauth/server';

const isString = (a) => typeof a === 'string';
const isFilled = (a) => isString(a) && a.length > 0;
const SCOPE = ['https://www.googleapis.com/auth/drive'];

export const authorize = async (current, overrides = {}) => {
    const {
        OAuth2 = _auth.OAuth2,
        open = _open,
        getPort = _getPort,
        waitForCode = _waitForCode,
        log = console.log,
    } = overrides;
    
    checkCredentials(current);
    
    const port = getPort();
    const redirectUri = `http://localhost:${port}/`;
    const client = new OAuth2(current.client_id, current.client_secret, redirectUri);
    
    const url = client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: SCOPE,
    });
    
    const codePromise = waitForCode({
        port,
        ...overrides,
    });
    
    log(`Open this URL in your browser to continue: ${url}`);
    await tryToCatch(open, url);
    
    const code = await codePromise;
    const {tokens} = await client.getToken(code);
    
    return {
        refresh_token: tokens.refresh_token,
    };
};

function checkCredentials(current) {
    if (current && isFilled(current.client_id) && isFilled(current.client_secret))
        return;
    
    throw Error('client_id/client_secret are missing: add them to the .gdrive file first. Register a "Desktop app" OAuth client at https://console.cloud.google.com/apis/credentials, and put its values in {"client_id": "...", "client_secret": "..."}.');
}
