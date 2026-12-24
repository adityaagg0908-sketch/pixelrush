// Keep the site's public files at the repository root. Only package game assets.
export const assets = [
  'index.html','icon.svg','robots.txt','sitemap.xml',
  'glow.css','plus.css','arena.css',
  'effects.js','controls.js','app.js','plus.js','arena.js','race.js','duels.js','match.js','boot.js',
  ...Array.from({length:29},(_,i)=>i+'.webp'),
  ...['scene0','scene1','scene2','scene3','sprite0','sprite1','sprite2','sprite3','sprite4','sprite5',
    'rear0','rear1','top0','top1','coast','duel'].map(name=>name+'.webp')
].sort()
