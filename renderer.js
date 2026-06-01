// ═══════════════════════════════════════════════
//  RENDERER.JS — Canvas-based animated renderer
// ═══════════════════════════════════════════════

const COLORS = {
  nodeSplay:    '#7c3aed',
  nodeTreap:    '#0891b2',
  nodeHL:       '#f59e0b',
  nodeFound:    '#10b981',
  nodeDelete:   '#f43f5e',
  nodeInsert:   '#a78bfa',
  edge:         '#2a2a3d',
  edgeHL:       '#7c3aed',
  textNode:     '#ffffff',
  textSub:      '#94a3b8',
  bg:           '#0a0a0f',
};

class TreeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.animFrame = null;
    this.nodePositions = new Map(); // id -> {x, y, tx, ty, alpha, scale}
    this.highlightIds = new Set();
    this.activeType = 'splay'; // 'splay' | 'treap'

    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    const area = this.canvas.parentElement;
    // subtract toolbar and log heights
    this.canvas.width = area.clientWidth;
    this.canvas.height = area.clientHeight - 120 - 48; // log + toolbar
    this.render(this._lastSnapshot || null, this.highlightIds);
  }

  setTreeType(type) { this.activeType = type; }

  // ── layout ────────────────────────────────────
  _layout(root) {
    if (!root) return new Map();
    const pos = new Map();
    const W = this.canvas.width;
    const nodeR = this._nodeRadius();
    const vGap = nodeR * 3.5;

    // compute subtree widths
    const sizes = new Map();
    const computeSize = n => {
      if (!n) return 0;
      const l = computeSize(n.left);
      const r = computeSize(n.right);
      const s = Math.max(1, l + r);
      sizes.set(n.id, { left: l, right: r, total: s });
      return s;
    };
    computeSize(root);

    const totalNodes = sizes.get(root.id)?.total || 1;
    const unitW = Math.min(W / (totalNodes + 1), nodeR * 4.5);

    const place = (n, depth, x) => {
      if (!n) return;
      const s = sizes.get(n.id) || { left: 0, right: 0, total: 1 };
      const y = 60 + depth * vGap;
      pos.set(n.id, { x, y });
      const leftX = x - (s.right + 0.5) * unitW;
      const rightX = x + (s.left + 0.5) * unitW;
      place(n.left, depth + 1, leftX);
      place(n.right, depth + 1, rightX);
    };
    place(root, 0, W / 2);
    return pos;
  }

  _nodeRadius() {
    const W = this.canvas.width;
    return Math.max(16, Math.min(26, W / 38));
  }

  // ── main render ───────────────────────────────
  render(snapshot, highlightSet = new Set(), newInsertId = null) {
    this._lastSnapshot = snapshot;
    this.highlightIds = highlightSet instanceof Set ? highlightSet : new Set(highlightSet);

    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;

    // clear
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'transparent';
    ctx.fillRect(0, 0, W, H);

    if (!snapshot) {
      this._drawEmpty(ctx, W, H);
      return;
    }

    const layout = this._layout(snapshot);
    const R = this._nodeRadius();

    // animate positions smoothly
    if (this._animTarget) cancelAnimationFrame(this._animTarget);
    this._drawTree(ctx, snapshot, layout, R);
  }

  _drawEmpty(ctx, W, H) {
    ctx.save();
    ctx.font = `400 14px 'Space Mono', monospace`;
    ctx.fillStyle = '#2a2a3d';
    ctx.textAlign = 'center';
    ctx.fillText('Árbol vacío — inserta un valor para comenzar', W / 2, H / 2);
    ctx.restore();
  }

  _drawTree(ctx, node, layout, R, animProgress = 1) {
    if (!node) return;
    // draw edges first
    this._drawEdges(ctx, node, layout, R);
    // draw nodes
    this._drawNodes(ctx, node, layout, R);
  }

  _drawEdges(ctx, node, layout, R) {
    if (!node) return;
    const pos = layout.get(node.id);
    if (!pos) return;

    if (node.left) {
      const lPos = layout.get(node.left.id);
      if (lPos) this._drawEdge(ctx, pos, lPos, node.id, node.left.id, R);
      this._drawEdges(ctx, node.left, layout, R);
    }
    if (node.right) {
      const rPos = layout.get(node.right.id);
      if (rPos) this._drawEdge(ctx, pos, rPos, node.id, node.right.id, R);
      this._drawEdges(ctx, node.right, layout, R);
    }
  }

  _drawEdge(ctx, from, to, fromId, toId, R) {
    const isHL = this.highlightIds.has(fromId) || this.highlightIds.has(toId);
    const dx = to.x - from.x, dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / dist, uy = dy / dist;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(from.x + ux * R, from.y + uy * R);
    ctx.lineTo(to.x - ux * R, to.y - uy * R);

    if (isHL) {
      ctx.strokeStyle = 'rgba(124,58,237,0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(42,42,61,0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
    }
    ctx.stroke();

    // arrowhead
    const tx = to.x - ux * (R + 1), ty = to.y - uy * (R + 1);
    const ax = -uy * 5, ay = ux * 5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - ux * 8 + ax, ty - uy * 8 + ay);
    ctx.lineTo(tx - ux * 8 - ax, ty - uy * 8 - ay);
    ctx.closePath();
    ctx.fillStyle = isHL ? 'rgba(124,58,237,0.5)' : 'rgba(42,42,61,0.6)';
    ctx.fill();
    ctx.restore();
  }

  _drawNodes(ctx, node, layout, R) {
    if (!node) return;
    const pos = layout.get(node.id);
    if (!pos) return;
    this._drawNode(ctx, node, pos.x, pos.y, R);
    this._drawNodes(ctx, node.left, layout, R);
    this._drawNodes(ctx, node.right, layout, R);
  }

  _drawNode(ctx, node, x, y, R) {
    const isHL = this.highlightIds.has(node.id);
    const isRoot = !node.parentKey;

    ctx.save();

    // glow
    if (isHL) {
      const grad = ctx.createRadialGradient(x, y, R * 0.5, x, y, R * 2.5);
      grad.addColorStop(0, 'rgba(245,158,11,0.35)');
      grad.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(x, y, R * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // shadow
    ctx.shadowColor = isHL ? 'rgba(245,158,11,0.5)' : 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = isHL ? 16 : 8;

    // circle
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);

    let fillColor = this.activeType === 'splay' ? COLORS.nodeSplay : COLORS.nodeTreap;
    if (isHL) fillColor = COLORS.nodeHL;

    // gradient fill
    const grad = ctx.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
    grad.addColorStop(0, lighten(fillColor, 40));
    grad.addColorStop(1, fillColor);
    ctx.fillStyle = grad;
    ctx.fill();

    // border
    ctx.strokeStyle = isRoot ? '#ffffff' : (isHL ? '#fcd34d' : 'rgba(255,255,255,0.15)');
    ctx.lineWidth = isRoot ? 2 : 1;
    ctx.stroke();

    ctx.shadowBlur = 0;

    // key text
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(10, R * 0.72)}px 'Space Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.key, x, y);

    // priority (treap)
    if (this.activeType === 'treap' && node.priority !== undefined) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = `400 ${Math.max(8, R * 0.48)}px 'Space Mono', monospace`;
      ctx.fillText(`p:${node.priority}`, x, y + R + 11);
    }

    ctx.restore();
  }
}

