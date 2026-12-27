import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockClient} from '../fixture/mock.js';
import {withClient} from './index.js';

const getText = ({text}) => text;
const url = 'postgres://localhost/app';
const select = async (query) => await query('SELECT 1');
const getTexts = (queries) => queries.map(getText);

test('redzip: postgres: with-client: commit', async (t) => {
    const {Client, queries} = createMockClient();
    
    await withClient({url}, {}, select, {
        Client,
    });
    const result = getTexts(queries);
    
    const expected = [
        'BEGIN',
        'SELECT 1',
        'COMMIT',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: with-client: read only', async (t) => {
    const {Client, queries} = createMockClient();
    
    await withClient({url}, {readOnly: true}, select, {
        Client,
    });
    
    t.equal(queries[0].text, 'BEGIN TRANSACTION READ ONLY');
    t.end();
});

test('redzip: postgres: with-client: rollback', async (t) => {
    const {Client, queries} = createMockClient([{}, Error('boom')]);
    
    await tryToCatch(withClient, {url}, {}, select, {
        Client,
    });
    const result = getTexts(queries);
    
    const expected = [
        'BEGIN',
        'SELECT 1',
        'ROLLBACK',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: with-client: error is not changed, when rollback fails', async (t) => {
    const boom = Error('boom');
    const {Client} = createMockClient([{}, boom, Error('rollback')]);
    
    const [error] = await tryToCatch(withClient, {url}, {}, select, {
        Client,
    });
    
    t.equal(error, boom);
    t.end();
});

test('redzip: postgres: with-client: end after success', async (t) => {
    const {Client, calls} = createMockClient();
    
    await withClient({url}, {}, select, {
        Client,
    });
    const result = calls;
    
    const expected = [
        'connect',
        'end',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: with-client: end after error', async (t) => {
    const {Client, calls} = createMockClient([
        Error('boom'),
    ]);
    
    await tryToCatch(withClient, {url}, {}, select, {
        Client,
    });
    const result = calls;
    
    const expected = [
        'connect',
        'end',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: with-client: default Client', async (t) => {
    const config = {
        url: 'postgres://localhost:1/app',
    };
    
    const [error] = await tryToCatch(withClient, config, {}, select);
    
    t.equal(error.code, 'ECONNREFUSED');
    t.end();
});
