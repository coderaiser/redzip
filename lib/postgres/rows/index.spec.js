import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    countRows,
    listFiles,
    findRow,
} from './index.js';

const source = {
    from: '"public"."users"',
    columns: ['a', 'b'],
};

const empty = {
    from: '"public"."logs"',
    columns: [],
};

const fields = [{
    name: 'a',
    dataTypeID: 23,
}, {
    name: 'b',
    dataTypeID: 25,
}];

const createQuery = (result, queries = []) => (text, values) => {
    queries.push({
        text,
        values,
    });
    
    return result;
};

test('redzip: postgres: rows: count', async (t) => {
    const query = createQuery({
        rows: [{
            count: '3',
        }],
    });
    
    const result = await countRows(query, source);
    const expected = 3;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: rows: count: without NULL names', async (t) => {
    const queries = [];
    const query = createQuery({
        rows: [{
            count: '0',
        }],
    }, queries);
    
    await countRows(query, source);
    const expected = 'SELECT count(*) AS count FROM "public"."users" WHERE "a" IS NOT NULL AND "b" IS NOT NULL';
    
    t.equal(queries[0].text, expected);
    t.end();
});

test('redzip: postgres: rows: count: no name column', async (t) => {
    const result = await countRows(createQuery(), empty);
    const expected = 0;
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: rows: page: query', async (t) => {
    const queries = [];
    const query = createQuery({
        fields,
        rows: [],
    }, queries);
    
    await listFiles(query, source, {
        offset: 4,
        limit: 2,
    });
    
    const expected = {
        text: 'SELECT * FROM "public"."users" WHERE "a" IS NOT NULL AND "b" IS NOT NULL ORDER BY "a", "b" LIMIT $1 OFFSET $2',
        values: [2, 4],
    };
    
    t.deepEqual(queries[0], expected);
    t.end();
});

test('redzip: postgres: rows: page: file', async (t) => {
    const query = createQuery({
        fields,
        rows: [{
            a: 1,
            b: 'x',
        }],
    });
    
    const [file] = await listFiles(query, source, {
        offset: 0,
        limit: 2,
    });
    
    const expected = {
        name: '1,x.json',
        content: '{\n    "a": 1,\n    "b": "x"\n}',
    };
    
    t.deepEqual(file, expected);
    t.end();
});

test('redzip: postgres: rows: page: no name column', async (t) => {
    const result = await listFiles(createQuery(), empty, {
        offset: 0,
        limit: 2,
    });
    
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: postgres: rows: page: duplicate rows', async (t) => {
    const row = {
        a: 1,
        b: 'x',
    };
    
    const query = createQuery({
        fields,
        rows: [row, row],
    });
    
    const [error] = await tryToCatch(listFiles, query, source, {
        offset: 0,
        limit: 2,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: postgres: rows: page: duplicate columns', async (t) => {
    const query = createQuery({
        fields: [...fields, fields[0]],
        rows: [],
    });
    
    const [error] = await tryToCatch(listFiles, query, source, {
        offset: 0,
        limit: 2,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: postgres: rows: find: query', async (t) => {
    const queries = [];
    const query = createQuery({
        fields,
        rows: [],
    }, queries);
    
    await findRow(query, source, ['1', 'x'], {
        lock: true,
    });
    
    const expected = {
        text: 'SELECT * FROM "public"."users" WHERE "a" = $1 AND "b" = $2 LIMIT 2 FOR UPDATE',
        values: ['1', 'x'],
    };
    
    t.deepEqual(queries[0], expected);
    t.end();
});

test('redzip: postgres: rows: find: bytea key', async (t) => {
    const queries = [];
    const query = createQuery({
        fields,
        rows: [],
    }, queries);
    
    await findRow(query, {
        ...source,
        columns: ['a'],
        keyTypes: [17],
    }, ['aGk=']);
    const result = String(queries[0].values[0]);
    const expected = 'hi';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: postgres: rows: find: no row', async (t) => {
    const query = createQuery({
        fields,
        rows: [],
    });
    
    const {row} = await findRow(query, source, ['1', 'x']);
    
    t.notOk(row);
    t.end();
});

test('redzip: postgres: rows: find: duplicate rows', async (t) => {
    const query = createQuery({
        fields,
        rows: [{}, {}],
    });
    
    const [error] = await tryToCatch(findRow, query, source, ['1', 'x']);
    
    t.equal(error.code, 'EINVAL');
    t.end();
});
