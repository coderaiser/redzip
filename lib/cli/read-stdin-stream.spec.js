import {Buffer} from 'node:buffer';
import {test, stub} from 'supertape';
import {readStdinStream} from './read-stdin-stream.js';

const isFn = (a) => typeof a === 'function';

test('redzip: cli read-stdin-stream: reads a pipeable stream', async (t) => {
    const readStdin = stub().resolves(Buffer.from('hello'));
    const stdin = {};
    
    const stream = await readStdinStream({
        readStdin,
        stdin,
    });
    
    const result = isFn(stream.pipe);
    
    t.ok(result);
    t.end();
});

test('redzip: cli read-stdin-stream: forwards type and stdin to readStdin', async (t) => {
    const readStdin = stub().resolves(Buffer.from(''));
    const stdin = {};
    
    await readStdinStream({
        readStdin,
        stdin,
    });
    const args = [{
        type: 'buffer',
        stdin,
    }];
    
    t.calledWith(readStdin, args);
    t.end();
});

test('redzip: cli read-stdin-stream: empty buffer still yields one empty chunk, not zero chunks', async (t) => {
    const readStdin = stub().resolves(Buffer.alloc(0));
    const stdin = {};
    
    const stream = await readStdinStream({
        readStdin,
        stdin,
    });
    
    const chunks = [];
    
    for await (const chunk of stream)
        chunks.push(chunk);
    
    t.equal(chunks.length, 1);
    t.end();
});
