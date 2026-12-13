import process from 'node:process';

const isString = (a) => typeof a === 'string';

export const createExit = (overrides = {}) => {
    const {
        halt = process.exit,
        logError = console.error,
    } = overrides;
    
    return (code, error) => {
        if (error)
            logError(getMessage(error));
        
        return halt(code);
    };
};

function getMessage(error) {
    if (isString(error))
        return error;
    
    return error.message;
}
