// Shrinking header: once the full header has scrolled out of view, a slim
// version (small photo, name, compact tiles) slides in and stays at the top.
// Scrolling back up restores the full header. Desktop/tablet only; on phones
// the header simply scrolls away.
(function () {
	var header = document.getElementById("site-header");
	var container = document.getElementById("container");
	if (!header || !container) return;

	var wide = window.matchMedia("(min-width: 769px)");
	var fullHeight = 0;

	function setCompact(on) {
		if (on) {
			// keep the page from jumping: reserve the space the full header used
			container.style.paddingTop = header.offsetHeight + "px";
			header.classList.add("compact");
		} else {
			header.classList.remove("compact");
			container.style.paddingTop = "";
		}
	}

	function update() {
		var isCompact = header.classList.contains("compact");
		if (!wide.matches) {
			if (isCompact) setCompact(false);
			return;
		}
		if (!isCompact) fullHeight = header.offsetTop + header.offsetHeight;
		var want = window.scrollY > fullHeight;
		if (want !== isCompact) setCompact(want);
	}

	window.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update);
	if (wide.addEventListener) wide.addEventListener("change", update);
	update();
})();
