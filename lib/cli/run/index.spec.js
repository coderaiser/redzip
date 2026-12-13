import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import process from 'node:process';
import {test, stub} from 'supertape';
import {run} from './index.js';

const execFileAsync = promisify(execFile);
const binPath = fileURLToPath(new URL('../../../bin/redzip.js', import.meta.url));

function makeFakeStream({event, arg} = {}) {
    const handlers = {};
    
    return {
        on(name, cb) {
            handlers[name] = cb;
            return this;
        },
        pipe() {
            queueMicrotask(() => handlers[event](arg));
            return this;
        },
    };
}

test('redzip: cli run: --version: logs version', async (t) => {
    const halt = stub();
    const log = stub();
    const getVersion = stub().resolves('1.2.3');
    
    await run(['--version'], {
        halt,
        log,
        getVersion,
    });
    
    t.calledWith(log, ['v1.2.3']);
    t.end();
});

test('redzip: cli run: --version: exits OK', async (t) => {
    const halt = stub();
    const getVersion = stub().resolves('1.2.3');
    
    await run(['--version'], {
        halt,
        log: stub(),
        getVersion,
    });
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli run: -v: logs version', async (t) => {
    const halt = stub();
    const log = stub();
    const getVersion = stub().resolves('1.2.3');
    
    await run(['-v'], {
        halt,
        log,
        getVersion,
    });
    
    t.calledWith(log, ['v1.2.3']);
    t.end();
});

test('redzip: cli run: --help: logs help', async (t) => {
    const halt = stub();
    const log = stub();
    const help = stub().returns('usage text');
    
    await run(['--help'], {
        halt,
        log,
        help,
    });
    
    t.calledWith(log, ['usage text']);
    t.end();
});

test('redzip: cli run: no command: logs help', async (t) => {
    const halt = stub();
    const log = stub();
    const help = stub().returns('usage text');
    
    await run([], {
        halt,
        log,
        help,
    });
    
    t.calledWith(log, ['usage text']);
    t.end();
});

test('redzip: cli run: no command: exits OK', async (t) => {
    const halt = stub();
    const help = stub().returns('usage text');
    
    await run([], {
        halt,
        log: stub(),
        help,
    });
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli run: unknown command: exits with UNKNOWN_COMMAND', async (t) => {
    const halt = stub();
    const logError = stub();
    const help = stub().returns('usage text');
    
    await run(['bogus', 'path'], {
        halt,
        logError,
        help,
        commands: {},
    });
    
    t.calledWith(halt, [1]);
    t.end();
});

test('redzip: cli run: unknown command: logs message with the command name', async (t) => {
    const halt = stub();
    const logError = stub();
    const help = stub().returns('usage text');
    
    await run(['bogus', 'path'], {
        halt,
        logError,
        help,
        commands: {},
    });
    
    t.match(logError.args[0][0], 'bogus');
    t.end();
});

test('redzip: cli run: known command: pipeable result is piped', async (t) => {
    const halt = stub();
    const pipe = stub().resolves();
    
    const stream = {
        pipe: stub(),
    };
    
    const read = stub().resolves(stream);
    
    await run([
        'read',
        'hello.zip/a.txt',
    ], {
        halt,
        pipe,
        commands: {
            read,
        },
    });
    
    t.calledWith(pipe, [stream]);
    t.end();
});

test('redzip: cli run: known command: pipeable result exits OK', async (t) => {
    const halt = stub();
    const pipe = stub().resolves();
    
    const stream = {
        pipe: stub(),
    };
    
    const read = stub().resolves(stream);
    
    await run([
        'read',
        'hello.zip/a.txt',
    ], {
        halt,
        pipe,
        commands: {
            read,
        },
    });
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli run: known command: non-pipeable result logs ok message', async (t) => {
    const halt = stub();
    const log = stub();
    const remove = stub().resolves();
    
    await run([
        'remove',
        'hello.zip/a.txt',
    ], {
        halt,
        log,
        commands: {
            remove,
        },
    });
    
    t.calledWith(log, ['remove: ok("a.txt")']);
    t.end();
});

test('redzip: cli run: write: reads stdin and passes it to the command', async (t) => {
    const halt = stub();
    const data = {
        marker: 'stdin-data',
    };
    
    const readStdinStream = stub().resolves(data);
    const write = stub().resolves();
    
    await run(['write', 'hello.txt'], {
        halt,
        log: stub(),
        readStdinStream,
        commands: {
            write,
        },
    });
    
    t.calledWith(write, ['hello.txt', data]);
    t.end();
});

test('redzip: cli run: command throws: exits with COMMAND_ERROR', async (t) => {
    const halt = stub();
    const logError = stub();
    const read = stub().rejects(Error('boom'));
    
    await run(['read', 'hello.txt'], {
        halt,
        logError,
        commands: {
            read,
        },
    });
    
    t.calledWith(halt, [2]);
    t.end();
});

test('redzip: cli run: command throws: logs the error message', async (t) => {
    const halt = stub();
    const logError = stub();
    const read = stub().rejects(Error('boom'));
    
    await run(['read', 'hello.txt'], {
        halt,
        logError,
        commands: {
            read,
        },
    });
    
    t.calledWith(logError, ['boom']);
    t.end();
});

test('redzip: cli run: real pipeToStdout: resolves on stream end', async (t) => {
    const halt = stub();
    const stream = makeFakeStream({
        event: 'end',
    });
    
    const read = stub().resolves(stream);
    
    await run(['read', 'hello.txt'], {
        halt,
        commands: {
            read,
        },
    });
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli run: real pipeToStdout: rejects on stream error', async (t) => {
    const halt = stub();
    const logError = stub();
    
    const stream = makeFakeStream({
        event: 'error',
        arg: Error('stream broke'),
    });
    
    const read = stub().resolves(stream);
    
    await run(['read', 'hello.txt'], {
        halt,
        logError,
        commands: {
            read,
        },
    });
    
    t.calledWith(logError, ['stream broke']);
    t.end();
});

test('redzip: cli run: default halt: calls the real process.exit', async (t) => {
    const log = stub();
    const getVersion = stub().resolves('1.2.3');
    const originalExit = process.exit;
    const calls = [];
    
    process.exit = calls.push.bind(calls);
    
    await run(['--version'], {
        log,
        getVersion,
    });
    
    process.exit = originalExit;
    const result = calls;
    const expected = [0];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: cli run: only halt overridden: exercises every other real default', async (t) => {
    const halt = stub();
    
    await run(['--version'], {
        halt,
    });
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli run: bin/redzip.js e2e: --version prints vX.Y.Z', async (t) => {
    const {stdout} = await execFileAsync(process.execPath, [binPath, '--version']);
    
    t.match(stdout, /^v\d+\.\d+\.\d+/);
    t.end();
});

test('redzip: cli run: bin/redzip.js e2e: --help prints usage', async (t) => {
    const {stdout} = await execFileAsync(process.execPath, [binPath, '--help']);
    
    t.match(stdout, 'Usage: redzip');
    t.end();
});
