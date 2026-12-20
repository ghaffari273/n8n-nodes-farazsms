const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'nodes', 'FarazSms', 'farazsms.svg');
const destDir = path.join(__dirname, '..', 'dist', 'nodes', 'FarazSms');
fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, path.join(destDir, 'farazsms.svg'));
