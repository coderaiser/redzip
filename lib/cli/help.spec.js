import {test} from 'supertape';
import {commands, help} from './help.js';

test('redzip: cli help: contains connect', (t) => {
    const cmdStr = String(commands);
    
    t.match(cmdStr, 'connect');
    t.end();
});

test('redzip: cli help: starts with usage line', (t) => {
    t.match(help(), /^Usage: redzip/);
    t.end();
});

test('redzip: cli help: mentions --version', (t) => {
    t.match(help(), '--version');
    t.end();
});

test('redzip: cli help: contains a Commands section', (t) => {
    t.match(help(), 'Commands: ');
    t.end();
});

test('redzip: cli help: contains an Options section', (t) => {
    t.match(help(), 'Options: ');
    t.end();
});

test('redzip: cli help: options use putout-style short flag first', (t) => {
    t.match(help(), '-h, --help');
    t.end();
});

test('redzip: cli help: usage line names the path as optional', (t) => {
    t.match(help(), 'Usage: redzip [command] [path]');
    t.end();
});
