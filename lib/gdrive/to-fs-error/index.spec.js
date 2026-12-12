import {test} from 'supertape';
import {
    createEnoent,
    createFsError,
    toFsError,
} from './index.js';

const context = {
    syscall: 'open',
    path: '/a.txt',
};

test('redzip: gdrive: to-fs-error: createFsError', (t) => {
    const error = createFsError('EEXIST', 'file already exists', 'mkdir', '/a');
    
    const result = {
        message: error.message,
        code: error.code,
        path: error.path,
    };
    
    const expected = {
        message: `EEXIST: file already exists, mkdir '/a'`,
        code: 'EEXIST',
        path: '/a',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-fs-error: createEnoent', (t) => {
    const {message, code} = createEnoent('stat', '/a');
    
    const result = {
        message,
        code,
    };
    
    const expected = {
        message: `ENOENT: no such file or directory, stat '/a'`,
        code: 'ENOENT',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-fs-error: status 404', (t) => {
    const error = Object.assign(Error('not found'), {
        status: 404,
    });
    
    const result = toFsError(error, context);
    
    t.equal(result.code, 'ENOENT');
    t.end();
});

test('redzip: gdrive: to-fs-error: code "404" without status', (t) => {
    const error = Object.assign(Error('not found'), {
        code: '404',
    });
    
    const result = toFsError(error, context);
    
    t.equal(result.code, 'ENOENT');
    t.end();
});

test('redzip: gdrive: to-fs-error: status 401', (t) => {
    const error = Object.assign(Error('unauthorized'), {
        status: 401,
    });
    
    const result = toFsError(error, context);
    
    t.equal(result.code, 'EACCES');
    t.end();
});

test('redzip: gdrive: to-fs-error: invalid_grant', (t) => {
    const error = Object.assign(Error('invalid_grant'), {
        status: 400,
    });
    
    const result = toFsError(error, context);
    
    t.equal(result.code, 'EACCES');
    t.end();
});

test('redzip: gdrive: to-fs-error: other error is returned as is', (t) => {
    const error = Error('boom');
    const result = toFsError(error, context);
    
    t.equal(result, error);
    t.end();
});
