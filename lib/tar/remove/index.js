import write from '../write/index.js';

export default async (outerPath, innerPath, options, {gzip} = {}) => {
    await write(outerPath, innerPath, null, {
        remove: true,
    }, {
        gzip,
    });
};
