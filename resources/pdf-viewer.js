// Shows the PDF referenced by every .pdf-viewer[data-src] element.
// Desktop: the browser's own PDF viewer in an iframe.
// Phones/tablets (which can't show a PDF inside a page): pages drawn with PDF.js,
// falling back to an iframe + link if PDF.js can't load.
(function () {
	var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
	var viewers = document.querySelectorAll(".pdf-viewer[data-src]");
	if (!viewers.length) return;

	function showIframe(el, src) {
		el.classList.add("native");
		el.innerHTML = '<iframe src="' + src + '" title="CV (PDF)"></iframe>' +
			'<p class="pdf-status">If the CV does not appear, <a href="' + src + '">open the PDF directly</a>.</p>';
	}

	function loadPdfJs() {
		return new Promise(function (resolve, reject) {
			if (window.pdfjsLib) return resolve(window.pdfjsLib);
			var s = document.createElement("script");
			s.src = PDFJS + "pdf.min.js";
			s.onload = function () {
				pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
				resolve(pdfjsLib);
			};
			s.onerror = reject;
			document.head.appendChild(s);
		});
	}

	function renderWithPdfJs(el, src) {
		var pdfDoc = null, lastWidth = 0, token = 0;

		function render() {
			var width = el.clientWidth;
			if (!pdfDoc || !width || Math.abs(width - lastWidth) < 2) return;
			lastWidth = width;
			var my = ++token;
			var ratio = Math.min(window.devicePixelRatio || 1, 2);
			el.replaceChildren();
			var jobs = [];
			for (var i = 1; i <= pdfDoc.numPages; i++) {
				var canvas = document.createElement("canvas");
				canvas.setAttribute("role", "img");
				canvas.setAttribute("aria-label", "CV page " + i);
				canvas.style.aspectRatio = "1 / 1.414"; // A4 placeholder until drawn
				el.appendChild(canvas);
				jobs.push(drawPage(i, canvas, width, ratio, my));
			}
			Promise.all(jobs).catch(function () { showIframe(el, src); });
		}

		function drawPage(n, canvas, width, ratio, my) {
			return pdfDoc.getPage(n).then(function (page) {
				if (my !== token) return;
				var base = page.getViewport({ scale: 1 });
				var vp = page.getViewport({ scale: (width / base.width) * ratio });
				canvas.style.aspectRatio = base.width + " / " + base.height;
				canvas.width = Math.floor(vp.width);
				canvas.height = Math.floor(vp.height);
				return page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
			});
		}

		loadPdfJs()
			.then(function (lib) { return lib.getDocument(src).promise; })
			.then(function (doc) {
				pdfDoc = doc;
				render();
				var t;
				window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(render, 200); });
			})
			.catch(function () { showIframe(el, src); });
	}

	// Desktop browsers with a built-in PDF viewer get that viewer (toolbar, zoom, search, print).
	// Phones/tablets can't show a PDF inside a page, so they get the PDF.js pages instead.
	var touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
	var nativeViewer = navigator.pdfViewerEnabled !== false && !touch;

	viewers.forEach(function (el) {
		var src = el.dataset.src;
		if (location.protocol === "file:" || nativeViewer) showIframe(el, src);
		else renderWithPdfJs(el, src);
	});
})();
