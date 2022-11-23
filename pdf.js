/** @type { import('./node_modules/pdfjs-dist/types/src/pdf') } */
var pdfjsLib;

/**
 * @typedef { import('./node_modules/pdfjs-dist/types/src/display/api').OnProgressParameters } OnProgressParameters
 */

window.boomackPluginPdf = {

    initialize: function (eId, staticBase, url, {
        pageNo,
        pageLabel,
        border,
        shadow,
        controls,
    }) {

        pdfjsLib.GlobalWorkerOptions.workerSrc = staticBase + 'pdf.worker.js';

        const canvas = document.getElementById('pdf-view-' + eId);
        if (border) {
            const borderWidth = Number.parseInt(border);
            border = Number.isNaN(borderWidth) ? 1 : borderWidth;
            canvas.style.border = boomack.replaceThemeProperties(border + 'px solid ${light-grey}');
        }
        if (shadow) {
            const shadowSize = Number.parseInt(shadow);
            shadow = Number.isNaN(shadowSize) ? 9 : shadowSize;
            canvas.style.boxShadow = boomack.replaceThemeProperties('0 3px ' + shadow + 'px ${light-grey}');
        }

        const slot = boomack.findSlot(canvas);
        const slotId = boomack.getSlotId(slot);
        const slotContentScale = slot.classList.contains('content-scale')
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
        let pageLabels = null;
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

        function calculateGeometry(viewport) {
            const borderAddOn = border ? 2 : 0;
            const slotWidth = slotSize.size.width - borderAddOn;
            const slotHeight = slotSize.size.height - borderAddOn;
            const slotAR = slotWidth > 0 ? slotHeight / slotWidth : 0;
            const zoomFactor = slotWidth > slotHeight
                ? slotWidth / slotSize.zoomed.width
                : slotHeight / slotSize.zoomed.height;

            const docWidth = viewport.width;
            const docHeight = viewport.height;
            const docAR = docWidth > 0 ? docHeight / docWidth : 0;
            const tallDoc = docAR > slotAR;

            const screenScale = window.devicePixelRatio || 1;
            let f = screenScale;
            let fitFactor = null;
            const g = {
                canvas: { w: null, h: null },
                render: { w: null, h: null, transform: [1, 0, 0, 1, 0, 0] },
                offset: { x: 0, y: 0 },
            };
            switch (slotContentScale) {
                case 'fill':
                    g.canvas.w = slotWidth;
                    g.canvas.h = slotHeight;
                    g.render.w = slotWidth * f;
                    g.render.h = slotHeight * f;
                    g.render.transform =
                        [f * (slotWidth / docWidth), 0,
                         0, f * (slotHeight / docHeight),
                         0, 0]
                    break;
                case 'contain':
                    fitFactor = tallDoc ? slotHeight / docHeight : slotWidth / docWidth
                    if (tallDoc) {
                        g.canvas.w = slotHeight / docAR;
                        g.canvas.h = slotHeight;
                        g.offset.x = (slotWidth - g.canvas.w) / 2;
                    } else {
                        g.canvas.w = slotWidth;
                        g.canvas.h = slotWidth * docAR;
                        g.offset.y = (slotHeight - g.canvas.h) / 2;
                    }
                    g.render.w = g.canvas.w * f;
                    g.render.h = g.canvas.h * f;
                    g.render.transform =
                        [f * fitFactor, 0,
                         0, f * fitFactor,
                         0, 0];
                    break;
                case 'cover':
                    g.canvas.w = slotWidth;
                    g.canvas.h = slotHeight;
                    g.render.w = slotWidth * f;
                    g.render.h = slotHeight * f;
                    if (tallDoc) {
                        fitFactor = slotWidth / docWidth;
                        g.render.transform =
                            [f * fitFactor, 0,
                             0, f * fitFactor,
                             0, (slotHeight - slotWidth * docAR) / 2];
                    } else {
                        fitFactor = slotHeight / docHeight;
                        g.render.transform =
                            [f * fitFactor, 0,
                             0, f * fitFactor,
                             (slotWidth - slotHeight / docAR) / 2, 0];
                    }
                    break;
                case 'auto':
                case 'scale-down':
                    fitFactor = tallDoc ? slotHeight / docHeight : slotWidth / docWidth
                    if (fitFactor < 1) {
                        if (tallDoc) {
                            g.canvas.w = slotHeight / docAR;
                            g.canvas.h = slotHeight;
                            g.offset.x = (slotWidth - g.canvas.w) / 2;
                        } else {
                            g.canvas.w = slotWidth;
                            g.canvas.h = slotWidth * docAR;
                            g.offset.y = (slotHeight - g.canvas.h) / 2;
                        }
                        g.render.w = g.canvas.w * f;
                        g.render.h = g.canvas.h * f;
                        g.render.transform =
                            [f * fitFactor, 0,
                            0, f * fitFactor,
                            0, 0];
                    } else {
                        g.canvas.w = docWidth;
                        g.canvas.h = docHeight;
                        g.render.w = docWidth * f;
                        g.render.h = docHeight * f;
                        g.offset.x = (slotWidth - docWidth) / 2;
                        g.offset.y = (slotHeight - docHeight) / 2;
                        g.render.transform =
                            [f, 0,
                            0, f,
                            0, 0];
                        }
                    break;
                default:
                    g.canvas.w = docWidth;
                    g.canvas.h = docHeight;
                    f = screenScale * zoomFactor;
                    g.render.w = docWidth * f;
                    g.render.h = docHeight * f;
                    g.render.transform =
                        [f, 0,
                        0, f,
                        0, 0];
                    break;
            }
            g.canvas.w += borderAddOn;
            g.canvas.h += borderAddOn;
            return g;
        }

        async function render() {
            if (!page) return;
            if (renderTask) {
                renderTask.cancel();
                renderTask = null;
            }
            const scale = 96 / 72;
            const viewport = page.getViewport({ scale });

            const geom = calculateGeometry(viewport);

            canvas.style.width = Math.floor(geom.canvas.w) + "px";
            canvas.style.height = Math.floor(geom.canvas.h) + "px";
            canvas.width = Math.floor(geom.render.w);
            canvas.height = Math.floor(geom.render.h);

            const graphicsContext = canvas.getContext("2d");
            graphicsContext.clearRect(0, 0, canvas.width, canvas.height);

            const renderContext = {
                canvasContext: graphicsContext,
                transform: geom.render.transform,
                viewport,
            };
            canvas.style.position = 'relative';
            canvas.style.top = geom.offset.y + "px";
            canvas.style.left = geom.offset.x + "px";
            renderTask = page.render(renderContext);
            return renderTask.promise;
        }

        function getPageIndex() {
            let pageIndex = 0;
            if (pageNo) {
                pageIndex = pageNo - 1;
            } else if (pageLabel) {
                const discoveredPageIndex = pageLabels.indexOf(pageLabel);
                if (discoveredPageIndex >= 0) pageIndex = discoveredPageIndex;
            }
            return pageIndex;
        }

        function onResize(size, zoomedSize) {
            slotSize.size = size;
            slotSize.zoomed = zoomedSize;
            render().catch(err => console.warn(err.message));
        }
        boomack.registerSlotResizeHandler(slotId, onResize, true);

        const loadingTask = pdfjsLib.getDocument(url);
        loadingTask.onProgress = onProgress;

        (async () => {
            if (!pdf) pdf = await loadingTask.promise;
            if (!pageLabels) pageLabels = await pdf.getPageLabels() || [];
            if (!page) page = await pdf.getPage(getPageIndex() + 1);
            render();
        })();
    }

};
