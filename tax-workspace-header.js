/* CRA frozen workspaces v1. Replaces tax-tabs.js and tax-shared-year.js. */
(function(){
 'use strict';
 let active='investment',investmentYear='',pending=false,queued=false;
 let header,investment,t1,status,main;
 const cap=()=>document.getElementById('f-cra-year');
 const div=()=>document.querySelector('#foreign-dividend-worksheet select[data-year]');
 const years=c=>c?Array.from(c.options).map(o=>o.value).filter(v=>/^\d{4}$/.test(v)):[];
 function options(c,values,value){
   const signature=values.join('|');
   if(c.dataset.signature!==signature){
     c.replaceChildren(...values.map(y=>new Option(y,y)));
     c.dataset.signature=signature;
   }
   if(c.value!==value)c.value=value;
 }
 function filter(c,value){
   if(!c)return;
   if(!Array.from(c.options).some(o=>o.value===value)){
     c.add(new Option(value+' — no loaded records',value));
   }
   if(c.value!==value){
     c.value=value;
     c.dispatchEvent(new Event('change',{bubbles:true}));
   }
   const label=c.closest('label');
   if(label)label.classList.add('cra-year-internal');
 }
 function schedule(){
   if(queued)return;
   queued=true;
   requestAnimationFrame(()=>{queued=false;refresh();});
 }
 function height(){
   document.documentElement.style.setProperty('--cra-toolbar-height',
     Math.ceil(header.getBoundingClientRect().height)+'px');
 }
 function refresh(){
   const capital=cap(),dividend=div();
   const available=Array.from(new Set([...years(capital),...years(dividend)]))
     .sort((a,b)=>Number(b)-Number(a));
   if(!investmentYear&&available.length){
     investmentYear=available.includes(capital?.value)?capital.value:available[0];
   }

   /*
 * Readiness must accept the year before capital gains and
 * dividends are changed.
 */
const readiness=window.craReadinessHeader;

if(investmentYear&&readiness){
  try{
    readiness.changeYear(investmentYear);
  }catch(error){
    const previous=readiness.state().year;

    if(/^\d{4}$/.test(previous)){
      investmentYear=previous;
    }

    if(header.dataset.readinessYearError!==error.message){
      header.dataset.readinessYearError=error.message;
      alert(error.message);
    }
  }
}

/* Hide the separate readiness year control. */
const readinessYearControl=document.querySelector(
  '#tax-readiness [data-tr-year]'
);

if(readinessYearControl?.closest('label')){
  readinessYearControl.closest('label')
    .classList.add('cra-year-internal');
}

   if(investmentYear){
     const values=Array.from(new Set([...available,investmentYear]))
       .sort((a,b)=>Number(b)-Number(a));
     options(investment,values,investmentYear);
     filter(capital,investmentYear);
     filter(dividend,investmentYear);
   }
   investment.disabled=!investmentYear;
   const state=window.craT1Header?.state();
   if(state){
     const last=Math.max(new Date().getFullYear()+1,state.year);
     const values=Array.from({length:last-2020},(_,i)=>String(last-i));
     options(t1,values,String(state.year));
     t1.disabled=pending||state.busy;
     const internal=document.querySelector('#t1-preparation [data-select-year]');
     if(internal?.closest('label'))internal.closest('label').classList.add('cra-year-internal');
   }else t1.disabled=true;
   for(const child of main.children){
     if(['SCRIPT','STYLE'].includes(child.tagName))continue;
     const isT1=child.id==='t1-preparation';
     const hide=active==='t1'?!isT1:isT1;
     if(child.dataset.craHidden!==String(hide))child.dataset.craHidden=String(hide);
   }
   header.querySelectorAll('[data-workspace]').forEach(button=>{
     const selected=button.dataset.workspace===active;
     button.setAttribute('aria-pressed',String(selected));
     button.parentElement.classList.toggle('is-active',selected);
   });
   const message=active==='investment'
     ? 'Investment year: '+(investmentYear||'waiting for data')+
       '. Capital gains, dividends and Tax Return Readiness share this year; multi-year tables retain labelled columns.'
     : state?'T1 draft: '+state.name+' / '+state.year+
       (state.dirty?' — unsaved changes.':'.')+
       ' Investment worksheet year remains independent.'
       :'T1 header bridge unavailable. Install the tax-t1.js patch.';
   if(status.textContent!==message)status.textContent=message;
   height();
 }
 function init(){
   main=document.querySelector('main');
   const original=document.querySelector('.page-header');
   if(!main||!original){console.error('CRA main/header not found.');return;}
   header=document.createElement('header');
   header.id='cra-workspace-header';
   const title=document.createElement('h1');
   const ver=document.querySelector('meta[name="version"]')?.content?.trim()||'';
   title.textContent='CRA Tax Reporting'+(ver?' v'+ver:'');
   const tabs=document.createElement('div');tabs.id='cra-workspace-tabs';
   function choice(key,text){
     const wrap=document.createElement('div');wrap.className='cra-workspace-choice';
     const button=document.createElement('button');button.type='button';
     button.dataset.workspace=key;button.textContent=text;
     button.onclick=()=>{active=key;refresh();};
     const label=document.createElement('label');label.textContent='Year';
     const select=document.createElement('select');select.disabled=true;
     select.setAttribute('aria-label',text+' tax year');
     label.append(select);wrap.append(button,label);tabs.append(wrap);return select;
   }
   investment=choice('investment','Investment Worksheets');
   t1=choice('t1','T1 Preparation');
   const nav=original.querySelector('nav');
   if(nav)nav.id='cra-workspace-navigation';
   status=document.createElement('div');status.id='cra-workspace-status';
   status.setAttribute('role','status');
   header.append(title,tabs);if(nav)header.append(nav);header.append(status);
   original.replaceWith(header);
   const spacer=document.createElement('div');spacer.id='cra-workspace-spacer';
   header.after(spacer);
   investment.onchange=()=>{
  const requested=investment.value;

  try{
    /*
     * Preflight readiness before committing the new header year.
     * An open editor or active save leaves all three sections
     * on their previous year.
     */
    window.craReadinessHeader?.changeYear(requested);

    delete header.dataset.readinessYearError;

    investmentYear=requested;
    refresh();
  }catch(error){
    investment.value=investmentYear;
    alert(error.message);
  }
};
   t1.onchange=async()=>{
     const value=t1.value;pending=true;t1.disabled=true;
     try{await window.craT1Header.changeYear(value);}
     catch(error){alert(error.message);}
     finally{pending=false;refresh();}
   };
   new MutationObserver(schedule).observe(main,{childList:true,subtree:true});
   window.addEventListener('t1-investment-data-ready',schedule);
   window.addEventListener('resize',height);
   if(window.ResizeObserver)new ResizeObserver(height).observe(header);
   refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
 else init();
})();
