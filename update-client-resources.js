/* jshint esversion: 8 */

const path = require('path');
const fs = require('fs');

const nodeModulesDir = path.join(__dirname, 'node_modules');
const trgDir = path.join(__dirname, 'vendor');
const files = [
	{
		src: path.join(nodeModulesDir, 'pdfjs-dist', 'build', 'pdf.min.js'),
		trg: 'pdf.min.js'
	},
	{
		src: path.join(nodeModulesDir, 'pdfjs-dist', 'build', 'pdf.worker.min.js'),
		trg: 'pdf.worker.min.js'
	},
];

fs.mkdirSync(trgDir, { recursive: true });
files.forEach(({src, trg}) => {
	fs.copyFileSync(src, path.join(trgDir, trg));
});
