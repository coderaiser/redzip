import helpDescription from '../../help.json' with {
    type: 'json',
};

const formatDescription = ([name, description]) => `   ${name} ${description}`;
const {entries} = Object;

const toLines = (section) => entries(helpDescription[section]).map(formatDescription);

export const commands = toLines('commands');

export const help = () => {
    const usage = 'Usage: redzip [command] [path]';
    
    return [
        usage,
        'Commands: ',
        ...toLines('commands'),
        'Options: ',
        ...toLines('options'),
    ].join('\n');
};
