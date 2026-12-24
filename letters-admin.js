import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const db=createClient('https://tkvyeujxwsnavdpaemqh.supabase.co','sb_publishable_UcaXddeeqcHbJpiDrgtXnA_7gW_wART',{auth:{autoRefreshToken:false,detectSessionInUrl:false}});
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const tabs=document.querySelector('.tabs'),tab=el('button',null,'Письма'),box=el('div','hide');
tabs.style.flexWrap='wrap';tabs.appendChild(tab);
const search=el('input'),bar=el('div','acts'),list=el('div'),note=el('p','hint');
search.placeholder='Поиск по письмам и ответам';
box.append(el('h2',null,'Анонимные письма'),search,bar,note,list);
document.getElementById('acct').before(box);
let rows=[],filter=0;
const names=['Новые','Отвеченные','Опубликованные'];
const kind=r=>r.published?2:r.answer?1:0;
const filters=names.map((name,i)=>{const b=el('button','sec sm',name);b.onclick=()=>{filter=i;draw()};bar.appendChild(b);return b});
search.oninput=()=>draw();
function draw(){
  filters.forEach((b,i)=>{b.textContent=names[i]+' ('+rows.filter(r=>kind(r)===i).length+')';b.style.outline=i===filter?'2px solid #8ace00':''});
  list.textContent='';
  const q=search.value.trim().toLowerCase();
  const shown=rows.filter(r=>kind(r)===filter&&(r.body+' '+(r.answer||'')).toLowerCase().includes(q));
  if(!shown.length)list.textContent='Писем нет.';
  shown.forEach(r=>{
    const card=el('div','item'),t=el('div','t'),text=el('div',null,r.body),a=el('textarea'),acts=el('div','acts');
    text.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
    a.value=r.answer||'';a.placeholder='Твой ответ';a.maxLength=2000;
    const btn=(label,fn)=>{const b=el('button','sec sm',label);b.onclick=fn;acts.appendChild(b)};
    const save=async published=>{
      const answer=a.value.trim()||null;
      if(published&&!answer){note.textContent='Сначала напиши ответ.';return}
      await done(db.from('letters').update({answer,published}).eq('id',r.id).select(),'Сохранено.');
    };
    btn(r.published?'Сохранить изменения':'Сохранить ответ',()=>save(r.published));
    if(r.published)btn('Снять с сайта',()=>save(false));else btn('Опубликовать',()=>save(true));
    btn('Удалить',()=>{if(confirm('Удалить письмо навсегда?'))done(db.from('letters').delete().eq('id',r.id).select(),'Удалено.')});
    t.append(el('small',null,new Date(r.created_at).toLocaleString('ru-RU')),text,a,acts);card.appendChild(t);list.appendChild(card);
  });
}
async function done(query,ok){
  const {data,error}=await query;
  if(error||!data.length){note.textContent='Не получилось: '+(error?error.message:'нет прав, войди заново.');return}
  note.textContent=ok;load();
}
async function load(){
  const {data,error}=await db.from('letters').select('*').order('created_at',{ascending:false}).limit(500);
  if(error){note.textContent='Ошибка: '+error.message;return}
  rows=data;draw();
}
const others=['news','photos','timer','poll'];
tabs.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const mine=b===tab;
  box.classList.toggle('hide',!mine);tab.classList.toggle('on',mine);
  if(mine){others.forEach(n=>{document.getElementById(n+'Box').classList.add('hide')});[...tabs.children].forEach(x=>x.classList.toggle('on',x===tab));note.textContent='';load()}
});