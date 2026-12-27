import {test} from 'supertape';
import {backends, localBackend} from './backends.js';
import * as zip from './zip/index.js';
import * as local from './local/index.js';
import * as fat from './fat/index.js';
import * as ext2 from './ext2/index.js';
import * as img from './img/index.js';
import {
    tar,
    tarGz,
    tarBzip2,
} from './tar/index.js';
import * as rar from './rar/index.js';
import * as dropbox from './dropbox/index.js';
import * as gdrive from './gdrive/index.js';
import * as postgres from './postgres/index.js';

test('redzip: backends: zip', (t) => {
    const [zipBackend] = backends;
    const result = zipBackend;
    
    const expected = {
        name: 'zip',
        extension: '.zip',
        module: zip,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: backends: fat', (t) => {
    const [, fatBackend] = backends;
    const result = fatBackend;
    
    const expected = {
        name: 'fat',
        extension: '.fat',
        module: fat,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: backends: ext2', (t) => {
    const [, , ext2Backend] = backends;
    
    const expected = {
        name: 'ext2',
        extension: '.ext2',
        module: ext2,
    };
    
    t.deepEqual(ext2Backend, expected);
    t.end();
});

test('redzip: backends: img', (t) => {
    const [
        ,
        ,
        ,
        imgBackend,
    ] = backends;
    
    const expected = {
        name: 'img',
        extension: '.img',
        module: img,
    };
    
    t.deepEqual(imgBackend, expected);
    t.end();
});

test('redzip: backends: tar', (t) => {
    const [
        ,
        ,
        ,
        ,
        tarBackend,
    ] = backends;
    
    const expected = {
        name: 'tar',
        extension: '.tar',
        module: tar,
    };
    
    t.deepEqual(tarBackend, expected);
    t.end();
});

test('redzip: backends: tar.gz', (t) => {
    const [
        ,
        ,
        ,
        ,
        ,
        tarGzBackend,
    ] = backends;
    
    const expected = {
        name: 'tar.gz',
        extension: '.tar.gz',
        module: tarGz,
    };
    
    t.deepEqual(tarGzBackend, expected);
    t.end();
});

test('redzip: backends: tar.bz2', (t) => {
    const tarBzip2Backend = backends.at(-5);
    
    const expected = {
        name: 'tar.bz2',
        extension: '.tar.bz2',
        module: tarBzip2,
    };
    
    t.deepEqual(tarBzip2Backend, expected);
    t.end();
});

test('redzip: backends: rar', (t) => {
    const rarBackend = backends.at(-4);
    
    const expected = {
        name: 'rar',
        extension: '.rar',
        module: rar,
    };
    
    t.deepEqual(rarBackend, expected);
    t.end();
});

test('redzip: backends: dropbox', (t) => {
    const dropboxBackend = backends.at(-3);
    
    const expected = {
        name: 'dropbox',
        extension: '.dropbox',
        module: dropbox,
    };
    
    t.deepEqual(dropboxBackend, expected);
    t.end();
});

test('redzip: backends: gdrive', (t) => {
    const gdriveBackend = backends.at(-2);
    
    const expected = {
        name: 'gdrive',
        extension: '.gdrive',
        module: gdrive,
    };
    
    t.deepEqual(gdriveBackend, expected);
    t.end();
});

test('redzip: backends: postgres', (t) => {
    const postgresBackend = backends.at(-1);
    
    const expected = {
        name: 'postgres',
        extension: '.postgres',
        module: postgres,
    };
    
    t.deepEqual(postgresBackend, expected);
    t.end();
});

test('redzip: backends: local', (t) => {
    t.equal(localBackend, local);
    t.end();
});
