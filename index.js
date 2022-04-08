/* jshint esversion: 8 */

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

const path = require('path');
const { v4: uuid } = require('uuid');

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
	const html = `<canvas class="${classes}" id="pdf-view-${eId}" style="display:none;"></canvas><script>
	boomack.run(function () {
		try {
			boomackPluginPdf.initialize('${eId}', '${staticBase}', '${url}', ${JSON.stringify(options)});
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

module.exports = {
	id: 'pdf',
	renderers: {
		'pdf': rendererPdf,
	},
	scripts: {
		'pdf': [
			path.join(__dirname, 'vendor', 'pdf.min.js'),
			path.join(__dirname, 'pdf.js'),
		],
	},
	styles: {
		'pdf': [
			path.join(__dirname, 'pdf.css'),
		],
	},
	static: {
		'pdf.worker.js': path.join(__dirname, 'vendor', 'pdf.worker.min.js'),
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
