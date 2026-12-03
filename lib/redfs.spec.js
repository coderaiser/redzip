import path from 'node:path';
import {test} from 'supertape';
import redfs from './redfs.js';
import * as fat from './fat/index.js';
import * as ext2 from './ext2/index.js';
import * as img from './img/index.js';
import {
    tar,
    tarGz,
    tarBzip2,
} from './tar/index.js';
import * as rar from './rar/index.js';
import * as local from './local/index.js';

test('redzip: redfs', (t) => {
    const {sep} = path.win32;
    const [, outerPath] = redfs('c:\\windows', {
        sep,
    });
    
    const expected = 'c:\\windows';
    
    t.equal(outerPath, expected);
    t.end();
});

test('redzip: redfs: outer', (t) => {
    const {sep} = path.win32;
    const [, outerPath] = redfs('c:\\windows\\hello.zip\\readme.txt', {
        sep,
    });
    
    const expected = 'c:\\windows\\hello.zip';
    
    t.equal(outerPath, expected);
    t.end();
});

test('redzip: redfs: inner', (t) => {
    const {sep} = path.win32;
    const [, , innerPath] = redfs('c:\\windows\\hello.zip\\readme.txt', {
        sep,
    });
    
    const expected = '/readme.txt';
    
    t.equal(innerPath, expected);
    t.end();
});

test('redzip: redfs: fat', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.fat/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [fat, '/tmp/a.fat', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: ext2', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.ext2/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [ext2, '/tmp/a.ext2', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: img', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.img/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [img, '/tmp/a.img', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar', (t) => {
    const result = redfs('/tmp/a.tar/hello.txt', {
        sep: '/',
    });
    
    const expected = [tar, '/tmp/a.tar', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar.gz', (t) => {
    const result = redfs('/tmp/a.tar.gz/hello.txt', {
        sep: '/',
    });
    
    const expected = [tarGz, '/tmp/a.tar.gz', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar.bz2', (t) => {
    const result = redfs('/tmp/a.tar.bz2/hello.txt', {
        sep: '/',
    });
    
    const expected = [tarBzip2, '/tmp/a.tar.bz2', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: rar', (t) => {
    const result = redfs('/tmp/a.rar/hello.txt', {
        sep: '/',
    });
    
    const expected = [rar, '/tmp/a.rar', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: no inner path after marker', (t) => {
    const [backend, outerPath, innerPath] = redfs('a.fat', {
        sep: '',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [local, 'a.fat', ''];
    
    t.deepEqual(result, expected);
    t.end();
});
