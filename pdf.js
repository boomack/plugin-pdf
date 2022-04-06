/** @type { import('./node_modules/pdfjs-dist/types/src/pdf') } */
var pdfjsLib;

/**
 * @typedef { import('./node_modules/pdfjs-dist/types/src/display/api').OnProgressParameters } OnProgressParameters
 */

window.boomackPluginPdf = {

    initialize: function (eId, staticBase, url, { pageNo }) {

        pdfjsLib.GlobalWorkerOptions.workerSrc = staticBase + 'pdf.worker.js';

        const canvas = document.getElementById('pdf-view-' + eId);
        const slotId = boomack.getSlotIdFor(canvas);
        const slot = document.getElementById('slot-' + slotId);
        const scaling = slot.classList.contains('content-scale')
            ? slot.getAttribute('data-scale')
            : null;

        $(boomack.replaceThemeProperties(
            `<div id="pdf-progress-${eId}" class="pdf-progress" ` +
            'style="background: ${dark-white};">' +
            '<span class="pdf-progress-bar" style="background: ${light-grey};"></span>' +
            '</div>')).insertBefore(canvas);
        let progressElement = document.getElementById('pdf-progress-' + eId);
        let progressBar = progressElement.querySelector('.pdf-progress-bar');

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

        function calculateGeometry(g) {
            const docTall = g.docAspectRatio > g.slotAspectRatio;
            // Setup viewport size
            g.canvasWidth = docTall
                ? g.slotHeight / g.docAspectRatio
                : g.slotWidth;
            g.canvasHeight = docTall
                ? g.slotHeight
                : g.slotWidth * g.docAspectRatio;

            const f = docTall
                ? g.slotHeight / g.zoomedSlotHeight
                : g.slotWidth / g.zoomedSlotWidth;
            // Support HiDPI-screens.
            const outputScale = (window.devicePixelRatio || 1) * f;

            g.renderWidth = g.canvasWidth * outputScale;
            g.renderHeight = g.canvasHeight * outputScale;

            const fi = docTall
                ? g.canvasHeight / g.docHeight
                : g.canvasWidth / g.docWidth;
            g.renderTransform =
                [outputScale * fi, 0, 0,
                 outputScale * fi, 0, 0];
        }

        async function render() {
            if (!page) return;
            if (renderTask) {
                renderTask.cancel();
                renderTask = null;
            }
            const scale = 96 / 72;
            const viewport = page.getViewport({ scale });

            const geom = {
                docWidth: viewport.width,
                docHeight: viewport.height,
                slotWidth: slotSize.size.width,
                slotHeight: slotSize.size.height,
                zoomedSlotWidth: slotSize.zoomed.width,
                zoomedSlotHeight: slotSize.zoomed.height,
                canvasWidth: undefined,
                canvasHeight: undefined,
                renderWidth: undefined,
                renderHeight: undefined,
                renderTransform: undefined,
            }
            geom.docAspectRatio = geom.docWidth > 0 ? geom.docHeight / geom.docWidth : 0;
            geom.slotAspectRatio = geom.slotWidth > 0 ? geom.slotHeight / geom.slotWidth : 0;

            calculateGeometry(geom);

            canvas.style.width = Math.floor(geom.canvasWidth) + "px";
            canvas.style.height = Math.floor(geom.canvasHeight) + "px";
            canvas.width = Math.floor(geom.renderWidth);
            canvas.height = Math.floor(geom.renderHeight);

            const renderContext = {
                canvasContext: canvas.getContext("2d"),
                transform: geom.renderTransform,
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
