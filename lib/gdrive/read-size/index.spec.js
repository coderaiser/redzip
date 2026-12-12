import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import readSize from './index.js';

const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'hello',
    '/dir': null,
    '/dir/b.txt': 'aa',
    '/dir/sub': null,
    '/dir/sub/c.txt': 'bbb',
};

test('redzip: gdrive: read-size: file, formatted', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readSize(workPath, '/a.txt', {}, overrides);
    
    t.equal(result, '5b');
    t.end();
});

test('redzip: gdrive: read-size: file, raw', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readSize(workPath, '/a.txt', {
        type: 'raw',
    }, overrides);
    
    t.equal(result, 5);
    t.end();
});

test('redzip: gdrive: read-size: folder is the sum of all files below it', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readSize(workPath, '/dir', {
        type: 'raw',
    }, overrides);
    
    t.equal(result, 5);
    t.end();
});

test('redzip: gdrive: read-size: root', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readSize(workPath, '/', {
        type: 'raw',
    }, overrides);
    
    t.equal(result, 10);
    t.end();
});

test('redzip: gdrive: read-size: native file adds 0', async (t) => {
    const {overrides, add} = createMockDrive({
        files,
    });
    
    add('root', {
        name: 'doc',
        mimeType: 'application/vnd.google-apps.document',
    });
    
    const result = await readSize(workPath, '/', {
        type: 'raw',
    }, overrides);
    
    t.equal(result, 10);
    t.end();
});

test('redzip: gdrive: read-size: no options', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readSize(workPath, '/a.txt', undefined, overrides);
    
    t.equal(result, '5b');
    t.end();
});

test('redzip: gdrive: read-size: missing path', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(readSize, workPath, '/missing', {}, overrides);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
