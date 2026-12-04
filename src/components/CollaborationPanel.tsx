import { useState } from 'react';
import {
  Users,
  Radio,
  Copy,
  Check,
  Download,
  Upload,
  Send,
  LogOut,
  Link2,
  Activity,
} from 'lucide-react';
import type { CollabEvent, CollabPeer, LabSnapshot } from '../types/chemistry';
import { collaborationEngine } from '../lib/collaborationEngine';

interface CollaborationPanelProps {
  peers: CollabPeer[];
  events: CollabEvent[];
  connected: boolean;
  roomId: string;
  onJoinRoom: (roomId: string) => void;
  onLeaveRoom: () => void;
  onSyncLabState: () => LabSnapshot;
  onImportSnapshot: (snapshot: LabSnapshot) => void;
}

export function CollaborationPanel({
  peers,
  events,
  connected,
  roomId,
  onJoinRoom,
  onLeaveRoom,
  onSyncLabState,
  onImportSnapshot,
}: CollaborationPanelProps) {
  const [roomInput, setRoomInput] = useState(roomId);
  const [displayName, setDisplayName] = useState(collaborationEngine.getSelfPeer().name);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [jsonImportText, setJsonImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const transportLabel = collaborationEngine.getTransportLabel();

  const handleApplyName = () => {
    collaborationEngine.setDisplayName(displayName);
  };

  const handleCopyShareLink = async () => {
    const snap = onSyncLabState();
    const url = collaborationEngine.encodeSnapshotToURL(snap);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setImportStatus(`Share URL generated: ${url.slice(0, 72)}...`);
    }
  };

  const handleExportJSON = () => {
    const snap = onSyncLabState();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantum-lab-${snap.roomId}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = () => {
    const parsed = collaborationEngine.parseSnapshotJSON(jsonImportText);
    if (!parsed) {
      setImportStatus('Invalid snapshot JSON. Paste an exported Quantum Lab JSON snapshot.');
      return;
    }
    onImportSnapshot(parsed);
    setImportStatus(`Loaded snapshot from ${parsed.updatedBy} (${parsed.components.length} components).`);
    setJsonImportText('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="lab-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center">
            <Users className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Multi-User Collaborative Laboratory</h2>
            <p className="text-xs text-slate-400">
              Real-time multi-tab BroadcastChannel sync, optional Supabase Realtime, URL snapshots &amp; JSON exchange
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold border ${
              connected
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${connected ? 'animate-pulse' : ''}`} />
            {transportLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Room Connection & Snapshot Tools */}
        <div className="xl:col-span-5 space-y-5">
          <div className="lab-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Session &amp; Identity</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Your Researcher Name</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="flex-1 lab-input py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleApplyName}
                    className="lab-btn-secondary px-3 py-1.5 text-xs"
                  >
                    Update
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Lab Room Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value)}
                    placeholder="quantum-lab-main"
                    className="flex-1 lab-input py-1.5 text-xs font-mono"
                  />
                  {connected ? (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Leave
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJoinRoom(roomInput)}
                      className="lab-btn-primary px-4 py-1.5 text-xs"
                    >
                      Join Room
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Tip: Open this app in a second browser tab with the same room code to see instant live presence &amp; vessel sync!
                </p>
              </div>
            </div>

            {/* One-Click Sync & Share Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onSyncLabState()}
                className="lab-btn-primary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Broadcast Vessel Now
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="lab-btn-secondary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied Link!
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                    Copy Share URL
                  </>
                )}
              </button>
            </div>
          </div>

          {/* JSON Snapshot Import / Export */}
          <div className="lab-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Experiment Snapshot JSON</h3>
              <button
                type="button"
                onClick={handleExportJSON}
                className="lab-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                Export JSON
              </button>
            </div>

            <textarea
              rows={4}
              value={jsonImportText}
              onChange={(e) => setJsonImportText(e.target.value)}
              placeholder='Paste an exported Quantum Lab JSON snapshot here...'
              className="w-full lab-input font-mono text-[11px]"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!jsonImportText.trim()}
                onClick={handleImportJSON}
                className="lab-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                Import Snapshot to Vessel
              </button>
              <button
                type="button"
                onClick={() => {
                  const snap = onSyncLabState();
                  setJsonImportText(JSON.stringify(snap, null, 2));
                }}
                className="text-[11px] text-slate-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                Preview Current JSON
              </button>
            </div>

            {importStatus && (
              <div className="text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-lg px-3 py-2">
                {importStatus}
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Peers & Live Activity Feed */}
        <div className="xl:col-span-7 space-y-5">
          {/* Connected Peers */}
          <div className="lab-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Active Lab Presence ({peers.length})
              </h3>
              <span className="text-xs font-mono text-slate-400">Room: {roomId}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {peers.map((peer) => {
                const isSelf = peer.id === collaborationEngine.getSelfPeer().id;
                return (
                  <div
                    key={peer.id}
                    className="lab-card-inner p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-slate-950 flex-shrink-0"
                        style={{ backgroundColor: peer.color }}
                      >
                        {peer.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {peer.name} {isSelf && <span className="text-cyan-400">(You)</span>}
                        </div>
                        <div className="text-[11px] text-slate-400 capitalize">
                          Viewing: {peer.activeTab}
                        </div>
                      </div>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="lab-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Live Room Activity Log</h3>
            </div>
            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {events.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  No collaborative events yet. Broadcast your vessel state or open a second tab to collaborate live.
                </div>
              ) : (
                events.map((ev) => (
                  <div
                    key={ev.id}
                    className="lab-card-inner px-3 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: ev.peerColor }}
                      />
                      <span className="font-semibold text-white">{ev.peerName}</span>
                      <span className="text-slate-300 truncate">{ev.action}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 flex-shrink-0">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
