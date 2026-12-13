import {tryToCatch} from 'try-to-catch';
import {DropboxAuth as _DropboxAuth} from 'dropbox';
import _open from 'open';
import {
    waitForCode as _waitForCode,
    getPort as _getPort,
} from '#oauth/server';

const isString = (a) => typeof a === 'string';
const isFilled = (a) => isString(a) && a.length > 0;

export const authorize = async (current, overrides = {}) => {
    const {
        DropboxAuth = _DropboxAuth,
        open = _open,
        getPort = _getPort,
        waitForCode = _waitForCode,
        log = console.log,
    } = overrides;
    
    checkClientId(current);
    
    const port = getPort();
    const redirectUri = `http://localhost:${port}/`;
    
    const auth = new DropboxAuth({
        clientId: current.client_id,
    });
    
    const url = await auth.getAuthenticationUrl(redirectUri, null, 'code', 'offline', null, 'none', true);
    
    const codePromise = waitForCode({
        port,
        ...overrides,
    });
    
    log(`Open this URL in your browser to continue: ${url}`);
    await tryToCatch(open, url);
    
    const code = await codePromise;
    const {result} = await auth.getAccessTokenFromCode(redirectUri, code);
    
    return {
        refresh_token: result.refresh_token,
    };
};

function checkClientId(current) {
    if (current && isFilled(current.client_id))
        return;
    
    throw Error(
        'client_id is missing: add it to the .dropbox file first. Register a ' +
        '"Scoped access" app at https://www.dropbox.com/developers/apps, with redirect URI ' +
        'http://localhost:1337/ (or your REDZIP_PORT), and put its App key in {"client_id": "..."}.',
    );
}
