import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import remove from './index.js';

const isUpdateMethod = ({method}) => method === 'update';
const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'hello',
    '/dir': null,
    '/dir/b.txt': 'x',
};

const getUpdates = (calls) => calls.filter(isUpdateMethod);

test('redzip: gdrive: remove: file goes to the trash', async (t) => {
    const {
        overrides,
        calls,
        findByName,
    } = createMockDrive({
        files,
    });
    
    await remove(workPath, '/a.txt', overrides);
    
    const expected = [{
        method: 'update',
        params: {
            fileId: findByName('a.txt').id,
            requestBody: {
                trashed: true,
            },
        },
    }];
    
    const result = getUpdates(calls);
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: remove: folder goes to the trash', async (t) => {
    const {overrides, findByName} = createMockDrive({
        files,
    });
    
    await remove(workPath, '/dir', overrides);
    
    t.ok(findByName('dir').trashed);
    t.end();
});

test('redzip: gdrive: remove: root gives EPERM and no request', async (t) => {
    const {overrides, calls} = createMockDrive({
        files,
    });
    
    const [error] = await tryToCatch(remove, workPath, '/', overrides);
    
    const result = {
        code: error.code,
        calls: calls.length,
    };
    
    const expected = {
        code: 'EPERM',
        calls: 0,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: remove: missing path', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(remove, workPath, '/missing', overrides);
    
    t.equal(error.message, `ENOENT: no such file or directory, unlink '/missing'`);
    t.end();
});

test('redzip: gdrive: remove: files.update error is mapped', async (t) => {
    const mock = createMockDrive({
        files,
    });
    
    const client = {
        files: {
            ...mock.client.files,
            update: stub().rejects(Object.assign(Error('unauthorized'), {
                status: 401,
            })),
        },
    };
    
    const [error] = await tryToCatch(remove, workPath, '/a.txt', {
        drive: () => client,
        cache: new Map(),
    });
    
    t.equal(error.code, 'EACCES');
    t.end();
});
