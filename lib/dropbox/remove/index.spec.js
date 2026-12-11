import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import remove from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: remove: file', async (t) => {
    const {store, remove: removeFn} = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    await remove(fixturePath, '/a.txt', {
        remove: removeFn,
    });
    const result = store.has('/a.txt');
    
    t.notOk(result);
    t.end();
});

test('redzip: dropbox: remove: folder removes itself and descendants', async (t) => {
    const {store, remove: removeFn} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hello',
        },
    });
    
    await remove(fixturePath, '/Photos/', {
        remove: removeFn,
    });
    const result = [...store.keys()];
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: remove: api error propagates unchanged', async (t) => {
    const {remove: removeFn} = createMockDropbox({
        token: 'real-token',
    });
    
    const [error] = await tryToCatch(remove, fixturePath, '/a.txt', {
        remove: removeFn,
    });
    
    t.equal(error.message, 'invalid_access_token/');
    t.end();
});
