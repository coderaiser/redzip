import {EventEmitter} from 'node:events';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {stub, test} from 'supertape';
import wait from '@iocmd/wait';
import {tryToCatch} from 'try-to-catch';
import read from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const promiseAll = Promise.all.bind(Promise);

test('redzip: local: read: contentLength', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'hello.txt');
    const innerPath = '';
    
    const {contentLength} = await read(outerPath, innerPath);
    
    t.equal(contentLength, 6);
    t.end();
});

test('redzip: local: read: size: error', async (t) => {
    const outerPath = '/root/hello';
    const innerPath = '';
    
    const [error] = await tryToCatch(read, outerPath, innerPath);
    
    t.ok(error);
    t.end();
});

test('redzip: local: read: readpath: error', async (t) => {
    const outerPath = join(__dirname, '..', 'fixture', 'hello.txt');
    const innerPath = '';
    
    const realpath = stub().rejects(Error(''));
    const {contentLength} = await read(outerPath, innerPath, {
        realpath,
    });
    
    t.equal(contentLength, 6);
    t.end();
});

test('redzip: local: read: unzip: error', async (t) => {
    const innerPath = '';
    const emitter = new EventEmitter();
    const createReadStream = () => emitter;
    const emit = emitter.emit.bind(emitter);
    
    const expectedError = Error('cannot open');
    
    const [error] = await tryToCatch(promiseAll, [
        read(__filename, innerPath, {
            createReadStream,
        }),
        wait(emit, 'error', expectedError),
    ]);
    
    t.equal(error, expectedError);
    t.end();
});
