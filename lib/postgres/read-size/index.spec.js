import {test} from 'supertape';
import {
    begin,
    relations,
    primaryKey,
    count,
    rows,
    row,
    setup,
} from '../fixture/results.js';
import {readSize} from './index.js';

const size = async (innerPath, results, options = {
    type: 'raw',
}) => {
    const {overrides} = setup(results);
    return await readSize('/work.postgres', innerPath, options, overrides);
};

test('redzip: postgres: read-size: root', async (t) => {
    const result = await size('/', [begin, relations]);
    const expected = 0;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: read-size: offset', async (t) => {
    const result = await size('/users/offset', [
        begin,
        relations,
        primaryKey,
        count(3),
    ]);
    
    const expected = 0;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: read-size: table', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        count(2),
        rows(row(1), row(2)),
    ];
    
    const result = await size('/users', results);
    const expected = 110;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: read-size: page', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        count(3),
        rows(row(3)),
    ];
    
    const result = await size('/users/offset/2', results);
    const expected = 55;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: read-size: file: formatted', async (t) => {
    const results = [
        begin,
        relations,
        primaryKey,
        rows(row(1)),
    ];
    
    const {overrides} = setup(results);
    const result = await readSize('/work.postgres', '/users/1.json', undefined, overrides);
    
    t.equal(result, '55b');
    t.end();
});