// ── Animated renderer with per-step transitions ───────────────
class AnimatedRenderer extends TreeRenderer {
  constructor(canvas) {
    super(canvas);
    this._animRunning = false;
  }

  renderAnimated(snapshot, highlightSet, duration = 400, onDone) {
    this._lastSnapshot = snapshot;
    this.highlightIds = highlightSet instanceof Set ? highlightSet : new Set(highlightSet);

    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    const layout = this._layout(snapshot);
    const R = this._nodeRadius();

    let start = null;

    const frame = (ts) => {
      if (!start) start = ts;
      const t = Math.min((ts - start) / duration, 1);
      const ease = easeOutCubic(t);

      ctx.clearRect(0, 0, W, H);

      // draw with animated scale on highlighted nodes
      if (snapshot) {
        this._drawEdgesAnimated(ctx, snapshot, layout, R, ease);
        this._drawNodesAnimated(ctx, snapshot, layout, R, ease);
      } else {
        this._drawEmpty(ctx, W, H);
      }

      if (t < 1) {
        this._animFrame = requestAnimationFrame(frame);
      } else {
        if (onDone) onDone();
      }
    };

    if (this._animFrame) cancelAnimationFrame(this._animFrame);
    this._animFrame = requestAnimationFrame(frame);
  }

  _drawEdgesAnimated(ctx, node, layout, R, ease) {
    this._drawEdges(ctx, node, layout, R);
  }

  _drawNodesAnimated(ctx, node, layout, R, ease) {
    if (!node) return;
    const pos = layout.get(node.id);
    if (pos) {
      const isHL = this.highlightIds.has(node.id);
      const scale = isHL ? 1 + (0.25 * Math.sin(ease * Math.PI)) : 1;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(scale, scale);
      ctx.translate(-pos.x, -pos.y);
      this._drawNode(ctx, node, pos.x, pos.y, R);
      ctx.restore();
    }
    this._drawNodesAnimated(ctx, node.left, layout, R, ease);
    this._drawNodesAnimated(ctx, node.right, layout, R, ease);
  }
}

// ── Utils ─────────────────────────────────────────────────────
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function lighten(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}
