// GSAP with every plugin the landing page uses, registered once.
// Import gsap, ScrollTrigger and useGSAP from here, not from the packages.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

export { gsap, ScrollTrigger, useGSAP };
