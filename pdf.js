/** @type { import('./node_modules/pdfjs-dist/types/src/pdf') } */
var pdfjsLib;

/**
 * @typedef { import('./node_modules/pdfjs-dist/types/src/display/api').OnProgressParameters } OnProgressParameters
 */

window.boomackPluginPdf = {

    initialize: function (eId, staticBase, url, {
        pageNo = 1,
    } = {}) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = staticBase + 'pdf.worker.js';

        let progressElement = document.getElementById('pdf-progress-' + eId);
        let progressBar = progressElement.querySelector('.pdf-progress-bar');
        const canvas = document.getElementById('pdf-view-' + eId);
        const slotId = boomack.getSlotIdFor(canvas);
        let pdf = null;
        let page = null;
        let renderTask = null;

        /**
         * @param {OnProgressParameters} progress
         */
        function onProgress(progress) {
            if (!progressBar) return;
            const p = Math.max(0, Math.min(100, progress.loaded / (progress.total || 1) * 100));
            progressBar.style.width = p + '%';
            if (progress.loaded >= progress.total) {
                progressBar.remove();
                progressBar = null;
                progressElement.remove();
                progressElement = null;
                canvas.style.display = 'block';
            }
        }

        const slotSize = {
            size: { width: 0, height: 0 },
            zoomed: { width: 0, height: 0 },
        };

        async function render() {
            if (!page) return;
            if (renderTask) {
                renderTask.cancel();
                renderTask = null;
            }
            const scale = 1;
            const viewport = page.getViewport({ scale });

            const dw = viewport.width;
            const dh = viewport.height;
            const dR = dw > 0 ? dh / dw : 0;
            const sw = slotSize.size.width;
            const sh = slotSize.size.height;
            const zsw = slotSize.zoomed.width;
            const zsh = slotSize.zoomed.height;
            const sR = sw > 0 ? sh / sw : 0;

            // Setup viewport size
            const csw = dR > sR ? sh / dR : sw;
            const csh = dR > sR ? sh : sw * dR;
            canvas.style.width = Math.floor(csw) + "px";
            canvas.style.height = Math.floor(csh) + "px";

            // Support HiDPI-screens.
            const f = 96 / 72 * (dR > sR ? sh / zsh : sw / zsw);
            const outputScale = window.devicePixelRatio * f || f;

            canvas.width = Math.floor(csw * outputScale);
            canvas.height = Math.floor(csh * outputScale);
            const fi = dR > sR ? csh / dh : csw / dw;
            const transform = outputScale !== 1
                ? [outputScale * fi, 0, 0, outputScale * fi, 0, 0]
                : null;

            const renderContext = {
                canvasContext: canvas.getContext("2d"),
                transform,
                viewport,
            };
            renderTask = page.render(renderContext);
            return renderTask.promise;
        }

        function onResize(size, zoomedSize) {
            // console.log('size', size, 'zoomed', zoomedSize);
            slotSize.size = size;
            slotSize.zoomed = zoomedSize;
            render().catch(err => console.warn(err.message));
        }
        boomack.registerSlotResizeHandler(slotId, onResize, true);

        const loadingTask = pdfjsLib.getDocument(url);
        loadingTask.onProgress = onProgress;

        (async () => {
            if (!pdf) pdf = await loadingTask.promise;
            if (!page) page = await pdf.getPage(pageNo);
            render();
        })();
    }

};
