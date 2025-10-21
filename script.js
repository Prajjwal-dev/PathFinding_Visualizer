// Pathfinding Visualizer - single-file implementation
(function(){
  const gridEl = document.getElementById('grid');
  const startBtn = document.getElementById('startBtn');
  const resetBtn = document.getElementById('resetBtn');
  const clearWallsBtn = document.getElementById('clearWallsBtn');
  const mazeBtn = document.getElementById('mazeBtn');
  const algorithmSelect = document.getElementById('algorithm');
  const gridSizeRange = document.getElementById('gridSize');
  const speedRange = document.getElementById('speed');
  const toggleWeights = document.getElementById('toggleWeights');
  const weightValueInput = document.getElementById('weightValue');
  const guideBtn = document.getElementById('guideBtn');
  const guideModal = document.getElementById('guideModal');
  const closeGuideBtn = document.getElementById('closeGuideBtn');
  const darkMode = document.getElementById('darkMode');

  const statVisited = document.getElementById('statVisited');
  const statPath = document.getElementById('statPath');
  // Pathfinding Visualizer - single-file implementation
  (function(){
    const gridEl = document.getElementById('grid');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const clearWallsBtn = document.getElementById('clearWallsBtn');
    const mazeBtn = document.getElementById('mazeBtn');
    const algorithmSelect = document.getElementById('algorithm');
    const gridSizeRange = document.getElementById('gridSize');
    const speedRange = document.getElementById('speed');
    const toggleWeights = document.getElementById('toggleWeights');
    const weightValueInput = document.getElementById('weightValue');
    const guideBtn = document.getElementById('guideBtn');
    const guideModal = document.getElementById('guideModal');
    const closeGuideBtn = document.getElementById('closeGuideBtn');
    const darkMode = document.getElementById('darkMode');

    const statVisited = document.getElementById('statVisited');
    const statPath = document.getElementById('statPath');
    const statTime = document.getElementById('statTime');
    const fastForwardBtn = document.getElementById('fastForwardBtn');

    // result elements
    const resultCard = document.getElementById('resultCard');
    const closeResultBtn = document.getElementById('closeResultBtn');
    const closeResultAction = document.getElementById('closeResultAction');
    const resAlg = document.getElementById('resAlg');
    const resVisited = document.getElementById('resVisited');
    const resPathLen = document.getElementById('resPathLen');
    const resPathCost = document.getElementById('resPathCost');
    const resAlgTime = document.getElementById('resAlgTime');
    const resVisTime = document.getElementById('resVisTime');
    const resPathNodes = document.getElementById('resPathNodes');

    let ROWS = parseInt(gridSizeRange.value,10);
    let COLS = Math.floor(ROWS * (window.innerWidth>900? ( (window.innerWidth-360)/ (window.innerHeight-120) ) : 1));
    if (COLS < ROWS) COLS = ROWS;

    let grid = [];
    let isMouseDown = false;
    let placing = 'wall'; // 'wall' | 'start' | 'end' | 'weight'
    let startNode = {row: Math.floor(ROWS/2), col: Math.floor(COLS/4)};
    let endNode = {row: Math.floor(ROWS/2), col: Math.floor(3*COLS/4)};

    let isRunning = false;
    let fastForward = false;
    let lastAlgTime = 0;

    function createGrid(rows, cols){
      grid = [];
      gridEl.innerHTML = '';
      gridEl.style.gridTemplateColumns = `repeat(${cols}, min(22px, calc((100vh - 200px) / ${rows})))`;
      gridEl.style.gridTemplateRows = `repeat(${rows}, min(22px, calc((100vh - 200px) / ${rows})))`;

      for(let r=0;r<rows;r++){
        const row = [];
        for(let c=0;c<cols;c++){
          const node = {row:r,col:c,wall:false,visited:false,dist:Infinity,prev:null,weight:1};
          const div = document.createElement('div');
          div.className = 'node';
          div.dataset.row = r; div.dataset.col = c;
          div.addEventListener('mousedown', onNodeDown);
          div.addEventListener('mouseenter', onNodeEnter);
          div.addEventListener('mouseup', onNodeUp);
          div.addEventListener('contextmenu', (e)=>{ e.preventDefault(); toggleWeight(r,c);});
          row.push({node,el:div});
          gridEl.appendChild(div);
        }
        grid.push(row);
      }
      placeSpecials();
    }

    function placeSpecials(){
      for(let r=0;r<grid.length;r++){
        for(let c=0;c<grid[0].length;c++){
          updateNodeClass(grid[r][c]);
        }
      }
      updateNodeClass(getCell(startNode.row,startNode.col), 'start');
      updateNodeClass(getCell(endNode.row,endNode.col), 'end');
    }

    function getCell(r,c){ if (!grid[r] || !grid[r][c]) return null; return grid[r][c]; }

    function updateNodeClass(cell, force){
      if(!cell) return;
      const el = cell.el;
      el.className = 'node';
      if (cell.node.wall) el.classList.add('wall');
      if (cell.node.visited) el.classList.add('visited');
      if (cell.node.weight && cell.node.weight>1) el.classList.add('weight');
      if (force === 'start' || (cell.node.row===startNode.row && cell.node.col===startNode.col && !force)) el.classList.add('start');
      if (force === 'end' || (cell.node.row===endNode.row && cell.node.col===endNode.col && !force)) el.classList.add('end');
      // label handling
      if (cell.node.weight && cell.node.weight>1){
        if (!cell.el.querySelector('.label')){
          const lbl=document.createElement('div'); lbl.className='label'; lbl.textContent=cell.node.weight; cell.el.appendChild(lbl);
        }
      } else { const lbl = cell.el.querySelector('.label'); if (lbl) lbl.remove(); }
    }

    // Interaction handlers
    function onNodeDown(e){
      if (isRunning) return;
      isMouseDown = true;
      const r = +this.dataset.row, c = +this.dataset.col;
      if (e.shiftKey || e.button===2) { toggleWeight(r,c); return; }
      if (placing === 'start'){ setStart(r,c); }
      else if (placing === 'end'){ setEnd(r,c); }
      else{ toggleWall(r,c); }
    }
    function onNodeEnter(){ if (!isMouseDown || isRunning) return; const r = +this.dataset.row, c = +this.dataset.col; if (placing === 'start') setStart(r,c); else if (placing === 'end') setEnd(r,c); else toggleWall(r,c); }
    function onNodeUp(){ isMouseDown=false; }

    function toggleWall(r,c){ if ((r===startNode.row && c===startNode.col) || (r===endNode.row && c===endNode.col)) return; const cell = getCell(r,c); cell.node.wall = !cell.node.wall; updateNodeClass(cell); }

    function toggleWeight(r,c){
      if (!toggleWeights.checked) return;
      const cell = getCell(r,c);
      if ((r===startNode.row && c===startNode.col) || (r===endNode.row && c===endNode.col)) return;
      const configured = Math.max(2, Math.min(200, parseInt(weightValueInput?.value || '5', 10) || 5));
      cell.node.weight = cell.node.weight>1 ? 1 : configured;
      updateNodeClass(cell);
    }

    function setStart(r,c){ startNode = {row:r,col:c}; placeSpecials(); }
    function setEnd(r,c){ endNode = {row:r,col:c}; placeSpecials(); }

    // Reset / clear
    function resetGrid(clearWalls=false){
      isRunning=false;
      for(const row of grid){
        for(const cell of row){
          cell.node.visited=false; cell.node.dist=Infinity; cell.node.prev=null;
          if (clearWalls) cell.node.wall=false;
          const lbl = cell.el.querySelector('.label'); if (lbl) lbl.remove();
          cell.el.classList.remove('visited','path');
        }
      }
      placeSpecials();
      statVisited.textContent='0'; statPath.textContent='0'; statTime.textContent='0 ms';
    }

    // Algorithms
    function neighbors(r,c){ const del = [[-1,0],[1,0],[0,-1],[0,1]]; const res=[]; for(const d of del){ const nr=r+d[0], nc=c+d[1]; const cell=getCell(nr,nc); if (cell && !cell.node.wall) res.push(cell); } return res; }

    function bfs(){
      const q=[getCell(startNode.row,startNode.col)]; const visitedOrder=[]; const seen=new Set(); seen.add(`${startNode.row}-${startNode.col}`);
      while(q.length){ const cur=q.shift(); visitedOrder.push(cur); if (cur.node.row===endNode.row && cur.node.col===endNode.col) break; for(const nb of neighbors(cur.node.row,cur.node.col)){ const key=`${nb.node.row}-${nb.node.col}`; if(!seen.has(key)){ seen.add(key); nb.node.prev=cur; q.push(nb);} } }
      return visitedOrder;
    }

    function dfs(){ const stack=[getCell(startNode.row,startNode.col)]; const visitedOrder=[]; const seen=new Set(); seen.add(`${startNode.row}-${startNode.col}`);
      while(stack.length){ const cur=stack.pop(); visitedOrder.push(cur); if (cur.node.row===endNode.row && cur.node.col===endNode.col) break; for(const nb of neighbors(cur.node.row,cur.node.col)){ const key=`${nb.node.row}-${nb.node.col}`; if(!seen.has(key)){ seen.add(key); nb.node.prev=cur; stack.push(nb); } } }
      return visitedOrder; }

    function dijkstra(){
      const start = getCell(startNode.row,startNode.col);
      const pq = new TinyPQ();
      for(const r of grid) for(const c of r){ c.node.dist=Infinity; c.node.prev=null; }
      start.node.dist=0; pq.push(start,0);
      const visitedOrder=[]; const seen=new Set();
      while(!pq.empty()){ const cur=pq.pop(); const key=`${cur.node.row}-${cur.node.col}`; if(seen.has(key)) continue; seen.add(key); visitedOrder.push(cur); if (cur.node.row===endNode.row && cur.node.col===endNode.col) break; for(const nb of neighbors(cur.node.row,cur.node.col)){ const alt = cur.node.dist + (nb.node.weight||1); if (alt < nb.node.dist){ nb.node.dist = alt; nb.node.prev = cur; pq.push(nb, alt); } } }
      return visitedOrder;
    }

    function astar(){
      const start = getCell(startNode.row,startNode.col); const goal=getCell(endNode.row,endNode.col);
      const open = new TinyPQ(); const gScore=new Map(); const fScore=new Map();
      function h(a,b){ return Math.abs(a.row-b.row)+Math.abs(a.col-b.col); }
      for(const r of grid) for(const c of r){ const key=`${c.node.row}-${c.node.col}`; gScore.set(key,Infinity); fScore.set(key,Infinity); c.node.prev=null; }
      const startKey=`${start.node.row}-${start.node.col}`; gScore.set(startKey,0); fScore.set(startKey,h(start.node,goal.node)); open.push(start,fScore.get(startKey));
      const visitedOrder=[]; const closed=new Set();
      while(!open.empty()){ const cur=open.pop(); const key=`${cur.node.row}-${cur.node.col}`; if(closed.has(key)) continue; closed.add(key); visitedOrder.push(cur); if (cur.node.row===goal.node.row && cur.node.col===goal.node.col) break; for(const nb of neighbors(cur.node.row,cur.node.col)){ const tentative = gScore.get(key) + (nb.node.weight||1); const nbKey = `${nb.node.row}-${nb.node.col}`; if (tentative < gScore.get(nbKey)){ gScore.set(nbKey, tentative); fScore.set(nbKey, tentative + h(nb.node, goal.node)); nb.node.prev = cur; open.push(nb, fScore.get(nbKey)); } } }
      return visitedOrder;
    }

    // Tiny priority queue
    function TinyPQ(){ this._arr=[]; }
    TinyPQ.prototype.push = function(item,priority){ this._arr.push({item,priority}); this._arr.sort((a,b)=>a.priority-b.priority); }
    TinyPQ.prototype.pop = function(){ return this._arr.shift().item; }
    TinyPQ.prototype.empty = function(){ return this._arr.length===0; }

    // Visualization
    async function visualize(visitedOrder, algTime){
      isRunning = true;
      const speed = +speedRange.value;
      const startTime = performance.now();
      let visitedCount = 0;

      for (const cell of visitedOrder){
        if (!isRunning) break;
        const delay = fastForward ? 6 : Math.max(4, 200 - speed);
        await sleep(delay);
        cell.node.visited = true;
        updateNodeClass(cell);
        visitedCount++;
        statVisited.textContent = visitedCount;
      }

      // build shortest path
      const path = [];
      const endCell = getCell(endNode.row, endNode.col);
      let cur = endCell && endCell.node.prev ? endCell : null;
      while (cur){ path.push(cur); cur = cur.node.prev; }
      path.reverse();

      for (const p of path){ if (!isRunning) break; p.el.classList.add('path'); await sleep(fastForward ? 6 : 24); }

      const elapsed = Math.round(performance.now() - startTime);
      const visElapsed = elapsed;
      statPath.textContent = path.length;
      statTime.textContent = `${elapsed} ms`;
      isRunning = false;

      // show result card with details
      setTimeout(() => {
        try {
          let cost = 0;
          const pathNodeList = [];
          for (const p of path){ const w = p.node.weight || 1; cost += w; pathNodeList.push({ r: p.node.row, c: p.node.col, w }); }

          if (resAlg) resAlg.textContent = algorithmSelect.value.toUpperCase();
          if (resVisited) resVisited.textContent = visitedCount;
          if (resPathLen) resPathLen.textContent = path.length;
          if (resPathCost) resPathCost.textContent = cost;
          if (resAlgTime) resAlgTime.textContent = `${algTime} ms`;
          if (resVisTime) resVisTime.textContent = `${visElapsed} ms`;

          if (resPathNodes){
            resPathNodes.innerHTML = '';
            const max = Math.min(pathNodeList.length, 40);
            for (let i=0;i<max;i++){ const li = document.createElement('li'); li.textContent = `(${pathNodeList[i].r},${pathNodeList[i].c}) weight=${pathNodeList[i].w}`; resPathNodes.appendChild(li); }
            if (pathNodeList.length>40){ const li = document.createElement('li'); li.textContent = `... and ${pathNodeList.length-40} more nodes`; resPathNodes.appendChild(li); }
          }

          if (resultCard){ resultCard.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
        } catch (err){ console.error('Error showing results', err); }
      }, 80);
    }

    function sleep(ms){ return new Promise(res=>setTimeout(res,ms)); }

    // Maze generator
    function generateMaze(){
      resetGrid(true);
      const rows = grid.length, cols = grid[0].length;
      for(const r of grid) for(const c of r){ c.node.wall = true; updateNodeClass(c); }
      const stack = [];
      const sr = Math.floor(Math.random()*rows); const sc = Math.floor(Math.random()*cols);
      const start = getCell(sr,sc); start.node.wall=false; updateNodeClass(start); stack.push(start);
      while(stack.length){ const cur = stack.pop(); const dirs = [[-2,0],[2,0],[0,-2],[0,2]]; shuffle(dirs); for(const d of dirs){ const nr = cur.node.row + d[0], nc = cur.node.col + d[1]; const betweenR = cur.node.row + d[0]/2, betweenC = cur.node.col + d[1]/2; if (nr>=0 && nr<rows && nc>=0 && nc<cols){ const nbr = getCell(nr,nc); if (nbr.node.wall){ nbr.node.wall=false; getCell(betweenR,betweenC).node.wall=false; updateNodeClass(nbr); updateNodeClass(getCell(betweenR,betweenC)); stack.push(nbr); } } }
      }
      placeSpecials();
    }

    function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } }

    // Wiring UI
    startBtn.addEventListener('click', async ()=>{
      if (isRunning) return; resetVisited(); const alg = algorithmSelect.value; let visitedOrder=[]; const t0=performance.now();
      if (alg==='bfs') visitedOrder = bfs();
      else if (alg==='dfs') visitedOrder = dfs();
      else if (alg==='dijkstra') visitedOrder = dijkstra();
      else if (alg==='astar') visitedOrder = astar();
      const t1 = performance.now(); // algorithm time
      lastAlgTime = Math.round(t1 - t0);
      await visualize(visitedOrder, lastAlgTime);
      statTime.textContent = `${Math.round(t1-t0)} ms (alg) + ${statTime.textContent}`;
    });

    resetBtn.addEventListener('click', ()=>{ resetGrid(true); });
    clearWallsBtn.addEventListener('click', ()=>{ resetGrid(true); });
    mazeBtn.addEventListener('click', ()=>{ generateMaze(); });

    // fast-forward toggle
    if (fastForwardBtn){
      fastForwardBtn.addEventListener('click', ()=>{
        fastForward = !fastForward;
        fastForwardBtn.setAttribute('aria-pressed', String(!!fastForward));
      });
    }

    // result card close handlers
    if (closeResultBtn) closeResultBtn.addEventListener('click', ()=>{ if (resultCard) resultCard.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
    if (closeResultAction) closeResultAction.addEventListener('click', ()=>{ if (resultCard) resultCard.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
    if (resultCard) resultCard.querySelector('[data-close]')?.addEventListener('click', ()=>{ resultCard.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });

    gridSizeRange.addEventListener('input', ()=>{ ROWS = parseInt(gridSizeRange.value,10); COLS = ROWS; createGrid(ROWS,COLS); });
    darkMode.addEventListener('change', ()=>{ document.body.classList.toggle('dark', darkMode.checked); });

    function resetVisited(){ for(const r of grid) for(const c of r){ c.node.visited=false; c.node.prev=null; c.el.classList.remove('visited','path'); } statVisited.textContent='0'; statPath.textContent='0'; }

    // initial
    createGrid(ROWS,COLS);

    // Guide modal behavior
    if (guideBtn && guideModal){
      guideBtn.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; });
      closeGuideBtn.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
      guideModal.querySelector('[data-close]')?.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
      // close on Esc
      window.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') { guideModal.setAttribute('aria-hidden','true'); resultCard?.setAttribute('aria-hidden','true'); document.body.style.overflow=''; } });
    }

    // global key handlers to set placing mode
    window.addEventListener('keydown', (e)=>{ if (e.key.toLowerCase()==='s') placing='start'; if (e.key.toLowerCase()==='e') placing='end'; });
    window.addEventListener('keyup', (e)=>{ placing='wall'; });

    // helpers
    window.addEventListener('mouseup', ()=>{ isMouseDown=false; });

  })();
  // fast-forward toggle
  if (fastForwardBtn){
    fastForwardBtn.addEventListener('click', ()=>{
      fastForward = !fastForward;
      fastForwardBtn.setAttribute('aria-pressed', String(!!fastForward));
    });
  }

  gridSizeRange.addEventListener('input', ()=>{ ROWS = parseInt(gridSizeRange.value,10); COLS = ROWS; createGrid(ROWS,COLS); });
  darkMode.addEventListener('change', ()=>{ document.body.classList.toggle('dark', darkMode.checked); });

  function resetVisited(){ for(const r of grid) for(const c of r){ c.node.visited=false; c.node.prev=null; c.el.classList.remove('visited','path'); } statVisited.textContent='0'; statPath.textContent='0'; }

  // initial
  createGrid(ROWS,COLS);

  // set dynamic year in footer
  try{ const yearEl = document.getElementById('currentYear'); if (yearEl) yearEl.textContent = new Date().getFullYear(); }catch(e){}

  // Guide modal behavior
  if (guideBtn && guideModal){
    guideBtn.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; });
    closeGuideBtn.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
    guideModal.querySelector('[data-close]')?.addEventListener('click', ()=>{ guideModal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; });
    // close on Esc
    window.addEventListener('keydown', (e)=>{ if (e.key === 'Escape') { guideModal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; } });
  }

  // global key handlers to set placing mode
  window.addEventListener('keydown', (e)=>{ if (e.key.toLowerCase()==='s') placing='start'; if (e.key.toLowerCase()==='e') placing='end'; });
  window.addEventListener('keyup', (e)=>{ placing='wall'; });

  // helpers
  window.addEventListener('mouseup', ()=>{ isMouseDown=false; });

})();
