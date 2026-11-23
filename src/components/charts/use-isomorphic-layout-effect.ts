import { useEffect, useLayoutEffect } from "react";

/** Layout effect in the browser, plain effect on the server where layout effects only warn. */
export const useIsomorphicLayoutEffect =
	typeof window === "undefined" ? useEffect : useLayoutEffect;
