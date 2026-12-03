import process from 'node:process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
    stat,
    rmdir,
    unlink,
} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {createGzip} from 'node:zlib';
import {createReadStream} from 'node:fs';
import {test} from 'supertape';
import {pullout} from 'pullout';
import readStat from '../read-stat/index.js';
import write from './index.js';

const DIRECTORY = 0o40_000;
const FILE = 0o100_000;

function getMode(type) {
    return type | 0o777 & ~process.umask();
}

test('redzip: local: write', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me.txt');
    const data = 'hello';
    const innerPath = '';
    
    await write(name, innerPath, Readable.from(data));
    const result = await pullout(createReadStream(name));
    
    await unlink(name);
    
    t.equal(result, data);
    t.end();
});

test('redzip: local: write: date', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me.txt');
    const data = 'hello';
    const innerPath = '';
    
    const mtime = new Date(1996, 1, 29);
    
    await write(name, innerPath, Readable.from(data), {
        date: mtime,
    });
    
    const {date} = await readStat(name, innerPath);
    
    await unlink(name);
    
    t.deepEqual(date, mtime);
    t.end();
});

test('redzip: local: write: date: nested', async (t) => {
    const name = join(tmpdir(), 'hello', 'world', 'redzip-remove-me.txt');
    const data = 'hello';
    const innerPath = '';
    
    const mtime = new Date(1996, 1, 29);
    
    await write(name, innerPath, Readable.from(data), {
        date: mtime,
    });
    
    const {date} = await readStat(name, innerPath);
    
    await unlink(name);
    
    t.deepEqual(date, mtime);
    t.end();
});

test('redzip: local: write: file: nested: date', async (t) => {
    const dirPath = join(tmpdir(), 'hello');
    const name = join(dirPath, 'redzip-remove-me.txt');
    const data = 'hello';
    const innerPath = '';
    
    const mtime = new Date(1996, 1, 29);
    
    await write(dirPath, innerPath, null, {
        date: mtime,
    });
    
    await write(name, innerPath, Readable.from(data));
    
    const {date} = await readStat(dirPath);
    
    await unlink(name);
    
    t.deepEqual(date, mtime);
    t.end();
});

test('redzip: local: write: dir: nested: date', async (t) => {
    const dirPath = join(tmpdir(), 'hello');
    const name = join(dirPath, 'world');
    
    const innerPath = '';
    
    const mtime = new Date(1996, 1, 29);
    
    await write(dirPath, dirPath, null, {
        date: mtime,
    });
    
    await write(name, innerPath);
    
    const {date} = await readStat(dirPath);
    
    await rmdir(name);
    
    t.deepEqual(date, mtime);
    t.end();
});

test('redzip: local: write: directory', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me');
    const innerPath = '';
    
    await write(name, innerPath);
    const result = await stat(name);
    
    await rmdir(name);
    
    t.ok(result.isDirectory(), 'should create directory');
    t.end();
});

test('redzip: local: write: directory: date', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me');
    const innerPath = '';
    
    const mtime = new Date(1996, 1, 29);
    
    await write(name, innerPath, null, {
        date: mtime,
    });
    const {date} = await readStat(name, innerPath);
    
    await rmdir(name);
    
    t.deepEqual(date, mtime);
    t.end();
});

test('redzip: local: write: directory: mode', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me');
    const innerPath = '';
    
    await write(name, innerPath, null, {
        mode: 0o777,
    });
    
    const {mode} = await stat(name);
    await rmdir(name);
    
    t.equal(mode, getMode(DIRECTORY), 'should create directory with mode');
    t.end();
});

test('redzip: local: write: file: mode', async (t) => {
    const outerPath = join(tmpdir(), 'redzip-remove-me.txt');
    const innerPath = '';
    
    await write(outerPath, innerPath, Readable.from('hello'), {
        mode: 0o777,
    });
    
    const {mode} = await stat(outerPath);
    await unlink(outerPath);
    
    t.equal(mode, getMode(FILE), 'should create file with mode');
    t.end();
});

test('redzip: local: write: unzip', async (t) => {
    const name = join(tmpdir(), 'redzip-remove-me.txt');
    const data = 'hello';
    const innerPath = '';
    
    const readableStream = Readable
        .from(data)
        .pipe(createGzip());
    
    await write(name, innerPath, readableStream, {
        unzip: true,
    });
    
    const result = await pullout(createReadStream(name));
    
    await unlink(name);
    
    t.equal(result, data);
    t.end();
});
