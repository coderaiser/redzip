import yargsParser from 'yargs-parser';

export const argvConfig = {
    boolean: [
        'help',
        'version',
    ],
    alias: {
        help: 'h',
        version: 'v',
    },
};

export const parseArgs = (argv) => yargsParser(argv, argvConfig);
