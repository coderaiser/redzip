import {basename} from 'node:path';
import process from 'node:process';
import {tryToCatch} from 'try-to-catch';
import {parseArgs as _parseArgs} from '../parse-args.js';
import {help as _help} from '../help.js';
import {getVersion as _getVersion} from '../get-version.js';
import {readStdinStream as _readStdinStream} from '../read-stdin-stream.js';
import {createExit} from '../exit.js';
import {
    OK,
    UNKNOWN_COMMAND,
    COMMAND_ERROR,
} from '../exit-codes.js';
import {commands as _commands} from '../commands/index.js';

const isFn = (a) => typeof a === 'function';

const isPipeable = (a) => a && isFn(a.pipe);

export const run = async (argv, overrides = {}) => {
    const {
        halt = process.exit,
        log = console.log,
        logError = console.error,
        parseArgs = _parseArgs,
        help = _help,
        getVersion = _getVersion,
        readStdinStream = _readStdinStream,
        commands = _commands,
        pipe = pipeToStdout,
    } = overrides;
    
    const exit = createExit({
        halt,
        logError,
    });
    
    const args = parseArgs(argv);
    
    if (args.version) {
        const version = await getVersion();
        log(`v${version}`);
        
        return exit(OK);
    }
    
    const [name, path] = args._;
    
    if (args.help || !name) {
        log(help());
        return exit(OK);
    }
    
    const command = commands[name];
    
    if (!command)
        return exit(UNKNOWN_COMMAND, Error(`unknown command: "${name}"\n\n${help()}`));
    
    const [error] = await tryToCatch(runCommand, {
        name,
        path,
        command,
        readStdinStream,
        pipe,
        log,
    });
    
    if (error)
        return exit(COMMAND_ERROR, error);
    
    return exit(OK);
};

async function runCommand({name, path, command, readStdinStream, pipe, log}) {
    const result = await callCommand({
        name,
        path,
        command,
        readStdinStream,
    });
    
    if (isPipeable(result))
        return await pipe(result);
    
    log(`${name}: ok("${basename(path)}")`);
}

async function callCommand({name, path, command, readStdinStream}) {
    if (name !== 'write')
        return await command(path);
    
    const data = await readStdinStream();
    
    return await command(path, data);
}

function pipeToStdout(stream) {
    return new Promise((resolve, reject) => {
        stream.on('error', reject);
        stream.on('end', resolve);
        stream.pipe(process.stdout);
    });
}
