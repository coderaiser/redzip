import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import readStat from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: read-stat: file', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const stat = await readStat(fixturePath, '/a.txt', {
        readDir,
    });
    
    const expected = {
        type: 'file',
        size: 5,
        owner: 0,
        mode: 0o644,
    };
    
    const result = {
        type: stat.type,
        size: stat.size,
        owner: stat.owner,
        mode: stat.mode,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: read-stat: folder', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const stat = await readStat(fixturePath, '/Photos', {
        readDir,
    });
    
    const expected = {
        type: 'dir',
        mode: 0o755,
    };
    
    const result = {
        type: stat.type,
        mode: stat.mode,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: read-stat: root', async (t) => {
    const {readDir} = createMockDropbox();
    
    const stat = await readStat(fixturePath, '/', {
        readDir,
    });
    
    const expected = {
        type: 'dir',
        name: '',
    };
    
    const result = {
        type: stat.type,
        name: stat.name,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: read-stat: not found', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(readStat, fixturePath, '/nope', {
        readDir,
    });
    
    const expected = {
        code: 'ENOENT',
        message: `ENOENT: no such file or directory, stat '/nope'`,
    };
    
    const result = {
        code: error.code,
        message: error.message,
    };
    
    t.deepEqual(result, expected);
    t.end();
});
