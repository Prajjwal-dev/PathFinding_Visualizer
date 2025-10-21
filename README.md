# Pathfinding Visualizer

Interactive GUI web app to visualize pathfinding algorithms (BFS, DFS, Dijkstra, A*). Features:

- Click/drag to add walls
- Shift+click or right-click to toggle weighted nodes (random weight)
- Press S then click to set Start; press E then click to set End
- Random maze generator (DFS-based)
- Dark mode, animation speed, and grid size controls

How to run

Open `index.html` in a browser (double-click or serve with a simple static server).

Windows PowerShell quick serve (optional):

```powershell
# from repository root
python -m http.server 8000; Start-Process "http://localhost:8000/index.html"
```

Notes

- This is a compact single-file demo. The algorithms are implemented in `script.js`.
- Dijkstra and A* support weighted nodes when "Enable Weights" is checked. Right-click a cell to add/remove weight.
- The visualizer emphasizes responsiveness and simple animations. For larger grids, performance may vary.
