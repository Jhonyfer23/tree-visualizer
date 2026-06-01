# 🌳 TreeLab — Visualizador de Árboles Autoajustables y Probabilísticos

Visualizador interactivo con animaciones paso a paso de:
- **Splay Tree** — árbol autoajustable (operaciones: Zig, Zig-Zig, Zig-Zag)
- **Treap** — árbol probabilístico (BST + heap de prioridades aleatorias)

## ✨ Funcionalidades

- Insertar, buscar y eliminar nodos con animaciones
- Reproducción paso a paso de cada operación
- Inspector de nodos (clave, padre, hijos, prioridad)
- Estadísticas en tiempo real (nodos, altura, rotaciones)
- Inserción masiva (random y ordenada)
- Control de velocidad de animación

---

## 🚀 Despliegue en GitHub Pages

### Paso 1 — Crea el repositorio en GitHub

1. Ve a [github.com/new](https://github.com/new)
2. Nombre: `tree-visualizer` (o el que prefieras)
3. Visibilidad: **Public**
4. No inicialices con README (lo subimos nosotros)
5. Clic en **Create repository**

### Paso 2 — Sube los archivos

**Opción A — Desde la web (más fácil):**
1. En tu repositorio vacío, clic en **uploading an existing file**
2. Arrastra los 4 archivos: `index.html`, `trees.js`, `renderer.js`, `app.js`
3. Clic en **Commit changes**

**Opción B — Con Git (terminal):**
```bash
# En la carpeta con los 4 archivos
git init
git add .
git commit -m "feat: árbol visualizador inicial"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/tree-visualizer.git
git push -u origin main
```

### Paso 3 — Activa GitHub Pages

1. En tu repositorio → **Settings** → sección **Pages** (menú izquierdo)
2. Source: **Deploy from a branch**
3. Branch: **main** / **(root)**
4. Clic en **Save**

### Paso 4 — Accede a tu sitio

Después de ~1 minuto, tu app estará disponible en:
```
https://TU_USUARIO.github.io/tree-visualizer/
```

---

## 📁 Estructura de archivos

```
tree-visualizer/
├── index.html    ← Estructura HTML + estilos CSS
├── trees.js      ← Lógica de Splay Tree y Treap
├── renderer.js   ← Renderizado en Canvas con animaciones
└── app.js        ← Controlador principal de la UI
```

## 🎮 Cómo usar

| Acción | Descripción |
|--------|-------------|
| **Splay / Treap** | Cambia el tipo de árbol (resetea el árbol actual) |
| **+** (Insertar) | Inserta el valor en el árbol |
| **↗** (Buscar) | Busca el valor y muestra el camino |
| **✕** (Eliminar) | Elimina el nodo del árbol |
| **◀ / ▶** | Navega paso a paso por la operación |
| **▶ Auto** | Reproduce automáticamente todos los pasos |
| **+5/+10 random** | Inserta nodos aleatorios de golpe |
| **Insertar ord.** | Inserta 8 nodos ordenados (útil para ver el splay en acción) |

---

## 📚 Conceptos clave

### Splay Tree
- Cada acceso lleva el nodo a la raíz
- **Zig**: rotación simple (nodo es hijo de la raíz)
- **Zig-Zig**: dos rotaciones del mismo lado
- **Zig-Zag**: dos rotaciones de lados opuestos
- Complejidad amortizada O(log n)

### Treap
- Cada nodo tiene clave (BST) y prioridad aleatoria (max-heap)
- Las rotaciones restauran la propiedad de heap
- Garantía probabilística O(log n) en esperanza
