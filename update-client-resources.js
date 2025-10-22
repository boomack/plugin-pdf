import { dirname, join } from 'node:path';
import { mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const nodeModulesDir = join(__dirname, 'node_modules');
const trgDir = join(__dirname, 'vendor');
const files = [
	{
		src: join(nodeModulesDir, 'pdfjs-dist', 'build', 'pdf.min.mjs'),
		trg: 'pdf.min.mjs'
	},
	{
		src: join(nodeModulesDir, 'pdfjs-dist', 'build', 'pdf.worker.min.mjs'),
		trg: 'pdf.worker.min.mjs'
	},
];

mkdirSync(trgDir, { recursive: true });
files.forEach(({src, trg}) => {
	copyFileSync(src, join(trgDir, trg));
});
