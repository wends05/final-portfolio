import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import ScrollTrigger from "gsap/ScrollTrigger";
import SplitText from "gsap/SplitText";
import { EASES } from "./eases";

// register the plugins here
gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText);
// TanStack Router owns scroll restoration ("manual"). ScrollTrigger remembers
// the browser's initial "auto" on registration and writes it back on refresh
// (such as window resize), letting the browser jump the old page on popstate
// before the router snapshots scroll. Keep ScrollTrigger on "manual".
if (typeof window !== "undefined" && window.document) {
	ScrollTrigger.clearScrollMemory("manual");
}
// include all of the needed plugin configurations here
for (const [name, points] of Object.entries(EASES)) {
	CustomEase.create(name, points);
}

export const appGSAP = gsap;
export const useAppGSAP = useGSAP;
