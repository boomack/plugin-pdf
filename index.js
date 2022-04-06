/* jshint esversion: 8 */

const path = require('path');
const { v4: uuid } = require('uuid');

function buildViewCode(eId, staticBase, pdfResourceUrl) {
	return `
	const url = '${pdfResourceUrl}';
	pdfjsLib.GlobalWorkerOptions.workerSrc = '${staticBase}pdf.worker.js';
	const loadingTask = pdfjsLib.getDocument(url);
	(async () => {
	  const pdf = await loadingTask.promise;
	  const page = await pdf.getPage(1);
	  const scale = 1.5;
	  const viewport = page.getViewport({ scale });
	  // Support HiDPI-screens.
	  const outputScale = window.devicePixelRatio || 1;

	  const canvas = document.getElementById("pdf-view-${eId}");
	  const context = canvas.getContext("2d");

	  canvas.width = Math.floor(viewport.width * outputScale);
	  canvas.height = Math.floor(viewport.height * outputScale);
	  canvas.style.width = Math.floor(viewport.width) + "px";
	  canvas.style.height = Math.floor(viewport.height) + "px";

	  const transform = outputScale !== 1
		? [outputScale, 0, 0, outputScale, 0, 0]
		: null;

	  const renderContext = {
		canvasContext: context,
		transform,
		viewport,
	  };
	  page.render(renderContext);

	})();`;
}

function rendererPdf (url, {type, options, staticBase}) {
	const eId = uuid();
	const viewCode = buildViewCode(eId, staticBase, url);
	const html = `<canvas class="pdf-view" id="pdf-view-${eId}" style="direction: ltr;"></canvas><script>
	boomack.run(function () {
		try {
			${viewCode}
		} catch (err) {
			console.error(err);
			//$('#pdf-view-${eId}').replaceWith('<div class="ui error message"><div class="header">Error while rendering PDF</div><div class="content">' + err.message + '</div></div>');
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
