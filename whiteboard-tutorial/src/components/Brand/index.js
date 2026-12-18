import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuPenTool } from "react-icons/lu";
import socket from "../../utils/socket";

// Floating brand mark with a live-collaboration indicator driven by the socket connection.
const Brand = () => {
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  return (
    <Link to="/" className="glass brand-pill" title="Back to home">
      <span className="brand-logo">
        <LuPenTool />
      </span>
      <span className="brand-name">Whiteboard</span>
      <span className={`brand-status ${connected ? "live" : ""}`} title={connected ? "Real-time sync connected" : "Connecting…"}>
        <span className="brand-status-dot" />
        {connected ? "Live" : "Offline"}
      </span>
    </Link>
  );
};

export default Brand;
