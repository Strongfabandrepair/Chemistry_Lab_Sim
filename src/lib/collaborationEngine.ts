import { RealtimeChannel } from '@supabase/supabase-js';
import { CollabEvent, CollabPeer, LabSnapshot } from '../types/chemistry';
import { isSupabaseConfigured, supabase } from './supabase';

type SnapshotHandler = (snapshot: LabSnapshot) => void;
type PeersHandler = (peers: CollabPeer[]) => void;
type EventHandler = (event: CollabEvent) => void;

const PEER_COLORS = ['#38BDF8', '#34D399', '#A78BFA', '#F472B6', '#FBBF24', '#FB7185'];

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export class CollaborationEngine {
  private roomId = 'quantum-lab-main';
  private selfPeer: CollabPeer;
  private peers = new Map<string, CollabPeer>();
  private channel: BroadcastChannel | null = null;
  private sbChannel: RealtimeChannel | null = null;
  private heartbeatTimer: number | null = null;
  private connected = false;

  private snapshotListeners = new Set<SnapshotHandler>();
  private peersListeners = new Set<PeersHandler>();
  private eventListeners = new Set<EventHandler>();

  constructor() {
    this.selfPeer = {
      id: randomId('chem'),
      name: `Chemist-${Math.floor(100 + Math.random() * 900)}`,
      color: PEER_COLORS[Math.floor(Math.random() * PEER_COLORS.length)],
      activeTab: 'bench',
      lastSeen: Date.now(),
    };
  }

  getSelfPeer(): CollabPeer {
    return this.selfPeer;
  }

  getRoomId(): string {
    return this.roomId;
  }

  isConnected(): boolean {
    return this.connected;
  }

  getTransportLabel(): string {
    if (!this.connected) return 'Disconnected';
    return isSupabaseConfigured && this.sbChannel
      ? 'Supabase Realtime + Local Tabs'
      : 'Live Local BroadcastChannel (Multi-Tab)';
  }

  setDisplayName(name: string): void {
    const clean = name.trim().slice(0, 28);
    if (!clean) return;
    this.selfPeer = { ...this.selfPeer, name: clean, lastSeen: Date.now() };
    this.peers.set(this.selfPeer.id, this.selfPeer);
    this.broadcastMessage({ kind: 'presence', peer: this.selfPeer });
    this.emitPeers();
  }

  setActiveTab(tab: string): void {
    this.selfPeer = { ...this.selfPeer, activeTab: tab, lastSeen: Date.now() };
    this.peers.set(this.selfPeer.id, this.selfPeer);
    if (this.connected) {
      this.broadcastMessage({ kind: 'presence', peer: this.selfPeer });
    }
    this.emitPeers();
  }

  joinRoom(roomId: string): void {
    this.leaveRoom();
    this.roomId = roomId.trim() || 'quantum-lab-main';
    this.connected = true;
    this.selfPeer.lastSeen = Date.now();
    this.peers.clear();
    this.peers.set(this.selfPeer.id, this.selfPeer);

    // 1. Browser BroadcastChannel (zero-backend real-time sync across tabs/windows)
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(`qcl-collab-${this.roomId}`);
      this.channel.onmessage = (ev: MessageEvent) => {
        this.handleIncoming(ev.data);
      };
    }

    // 2. Optional Supabase Realtime Broadcast when configured
    if (isSupabaseConfigured && supabase) {
      try {
        this.sbChannel = supabase
          .channel(`qcl-room-${this.roomId}`)
          .on('broadcast', { event: 'qcl_msg' }, ({ payload }) => {
            this.handleIncoming(payload);
          })
          .subscribe();
      } catch {
        this.sbChannel = null;
      }
    }

    this.broadcastMessage({ kind: 'presence', peer: this.selfPeer });
    this.logEvent(this.selfPeer.name, this.selfPeer.color, `Joined room "${this.roomId}"`);

    if (typeof window !== 'undefined') {
      this.heartbeatTimer = window.setInterval(() => {
        this.selfPeer.lastSeen = Date.now();
        this.peers.set(this.selfPeer.id, this.selfPeer);
        this.broadcastMessage({ kind: 'presence', peer: this.selfPeer });
        this.pruneStalePeers();
      }, 4000);
    }

    this.emitPeers();
  }

  leaveRoom(): void {
    if (this.connected) {
      this.broadcastMessage({ kind: 'leave', peerId: this.selfPeer.id, peerName: this.selfPeer.name, peerColor: this.selfPeer.color });
    }
    if (this.heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    if (this.sbChannel && supabase) {
      void supabase.removeChannel(this.sbChannel);
      this.sbChannel = null;
    }
    this.connected = false;
    this.peers.clear();
    this.emitPeers();
  }

  broadcastSnapshot(snapshot: Omit<LabSnapshot, 'version' | 'roomId' | 'updatedBy' | 'updatedAt'>, actionLabel: string): LabSnapshot {
    const full: LabSnapshot = {
      ...snapshot,
      version: 1,
      roomId: this.roomId,
      updatedBy: this.selfPeer.name,
      updatedAt: Date.now(),
    };
    if (this.connected) {
      this.broadcastMessage({
        kind: 'snapshot',
        senderId: this.selfPeer.id,
        peerName: this.selfPeer.name,
        peerColor: this.selfPeer.color,
        actionLabel,
        snapshot: full,
      });
    }
    this.logEvent(this.selfPeer.name, this.selfPeer.color, actionLabel);
    return full;
  }

  encodeSnapshotToURL(snapshot: LabSnapshot): string {
    const json = JSON.stringify(snapshot);
    const encoded = typeof btoa !== 'undefined' ? btoa(unescape(encodeURIComponent(json))) : json;
    if (typeof window === 'undefined') return `#lab=${encoded}`;
    return `${window.location.origin}${window.location.pathname}#lab=${encoded}`;
  }

  decodeSnapshotFromURL(hashString?: string): LabSnapshot | null {
    const rawHash = hashString ?? (typeof window !== 'undefined' ? window.location.hash : '');
    if (!rawHash.includes('lab=')) return null;
    try {
      const token = rawHash.split('lab=')[1].split('&')[0];
      const json = decodeURIComponent(escape(atob(token)));
      const parsed = JSON.parse(json) as LabSnapshot;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.components)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  parseSnapshotJSON(text: string): LabSnapshot | null {
    try {
      const parsed = JSON.parse(text) as LabSnapshot;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.components)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  onSnapshot(handler: SnapshotHandler): () => void {
    this.snapshotListeners.add(handler);
    return () => this.snapshotListeners.delete(handler);
  }

  onPeersChange(handler: PeersHandler): () => void {
    this.peersListeners.add(handler);
    handler([...this.peers.values()]);
    return () => this.peersListeners.delete(handler);
  }

  onEvent(handler: EventHandler): () => void {
    this.eventListeners.add(handler);
    return () => this.eventListeners.delete(handler);
  }

  private broadcastMessage(payload: Record<string, unknown>): void {
    try {
      this.channel?.postMessage(payload);
    } catch {
      // Channel closed
    }
    if (this.sbChannel) {
      void this.sbChannel.send({ type: 'broadcast', event: 'qcl_msg', payload });
    }
  }

  private handleIncoming(msg: unknown): void {
    if (!msg || typeof msg !== 'object') return;
    const data = msg as Record<string, unknown>;

    if (data.kind === 'presence' && data.peer) {
      const peer = data.peer as CollabPeer;
      if (peer.id === this.selfPeer.id) return;
      const isNew = !this.peers.has(peer.id);
      this.peers.set(peer.id, { ...peer, lastSeen: Date.now() });
      if (isNew) {
        this.broadcastMessage({ kind: 'presence', peer: this.selfPeer });
        this.logEvent(peer.name, peer.color, 'Joined the live lab');
      }
      this.emitPeers();
    } else if (data.kind === 'leave' && typeof data.peerId === 'string') {
      if (this.peers.delete(data.peerId)) {
        this.logEvent(
          String(data.peerName ?? 'Peer'),
          String(data.peerColor ?? '#94A3B8'),
          'Left the room'
        );
        this.emitPeers();
      }
    } else if (data.kind === 'snapshot' && data.snapshot && data.senderId !== this.selfPeer.id) {
      const snap = data.snapshot as LabSnapshot;
      this.logEvent(
        String(data.peerName ?? snap.updatedBy),
        String(data.peerColor ?? '#38BDF8'),
        String(data.actionLabel ?? 'Synced laboratory state')
      );
      this.snapshotListeners.forEach((fn) => fn(snap));
    }
  }

  private pruneStalePeers(): void {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (id !== this.selfPeer.id && now - peer.lastSeen > 12000) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) this.emitPeers();
  }

  private emitPeers(): void {
    const list = [...this.peers.values()];
    this.peersListeners.forEach((fn) => fn(list));
  }

  private logEvent(peerName: string, peerColor: string, action: string): void {
    const ev: CollabEvent = {
      id: randomId('ev'),
      timestamp: Date.now(),
      peerName,
      peerColor,
      action,
    };
    this.eventListeners.forEach((fn) => fn(ev));
  }
}

export const collaborationEngine = new CollaborationEngine();
