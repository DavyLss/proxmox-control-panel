import { useEffect, useRef } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import "xterm/css/xterm.css";
import { openNodeTermProxy, openTermProxy, type ProxmoxTicket } from "@/lib/proxmox/client";

export function ConsoleTerminal({
  ticket,
  guest,
  nodeShell,
}: {
  ticket: ProxmoxTicket;
  guest?: { node: string; type: "qemu" | "lxc"; vmid: number };
  nodeShell?: { node: string };
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Depend on primitives so a new object identity from the parent does not
  // tear down and reconnect the terminal.
  const guestNode = guest?.node;
  const guestType = guest?.type;
  const guestVmid = guest?.vmid;
  const nodeName = nodeShell?.node;

  useEffect(() => {
    if (!ref.current) return;
    let term: Terminal | null = null;
    let ws: WebSocket | null = null;
    let fit: FitAddon | null = null;
    let cancelled = false;
    let cleanupResize: (() => void) | null = null;

    const refit = () => {
      // Wait one frame so drawer/rotation/keyboard layout changes settle
      // before measuring the container.
      requestAnimationFrame(() => {
        if (cancelled) return;
        try {
          fit?.fit();
        } catch {
          /* container not measurable yet */
        }
      });
    };

    (async () => {
      try {
        const { wsUrl, vncticket, user } = nodeName
          ? await openNodeTermProxy(ticket, nodeName)
          : await openTermProxy(ticket, {
              node: guestNode!,
              type: guestType!,
              vmid: guestVmid!,
            });
        if (cancelled) return;

        term = new Terminal({
          cursorBlink: true,
          fontSize: 13,
          fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace',
          theme: {
            background: "#111827",
            foreground: "#e5e7eb",
          },
        });
        fit = new FitAddon();
        term.loadAddon(fit);
        term.open(ref.current!);
        refit();

        ws = new WebSocket(wsUrl);
        ws.binaryType = "arraybuffer";

        ws.onopen = () => {
          ws!.send(`${user}:${vncticket}\n`);
          term!.writeln("\x1b[32mConnecté à la console.\x1b[0m\r\n");
        };
        ws.onmessage = (ev) => {
          if (typeof ev.data === "string") term!.write(ev.data);
          else term!.write(new Uint8Array(ev.data as ArrayBuffer) as never);
        };
        ws.onclose = () => term?.writeln("\r\n\x1b[31mSession fermée.\x1b[0m");
        ws.onerror = () => term?.writeln("\r\n\x1b[31mErreur de connexion WebSocket.\x1b[0m");

        term.onData((data) => {
          if (ws?.readyState === WebSocket.OPEN) {
            // Proxmox xterm protocol: prefix data length
            ws.send(`0:${data.length}:${data}`);
          }
        });

        // Keep xterm sized to its container on rotation, soft-keyboard
        // changes and drawer toggles. ResizeObserver catches layout changes
        // that do not fire a window resize.
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(refit) : null;
        observer?.observe(ref.current!);
        window.addEventListener("resize", refit);
        window.addEventListener("orientationchange", refit);
        window.visualViewport?.addEventListener("resize", refit);
        cleanupResize = () => {
          observer?.disconnect();
          window.removeEventListener("resize", refit);
          window.removeEventListener("orientationchange", refit);
          window.visualViewport?.removeEventListener("resize", refit);
        };
      } catch (err) {
        const el = ref.current;
        if (el)
          el.innerHTML = `<div class="p-4 text-sm text-destructive">${
            err instanceof Error ? err.message : "Erreur"
          }</div>`;
      }
    })();

    return () => {
      cancelled = true;
      cleanupResize?.();
      ws?.close();
      term?.dispose();
    };
  }, [ticket, guestNode, guestType, guestVmid, nodeName]);

  return (
    <div className="rounded-lg border border-border/60 overflow-hidden bg-[#111827]">
      <div ref={ref} className="h-[55svh] min-h-[320px] w-full sm:h-[500px]" />
    </div>
  );
}
