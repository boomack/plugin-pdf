/* jshint esversion: 8 */

const path = require('path');
const { v4: uuid } = require('uuid');

function cleanUpOptions(o) {
	o.pageNo = Number.parseInt(o.pageNo || 1);
	if (Number.isNaN(o.pageNo)) o.pageNo = 1;
}

function rendererPdf (url, {options, staticBase}) {
	cleanUpOptions(options);
	const eId = uuid();
	const html = `<div id="pdf-progress-${eId}" class="pdf-progress"><span class="pdf-progress-bar"></span></div><canvas class="pdf-view" id="pdf-view-${eId}" style="display:none; direction: ltr;"></canvas><script>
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
};
