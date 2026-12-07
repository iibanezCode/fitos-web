"use client";

import { useContext, useLayoutEffect } from "react";
import { FocusedFlowContext } from "./Shell";

export function FocusedFlow() {
  const setFocused = useContext(FocusedFlowContext);
  useLayoutEffect(() => {
    setFocused(true);
    return () => setFocused(false);
  }, [setFocused]);
  return null;
}
