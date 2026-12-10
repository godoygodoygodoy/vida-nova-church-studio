import { useEffect, useMemo, useState } from "react";
import { OptionPicker } from "../../components/OptionPicker";
import type { BibleBook, BibleVerse } from "../../shared/ipc/bible";
import { newSlide } from "../presentations/PresentationEditor";
const key=(v:BibleVerse)=>`${v.book} ${v.chapter}:${v.number}`;
const ref=(v:BibleVerse)=>`${v.bookName} ${v.chapter}:${v.number}`;
const groups=[
{label:"Pentateuco",color:"pentateuch",ids:["GEN","EXO","LEV","NUM","DEU"]},
{label:"Históricos",color:"history",ids:["JOS","JDG","RUT","1SA","2SA","1KI","2KI","1CH","2CH","EZR","NEH","EST"]},
{label:"Poéticos",color:"poetry",ids:["JOB","PSA","PRO","ECC","SOL"]},
{label:"Profetas",color:"prophets",ids:["ISA","JER","LAM","EZE","DAN","HOS","JOE","AMO","OBA","JON","MIC","NAH","HAB","ZEP","HAG","ZEC","MAL"]},
{label:"Novo Testamento",color:"new-testament",ids:["MAT","MAR","LUK","JOH","ACT","ROM","1CO","2CO","GAL","EPH","PHI","COL","1TH","2TH","1TI","2TI","TIT","PHM","HEB","JAM","1PE","2PE","1JO","2JO","3JO","JUD","REV"]}];
const short:Record<string,string>={GEN:"Gn",EXO:"Ex",LEV:"Lv",NUM:"Nm",DEU:"Dt",JOS:"Js",JDG:"Jz",RUT:"Rt","1SA":"1Sm","2SA":"2Sm","1KI":"1Rs","2KI":"2Rs","1CH":"1Cr","2CH":"2Cr",EZR:"Ed",NEH:"Ne",EST:"Et",JOB:"Jó",PSA:"Sl",PRO:"Pv",ECC:"Ec",SOL:"Ct",ISA:"Is",JER:"Jr",LAM:"Lm",EZE:"Ez",DAN:"Dn",HOS:"Os",JOE:"Jl",AMO:"Am",OBA:"Ob",JON:"Jn",MIC:"Mq",NAH:"Na",HAB:"Hc",ZEP:"Sf",HAG:"Ag",ZEC:"Zc",MAL:"Ml",MAT:"Mt",MAR:"Mc",LUK:"Lc",JOH:"Jo",ACT:"At",ROM:"Rm","1CO":"1Co","2CO":"2Co",GAL:"Gl",EPH:"Ef",PHI:"Fp",COL:"Cl","1TH":"1Ts","2TH":"2Ts","1TI":"1Tm","2TI":"2Tm",TIT:"Tt",PHM:"Fm",HEB:"Hb",JAM:"Tg","1PE":"1Pe","2PE":"2Pe","1JO":"1Jo","2JO":"2Jo","3JO":"3Jo",JUD:"Jd",REV:"Ap"};
export function BiblePage({openPresentation}:{openPresentation:(id:string)=>void}){
const studio=window.studio;const [books,setBooks]=useState<BibleBook[]>([]);const [book,setBook]=useState("GEN");const [chapter,setChapter]=useState(1);const [query,setQuery]=useState("");const [search,setSearch]=useState("");const [verses,setVerses]=useState<BibleVerse[]>([]);const [chosen,setChosen]=useState<string[]>([]);const [group,setGroup]=useState(1);const [showRef,setShowRef]=useState(true);const [status,setStatus]=useState("");const [showChapters,setShowChapters]=useState(false);
useEffect(()=>{void studio?.bible.books().then(r=>{if(r.ok)setBooks(r.value);else setStatus("Não foi possível carregar a edição offline.");}).catch(()=>setStatus("Não foi possível carregar a edição offline."));},[studio]);
useEffect(()=>{let active=true;const req=search?studio?.bible.search(search):studio?.bible.chapter(book,chapter);void req?.then(r=>{if(!active)return;if(r.ok){setVerses(r.value);setChosen([]);setStatus("");}else setStatus("Não foi possível consultar a passagem.");}).catch(()=>{if(active)setStatus("Não foi possível consultar a passagem.");});return()=>{active=false;};},[studio,book,chapter,search]);
const selected=useMemo(()=>verses.filter(v=>chosen.includes(key(v))),[verses,chosen]);const active=books.find(b=>b.id===book);
async function publish(live:boolean){if(!selected.length)return;const slides=[];for(let i=0;i<selected.length;i+=group){const part=selected.slice(i,i+group);const text=part.map(v=>showRef?`${ref(v)}\n${v.text}`:v.text).join("\n\n");slides.push({...newSlide(),size:group>1?44:58,text});}try{const saved=await studio?.presentations.save({version:1,id:crypto.randomUUID(),title:`${ref(selected[0])} · BLIVRE`,mode:"manual",interval:5000,slides});if(!saved?.ok)throw Error();if(live&&!(await studio?.projection.start(saved.value.id,0))?.ok){setStatus("Slides salvos, mas não foi possível iniciar a projeção.");return;}openPresentation(saved.value.id);}catch{setStatus("Não foi possível gerar os slides.");}}
return <section className="studio-page bible-page">
<header className="studio-heading"><div><span className="section-overline">NAVEGAÇÃO BÍBLICA</span><h1>Bíblia</h1><p>Escolha um livro na tabela periódica, depois selecione o capítulo.</p></div><span className="bible-edition">BLIVRE · Offline</span></header>
<details className="bible-table-panel"><summary>Escolher livro e capítulo</summary><div className="bible-group-legend">{groups.map(g=><span key={g.color}><i className={g.color}/>{g.label}</span>)}</div>
<div className="bible-periodic-grid">{groups.flatMap(g=>g.ids.map(id=>{const b=books.find(x=>x.id===id);return b?<button key={id} className={`bible-book-cell ${g.color} ${book===id?"selected":""}`} onClick={()=>{setBook(id);setChapter(1);setSearch("");setShowChapters(true);}}><strong>{short[id]??b.name.slice(0,2)}</strong><span>{b.name}</span></button>:null;}))}</div>
<div className="bible-chapter-heading"><div><strong>{active?.name??"Livro"} {chapter}</strong><span>{active?.chapters.length??0} capítulos</span></div><button onClick={()=>setShowChapters(v=>!v)}>{showChapters?"Ocultar capítulos":"Ver capítulos"}</button></div>
{showChapters&&<div className="bible-chapter-grid">{active?.chapters.map(n=><button key={n} className={chapter===n?"selected":""} onClick={()=>{setChapter(n);setSearch("");}}>{n}</button>)}</div>}</details>
<div className="presentation-editor bible-reading-panel"><form className="studio-actions" onSubmit={e=>{e.preventDefault();setSearch(query.trim());}}><label>Pesquisar palavra, expressão ou referência <input value={query} maxLength={120} placeholder="João 3:16" onChange={e=>setQuery(e.target.value)}/></label><button type="submit">Pesquisar</button>{search&&<button type="button" onClick={()=>{setQuery("");setSearch("");}}>Voltar ao capítulo</button>}</form>
<div className="studio-fields"><OptionPicker label="Versículos por slide" value={String(group)}
  options={[1, 2, 3, 4].map((count) => ({ value: String(count), label: String(count) }))}
  onChange={(value) => setGroup(Number(value))} /><label><input type="checkbox" checked={showRef} onChange={e=>setShowRef(e.target.checked)}/> Incluir referências</label></div>
<div className="studio-actions"><button disabled={!verses.length} onClick={()=>setChosen(verses.map(key))}>Selecionar todos</button><button disabled={!selected.length} onClick={()=>void studio?.storage.copyReference(selected.map(ref).join("; ")).then(r=>setStatus(r.ok?"Referências copiadas.":"Falha ao copiar referências."))}>Copiar referências</button><button disabled={!selected.length} onClick={()=>void publish(false)}>Gerar slides editáveis</button><button disabled={!selected.length} onClick={()=>void publish(true)}>Projetar seleção</button></div>
<article className="bible-reading" aria-label={search ? "Resultados da pesquisa" : `${active?.name ?? "Bíblia"} ${chapter}`}>
  <h2>{search ? "Resultados da pesquisa" : `${active?.name ?? "Bíblia"} ${chapter}`}</h2>
  {!search && <nav aria-label="Navegação entre capítulos" className="studio-actions">
    <button disabled={!active?.chapters.includes(chapter - 1)} onClick={()=>setChapter(chapter - 1)}>Capítulo anterior</button>
    <button disabled={!active?.chapters.includes(chapter + 1)} onClick={()=>setChapter(chapter + 1)}>Próximo capítulo</button>
  </nav>}
  <p className={search ? "bible-search-results" : "bible-reading-flow"}>{verses.map(v=><button
    key={key(v)} className="bible-verse-inline" aria-pressed={chosen.includes(key(v))}
    onClick={()=>setChosen(list=>list.includes(key(v))?list.filter(x=>x!==key(v)):[...list,key(v)])}
  ><sup>{search ? ref(v) : v.number}</sup> {v.text} </button>)}</p>
</article>{!verses.length&&search&&<p>Nenhum resultado nesta edição.</p>}<p role="status">{status}</p><small>Bíblia Livre, edição de fevereiro de 2018. © Diego Santos, Mario Sérgio e Marco Teles. CC BY 3.0 Brasil · fonte eBible.org.</small></div></section>;
}
