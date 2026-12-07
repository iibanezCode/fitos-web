"use client";

import { usePathname } from "next/navigation";
import { createContext, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Rail } from "./Rail";
import { BottomBar } from "./BottomBar";
import { TopBar } from "./TopBar";
import { useTabMemory } from "./useTabMemory";
import "./shell.css";

export const FocusedFlowContext = createContext<(focused: boolean) => void>(() => {});

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const navigate = useTabMemory();
  const [focused, setFocused] = useState(false);
  return <FocusedFlowContext.Provider value={setFocused}><div className={focused ? "shell focused" : "shell"}>
    <Sidebar pathname={pathname} navigate={navigate} /><Rail pathname={pathname} navigate={navigate} />
    <div className="shell-body"><TopBar pathname={pathname} focused={focused} /><main className="shell-content">{children}</main></div>
    {!focused && <BottomBar pathname={pathname} navigate={navigate} />}
  </div></FocusedFlowContext.Provider>;
}
