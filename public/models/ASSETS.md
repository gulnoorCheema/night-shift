# 3D model assets

All models are from [Poly Haven](https://polyhaven.com) and licensed **CC0** (public domain).
Downloaded at 1k texture resolution and optimized with glTF-Transform 4.1.1
(`optimize --compress meshopt --texture-compress webp --texture-size 1024`).
Load with drei `useGLTF(path)`; meshopt decoding is required (`useGLTF` handles it by default).

| File | Source | Size | Notes for placement (units: metres, Y up) |
|---|---|---|---|
| `brass_candleholders.glb` | [brass_candleholders](https://polyhaven.com/a/brass_candleholders) | 1.8 MB | Three holders side by side, scene bbox x -0.45..0.60, y 0..0.83, z -0.18..0.18. Use ONE holder node (traverse and pick the one whose name ends `_01`/`_02`/`_03` that looks best; log names). The candle wax/flame sits in its cup. |
| `book_encyclopedia_set_01.glb` | [book_encyclopedia_set_01](https://polyhaven.com/a/book_encyclopedia_set_01) | 0.5 MB | A row of books, bbox x -0.02..0.53, y 0..0.24, z -0.06..0.10. Can be cloned/rotated to make a lying stack. |
| `gothiccabinet_01.glb` | [GothicCabinet_01](https://polyhaven.com/a/GothicCabinet_01) | 0.3 MB | Tall gothic cabinet, bbox x -0.86..0.86, y 0..2.36, z -0.46..0.66. Use as the bookshelf on the left wall. |
| `lantern_01.glb` | [Lantern_01](https://polyhaven.com/a/Lantern_01) | 0.4 MB | Small lantern, ~0.29 m tall. Optional unlit prop on the windowsill or shelf. |
