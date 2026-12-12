import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import {list} from './index.js';

const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'hello',
    '/dir': null,
    '/dir/b.txt': 'x',
};

test('redzip: gdrive: list: file', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await list(workPath, '/a.txt', overrides);
    const expected = [`${workPath}/a.txt`];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list: folder', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await list(workPath, '/dir', overrides);
    const expected = [`${workPath}/dir/b.txt`];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list: root', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await list(workPath, '/', overrides);
    
    const expected = [
        `${workPath}/a.txt`,
        `${workPath}/dir`,
        `${workPath}/dir/b.txt`,
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list: missing path', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(list, workPath, '/missing', overrides);
    
    t.equal(error.message, `ENOENT: no such file or directory, scandir '/missing'`);
    t.end();
});
