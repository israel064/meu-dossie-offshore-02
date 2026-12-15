let data=JSON.parse(localStorage.getItem('dossie:'+location.pathname.replace(/index[.]html$/,''))||'null')||seed,tab=0,timer
const icon=n=>'<i data-lucide="'+n+'"></i>',paint=()=>lucide.createIcons(),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function toast(s){msg.textContent=s;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',2200)}
function save(){try{localStorage.setItem('dossie:'+location.pathname.replace(/index[.]html$/,''),JSON.stringify(data));toast('Salvo neste dispositivo')}catch{alert('Não foi possível salvar neste navegador.')}render()}
function go(i){tab=i;q.value='';render();scrollTo(0,0)}
function render(){
if(!data){importScreen();return}
nameplate.textContent=data[1][1][0][1].split(' ').slice(0,2).join(' ')
locationText.textContent=data[2][1][2][1]+' • '+data[2][1][3][1]+'   |   CNH '+data[1][1][4][1]
tabs.innerHTML=data.map(([n],i)=>'<button class="'+(i===tab?'on':'')+'" onclick="go('+i+')">'+esc(n)+'</button>').join('')
if(tabs.children[tab])tabs.scrollLeft=tabs.children[tab].offsetLeft-tabs.firstChild.offsetLeft
bar.innerHTML=['Dossiê','Favoritos','Adicionar','Seções'].map((n,i)=>'<button class="'+(i===2?'primary':(i===1?tab===-1:i===0&&tab>=0)?'active':'')+'" onclick="'+['go(0)','go(-1)','edit()','menu()'][i]+'">'+icon(['book-open','star','plus','layers'][i])+n+'</button>').join('')
let search=norm(q.value.trim()),cards=[]
data.forEach(([n,items],i)=>items.forEach(([title,v,f],j)=>{
if(search?!norm([n,title,v].join(' ')).includes(search):tab===-1?!f:i!==tab)return
let k=i+','+j,more=v.length>240||v.split('\n').length>4
cards.push(`<article>${search||tab<0?'<small>'+esc(n)+'</small>':''}<div class=row><h3>${esc(title)}</h3><button aria-label="Favoritar" class="${f?'fav':'muted'}" onclick="star(${k})">${icon(f?'star-off':'star')}</button></div><p class="${more?'cut':''}">${esc(v)}</p>${more?'<button onclick="expand(this)">Ver mais</button>':''}<div class="row actions"><small>${v.length} caracteres</small><button aria-label="Editar" class=muted onclick="edit(${k})">${icon('pencil')}</button><button class=copy onclick="copyText(${k})">${icon('copy')}Copiar</button></div></article>`)
}))
list.innerHTML='<div class=row><h2>'+esc(search?'Resultados':tab<0?'Favoritos':data[tab][0])+'</h2><small>'+cards.length+(cards.length===1?' item':' itens')+'</small></div>'+(cards.join('')||'<p>'+(search?'Tente outra busca.':'Toque na estrela para guardar um texto aqui.')+'</p>')
paint()}
function expand(b){b.textContent=b.previousElementSibling.classList.toggle('cut')?'Ver mais':'Ver menos'}
function star(i,j){let x=data[i][1][j];x[2]=!x[2];save()}
async function copyText(i,j){let v=data[i][1][j][1];try{await navigator.clipboard.writeText(v);toast('Copiado!')}catch{show('Copiar manualmente','<textarea id=manual readonly>'+esc(v)+'</textarea>');manual.select()}}
function show(title,html){modal.innerHTML='<div class=row><h2>'+title+'</h2><button aria-label="Fechar" onclick="modal.close()">'+icon('x')+'</button></div>'+html;modal.showModal();modal.scrollTop=0;paint()}
function menu(){show('Seções',data.map(([n,a],i)=>'<button style="width:100%;justify-content:space-between" onclick="modal.close();go('+i+')">'+esc(n)+' '+icon('chevron-right')+'</button>').join('')+'<button class=primary onclick="edit(-1)">Nova seção</button>')}
function edit(i=Math.max(tab,0),j=-1){
let [t,v,f]=data[i]?.[1][j]||['','',false]
show(j<0?'Adicionar conteúdo':'Editar conteúdo',`<form id=editor>${j<0?'<select id=group aria-label="Seção">'+data.map(([n],a)=>'<option value="'+a+'">'+esc(n)+'</option>').join('')+'<option value="-1">+ Nova seção</option></select><input id=newGroup placeholder="Nome da nova seção">':''}Título<input id=titleField required value="${esc(t)}">Conteúdo<textarea required id=bodyField>${esc(v)}</textarea><button class=primary>Salvar</button></form>`)
if(j<0){group.value=i;group.onchange=()=>{newGroup.hidden=group.value!='-1';newGroup.required=!newGroup.hidden};group.onchange()}
editor.onsubmit=e=>{e.preventDefault();let a=j<0?+group.value:i,x=[titleField.value.trim(),bodyField.value.trim(),f];if(!x[0]||!x[1]||a<0&&!newGroup.value.trim())return alert('Preencha os campos.');if(a<0)a=data.push([newGroup.value.trim(),[]])-1
let arr=data[a][1];arr[j<0?arr.length:j]=x;modal.close();if(j<0)go(a);save();if(j<0)list.lastElementChild.scrollIntoView({block:'center'})}}
function pdfMenu(){show('Gerar PDF','<p>Marque as seções inteiras ou abra cada uma para escolher itens.</p>'+data.map(([n,a],i)=>`<div class=row><input type=checkbox aria-label="${esc(n)}" id=g${i} onchange="this.nextElementSibling.querySelectorAll('input').forEach(x=>x.checked=this.checked)"><details style="flex:1"><summary>${esc(n)} ${i>=1&&i<=3?' · pessoal':''}</summary>${a.map(([t],j)=>`<label><input type=checkbox data-item="${i}-${j}" onchange="sync(this.closest('details'))">${esc(t)}</label>`).join('')}</details></div>`).join('')+'<button class=primary onclick="generate()">Criar PDF</button>')}
function sync(d){let c=d.previousElementSibling,n=d.querySelectorAll(':checked').length;c.checked=n===d.querySelectorAll('input').length;c.indeterminate=n>0&&!c.checked}
function buildPDF(selected){
let doc=new jspdf.jsPDF({unit:'pt'}),y=50
function line(s,size,bold=false){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...(bold?[9,87,94]:[26,47,66]));for(let v of doc.splitTextToSize(s,495)){if(y>788){doc.addPage();y=50}doc.text(v,50,y);y+=size*1.42}}
line('Dossiê profissional',22,true)
data.forEach(([n,a],i)=>{let first=true;a.forEach(([t,v],j)=>{if(!selected.has(i+'-'+j))return;if(y>(first?688:735)){doc.addPage();y=50}if(first){y+=12;line(n,16,true);first=false}y+=8;line(t,12,true);line(v,11);y+=6})})
return doc}
function generate(){let s=new Set([...modal.querySelectorAll('[data-item]:checked')].map(x=>x.dataset.item));if(!s.size)return alert('Selecione pelo menos um item.')
let doc=buildPDF(s),file=new File([doc.output('blob')],'Dossie.pdf',{type:'application/pdf'}),url=URL.createObjectURL(file)
show('PDF pronto','<p>'+s.size+' item(ns) • '+doc.getNumberOfPages()+' pág.</p><a href="'+url+'" download="Dossie.pdf">Baixar PDF</a><a href="'+url+'" target="_blank">Visualizar PDF</a><button class=primary id=send>Compartilhar ou salvar</button>')
if(navigator.canShare?.({files:[file]}))send.onclick=()=>navigator.share({files:[file]}).catch(()=>{});else send.hidden=true,send.style.display='none'
modal.onclose=()=>{setTimeout(()=>URL.revokeObjectURL(url),60000);modal.onclose=null}}
render()

function backup(){
 let a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.download='Meu-dossie-privado.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function importScreen(){
 document.body.innerHTML='<header>Meu Dossiê Offshore</header><article><h2>Importar meu dossiê</h2><p>Se você vai instalar o app no iPhone, adicione esta página à Tela de Início e abra pelo ícone antes de importar.</p><p>Selecione o arquivo JSON privado. Os dados ficam neste navegador.</p><label>Escolher arquivo<input type=file accept=".json,application/json" id=picker></label></article>'
 document.querySelector('#picker').onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 try{
 let d=JSON.parse(await file.text())
 if(!Array.isArray(d)||d.length<12||!d.every(g=>Array.isArray(g)&&typeof g[0]==='string'&&Array.isArray(g[1])&&g[1].every(a=>Array.isArray(a)&&typeof a[0]==='string'&&typeof a[1]==='string'))||d[1][1].length<5||d[2][1].length<4)throw Error()
 localStorage.setItem('dossie:'+location.pathname.replace(/index[.]html$/,''),JSON.stringify(d));location.reload()
 }catch{alert('Confira o arquivo JSON e o espaço disponível no navegador.')}
 }
}

if(data){let b=document.createElement('button');b.textContent='Salvar backup privado';b.onclick=backup;document.body.append(b)}
