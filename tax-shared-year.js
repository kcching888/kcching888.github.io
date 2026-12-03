/* CRA shared investment year selector — v1 */
(function(){
  'use strict';

  const STORAGE_KEY='craInvestmentTaxYear';
  let bar,select,note;
  let selectedYear='';
  let synchronizing=false;
  let scheduled=false;

  function capitalSelect(){
    return document.getElementById('f-cra-year');
  }

  function dividendSelect(){
    return document.querySelector(
      '#foreign-dividend-worksheet select[data-year]'
    );
  }

  function availableYears(control){
    if(!control)return [];
    return Array.from(control.options)
      .map(option=>option.value)
      .filter(value=>/^\d{4}$/.test(value));
  }

  function readPreference(){
    try{
      const value=localStorage.getItem(STORAGE_KEY)||'';
      return /^\d{4}$/.test(value)?value:'';
    }catch(error){
      return '';
    }
  }

  function savePreference(){
    try{
      localStorage.setItem(STORAGE_KEY,selectedYear);
    }catch(error){
      /* Year synchronization still works without browser storage. */
    }
  }

  function setControl(control,year){
    if(!control || control.value===year)return;

    control.value=year;
    control.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function update(){
    if(!select || synchronizing)return;

    const capital=capitalSelect();
    const dividend=dividendSelect();

    const capitalYears=availableYears(capital);
    const dividendYears=availableYears(dividend);

    const years=Array.from(
      new Set([...capitalYears,...dividendYears])
    ).sort((a,b)=>Number(b)-Number(a));

    if(!years.length){
      select.disabled=true;
      note.textContent='Waiting for investment data…';
      return;
    }

    if(!selectedYear){
      const remembered=readPreference();

      selectedYear=years.includes(remembered)
        ? remembered
        : years.includes(capital?.value)
          ? capital.value
          : years.includes(dividend?.value)
            ? dividend.value
            : years[0];
    }

    const displayYears=Array.from(
      new Set([...years,selectedYear])
    ).sort((a,b)=>Number(b)-Number(a));

    const signature=displayYears.join('|');

    if(select.dataset.years!==signature){
      select.replaceChildren(
        ...displayYears.map(year=>new Option(year,year))
      );
      select.dataset.years=signature;
    }

    select.disabled=false;
    select.value=selectedYear;

    synchronizing=true;

    try{
      for(const control of [capital,dividend]){
        if(!control)continue;

        /*
         * Keep the shared selection even when one worksheet has no
         * records for the year. Do not silently switch it to another year.
         */
        if(!Array.from(control.options).some(
          option=>option.value===selectedYear
        )){
          const option=new Option(
            selectedYear+' — no loaded records',
            selectedYear
          );
          option.dataset.craSharedYear='true';
          control.add(option);
        }

        setControl(control,selectedYear);
      }

      for(const control of [capital,dividend]){
        if(!control)continue;

        const label=control.closest('label');

        if(label){
          label.classList.add('cra-shared-year-original');
        }else{
          control.classList.add('cra-shared-year-original');
        }
      }
    }finally{
      synchronizing=false;
    }

    const waiting=[];

    if(!capital)waiting.push('capital-gains worksheet');
    if(!dividend)waiting.push('dividend worksheet');

    const message=waiting.length
      ? 'Waiting for '+waiting.join(' and ')+'.'
      : 'Capital gains and dividends: '+selectedYear+
        '. Multi-year review tables retain their year columns.';

    if(note.textContent!==message){
      note.textContent=message;
    }

    savePreference();
    updateHeight();
  }

  function updateHeight(){
    if(!bar)return;

    const height=Math.ceil(bar.getBoundingClientRect().height);

    document.documentElement.style.setProperty(
      '--cra-shared-year-height',
      height+'px'
    );
  }

  function schedule(){
    if(scheduled)return;
    scheduled=true;

    requestAnimationFrame(()=>{
      scheduled=false;
      update();
    });
  }

  function init(){
    if(document.getElementById('cra-shared-year-bar'))return;

    const headings=Array.from(document.querySelectorAll('h1'));

    const title=headings.find(heading=>
      /CRA\s+Tax\s+Reporting/i.test(heading.textContent)
    )||headings[0];

    if(!title){
      console.error(
        'Shared tax year: main page heading was not found.'
      );
      return;
    }

    const style=document.createElement('style');

    style.textContent=`
      #cra-shared-year-bar{
        position:fixed;
        top:0;
        left:0;
        right:0;
        z-index:1000;
        display:flex;
        align-items:center;
        flex-wrap:wrap;
        gap:12px 24px;
        box-sizing:border-box;
        padding:12px 20px;
        background:#162338;
        color:#e5edf5;
        border-bottom:1px solid #64768f;
        box-shadow:0 3px 12px rgba(0,0,0,.28);
      }

      #cra-shared-year-bar h1{
        margin:0;
        padding:0;
        font-size:1.45rem;
        line-height:1.3;
        color:inherit;
      }

      #cra-shared-year-bar label{
        display:flex;
        align-items:center;
        gap:10px;
        margin:0;
        white-space:nowrap;
        color:inherit;
      }

      #cra-shared-year-bar select{
        min-width:105px;
        padding:7px 10px;
        background:#101b2c;
        color:#fff;
        border:1px solid #91a6bf;
        border-radius:5px;
        font:inherit;
      }

      #cra-shared-year-note{
        font-size:.82rem;
        color:#c5d1e3;
      }

      #cra-shared-year-spacer{
        height:var(--cra-shared-year-height,80px);
      }

      .cra-shared-year-original{
        display:none !important;
      }

      html{
        scroll-padding-top:
          calc(var(--cra-shared-year-height,80px) + 12px);
      }

      @media(max-width:700px){
        #cra-shared-year-bar{
          padding:10px 12px;
          gap:8px 16px;
        }

        #cra-shared-year-bar h1{
          font-size:1.15rem;
        }

        #cra-shared-year-note{
          flex-basis:100%;
        }
      }

      @media print{
        #cra-shared-year-bar{
          position:static;
          box-shadow:none;
          background:white;
          color:black;
        }

        #cra-shared-year-spacer{
          display:none;
        }
      }

      #cra-title-navigation{
  display:flex;
  align-items:center;
  justify-content:flex-end;
  gap:8px;
  margin-left:auto;
  flex-shrink:0;
}

#cra-title-navigation a{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  padding:7px 14px;
  border:1px solid #64768f;
  border-radius:5px;
  background:#253449;
  color:#e5edf5;
  text-decoration:none;
  white-space:nowrap;
}

#cra-title-navigation a:hover{
  background:#334863;
  border-color:#a6bfdc;
  color:#fff;
}

#cra-title-navigation a[aria-current="page"]{
  background:#165532;
  border-color:#75d4a2;
  color:#fff;
}

#cra-title-navigation a:focus-visible{
  outline:3px solid #91d3ff;
  outline-offset:2px;
}

/* Put the explanatory note below the main toolbar controls. */
#cra-shared-year-note{
  flex-basis:100%;
}

@media(max-width:700px){
  #cra-title-navigation{
    gap:5px;
  }

  #cra-title-navigation a{
    padding:6px 9px;
    font-size:.9rem;
  }
}

@media print{
  #cra-title-navigation{
    display:none;
  }
}
    `;

    document.head.appendChild(style);

    const spacer=document.createElement('div');
    spacer.id='cra-shared-year-spacer';

    document.body.insertBefore(
      spacer,
      document.body.firstChild
    );

    bar=document.createElement('header');
    bar.id='cra-shared-year-bar';

    /*
     * Preserve the original title in the page for any existing scripts.
     * Display its text in the fixed toolbar instead.
     */
    const heading=document.createElement('h1');
    heading.textContent=title.textContent.trim();
    title.hidden=true;

    const label=document.createElement('label');
    label.textContent='Tax year';

    select=document.createElement('select');
    select.id='cra-shared-tax-year';
    select.setAttribute(
      'aria-label',
      'Shared tax year for capital gains and dividends'
    );
    select.disabled=true;
    select.add(new Option('Loading…',''));

    label.appendChild(select);

    note=document.createElement('span');
    note.id='cra-shared-year-note';
    note.setAttribute('role','status');
    note.textContent='Waiting for investment data…';

  const navigation=document.createElement('nav');
navigation.id='cra-title-navigation';
navigation.setAttribute('aria-label','Main navigation');

/*
 * Move the original links instead of copying them.
 * Their URLs, classes and directly attached handlers are retained.
 */
const existingLinks=Array.from(document.querySelectorAll('a'));

const dashboardLink=existingLinks.find(link=>
  link.textContent.trim().toLowerCase()==='dashboard'
);

const taxLink=existingLinks.find(link=>
  link.textContent.trim().toLowerCase()==='tax'
);

if(dashboardLink && taxLink){
  const originalParents=new Set([
    dashboardLink.parentElement,
    taxLink.parentElement
  ]);

  navigation.append(dashboardLink,taxLink);

  /*
   * Hide an emptied wrapper only when it contains no other text
   * or interactive elements. Do not hide the surrounding header.
   */
  for(const parent of originalParents){
    if(
      parent &&
      parent!==document.body &&
      parent!==document.documentElement &&
      !parent.textContent.trim() &&
      !parent.querySelector(
        'a,button,input,select,textarea,h1,h2,img,svg'
      )
    ){
      parent.hidden=true;
    }
  }
}else{
  console.warn(
    'CRA title bar: Dashboard / Tax links were not both found. '+
    'Original navigation was left unchanged.'
  );
}

bar.append(heading,label,navigation,note);
document.body.appendChild(bar);

    select.addEventListener('change',()=>{
      if(!/^\d{4}$/.test(select.value))return;
      selectedYear=select.value;
      update();
    });

    document.addEventListener('change',event=>{
      if(synchronizing)return;

      if(
        event.target===capitalSelect() ||
        event.target===dividendSelect()
      ){
        if(/^\d{4}$/.test(event.target.value)){
          selectedYear=event.target.value;
        }
        schedule();
      }
    });

    /*
     * Both worksheets can initialize asynchronously or rebuild their
     * year options after a data refresh.
     */
    const observer=new MutationObserver(records=>{
      const relevant=records.some(record=>{
        const target=record.target;

        if(
          target===capitalSelect() ||
          target===dividendSelect()
        ){
          return true;
        }

        return Array.from(record.addedNodes).some(node=>
          node.nodeType===1 && (
            node.matches?.(
              '#f-cra-year, #foreign-dividend-worksheet'
            ) ||
            node.querySelector?.(
              '#f-cra-year, #foreign-dividend-worksheet'
            )
          )
        );
      });

      if(relevant)schedule();
    });

    observer.observe(document.body,{
      childList:true,
      subtree:true
    });

    window.addEventListener(
      't1-investment-data-ready',
      schedule
    );

    window.addEventListener('resize',updateHeight);

    if(typeof ResizeObserver==='function'){
      new ResizeObserver(updateHeight).observe(bar);
    }

    update();
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',init);
  }else{
    init();
  }
})();