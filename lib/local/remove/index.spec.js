import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {stub, test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import write from '../write/index.js';
import remove from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const {assign} = Object;

test('redzip: local: remove: error', async (t) => {
    const [error] = await tryToCatch(remove, '/xxx/xxx', '');
    
    t.ok(error, error.message);
    t.end();
});

test('redzip: local: remove: file: rmdir throws ENOENT on windwos', async (t) => {
    const removeError = assign(Error('cannot remove on windows'), {
        code: 'ENOENT',
    });
    
    const rmdir = stub().throws(removeError);
    const unlink = stub();
    
    await remove('/xxx/xxx/', {
        rmdir,
        unlink,
    });
    
    const expected = '/xxx/xxx/';
    
    t.calledWith(unlink, [expected]);
    t.end();
});

test('redzip: local: remove: file: rmdir throws: unexpected', async (t) => {
    const removeError = assign(Error('cannot remove on windows'), {
        code: 'UNEXPECTED',
    });
    
    const rmdir = stub().throws(removeError);
    const unlink = stub();
    
    const [error] = await tryToCatch(remove, '/xxx/xxx/', {
        rmdir,
        unlink,
    });
    
    t.equal(error.code, 'UNEXPECTED');
    t.end();
});

test('redzip: local: remove: file', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'remove-me.txt');
    const innerPath = '';
    
    await write(outerPath, innerPath, Readable.from('hello'));
    const [error] = await tryToCatch(remove, outerPath);
    
    t.notOk(error);
    t.end();
});

test('redzip: local: remove: directory', async (t) => {
    const innerPath = '';
    const outerPath = join(__dirname, '..', 'fixture', 'remove-me');
    
    await write(outerPath, innerPath);
    const [error] = await tryToCatch(remove, outerPath);
    
    t.notOk(error);
    t.end();
});
