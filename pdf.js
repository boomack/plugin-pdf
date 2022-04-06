window.boomackPluginPdf = {

    initialize: function (eId, staticBase, url, {
        pageNo = 1,
    } = {}) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = staticBase + 'pdf.worker.js';

        const loadingTask = pdfjsLib.getDocument(url);

        (async () => {
            const pdf = await loadingTask.promise;
            const page = await pdf.getPage(pageNo);
            const scale = 1;
            const viewport = page.getViewport({ scale });
            // console.log(viewport);

            const canvas = document.getElementById('pdf-view-' + eId);
            const context = canvas.getContext("2d");

            // Setup viewport size
            // TODO needs to be the size of the slot content * zoom factor
            canvas.style.width = Math.floor(viewport.width) + "px";
            canvas.style.height = Math.floor(viewport.height) + "px";

            // Support HiDPI-screens.
            const outputScale = window.devicePixelRatio || 1;
            // TODO needs to be the size of the drawing surface in pixels
            canvas.width = Math.floor(viewport.width * outputScale);
            canvas.height = Math.floor(viewport.height * outputScale);
            const transform = outputScale !== 1
                ? [outputScale, 0, 0, outputScale, 0, 0]
                : null;

            const renderContext = {
                canvasContext: context,
                transform,
                viewport,
            };
            page.render(renderContext);

        })();
    }

};
