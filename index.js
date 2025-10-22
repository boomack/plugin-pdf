/*

Example Options:
{
	pageLabel: 'IXX',
	border: 3,
	scale: 'contain'
}
...or:
{
	pageNo: 123,
	border: false,
	shadow: true,
	align: 'top center'
}

*/

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuid } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
	id: 'pdf',
	renderers: {
		'pdf': rendererPdf,
	},
	styles: {
		'pdf': [
			path.join(__dirname, 'pdf-view.css'),
		],
	},
	static: {
		'pdf.worker.mjs': path.join(__dirname, 'vendor', 'pdf.worker.min.mjs'),
	},
	modules: {
		'pdfjs-dist': {
			path: path.join(__dirname, 'vendor', 'pdf.min.mjs'),
		},
		'pdf-view': {
			path: path.join(__dirname, 'pdf-view.mjs'),
		},
	},
	init: {
		types: {
			'application/pdf': {
				options: {
					renderer: 'pdf',
					scale: 'contain',
					border: true,
					shadow: true,
				},
			},
		},
	},
};

function cleanUpOptions(o) {
	o.pageNo = Number.parseInt(o.pageNo);
	if (Number.isNaN(o.pageNo)) o.pageNo = null;
}

function rendererPdf (url, {options, staticBase}) {
	cleanUpOptions(options);
	let classes = 'pdf-view';
	if (options.border) classes += ' with-border';
	if (options.shadow) classes += ' with-shadow';
	const eId = uuid();
	const html = `<canvas class="${classes}" id="pdf-view-${eId}" style="display:none;"></canvas><script type="module">
	import { initializePdfView } from 'pdf-view'
	boomack.run(function () {
		try {
			initializePdfView('${eId}', '${staticBase}', '${url}', ${JSON.stringify(options)});
		} catch (err) {
			console.error(err);
			$('#pdf-view-${eId}').replaceWith('<div class="ui error message"><div class="header">Error while rendering PDF</div><div class="content">' + err.message + '</div></div>');
		}
	});
</script>`;
	return {
		html: html,
		requires: ['pdf'],
	};
}
