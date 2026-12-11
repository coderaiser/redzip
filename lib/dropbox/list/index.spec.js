import {join} from 'node:path';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import {list} from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: list: file', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const result = await list(fixturePath, '/a.txt', {
        readDir,
    });
    
    const expected = [
        join(fixturePath, '/a.txt'),
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: list: folder, recursive full paths', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
            '/Photos/Sub': null,
            '/Photos/Sub/b.txt': 'yo',
        },
    });
    
    const result = await list(fixturePath, '/Photos', {
        readDir,
    });
    
    const expected = [
        join(fixturePath, '/Photos/a.txt'),
        join(fixturePath, '/Photos/Sub'),
        join(fixturePath, '/Photos/Sub/b.txt'),
    ];
    
    t.deepEqual(result.sort(), expected.sort());
    t.end();
});

test('redzip: dropbox: list: empty folder', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const result = await list(fixturePath, '/Photos', {
        readDir,
    });
    
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: list: not found', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(list, fixturePath, '/nope', {
        readDir,
    });
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
