"use client";

import { usePathname } from "next/navigation";
import { createContext, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Rail } from "./Rail";
import { BottomBar } from "./BottomBar";
import { TopBar } from "./TopBar";
import { UnreadCountProvider } from "../community/UnreadCount";
import { useTabMemory } from "./useTabMemory";
import "./shell.css";

export const FocusedFlowContext = createContext<(focused: boolean) => void>(() => {});

// Cerrar sesión lives only at the end of Ajustes (NAV-R08, D20): the shell carries no sign-out control.
export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const navigate = useTabMemory();
  const [focused, setFocused] = useState(false);
  return <UnreadCountProvider><FocusedFlowContext.Provider value={setFocused}><div className={focused ? "shell focused" : "shell"}>
    <Sidebar pathname={pathname} navigate={navigate} /><Rail pathname={pathname} navigate={navigate} />
    <div className="shell-body"><TopBar pathname={pathname} focused={focused} /><main className="shell-content">{children}</main></div>
    {!focused && <BottomBar pathname={pathname} navigate={navigate} />}
  </div></FocusedFlowContext.Provider></UnreadCountProvider>;
}
