import {test} from 'supertape';
import {toFsError} from './to-fs-error.js';

test('redzip: fat: to-fs-error: keeps an error that already has a code', (t) => {
    const error = toFsError({
        code: 'ENOENT',
    }, '/a');
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: to-fs-error: maps a known FatFsResult to a FAT_ code', (t) => {
    const error = toFsError({
        result: 4,
    }, '/a');
    
    t.equal(error.code, 'FAT_NO_FILE');
    t.end();
});

test('redzip: fat: to-fs-error: falls back to FAT_EIO for an unknown result', (t) => {
    const error = toFsError({
        result: -1,
    }, '/a');
    
    t.equal(error.code, 'FAT_EIO');
    t.end();
});

test('redzip: fat: to-fs-error: sets the path', (t) => {
    const error = toFsError({
        result: -1,
    }, '/a');
    
    t.equal(error.path, '/a');
    t.end();
});
