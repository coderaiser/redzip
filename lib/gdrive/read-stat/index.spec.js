import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import readStat from './index.js';

const workPath = new URL('../fixture/work.gdrive', import.meta.url).pathname;

const files = {
    '/a.txt': 'hello',
    '/dir': null,
};

test('redzip: gdrive: read-stat: file', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const result = await readStat(workPath, '/a.txt', overrides);
    
    const expected = {
        type: 'file',
        name: 'a.txt',
        size: 5,
        date: new Date('2026-01-01T00:00:00.000Z'),
        owner: 0,
        mode: 0o644,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: read-stat: folder', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const {type, name, mode} = await readStat(workPath, '/dir', overrides);
    
    const result = {
        type,
        name,
        mode,
    };
    
    const expected = {
        type: 'dir',
        name: 'dir',
        mode: 0o755,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: read-stat: root', async (t) => {
    const {overrides} = createMockDrive({
        files,
    });
    
    const {type, name} = await readStat(workPath, '/', overrides);
    
    const result = {
        type,
        name,
    };
    
    const expected = {
        type: 'dir',
        name: '',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: read-stat: missing path', async (t) => {
    const {overrides} = createMockDrive();
    const [error] = await tryToCatch(readStat, workPath, '/missing', overrides);
    
    t.equal(error.message, `ENOENT: no such file or directory, stat '/missing'`);
    t.end();
});
