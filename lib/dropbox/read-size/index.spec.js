import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import readSize from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: read-size: file raw', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const size = await readSize(fixturePath, '/a.txt', {
        type: 'raw',
    }, {
        readDir,
    });
    
    t.equal(size, 5);
    t.end();
});

test('redzip: dropbox: read-size: file default', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const size = await readSize(fixturePath, '/a.txt', {}, {
        readDir,
    });
    
    const result = typeof size;
    const expected = 'string';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: read-size: folder, recursive sum', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hello',
            '/Photos/Sub': null,
            '/Photos/Sub/b.txt': 'hi',
        },
    });
    
    const size = await readSize(fixturePath, '/Photos', {
        type: 'raw',
    }, {
        readDir,
    });
    
    t.equal(size, 7);
    t.end();
});

test('redzip: dropbox: read-size: empty folder', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const size = await readSize(fixturePath, '/Photos', {
        type: 'raw',
    }, {
        readDir,
    });
    
    t.equal(size, 0);
    t.end();
});

test('redzip: dropbox: read-size: not found', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(readSize, fixturePath, '/nope', {}, {
        readDir,
    });
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
