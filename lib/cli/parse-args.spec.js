import {test} from 'supertape';
import {parseArgs} from './parse-args.js';

test('redzip: cli parse-args: --help', (t) => {
    const args = parseArgs(['--help']);
    
    t.ok(args.help);
    t.end();
});

test('redzip: cli parse-args: -h', (t) => {
    const args = parseArgs(['-h']);
    
    t.ok(args.help);
    t.end();
});

test('redzip: cli parse-args: --version', (t) => {
    const args = parseArgs(['--version']);
    
    t.ok(args.version);
    t.end();
});

test('redzip: cli parse-args: -v', (t) => {
    const args = parseArgs(['-v']);
    
    t.ok(args.version);
    t.end();
});

test('redzip: cli parse-args: command and path', (t) => {
    const args = parseArgs([
        'read',
        'hello.zip/a.txt',
    ]);
    
    t.deepEqual(args._, [
        'read',
        'hello.zip/a.txt',
    ]);
    t.end();
});
