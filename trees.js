// ═══════════════════════════════════════════════
//  TREES.JS — Splay Tree & Treap implementations
//  Each operation records animation steps
// ═══════════════════════════════════════════════

// ── Step recorder ────────────────────────────────────────────
class StepRecorder {
  constructor() { this.steps = []; }
  clear() { this.steps = []; }
  push(type, data) { this.steps.push({ type, ...data }); }
}

// ─────────────────────────────────────────────────────────────
//  S P L A Y   T R E E
// ─────────────────────────────────────────────────────────────
class SplayNode {
  constructor(key) {
    this.key = key;
    this.left = null;
    this.right = null;
    this.parent = null;
    this.id = Math.random().toString(36).slice(2, 8);
  }
}

class SplayTree {
  constructor() {
    this.root = null;
    this.recorder = new StepRecorder();
    this.rotationCount = 0;
    this.opCount = 0;
  }

  // helper: set parent link
  _setParent(node, parent) {
    if (node) node.parent = parent;
  }

  _rotateRight(x) {
    const y = x.left;
    x.left = y.right;
    this._setParent(y.right, x);
    y.parent = x.parent;
    if (!x.parent) this.root = y;
    else if (x === x.parent.left) x.parent.left = y;
    else x.parent.right = y;
    y.right = x;
    x.parent = y;
    this.rotationCount++;

    this.recorder.push('rotate', {
      msg: `Rotación derecha en ${x.key}`,
      highlightIds: [x.id, y.id],
      rotationType: 'right',
      nodeKey: x.key,
      snapshot: this._snapshot(),
    });
  }

  _rotateLeft(x) {
    const y = x.right;
    x.right = y.left;
    this._setParent(y.left, x);
    y.parent = x.parent;
    if (!x.parent) this.root = y;
    else if (x === x.parent.left) x.parent.left = y;
    else x.parent.right = y;
    y.left = x;
    x.parent = y;
    this.rotationCount++;

    this.recorder.push('rotate', {
      msg: `Rotación izquierda en ${x.key}`,
      highlightIds: [x.id, y.id],
      rotationType: 'left',
      nodeKey: x.key,
      snapshot: this._snapshot(),
    });
  }

  _splay(x) {
    while (x.parent) {
      const p = x.parent;
      const g = p.parent;

      if (!g) {
        // zig
        if (x === p.left) this._rotateRight(p);
        else this._rotateLeft(p);
      } else if (x === p.left && p === g.left) {
        // zig-zig
        this.recorder.push('highlight', {
          msg: `Zig-Zig: ${g.key} → ${p.key} → ${x.key}`,
          highlightIds: [x.id, p.id, g.id],
          snapshot: this._snapshot(),
        });
        this._rotateRight(g);
        this._rotateRight(p);
      } else if (x === p.right && p === g.right) {
        // zig-zig left
        this.recorder.push('highlight', {
          msg: `Zig-Zig: ${g.key} → ${p.key} → ${x.key}`,
          highlightIds: [x.id, p.id, g.id],
          snapshot: this._snapshot(),
        });
        this._rotateLeft(g);
        this._rotateLeft(p);
      } else if (x === p.right && p === g.left) {
        // zig-zag
        this.recorder.push('highlight', {
          msg: `Zig-Zag: ${g.key} → ${p.key} → ${x.key}`,
          highlightIds: [x.id, p.id, g.id],
          snapshot: this._snapshot(),
        });
        this._rotateLeft(p);
        this._rotateRight(g);
      } else {
        // zig-zag right
        this.recorder.push('highlight', {
          msg: `Zig-Zag: ${g.key} → ${p.key} → ${x.key}`,
          highlightIds: [x.id, p.id, g.id],
          snapshot: this._snapshot(),
        });
        this._rotateRight(p);
        this._rotateLeft(g);
      }
    }
  }

  _find(key) {
    let cur = this.root;
    let last = null;
    while (cur) {
      last = cur;
      if (key === cur.key) return cur;
      else if (key < cur.key) cur = cur.left;
      else cur = cur.right;
    }
    return last;
  }

  insert(key) {
    this.recorder.clear();
    this.opCount++;
    const node = new SplayNode(key);

    if (!this.root) {
      this.root = node;
      this.recorder.push('insert', {
        msg: `Insertar ${key} como raíz`,
        highlightIds: [node.id],
        snapshot: this._snapshot(),
      });
      return this.recorder.steps;
    }

    // BST insert
    let cur = this.root;
    while (cur) {
      if (key < cur.key) {
        if (!cur.left) { cur.left = node; node.parent = cur; break; }
        cur = cur.left;
      } else if (key > cur.key) {
        if (!cur.right) { cur.right = node; node.parent = cur; break; }
        cur = cur.right;
      } else {
        // duplicate — splay existing
        this.recorder.push('highlight', {
          msg: `${key} ya existe, llevando a raíz`,
          highlightIds: [cur.id],
          snapshot: this._snapshot(),
        });
        this._splay(cur);
        this.recorder.push('done', {
          msg: `${key} ya es la raíz`,
          highlightIds: [this.root.id],
          snapshot: this._snapshot(),
        });
        return this.recorder.steps;
      }
    }

    this.recorder.push('insert', {
      msg: `Nodo ${key} insertado en BST`,
      highlightIds: [node.id],
      snapshot: this._snapshot(),
    });

    this._splay(node);

    this.recorder.push('done', {
      msg: `Splay completo: ${key} es ahora la raíz`,
      highlightIds: [this.root.id],
      snapshot: this._snapshot(),
    });

    return this.recorder.steps;
  }

