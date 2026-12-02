import {Readable} from 'node:stream';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    pulloutWithLimit,
    DEFAULT_WRITE_LIMIT,
} from './pullout-limit.js';

test('redzip: pullout-limit: under limit', async (t) => {
    const result = await pulloutWithLimit('/a.fat', Readable.from('hello'), {
        limit: 10,
    });
    
    t.equal(result.toString(), 'hello');
    t.end();
});

test('redzip: pullout-limit: over limit: code', async (t) => {
    const [error] = await tryToCatch(pulloutWithLimit, '/a.fat', Readable.from('hello world'), {
        limit: 5,
    });
    
    t.equal(error.code, 'EFBIG');
    t.end();
});

test('redzip: pullout-limit: over limit: message', async (t) => {
    const [error] = await tryToCatch(pulloutWithLimit, '/a.fat', Readable.from('hello world'), {
        limit: 5,
    });
    
    t.equal(error.message, `'/a.fat' is larger than 5 bytes and cannot be rewritten`);
    t.end();
});

test('redzip: pullout-limit: other error is rethrown', async (t) => {
    const stream = new Readable({
        read() {
            this.destroy(Error('boom'));
        },
    });
    
    const [error] = await tryToCatch(pulloutWithLimit, '/a.fat', stream);
    
    t.equal(error.message, 'boom');
    t.end();
});

test('redzip: pullout-limit: default limit', (t) => {
    t.equal(DEFAULT_WRITE_LIMIT, 100 * 1024 * 1024);
    t.end();
});

test('redzip: pullout-limit: default limit is used when options omitted', async (t) => {
    const result = await pulloutWithLimit('/a.fat', Readable.from('hi'));
    
    t.equal(result.toString(), 'hi');
    t.end();
});
