import {fileURLToPath} from 'node:url';
import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import {tryToCatch} from 'try-to-catch';
import {open, findEntry} from './archive.js';

const fixture = fileURLToPath(new URL('./fixture/fixture.rar', import.meta.url));
const notRar = fileURLToPath(new URL('./archive.js', import.meta.url));

test('redzip: rar: archive: open', async (t) => {
    const archive = await open(fixture);
    const result = [];
    
    for (const {name} of archive.entries) {
        result.push(name);
    }
    
    const expected = [
        'hello.txt',
        'empty-folder',
        'nested/words.txt',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: archive: open: not rar', async (t) => {
    const [error] = await tryToCatch(open, notRar);
    
    t.match(error.message, 'does not hold a valid RAR archive');
    t.end();
});

test('redzip: rar: archive: open: not rar: code and path', async (t) => {
    const [error] = await tryToCatch(open, notRar);
    const result = [error.code, error.path];
    const expected = ['RAR_NOT_ARCHIVE', notRar];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: archive: findEntry', (t) => {
    const archive = {
        entries: [{
            name: 'hello.txt',
        }],
    };
    
    const {name} = findEntry(archive, '/hello.txt', 'stat');
    
    t.equal(name, 'hello.txt');
    t.end();
});

test('redzip: rar: archive: findEntry: ENOENT', (t) => {
    const archive = {
        entries: [],
    };
    
    const [error] = tryCatch(findEntry, archive, 'missing.txt', 'stat');
    
    t.match(error.message, 'ENOENT: no such file or directory, stat');
    t.end();
});

test('redzip: rar: archive: findEntry: backslash', (t) => {
    const archive = {
        entries: [{
            name: 'sub\\dir1\\file1.txt',
        }],
    };
    
    const {name} = findEntry(archive, 'sub/dir1/file1.txt', 'stat');
    
    t.equal(name, 'sub\\dir1\\file1.txt');
    t.end();
});
