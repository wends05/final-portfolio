import { afterEach, describe, expect, it, vi } from "vitest";

function stubBrowser(
	initialRestoration: ScrollRestoration = "auto",
	options: { hasBody?: boolean } = {},
) {
	const { hasBody = true } = options;
	const history = { scrollRestoration: initialRestoration };
	const noop = () => {};
	const docListeners = new Map<string, Set<() => void>>();
	const style = {
		borderTopStyle: "",
		height: "",
		position: "",
		transform: "",
		removeProperty: noop,
	};
	const body = {
		style,
		offsetHeight: 800,
		scrollHeight: 2000,
		scrollWidth: 1200,
		clientHeight: 800,
		clientWidth: 1200,
		appendChild: noop,
		removeChild: noop,
		hasAttribute: () => false,
		setAttribute: noop,
		removeAttribute: noop,
		addEventListener: noop,
		removeEventListener: noop,
		getBoundingClientRect: () => ({
			top: 0,
			left: 0,
			right: 1200,
			bottom: 2000,
			width: 1200,
			height: 2000,
		}),
	};
	const documentElement = {
		style: { transform: "" },
		clientHeight: 800,
		clientWidth: 1200,
		scrollHeight: 2000,
		scrollWidth: 1200,
		scrollTop: 0,
		scrollLeft: 0,
	};
	const doc = {
		body: hasBody ? body : null,
		documentElement,
		hidden: false,
		createElement: () => ({
			style: { height: "", position: "" },
			offsetHeight: 800,
		}),
		addEventListener: (type: string, listener: () => void) => {
			let set = docListeners.get(type);
			if (!set) {
				set = new Set();
				docListeners.set(type, set);
			}
			set.add(listener);
		},
		removeEventListener: (type: string, listener: () => void) => {
			docListeners.get(type)?.delete(listener);
		},
		querySelectorAll: () => [],
	};
	const win = {
		document: doc,
		history,
		innerWidth: 1200,
		innerHeight: 800,
		pageXOffset: 0,
		pageYOffset: 0,
		scrollX: 0,
		scrollY: 0,
		scrollTo: noop,
		addEventListener: noop,
		removeEventListener: noop,
		matchMedia: () => ({
			matches: false,
			addEventListener: noop,
			removeEventListener: noop,
			addListener: noop,
			removeListener: noop,
		}),
		getComputedStyle: () => ({
			scrollBehavior: "auto",
			getPropertyValue: () => "",
		}),
		navigator: { userAgent: "Mozilla/5.0" },
		requestAnimationFrame: () => 0,
		cancelAnimationFrame: noop,
	};

	vi.stubGlobal("window", win);
	vi.stubGlobal("document", doc);
	vi.stubGlobal("history", history);
	vi.stubGlobal("navigator", win.navigator);
	vi.stubGlobal("getComputedStyle", win.getComputedStyle);
	vi.stubGlobal("requestAnimationFrame", win.requestAnimationFrame);
	vi.stubGlobal("cancelAnimationFrame", win.cancelAnimationFrame);

	const mountBody = () => {
		doc.body = body;
		for (const listener of docListeners.get("DOMContentLoaded") ?? []) {
			listener();
		}
	};

	return { win, history, mountBody };
}

describe("gsap ScrollTrigger scrollRestoration guard", () => {
	let disableScrollTrigger: (() => void) | undefined;

	afterEach(() => {
		disableScrollTrigger?.();
		disableScrollTrigger = undefined;
		vi.unstubAllGlobals();
		vi.resetModules();
	});

	it("keeps history.scrollRestoration manual after ScrollTrigger.refresh()", async () => {
		vi.resetModules();
		const { history } = stubBrowser("auto");

		await import("#/integrations/animations/gsap");
		const { default: ScrollTrigger } = await import("gsap/ScrollTrigger");
		disableScrollTrigger = () => ScrollTrigger.disable();

		expect(history.scrollRestoration).toBe("manual");

		// Simulate TanStack Router owning manual scroll restoration, then a
		// ScrollTrigger refresh (e.g. window resize) running _clearScrollMemory.
		history.scrollRestoration = "manual";
		ScrollTrigger.refresh();

		expect(history.scrollRestoration).toBe("manual");
	});

	it("keeps history.scrollRestoration manual when imported before document.body exists", async () => {
		vi.resetModules();
		const { history, mountBody } = stubBrowser("auto", { hasBody: false });

		await import("#/integrations/animations/gsap");
		const { default: ScrollTrigger } = await import("gsap/ScrollTrigger");
		disableScrollTrigger = () => ScrollTrigger.disable();

		mountBody();
		ScrollTrigger.refresh();

		expect(history.scrollRestoration).toBe("manual");
	});

	it("does not throw when imported without a browser window (SSR)", async () => {
		vi.resetModules();

		await expect(
			import("#/integrations/animations/gsap"),
		).resolves.toBeDefined();
	});
});
