export const commands = [
    '',
    'Commands: ',
    '   read <path>    read a file, or list a directory, inside or outside an archive',
    '   write <path>   write stdin to <path>',
    '   remove <path>  remove <path>',
    '   connect <path> run OAuth for an existing .dropbox/.gdrive file, in place',
];

const options = [
    '',
    'Options: ',
    '   --help, -h     show help',
    '   --version, -v  show version',
];

export const help = () => [
    'Usage: redzip <command> <path>',
    ...commands,
    ...options,
].join('\n');
