const form=document.querySelector("#search-form");
const queryInput=document.querySelector("#query");
const typeSelect=document.querySelector("#type");
const sourceSelect=document.querySelector("#source");
const statusEl=document.querySelector("#status");
const resultsEl=document.querySelector("#results");

function esc(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function plain(html=""){const d=document.createElement("div");d.innerHTML=html;return (d.textContent||"").trim();}
function card({title,description,thumb,source,sourceUrl,downloadUrl,license,kind,date}) {
 const el=document.createElement("article");el.className="item";
 const visual=thumb?'<img loading="lazy" src="'+esc(thumb)+'" alt="">':'<div class="placeholder"></div>';
 const links='<div class="links"><a href="'+esc(sourceUrl)+'" target="_blank" rel="noopener">Voir la source ↗</a>'+(downloadUrl?'<a href="'+esc(downloadUrl)+'" target="_blank" rel="noopener">Ouvrir le fichier ↗</a>':'')+'</div>';
 el.innerHTML=visual+'<div class="item-body"><h2>'+esc(title)+'</h2><span class="tag">'+esc(kind)+'</span><span class="tag">'+esc(source)+'</span><p class="meta">'+esc(description||"Aucune description fournie par la source.")+'</p><p class="meta">Date : '+esc(date||"Non précisée")+'</p><p class="meta">Droits : '+esc(license||"À vérifier auprès de la source")+'</p>'+links+'</div>';
 return el;
}
async function commonsSearch(q,kind){
 const media=kind==="video"?'video':kind==="image"?'bitmap|drawing|photograph':'bitmap|drawing|photograph|video';
 const params=new URLSearchParams({action:"query",format:"json",origin:"*",generator:"search",gsrsearch:q+" filetype:"+media,gsrnamespace:"6",gsrlimit:"18",prop:"imageinfo",iiprop:"url|extmetadata",iiurlwidth:"520"});
 const res=await fetch("https://commons.wikimedia.org/w/api.php?"+params);
 if(!res.ok)throw new Error("Wikimedia Commons indisponible");
 const data=await res.json();
 return Object.values(data.query?.pages||{}).map(p=>{
  const ii=p.imageinfo?.[0]||{},m=ii.extmetadata||{};
  const license=plain(m.LicenseShortName?.value||m.License?.value||"");
  const description=plain(m.ImageDescription?.value||m.ObjectName?.value||"");
  const isVideo=/.(mp4|webm|ogv|ogg)$/i.test(ii.url||"");
  return {title:p.title.replace(/^File:/,""),description,thumb:ii.thumburl||ii.url,source:"Wikimedia Commons",sourceUrl:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(p.title.replace(/ /g,"_")),downloadUrl:ii.url,license,kind:isVideo?"Vidéo":"Image",date:m.DateTimeOriginal?.value||m.DateTime?.value||""};
 }).filter(x=>kind==="all"||(kind==="video"?x.kind==="Vidéo":x.kind==="Image"));
}
async function archiveSearch(q,kind){
 const media=kind==="video"?' AND mediatype:movies':kind==="image"?' AND mediatype:image':' AND (mediatype:movies OR mediatype:image)';
 const params=new URLSearchParams({q:"("+q+")"+media,"fl[]":"identifier,title,description,date,mediatype",rows:"12",output:"json"});
 const res=await fetch("https://archive.org/advancedsearch.php?"+params);
 if(!res.ok)throw new Error("Internet Archive indisponible");
 const data=await res.json();
 const docs=data.response?.docs||[];
 return Promise.all(docs.map(async d=>{
  let downloadUrl="",license="Droits à vérifier sur la fiche de l'élément",description=plain(Array.isArray(d.description)?d.description[0]:(d.description||""));
  try{
   const mr=await fetch("https://archive.org/metadata/"+encodeURIComponent(d.identifier));
   if(mr.ok){
    const md=await mr.json(),m=md.metadata||{};
    const lic=String(m.licenseurl||m.license||m.rights||"");
    const allowed=/creativecommons\\.org\\/(licenses\\/(by|by-sa)\\/|publicdomain\\/zero\\/)|creativecommons\\.org\\/publicdomain\\/zero|public.?domain/i.test(lic);
    const files=md.files||[];
    const ext=d.mediatype==="movies"?/\\.(mp4|webm|mov|m4v)$/i:/\\.(jpg|jpeg|png|webp)$/i;
    const candidate=files.find(x=>ext.test(x.name||"")&&!x.name.endsWith("_thumb.jpg")&&Number(x.size||0)>0);
    if(candidate&&allowed)downloadUrl="https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+candidate.name.split("/").map(encodeURIComponent).join("/");
    if(lic)license=lic;
    if(!description)description=plain(m.description||"");
   }
  }catch(err){console.warn("Métadonnées Internet Archive indisponibles",d.identifier,err);}
  return {title:d.title||d.identifier,description,thumb:"https://archive.org/services/img/"+encodeURIComponent(d.identifier),source:"Internet Archive",sourceUrl:"https://archive.org/details/"+encodeURIComponent(d.identifier),downloadUrl,license,kind:d.mediatype==="movies"?"Vidéo":"Image",date:d.date||""};
 }));
}
form.addEventListener("submit",async e=>{
 e.preventDefault();const q=queryInput.value.trim();if(!q)return;
 const kind=typeSelect.value,source=sourceSelect.value;resultsEl.replaceChildren();statusEl.textContent="Recherche en cours…";
 const jobs=[];
 if(source!=="archive")jobs.push(commonsSearch(q,kind));
 if(source!=="commons")jobs.push(archiveSearch(q,kind));
 const settled=await Promise.allSettled(jobs);let all=[];
 for(const r of settled){if(r.status==="fulfilled")all=all.concat(r.value);else console.warn(r.reason);}
 const seen=new Set();all=all.filter(x=>{const k=x.sourceUrl;if(seen.has(k))return false;seen.add(k);return true;});
 all.forEach(x=>resultsEl.append(card(x)));
 const errors=settled.filter(x=>x.status==="rejected").length;
 statusEl.textContent=all.length?all.length+" ressource(s) trouvée(s). Vérifiez chaque licence et chaque contexte avant utilisation."+(errors?" Une source n'a pas répondu.":""): "Aucun résultat exploitable. Essayez d'autres mots-clés ou vérifiez la disponibilité des sources.";
});
