import {test, stub} from 'supertape';
import {createExit} from './exit.js';

test('redzip: cli exit: no error: calls halt with code', (t) => {
    const halt = stub();
    const logError = stub();
    
    const exit = createExit({
        halt,
        logError,
    });
    
    exit(0);
    
    t.calledWith(halt, [0]);
    t.end();
});

test('redzip: cli exit: no error: does not log', (t) => {
    const halt = stub();
    const logError = stub();
    
    const exit = createExit({
        halt,
        logError,
    });
    
    exit(0);
    
    t.notCalled(logError);
    t.end();
});

test('redzip: cli exit: error object: logs message', (t) => {
    const halt = stub();
    const logError = stub();
    
    const exit = createExit({
        halt,
        logError,
    });
    
    exit(2, Error('oops'));
    
    t.calledWith(logError, ['oops']);
    t.end();
});

test('redzip: cli exit: error string: logs string as-is', (t) => {
    const halt = stub();
    const logError = stub();
    
    const exit = createExit({
        halt,
        logError,
    });
    
    exit(2, 'oops');
    
    t.calledWith(logError, ['oops']);
    t.end();
});

test('redzip: cli exit: error object: calls halt with code', (t) => {
    const halt = stub();
    const logError = stub();
    
    const exit = createExit({
        halt,
        logError,
    });
    
    exit(2, Error('oops'));
    
    t.calledWith(halt, [2]);
    t.end();
});