  search(key) {
    this.recorder.clear();
    this.opCount++;
    if (!this.root) return this.recorder.steps;

    // Trace path
    let cur = this.root;
    let path = [];
    while (cur) {
      path.push(cur.id);
      this.recorder.push('search', {
        msg: `Comparando ${key} con ${cur.key}`,
        highlightIds: [...path],
        snapshot: this._snapshot(),
      });
      if (key === cur.key) {
        this._splay(cur);
        this.recorder.push('done', {
          msg: `Encontrado ${key} — llevando a raíz`,
          highlightIds: [this.root.id],
          snapshot: this._snapshot(),
        });
        return this.recorder.steps;
      }
      if (key < cur.key) cur = cur.left;
      else cur = cur.right;
    }

    this.recorder.push('notfound', {
      msg: `${key} no encontrado`,
      highlightIds: [],
      snapshot: this._snapshot(),
    });
    return this.recorder.steps;
  }

  delete(key) {
    this.recorder.clear();
    this.opCount++;
    if (!this.root) return this.recorder.steps;

    const node = this._find(key);
    this._splay(node);

    if (this.root.key !== key) {
      this.recorder.push('notfound', {
        msg: `${key} no encontrado para eliminar`,
        highlightIds: [],
        snapshot: this._snapshot(),
      });
      return this.recorder.steps;
    }

    this.recorder.push('delete', {
      msg: `Eliminando raíz ${key}`,
      highlightIds: [this.root.id],
      snapshot: this._snapshot(),
    });

    const left = this.root.left;
    const right = this.root.right;

    if (!left) {
      this.root = right;
      if (right) right.parent = null;
    } else if (!right) {
      this.root = left;
      left.parent = null;
    } else {
      this.root = left;
      left.parent = null;
      // find max in left
      let maxLeft = left;
      while (maxLeft.right) maxLeft = maxLeft.right;
      this._splay(maxLeft);
      this.root.right = right;
      right.parent = this.root;
    }

    this.recorder.push('done', {
      msg: `Nodo ${key} eliminado exitosamente`,
      highlightIds: this.root ? [this.root.id] : [],
      snapshot: this._snapshot(),
    });

    return this.recorder.steps;
  }

  _snapshot() {
    return this._cloneNode(this.root, null);
  }

  _cloneNode(node, parent) {
    if (!node) return null;
    return {
      key: node.key,
      id: node.id,
      parentKey: parent ? parent.key : null,
      left: this._cloneNode(node.left, node),
      right: this._cloneNode(node.right, node),
    };
  }

  getHeight() { return this._height(this.root); }
  _height(n) { if (!n) return 0; return 1 + Math.max(this._height(n.left), this._height(n.right)); }
  getSize() { return this._size(this.root); }
  _size(n) { if (!n) return 0; return 1 + this._size(n.left) + this._size(n.right); }
}

// ─────────────────────────────────────────────────────────────
//  T R E A P
// ─────────────────────────────────────────────────────────────
class TreapNode {
  constructor(key) {
    this.key = key;
    this.priority = Math.floor(Math.random() * 1000);
    this.left = null;
    this.right = null;
    this.id = Math.random().toString(36).slice(2, 8);
  }
}

class Treap {
  constructor() {
    this.root = null;
    this.recorder = new StepRecorder();
    this.rotationCount = 0;
    this.opCount = 0;
  }

  _rotateRight(y) {
    const x = y.left;
    y.left = x.right;
    x.right = y;
    this.rotationCount++;

    this.recorder.push('rotate', {
      msg: `Rotación derecha: ${x.key}(p=${x.priority}) sube sobre ${y.key}(p=${y.priority})`,
      highlightIds: [x.id, y.id],
      rotationType: 'right',
      nodeKey: y.key,
      snapshot: null, // filled after
    });

    return x;
  }

  _rotateLeft(x) {
    const y = x.right;
    x.right = y.left;
    y.left = x;
    this.rotationCount++;

    this.recorder.push('rotate', {
      msg: `Rotación izquierda: ${y.key}(p=${y.priority}) sube sobre ${x.key}(p=${x.priority})`,
      highlightIds: [y.id, x.id],
      rotationType: 'left',
      nodeKey: x.key,
      snapshot: null,
    });

    return y;
  }

