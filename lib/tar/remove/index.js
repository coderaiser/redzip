import write from '../write/index.js';

export default async (outerPath, innerPath, options, {gzip, bzip2} = {}) => {
    await write(outerPath, innerPath, null, {
        remove: true,
    }, {
        gzip,
        bzip2,
    });
};
