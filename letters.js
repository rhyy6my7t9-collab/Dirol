(function(){
var U='https://tkvyeujxwsnavdpaemqh.supabase.co/rest/v1/',K='sb_publishable_UcaXddeeqcHbJpiDrgtXnA_7gW_wART';
function api(p,body){var o={headers:{apikey:K,'Content-Type':'application/json'}};if(body){o.method='POST';o.body=JSON.stringify(body)}
return fetch(U+p,o).then(function(r){return r.text().then(function(t){if(!r.ok)throw new Error(t);return t?JSON.parse(t):null})})}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var css=el('style');css.textContent=
'.tb{flex-wrap:wrap;column-gap:18px}#letters{scroll-margin-top:110px}'+
'.lt{max-width:560px;margin:0 auto;padding:22px 16px;border-radius:24px;background:radial-gradient(circle at 50% 0,#16330a,#050805 70%);color:#fff;box-shadow:0 0 34px -6px #d8ff7a}'+
'.lt-h{font-weight:800;font-size:22px;text-align:center;margin:0 0 14px}'+
'.lt textarea{display:block;width:100%;min-height:130px;padding:14px;border-radius:16px;border:1px solid #8ace00;background:rgba(255,255,255,.08);color:#fff;font:16px/1.5 system-ui,sans-serif}'+
'.lt-n{font-size:12px;opacity:.7;text-align:right;margin:4px 0 10px}'+
'.lt-go{width:100%;padding:14px;border:0;border-radius:14px;background:#8ace00;color:#050805;font:800 15px Unbounded,sans-serif;cursor:pointer}.lt-go:disabled{opacity:.5}'+
'.lt-m{min-height:22px;text-align:center;font-size:13px;margin:10px 0 0}'+
'.lt-c{margin-top:12px;padding:16px;border-radius:18px;border:1px solid rgba(138,206,0,.5);background:rgba(255,255,255,.07);white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}'+
'.lt-a{margin:10px 0;padding-left:12px;border-left:3px solid #8ace00;color:#d8ff7a}'+
'.lt-c button{margin-right:8px;padding:6px 12px;border-radius:99px;border:1px solid #8ace00;background:none;color:#fff;cursor:pointer}'+
'.lt-ov{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:rgba(3,10,0,.88);overflow:hidden}'+
'.lt-env{position:relative;width:240px;height:160px;border-radius:14px;background:linear-gradient(160deg,#fff,#d9f5a0);box-shadow:0 20px 50px -10px #8ace00;animation:lt-fly 3.2s ease-in forwards}'+
'.lt-flap{position:absolute;left:0;top:0;width:100%;height:58%;background:#b9e65a;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;animation:lt-close .9s .4s both}'+
'.lt-logo{position:absolute;left:50%;top:38%;height:86px;aspect-ratio:.415;margin-left:-18px;background:#050805;z-index:2;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}'+
'.lt-s{position:absolute;z-index:3;color:#fff;text-shadow:0 0 10px #8ace00;animation:lt-tw .8s infinite alternate}'+
'@keyframes lt-close{from{transform:rotateX(180deg)}to{transform:none}}'+
'@keyframes lt-tw{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1.3)}}'+
'@keyframes lt-fly{0%{transform:scale(.3);opacity:0}15%,65%{transform:none;opacity:1}100%{transform:translate(60vw,-90vh) rotate(25deg) scale(.5)}}';
document.head.appendChild(css);

var tab=el('a',null,'Анонимные письма');tab.href='#letters';document.querySelector('.tb').appendChild(tab);
var sec=el('section');sec.id='letters';var w=el('div','wrap'),f=el('div','lt'),ta=el('textarea'),n=el('div','lt-n','0 / 1000'),go=el('button','lt-go','Отправить'),m=el('div','lt-m'),list=el('div','lt');
ta.maxLength=1000;ta.placeholder='Напиши своё сообщение. Имя не нужно.';go.type='button';
f.append(el('div','lt-h','Анонимные письма'),ta,n,go,m);
list.style.marginTop='18px';list.style.display='none';
w.append(f,list);sec.appendChild(w);var about=document.getElementById('about');about.parentNode.insertBefore(sec,about);
new IntersectionObserver(function(es){if(es[0].isIntersecting)document.querySelectorAll('.tb a').forEach(function(a){a.classList.toggle('on',a===tab)})},{rootMargin:'-35% 0px -55% 0px'}).observe(sec);
ta.oninput=function(){n.textContent=ta.value.length+' / 1000'};

function fly(){
 var done=function(){m.textContent='Твоё письмо отправлено анонимно!'};
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return done();
 var ov=el('div','lt-ov'),env=el('div','lt-env'),logo=el('i','lt-logo'),src=document.querySelector('.markbtn .mark');
 var cs=getComputedStyle(src),img=cs.maskImage&&cs.maskImage!=='none'?cs.maskImage:cs.webkitMaskImage;
 logo.style.webkitMaskImage=logo.style.maskImage=img;
 env.append(el('i','lt-flap'),logo);
 [[18,20],[75,15],[30,70],[68,68],[50,8]].forEach(function(p,i){var s=el('span','lt-s','✦');s.style.cssText='left:'+p[0]+'%;top:'+p[1]+'%;animation-delay:'+i*.17+'s';env.appendChild(s)});
 ov.appendChild(env);document.body.appendChild(ov);
 setTimeout(function(){ov.remove();done()},3200);
}
go.onclick=function(){
 var t=ta.value.trim();if(!t){m.textContent='Сначала напиши письмо.';return}
 go.disabled=true;m.textContent='Отправляем…';
 api('rpc/send_letter',{p_body:t}).then(function(){ta.value='';ta.oninput();m.textContent='';fly()})
 .catch(function(e){m.textContent=/limit/.test(e.message)?'Слишком много писем. Попробуй позже.':'Не отправилось. Текст сохранён, попробуй ещё раз.'})
 .then(function(){go.disabled=false});
};
api('letters?select=id,body,answer,r_heart,r_laugh,r_like&published=eq.true&order=created_at.desc&limit=30').then(function(rows){
 if(!rows.length)return;list.style.display='';list.appendChild(el('div','lt-h','Письма и ответы DIROL'));
 rows.forEach(function(r){var c=el('div','lt-c');c.append(el('div',null,r.body),el('div','lt-a',r.answer));
  [['heart','❤️'],['laugh','😂'],['like','👍']].forEach(function(k){var key='lt_'+r.id+k[0],num=r['r_'+k[0]],b=el('button',null,k[1]+' '+num),used;
   b.type='button';try{used=localStorage.getItem(key)}catch(e){}b.disabled=!!used;
   b.onclick=function(){b.disabled=true;api('rpc/react_letter',{p_id:r.id,p_kind:k[0]}).then(function(){b.textContent=k[1]+' '+(num+1);try{localStorage.setItem(key,'1')}catch(e){}}).catch(function(){b.disabled=false})};
   c.appendChild(b)});
  list.appendChild(c)});
}).catch(function(){});
})();