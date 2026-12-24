const fs = require('fs/promises');
const path = require('path');

const folder = path.join(__dirname, '..', 'data');

async function read(name) {
    try {
        return JSON.parse(await fs.readFile(path.join(folder, name), 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') return []; // no file yet
        throw error;
    }
}

async function save(name, data) {
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, name), JSON.stringify(data, null, 2));
}

// names used by the other route files
const readData = (name) => read(name + '.json');
const writeData = (name, data) => save(name + '.json', data);

module.exports = { read, save, readData, writeData };