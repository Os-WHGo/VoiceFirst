"""Post-build patch: on a phone the season card folds away so the map can be seen.
A button in the card shows the current season; tap it to open the list, and the card folds again after a choice."""
import sys

CSS = """<style id="fold-css">
.fold-btn{display:none}
@media(max-width:760px){
 .fold-btn{display:flex;align-items:center;gap:8px;width:100%;margin-top:8px;padding:9px 12px;border:1px solid #c8cbba;border-radius:8px;
   background:#eef1e6;font:600 15px system-ui,sans-serif;color:#2c4b42;justify-content:space-between}
 .fold-btn b{font-weight:600}
 .fold-btn i{font-style:normal;transition:transform .2s}
 .info.folded .location,.info.folded .coords,.info.folded .season-box{display:none}
 .info.folded h1{font-size:30px;margin:2px 0 0}
 .info.folded{padding:10px 14px}
 .info:not(.folded) .fold-btn i{transform:rotate(180deg)}
}
</style>"""

JS = """<script id="fold-js">
(function(){
  var info=document.querySelector('.info'); if(!info) return;
  var mq=window.matchMedia('(max-width:760px)');
  var b=document.createElement('button'); b.type='button'; b.className='fold-btn'; b.setAttribute('aria-expanded','false');
  info.querySelector('h1').insertAdjacentElement('afterend', b);
  function current(){ var a=document.querySelector('#chips .chip[aria-pressed="true"]'); return a?a.textContent.trim():'Season'; }
  function draw(){ var open=!info.classList.contains('folded');
    b.innerHTML='<span>Season: <b>'+current()+'</b></span><i>\\u25BE</i>'; b.setAttribute('aria-expanded',open?'true':'false'); }
  function fold(on){ info.classList.toggle('folded', on); draw(); }
  b.addEventListener('click', function(){ fold(!info.classList.contains('folded')); });
  document.addEventListener('click', function(e){
    if(mq.matches && e.target.closest && e.target.closest('#chips .chip')) setTimeout(function(){ fold(true); }, 250);
  });
  function apply(){ if(mq.matches) fold(true); else { info.classList.remove('folded'); draw(); } }
  if(mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply);
  setTimeout(apply, 0); setTimeout(draw, 1500);
})();
</script>"""

path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'id="fold-css"' not in s:
    s = s.replace('</head>', CSS + '\n</head>', 1)
    i = s.rfind('</body>')
    s = s[:i] + JS + '\n' + s[i:]
    open(path, 'w', encoding='utf-8').write(s)
    print('patched', path)
else:
    print('already patched')
