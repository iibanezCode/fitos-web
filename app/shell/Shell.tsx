"use client";

import { usePathname, useRouter } from "next/navigation";
import { useProfile } from '../account/ProfileProvider';
import { auth, message } from "../auth/api";
import { createContext, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Rail } from "./Rail";
import { BottomBar } from "./BottomBar";
import { TopBar } from "./TopBar";
import { UnreadCountProvider } from "../community/UnreadCount";
import { useTabMemory } from "./useTabMemory";
import "./shell.css";

export const FocusedFlowContext = createContext<(focused: boolean) => void>(() => {});

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {clear} = useProfile();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() { if (loggingOut) return; setLoggingOut(true); setLogoutError(""); try { await auth.logout(); clear(); router.replace("/login"); router.refresh(); } catch (error) { setLogoutError(message(error)); setLoggingOut(false); } }
  const navigate = useTabMemory();
  const [focused, setFocused] = useState(false);
  return <UnreadCountProvider><FocusedFlowContext.Provider value={setFocused}><div className={focused ? "shell focused" : "shell"}>
    <Sidebar pathname={pathname} navigate={navigate} /><Rail pathname={pathname} navigate={navigate} />
    <div className="shell-body"><TopBar pathname={pathname} focused={focused} /><main className="shell-content">{children}<div className="logout-row"><button type="button" className="logout-button" disabled={loggingOut} onClick={() => void logout()}>{loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}</button><p role="alert">{logoutError}</p></div></main></div>
    {!focused && <BottomBar pathname={pathname} navigate={navigate} />}
  </div></FocusedFlowContext.Provider></UnreadCountProvider>;
}
