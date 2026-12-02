import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Buffer} from 'node:buffer';
import {EventEmitter} from 'node:events';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {wrapTarError, tagBzip2Error} from './detect.js';
import {listEntries} from './entries.js';

test('redzip: tar: detect: gzip error', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'Z_DATA_ERROR',
    });
    
    const result = wrapTarError('/a.tar.gz', error, {
        gzip: true,
    });
    
    t.equal(result.message, `'/a.tar.gz' is not a valid gzip file`);
    t.end();
});

test('redzip: tar: detect: gzip error: code and path', (t) => {
    const error = Object.assign(Error('x'), {
        code: 'Z_DATA_ERROR',
    });
    
    const result = wrapTarError('/a.tar.gz', error, {
        gzip: true,
    });
    
    const expected = [
        'TAR_NOT_GZIP',
        '/a.tar.gz',
    ];
    
    t.deepEqual([result.code, result.path], expected);
    t.end();
});

test('redzip: tar: detect: tar error', (t) => {
    const result = wrapTarError('/a.tar', Error('Unexpected end of data'), {
        gzip: false,
    });
    
    t.equal(result.message, `'/a.tar' does not hold a valid tar archive`);
    t.end();
});

test('redzip: tar: detect: tar error: code and path', (t) => {
    const result = wrapTarError('/a.tar', Error('Unexpected end of data'), {
        gzip: false,
    });
    
    const expected = [
        'TAR_NOT_ARCHIVE',
        '/a.tar',
    ];
    
    t.deepEqual([result.code, result.path], expected);
    t.end();
});

test('redzip: tar: detect: tar.gz error', (t) => {
    const result = wrapTarError('/a.tar.gz', Error('Unexpected end of data'), {
        gzip: true,
    });
    
    t.equal(result.message, `'/a.tar.gz' does not hold a valid tar.gz archive`);
    t.end();
});

test('redzip: tar: detect: other error', (t) => {
    const error = Error('other');
    const result = wrapTarError('/a.tar', error, {});
    
    t.equal(result, error);
    t.end();
});

test('redzip: tar: detect: truncated file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar');
    
    await writeFile(outerPath, Buffer.alloc(100));
    const [error] = await tryToCatch(listEntries, outerPath);
    
    restoreFs();
    
    t.match(error.message, 'does not hold a valid tar archive');
    t.end();
});

test('redzip: tar: detect: not gzip', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar.gz');
    
    await writeFile(outerPath, 'not gzip at all');
    const [error] = await tryToCatch(listEntries, outerPath, {
        gzip: true,
    });
    
    restoreFs();
    
    t.match(error.message, 'is not a valid gzip file');
    t.end();
});

test('redzip: tar: detect: bzip2 error', (t) => {
    const error = Object.assign(Error('x'), {
        bzip2: true,
    });
    
    const result = wrapTarError('/a.tar.bz2', error, {
        bzip2: true,
    });
    
    t.equal(result.message, `'/a.tar.bz2' is not a valid bzip2 file`);
    t.end();
});

test('redzip: tar: detect: bzip2 error: code and path', (t) => {
    const error = Object.assign(Error('x'), {
        bzip2: true,
    });
    
    const result = wrapTarError('/a.tar.bz2', error, {
        bzip2: true,
    });
    
    const expected = [
        'TAR_NOT_BZIP2',
        '/a.tar.bz2',
    ];
    
    t.deepEqual([result.code, result.path], expected);
    t.end();
});

test('redzip: tar: detect: bzip2 error wins over tar error', (t) => {
    const error = Object.assign(Error('Unexpected end of data'), {
        bzip2: true,
    });
    
    const result = wrapTarError('/a.tar.bz2', error, {
        bzip2: true,
    });
    
    t.equal(result.message, `'/a.tar.bz2' is not a valid bzip2 file`);
    t.end();
});

test('redzip: tar: detect: tar.bz2 error', (t) => {
    const result = wrapTarError('/a.tar.bz2', Error('Unexpected end of data'), {
        bzip2: true,
    });
    
    t.equal(result.message, `'/a.tar.bz2' does not hold a valid tar.bz2 archive`);
    t.end();
});

test('redzip: tar: detect: tagBzip2Error', (t) => {
    const stream = new EventEmitter();
    const error = Error('x');
    
    tagBzip2Error(stream);
    stream.emit('error', error);
    
    t.ok(error.bzip2);
    t.end();
});
