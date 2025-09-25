import React, { useEffect, useState } from 'react';
import './Layout.css';

export function Layout({ sidebar, chatSidebar, main, statusBar, terminal }) {
  const [showTerminal, setShowTerminal] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(250);
  const [chatWidth, setChatWidth] = useState(400);
  const [terminalHeight, setTerminalHeight] = useState(200);
  const [drag, setDrag] = useState(null); // { type: 'sidebar'|'chat'|'terminal', start: {x,y}, sizes: {..} }

  // Load persisted UI sizes
  useEffect(() => {
    const clamp = (val, min, max, fallback) => {
      if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
      return Math.max(min, Math.min(max, val));
    };

    (async () => {
      try {
        if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.getConfig) {
          const cfg = await window.electronAPI.api.getConfig();
          const ui = cfg.ui || {};
          if (typeof ui.sidebarWidth !== 'undefined') setSidebarWidth(clamp(ui.sidebarWidth, 150, 600, 250));
          if (typeof ui.chatWidth !== 'undefined') setChatWidth(clamp(ui.chatWidth, 250, 600, 400));
          if (typeof ui.terminalHeight !== 'undefined') setTerminalHeight(clamp(ui.terminalHeight, 120, 600, 200));
          if (typeof ui.showTerminal === 'boolean') setShowTerminal(ui.showTerminal);
        }
      } catch (e) {
        // ignore load errors
      }
    })();

    const handleReset = async () => {
      const defaults = { sidebarWidth: 250, chatWidth: 400, terminalHeight: 200, showTerminal: false };
      setSidebarWidth(defaults.sidebarWidth);
      setChatWidth(defaults.chatWidth);
      setTerminalHeight(defaults.terminalHeight);
      setShowTerminal(defaults.showTerminal);
      try {
        if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.setConfig) {
          await window.electronAPI.api.setConfig('ui', defaults);
        }
      } catch (_) {}
    };

    window.addEventListener('fluxion-reset-layout', handleReset);
    return () => window.removeEventListener('fluxion-reset-layout', handleReset);
  }, []);

  // Debounced save of UI sizes
  useEffect(() => {
    let t = null;
    const save = async () => {
      try {
        if (window.electronAPI && window.electronAPI.api && window.electronAPI.api.setConfig) {
          await window.electronAPI.api.setConfig('ui', {
            sidebarWidth,
            chatWidth,
            terminalHeight,
            showTerminal
          });
        }
      } catch (e) {
        // ignore save errors
      }
    };
    t = setTimeout(save, 500);
    return () => t && clearTimeout(t);
  }, [sidebarWidth, chatWidth, terminalHeight, showTerminal]);

  useEffect(() => {
    const handleMove = (e) => {
      if (!drag) return;
      if (drag.type === 'sidebar') {
        const dx = e.clientX - drag.start.x;
        const next = Math.max(150, Math.min(600, drag.sizes.sidebarWidth + dx));
        setSidebarWidth(next);
      } else if (drag.type === 'chat') {
        const dx = drag.start.x - e.clientX;
        const next = Math.max(250, Math.min(600, drag.sizes.chatWidth + dx));
        setChatWidth(next);
      } else if (drag.type === 'terminal') {
        const dy = drag.start.y - e.clientY;
        const next = Math.max(120, Math.min(600, drag.sizes.terminalHeight + dy));
        setTerminalHeight(next);
      }
    };
    const handleUp = () => setDrag(null);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [drag]);

  return (
    <div className="layout" style={{ gridTemplateColumns: `${sidebarWidth}px 1fr ${chatWidth}px` }}>
      <div className="layout-sidebar">
        {sidebar}
        <div
          className="resizer-v right"
          onMouseDown={(e) => setDrag({ type: 'sidebar', start: { x: e.clientX, y: e.clientY }, sizes: { sidebarWidth } })}
          title="Resize sidebar"
        />
      </div>
      
      <div className="layout-main">
        <div className="layout-main-content">
          {main}
        </div>
        {showTerminal && (
          <>
            <div
              className="resizer-h"
              onMouseDown={(e) => setDrag({ type: 'terminal', start: { x: e.clientX, y: e.clientY }, sizes: { terminalHeight } })}
              title="Resize terminal"
            />
            <div className="layout-terminal" style={{ height: `${terminalHeight}px` }}>
              {terminal}
            </div>
          </>
        )}
      </div>
      
      <div className="layout-chat">
        <div
          className="resizer-v left"
          onMouseDown={(e) => setDrag({ type: 'chat', start: { x: e.clientX, y: e.clientY }, sizes: { chatWidth } })}
          title="Resize chat"
        />
        {chatSidebar}
      </div>
      
      <div className="layout-status">
        {statusBar}
        <button
          className="terminal-toggle"
          onClick={() => setShowTerminal(!showTerminal)}
          title={showTerminal ? "Hide Terminal" : "Show Terminal"}
        >
          <i className="bx bx-terminal"></i>
        </button>
      </div>
    </div>
  );
}
