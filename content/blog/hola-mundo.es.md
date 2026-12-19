---
title: "Hola, mundo: así se publica en el blog de J.OS"
date: 2026-12-19
summary: "Artículo de ejemplo. Un archivo .md subido al repositorio aparece solo en el sitio, sin pasar por ningún panel de administración."
tags: [ejemplo, j.os]
---

Este es un **artículo de ejemplo** para probar el blog de J.OS.

## Cómo funciona

1. Escribes un archivo `slug.es.md` con un bloque de datos al inicio.
2. Haces `git push` a la rama principal.
3. Railway vuelve a construir el sitio y el artículo aparece en la carpeta *Blog* del escritorio.

## Un poco de código

```bash
git add content/blog/mi-articulo.es.md
git commit -m "Nuevo artículo"
git push
```

## Y una tabla

| Idioma | Archivo |
|--------|---------|
| Español | `mi-articulo.es.md` |
| Inglés | `mi-articulo.en.md` |
| Japonés | `mi-articulo.ja.md` |

> Si falta la traducción a un idioma, el sitio muestra la versión en español.
