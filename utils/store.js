const fs = require('fs/promises');
const path = require('path');

const filePath = (name) => path.join(__dirname, '..', 'data', name);

async function read(name) {
    return JSON.parse(await fs.readFile(filePath(name), 'utf8'));
}

async function save(name, data) {
    await fs.writeFile(filePath(name), JSON.stringify(data, null, 2));
}

module.exports = { read, save };