  _insert(node, key) {
    if (!node) {
      const n = new TreapNode(key);
      this.recorder.push('insert', {
        msg: `Insertar ${key} con prioridad ${n.priority}`,
        highlightIds: [n.id],
        newNodeId: n.id,
        snapshot: null,
      });
      return n;
    }

    if (key < node.key) {
      this.recorder.push('highlight', {
        msg: `${key} < ${node.key}, ir a izquierda`,
        highlightIds: [node.id],
        snapshot: null,
      });
      node.left = this._insert(node.left, key);
      if (node.left.priority > node.priority) {
        this.recorder.push('highlight', {
          msg: `Prioridad ${node.left.priority} > ${node.priority}, rotar derecha`,
          highlightIds: [node.left.id, node.id],
          snapshot: null,
        });
        node = this._rotateRight(node);
      }
    } else if (key > node.key) {
      this.recorder.push('highlight', {
        msg: `${key} > ${node.key}, ir a derecha`,
        highlightIds: [node.id],
        snapshot: null,
      });
      node.right = this._insert(node.right, key);
      if (node.right.priority > node.priority) {
        this.recorder.push('highlight', {
          msg: `Prioridad ${node.right.priority} > ${node.priority}, rotar izquierda`,
          highlightIds: [node.right.id, node.id],
          snapshot: null,
        });
        node = this._rotateLeft(node);
      }
    } else {
      this.recorder.push('highlight', {
        msg: `${key} ya existe`,
        highlightIds: [node.id],
        snapshot: null,
      });
    }
    return node;
  }

  insert(key) {
    this.recorder.clear();
    this.opCount++;
    this.root = this._insert(this.root, key);
    // fix snapshots
    const snap = this._snapshot();
    this.recorder.steps.forEach(s => { if (!s.snapshot) s.snapshot = snap; });
    this.recorder.push('done', {
      msg: `Inserción completa. Árbol válido como heap máximo de prioridades.`,
      highlightIds: this.root ? [this.root.id] : [],
      snapshot: this._snapshot(),
    });
    return this.recorder.steps;
  }

  _search(node, key, path) {
    if (!node) return null;
    path.push(node.id);
    this.recorder.push('search', {
      msg: `Comparando ${key} con ${node.key} (p=${node.priority})`,
      highlightIds: [...path],
      snapshot: this._snapshot(),
    });
    if (key === node.key) return node;
    if (key < node.key) return this._search(node.left, key, path);
    return this._search(node.right, key, path);
  }

  search(key) {
    this.recorder.clear();
    this.opCount++;
    const found = this._search(this.root, key, []);
    if (found) {
      this.recorder.push('done', {
        msg: `Encontrado: clave=${found.key}, prioridad=${found.priority}`,
        highlightIds: [found.id],
        snapshot: this._snapshot(),
      });
    } else {
      this.recorder.push('notfound', {
        msg: `${key} no encontrado`,
        highlightIds: [],
        snapshot: this._snapshot(),
      });
    }
    return this.recorder.steps;
  }

  _delete(node, key) {
    if (!node) return null;
    if (key < node.key) {
      node.left = this._delete(node.left, key);
    } else if (key > node.key) {
      node.right = this._delete(node.right, key);
    } else {
      this.recorder.push('delete', {
        msg: `Encontrado ${key}, iniciando eliminación`,
        highlightIds: [node.id],
        snapshot: null,
      });
      if (!node.left) return node.right;
      if (!node.right) return node.left;
      if (node.left.priority > node.right.priority) {
        node = this._rotateRight(node);
        node.right = this._delete(node.right, key);
      } else {
        node = this._rotateLeft(node);
        node.left = this._delete(node.left, key);
      }
    }
    return node;
  }

  delete(key) {
    this.recorder.clear();
    this.opCount++;
    this.root = this._delete(this.root, key);
    const snap = this._snapshot();
    this.recorder.steps.forEach(s => { if (!s.snapshot) s.snapshot = snap; });
    this.recorder.push('done', {
      msg: `Nodo ${key} eliminado. Propiedades heap restauradas.`,
      highlightIds: this.root ? [this.root.id] : [],
      snapshot: this._snapshot(),
    });
    return this.recorder.steps;
  }

  _snapshot() { return this._clone(this.root); }
  _clone(n) {
    if (!n) return null;
    return { key: n.key, id: n.id, priority: n.priority, left: this._clone(n.left), right: this._clone(n.right) };
  }

  getHeight() { return this._height(this.root); }
  _height(n) { if (!n) return 0; return 1 + Math.max(this._height(n.left), this._height(n.right)); }
  getSize() { return this._size(this.root); }
  _size(n) { if (!n) return 0; return 1 + this._size(n.left) + this._size(n.right); }
}
