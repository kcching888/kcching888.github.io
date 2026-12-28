/* FOREIGN25-INTEGRATED-V2 */
/* Supporting forms update: limited Schedule8/T776/T777 worksheets and reviewed total-income calculation. */
/* T3 box26 less box31 apply-to-13000; retains T5008 selection visibility/manual-link repair. */
/* T1 preparation drafts v4 — T4E/11900 and ordinary Schedule 3 supporting worksheet: worksheet only; no tax-rate engine or filing transmission. */
(function(){'use strict';
const LINES=[["10100", "Employment income", 1], ["11900", "Employment insurance and other benefits", 1], ["12000", "Taxable dividends from Canadian corporations", 1], ["12100", "Interest and other investment income", 1], ["12599", "Gross rental income \u2014 reporting support, not added to total income", 1], ["12600", "Net rental income", 1], ["12700", "Taxable capital gains", 1], ["13000", "Other income", 1], ["13010", "Taxable scholarships, fellowships, bursaries, and artists' project grants", 1], ["15000", "Total income", 2], ["20700", "Registered pension plan deduction (supported amount)", 2], ["21200", "Annual union/professional dues (supported amount)", 2], ["22100", "Carrying charges and interest expenses", 2], ["22215", "Enhanced CPP/QPP deduction on employment income", 2], ["22900", "Other employment expenses \u2014 reviewed T777", 2], ["23200", "Other deductions", 2], ["23600", "Net income", 2], ["24900", "Security options deductions", 2], ["25000", "Other payments deduction", 2], ["25300", "Net capital losses of other years", 2], ["26000", "Taxable income", 2], ["30000", "Basic personal amount", 3], ["30300", "Spouse or common-law partner amount", 3], ["30800", "CPP/QPP contributions on employment income", 3], ["31200", "EI premiums on employment income", 3], ["31260", "Canada employment amount", 3], ["32300", "Tuition, education and textbook amount", 3], ["32400", "Tuition amount transferred from a child", 3], ["32600", "Amounts transferred from your partner", 3], ["33200", "Medical expenses (claim amount from applicable worksheet)", 3], ["34900", "Donations and gifts", 3], ["35000", "Total federal non-refundable tax credits", 4], ["40425", "Federal dividend tax credit", 4], ["40500", "Federal foreign tax credit", 4], ["41500", "Canada workers benefit advance payments (verify year applicability)", 4], ["42000", "Net federal tax", 4], ["42800", "Provincial or territorial tax", 4], ["43500", "Total payable", 4], ["43700", "Total income tax deducted", 5], ["44800", "CPP/QPP overpayment \u2014 reviewed schedule", 5], ["45200", "Refundable medical expense supplement", 5], ["45300", "Canada workers benefit", 5], ["47600", "Tax paid by instalments", 5], ["48200", "Total credits", 5], ["48400", "Refund", 6], ["48500", "Balance owing", 6]];
const steps=['Profile','Income & investment suggestions','Deductions & income totals','Personal amounts & expenses','Tax & credits','Payments & refundable credits','Final review'];
const provinces=['','AB','BC','MB','NB','NL','NS','NT','NU','ON','PE','QC','SK','YT'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number.isFinite(v)?v.toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
function hash(v){const s=JSON.stringify(stable(v));let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)+'-'+s.length;}
function parseMoney(v){const s=String(v??'').trim().replace(/,/g,'');if(!s)return null;if(!/^-?\d+(?:\.\d{0,2})?$/.test(s))throw Error('Enter a CAD amount with at most two decimal places.');const n=Number(s);if(!Number.isFinite(n)||Math.abs(n)>1e12)throw Error('Amount out of range.');return n;}
const emptyLine=()=>({amount:null,status:'UNANSWERED',source:'',note:'',basisHash:'',componentHash:''});
function blank(year=2025,id='patrick',name='Patrick'){return {schemaVersion:1,taxpayer:{id,name},year,province:year===2025&&id==='patrick'?'AB':'',provinceConfirmed:year===2025&&id==='patrick',profileConfirmed:false,residencyNote:year===2021&&id==='patrick'?'Canadian residency date previously supplied: 2021-12-05. Verify part-year reporting and opening-cost treatment.':'',step:0,lines:Object.fromEntries(LINES.map(([c])=>[c,emptyLine()])),contributions:[],otherLinesNote:'',otherLinesReviewed:false};}
const componentHash=d=>hash(d.contributions.filter(c=>c.included&&(!c.target||c.target==='12100')).map(c=>({id:c.id,amount:c.amount,snapshot:c.snapshot,kind:c.kind})).sort((a,b)=>a.id.localeCompare(b.id)));
function validateDraft(d){
 validateInvestment(d);validateDispositions(d);validateSchedule3(d);validateBenefits(d);validateForms5(d);validateForeign25(d);
 if(!d||d.schemaVersion!==1||!Number.isInteger(d.year)||d.year<2021||d.year>2200||!d.taxpayer||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(d.taxpayer.id)||typeof d.taxpayer.name!=='string'||!d.taxpayer.name.trim()||d.taxpayer.name.length>120)throw Error('Invalid draft identity.');
 if(!provinces.includes(d.province)||typeof d.profileConfirmed!=='boolean'||typeof d.provinceConfirmed!=='boolean'||!Number.isInteger(d.step)||d.step<0||d.step>6||typeof d.otherLinesReviewed!=='boolean'||typeof d.otherLinesNote!=='string'||typeof d.residencyNote!=='string')throw Error('Invalid draft profile.');
 if(Object.keys(d).some(k=>!['schemaVersion','taxpayer','year','province','provinceConfirmed','profileConfirmed','residencyNote','step','lines','contributions','otherLinesNote','otherLinesReviewed','slips','investmentTab','slipReviewConfirmed','dispositions','schedule3','forms5','foreignTax'].includes(k)))throw Error('Unexpected draft field.');
 if(!d.lines||Array.isArray(d.lines)||Object.keys(d.lines).some(c=>!LINES.some(l=>l[0]===c)))throw Error('Invalid line collection.');
 for(const [c,l] of Object.entries(d.lines)){if(!l||Object.keys(l).some(k=>!['amount','status','source','note','basisHash','componentHash'].includes(k))||l.amount!==null&&(!Number.isFinite(l.amount)||Math.abs(l.amount)>1e12)||!['UNANSWERED','ENTERED','CONFIRMED','NA'].includes(l.status)||['source','note','basisHash','componentHash'].some(k=>typeof l[k]!=='string'||l[k].length>6000)||['CONFIRMED','NA'].includes(l.status)&&l.amount===null||l.status==='NA'&&l.amount!==0)throw Error('Invalid line '+c);}
 if(!Array.isArray(d.contributions)||d.contributions.length>1000)throw Error('Invalid contributions.');const seen=new Set();
 for(const c of d.contributions){if(!c||typeof c.id!=='string'||seen.has(c.id)||!['HSBC','MANUAL'].includes(c.kind)||typeof c.included!=='boolean'||!Number.isFinite(c.amount)||Math.abs(c.amount)>1e12||['label','account','snapshot'].some(k=>typeof c[k]!=='string')||Object.keys(c).some(k=>!['id','label','kind','account','amount','snapshot','included','target','rowKeys'].includes(k)))throw Error('Invalid contribution.');seen.add(c.id);}
 if(JSON.stringify(d).length>45000)throw Error('Draft too large; reduce notes or components.');return d;
}
function resolveSettings(records,year,source,account){const explicit=records.find(r=>r.key==='account|'+JSON.stringify([year,source,account]));if(explicit)return explicit.payload||{};const options=[];for(const r of records){if(!String(r.key).startsWith('account|'))continue;let a;try{a=JSON.parse(r.key.slice(8));}catch(e){continue;}const p=r.payload||{};if(a[1]===source&&a[2]===account&&p.owner&&p.registration&&!['UNCONFIRMED','OTHER_REVIEW'].includes(p.registration))options.push(p);}return new Set(options.map(p=>JSON.stringify([p.owner.trim(),p.registration]))).size===1?options[0]:{};}
function investmentCandidates(snapshot,d){if(!snapshot)return [];const groups=new Map();for(const r of snapshot.dividendRows||[]){if(String(r.date||'').slice(0,4)!==String(d.year)||r.source!=='HSBC'||r.classification==='Unmatched withholding')continue;const a=String(r.account||''),p=resolveSettings(snapshot.records||[],d.year,'HSBC',a);if(String(p.owner||'').trim().toLowerCase()!==d.taxpayer.name.trim().toLowerCase()||p.registration!=='NON_REGISTERED')continue;if(!groups.has(a))groups.set(a,[]);groups.get(a).push(r);}return [...groups].map(([account,rows])=>({id:'HSBC:'+account,account,rows,amount:Math.round(rows.reduce((s,r)=>s+(Number.isFinite(r.grossCad)?r.grossCad:0),0)*100)/100,missing:rows.filter(r=>!Number.isFinite(r.grossCad)).length,snapshot:hash({rows,settings:resolveSettings(snapshot.records||[],d.year,'HSBC',account)})}));}
function staleComponents(d,candidates,snapshotAvailable){return d.contributions.filter(c=>c.included&&c.kind==='HSBC'&&(!snapshotAvailable||!candidates.some(g=>g.id===c.id&&g.snapshot===c.snapshot)));}
function statusOf(d,code,candidates=[],snapshotAvailable=false,scheduleSnapshot=null){const l=d.lines[code]||emptyLine();if(l.basisHash?.startsWith('FT25:')&&l.basisHash!==foreign25Basis(d))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('F5:')){const key=l.basisHash.split(':')[1];if(!['income','cpp','rental','employment'].includes(key)||l.basisHash!==form5Basis(d,key,scheduleSnapshot))return 'NEEDS_REVIEW';}if(l.basisHash?.startsWith('T3O1:')&&l.basisHash!==t3OtherIncomeBasis(d))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('EI4:')&&l.basisHash!==benefitsBasis(d))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('WITH4:')&&l.basisHash!==withholdingBasis(d))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('S34:')&&l.basisHash!==scheduleBasis(d,scheduleSnapshot))return 'NEEDS_REVIEW';if(code==='43700'&&l.basisHash?.startsWith('EMP3:')&&activeSlips(d).some(s=>s.type==='T4E'&&['22','23','24'].some(k=>s.boxes[k]>0)))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('EMP3:')&&l.basisHash!==employmentBasis(d))return 'NEEDS_REVIEW';if(l.basisHash?.startsWith('INV2:')&&l.basisHash!==investmentBasis(d,candidates,snapshotAvailable))return 'NEEDS_REVIEW';if(code==='12100'&&l.componentHash&&(l.componentHash!==componentHash(d)||staleComponents(d,candidates,snapshotAvailable).length))return 'NEEDS_REVIEW';if(['48400','48500'].includes(code)&&l.basisHash&&l.basisHash!==refundBasis(d))return 'NEEDS_REVIEW';return l.status;}
const refundBasis=d=>hash(['43500','48200'].map(c=>[c,d.lines[c]?.amount,d.lines[c]?.status]));
function refundSuggestions(d){const a=d.lines['43500'],b=d.lines['48200'];if(![a,b].every(l=>l&&Number.isFinite(l.amount)&&l.amount>=0&&['CONFIRMED','NA'].includes(l.status)))return null;const cents=Math.round(a.amount*100)-Math.round(b.amount*100);return {'48400':Math.max(0,-cents)/100,'48500':Math.max(0,cents)/100};}

const SLIP_BOXES={"T5": {"10": "Actual non-eligible dividends (reference)", "11": "Taxable non-eligible dividends \u2192 12000 / 12010", "12": "Non-eligible dividend tax credit \u2192 40425 support", "13": "Canadian interest \u2192 12100", "14": "Other Canadian investment income \u2192 12100", "15": "Foreign income \u2192 12100", "16": "Foreign tax paid (credit support only)", "17": "Royalties \u2014 conditional; review separately", "18": "Capital gains dividends \u2014 separate Schedule 3 review", "19": "Accrued income / annuity \u2014 conditional; review separately", "24": "Actual eligible dividends (reference)", "25": "Taxable eligible dividends \u2192 12000", "26": "Eligible dividend tax credit \u2192 40425 support", "30": "Equity-linked notes interest \u2192 12100"}, "T3": {"21": "Capital gains \u2014 separate Schedule 3 review", "23": "Actual non-eligible dividends (reference)", "24": "Foreign business income \u2014 review separately", "25": "Foreign non-business income \u2192 12100", "26": "Other income \u2014 separate line 13000 review", "31": "Qualifying pension income — included in box 26; separate line 11500 review", "32": "Taxable non-eligible dividends \u2192 12000 / 12010", "33": "Foreign business income tax paid (separate review)", "34": "Foreign non-business tax paid (credit support only)", "39": "Non-eligible dividend tax credit \u2192 40425 support", "42": "Cost-base adjustments \u2014 separate ACB review", "49": "Actual eligible dividends (reference)", "50": "Taxable eligible dividends \u2192 12000", "51": "Eligible dividend tax credit \u2192 40425 support"}, "T4": {"14": "Employment income \u2192 10100 subtotal", "16": "CPP contributions \u2014 Schedule 8 / RC381 support", "16A": "Second CPP contributions \u2014 2024+ schedule support", "17": "QPP contributions \u2014 schedule support", "17A": "Second QPP contributions \u2014 2024+ schedule support", "18": "EI premiums \u2014 limits/overpayment review for 31200", "20": "RPP contributions \u2014 20700 support", "22": "Canadian income tax deducted \u2192 43700 subtotal", "24": "EI insurable earnings (reference only)", "26": "CPP/QPP pensionable earnings (reference only)", "40": "Taxable benefits (generally included in box 14; do not add again)", "42": "Employment commissions \u2014 support line 10120; already included in box 14", "44": "Union dues \u2014 21200 support", "46": "Payroll donations \u2014 34900 support only", "52": "Pension adjustment \u2014 separate line 20600 review", "55": "QPIP premiums \u2014 separate review", "56": "QPIP insurable earnings (reference only)", "38": "Security option benefits \u2014 generally already included in box 14", "39": "Security option deduction 110(1)(d) \u2014 separate line 24900 review", "41": "Security option deduction 110(1)(d.1) \u2014 separate line 24900 review", "43": "Forces/police deduction \u2014 separate line 24400 review", "66": "Eligible retiring allowance \u2014 separate line 13000 review", "67": "Non-eligible retiring allowance \u2014 separate line 13000 review", "74": "Past-service RPP contribution \u2014 separate 20700 review", "75": "Past-service RPP contribution \u2014 separate 20700 review", "77": "Workers compensation repaid \u2014 separate 22900 review", "85": "Employee-paid health-plan premiums \u2014 medical-expense support"}, "T4A": {"016": "Pension or superannuation \u2192 line 11500 review", "018": "Lump-sum payments \u2192 line 13000 review", "020": "Self-employed commissions \u2192 T2125 review", "022": "Income tax deducted \u2192 line 43700 support", "024": "Annuities \u2192 line 11500 / 13000 review", "026": "Eligible retiring allowances (not on T4) \u2192 line 13000 review", "027": "Non-eligible retiring allowances \u2192 line 13000 review", "028": "Other income \u2192 line 13000 review", "048": "Fees for services \u2192 T2125 (13500 / 13700) review", "105": "Scholarships, fellowships, bursaries, grants \u2192 line 13010 review", "107": "Wage-loss replacement plan payments \u2192 line 10400 review", "117": "Loan benefits \u2192 line 10400 review", "130": "Apprenticeship / other grants \u2192 line 13000 review", "135": "Recipient-paid private health-plan premiums \u2192 line 33200 support", "150": "Labour adjustment benefits \u2192 line 10400 / 13000 review", "194": "PRPP payments \u2192 line 11500 / 13000 review", "200": "CRB / CRSB / CRCB / CWLB payments (historic) \u2192 line 13000 review"}, "T2202": {"A": "Eligible tuition fees paid (CAD) \u2192 Schedule 11 / line 32300 support", "B": "Number of part-time months (0\u201312, reference \u2014 NOT CAD)", "C": "Number of full-time months (0\u201312, reference \u2014 NOT CAD)", "TRANSFER": "Tuition designated to transfer (back of T2202) \u2192 line 32400 review"}, "T4E": {"7": "Repayment rate (%) \u2014 reference, NOT a CAD amount", "14": "Total benefits paid \u2192 11900 before subtracting box 18", "15": "Regular/other benefits \u2014 already included in box 14", "17": "Employment support benefits \u2014 already included in box 14", "18": "Tax-exempt benefits \u2014 subtract from box 14 for 11900", "20": "Taxable tuition assistance \u2014 included in box 14; separate tuition review", "21": "Non-taxable tuition assistance \u2014 separate deduction line 25600 review", "22": "Income tax deducted \u2192 43700 support", "23": "Quebec income tax \u2014 federal 43700 only for non-Quebec year-end residents", "24": "Non-resident tax deducted \u2192 43700 support", "26": "Overpayment recovered/repaid \u2014 included in box 30", "27": "Reversal of income tax deducted \u2014 included in box 30", "30": "Total repayment \u2192 23200 support; do NOT subtract again from 11900", "33": "Consolidated revenue fund payments \u2014 already included in box 14", "36": "Provincial parental insurance benefits \u2014 already included in box 14", "37": "EI maternity/parental benefits \u2014 already included in box 14"}};
const INVESTMENT_TABS=['T5 Slips','T3 Slips','HSBC Income','Other Income','Line Summary','T4 Slips','T5008','T4E Slips','Schedule 3','T4A Slips','T2202'];
function migrateInvestment(d){if(!d.slips)d.slips=[];if(d.investmentTab===undefined)d.investmentTab=4;if(d.slipReviewConfirmed===undefined)d.slipReviewConfirmed=false;if(!d.dispositions)d.dispositions=[];for(const c of ['11900','12599','13010','22900','44800','20700','21200'])if(!d.lines[c])d.lines[c]=emptyLine();return d;}
const componentTarget=c=>c.target||'12100';
function slipIssues(slip){
 const issues=[];if(slip.type==='T4E'){if(slip.boxes['14']==null)issues.push('box 14 required');if((slip.boxes['18']||0)>(slip.boxes['14']||0))issues.push('box 18 exceeds box 14');}if(!slip.confirmed)issues.push('not confirmed');if(!slip.cadConfirmed)issues.push('CAD conversion not confirmed');if(!slip.ownershipConfirmed)issues.push('taxpayer/year/allocated share not confirmed');
 const pairs=['T4','T4A','T4E','T2202'].includes(slip.type)?[]:slip.type==='T5'?[['10','11'],['24','25']]:[['23','32'],['49','50']];
 for(const [actual,taxable] of pairs)if(Math.abs(slip.boxes[actual]||0)>0&&slip.boxes[taxable]==null)issues.push('taxable box '+taxable+' missing; no gross-up will be guessed');
 const separate=slip.type==='T2202'?['A','B','C','TRANSFER']:slip.type==='T4A'?['016','018','020','024','026','027','028','048','105','107','117','130','135','150','194','200']:slip.type==='T4E'?['7','20','21','23','24','30']:slip.type==='T4'?['39','41','42','43','52','55','66','67','74','75','77','85']:slip.type==='T5'?['17','18','19']:['21','24','26','31','33','42'];
 if(separate.some(k=>Math.abs(slip.boxes[k]||0)>0)&&!slip.otherBoxesReviewed)issues.push('other/conditional boxes need separate-schedule acknowledgement');return issues;
}
function validateInvestment(d){
 if(d.slips!==undefined&&!Array.isArray(d.slips))throw Error('Invalid tax-slip list.');if((d.slips||[]).length>150)throw Error('Too many slips.');
 if(d.investmentTab!==undefined&&(!Number.isInteger(d.investmentTab)||d.investmentTab<0||d.investmentTab>10))throw Error('Invalid investment tab.');if(d.slipReviewConfirmed!==undefined&&typeof d.slipReviewConfirmed!=='boolean')throw Error('Invalid duplicate-review flag.');
 const ids=new Set();for(const slip of d.slips||[]){
  if(!slip||Object.keys(slip).some(k=>!['id','type','issuer','account','reference','state','replaces','included','confirmed','cadConfirmed','ownershipConfirmed','otherBoxesReviewed','boxes','customBoxes','note'].includes(k))||typeof slip.id!=='string'||!slip.id||slip.id.length>200||ids.has(slip.id)||!SLIP_BOXES[slip.type]||!['ORIGINAL','AMENDED','CANCELLED'].includes(slip.state))throw Error('Invalid/duplicate slip identity.');ids.add(slip.id);
  if(['issuer','account','reference','replaces','note'].some(k=>typeof slip[k]!=='string'||slip[k].length>(k==='note'?6000:300))||!slip.issuer.trim()||['included','confirmed','cadConfirmed','ownershipConfirmed','otherBoxesReviewed'].some(k=>typeof slip[k]!=='boolean'))throw Error('Invalid slip metadata.');
  if(!slip.boxes||Array.isArray(slip.boxes)||typeof slip.boxes!=='object'||Object.keys(slip.boxes).some(k=>!Object.hasOwn(SLIP_BOXES[slip.type],k)))throw Error('Unsupported slip box.');
  if(slip.customBoxes!==undefined){
   if(!Array.isArray(slip.customBoxes)||slip.customBoxes.length>50)throw Error('Invalid custom slip boxes (max 50).');
   const cSeen=new Set();
   for(const cb of slip.customBoxes){
    if(!cb||typeof cb!=='object'||Array.isArray(cb)||Object.keys(cb).some(k=>!['box','label','amount'].includes(k))||typeof cb.box!=='string'||!cb.box.trim()||cb.box.length>20||typeof cb.label!=='string'||cb.label.length>200)throw Error('Each custom box requires a box number (up to 20 chars) and valid description.');
    const bk=cb.box.trim().toUpperCase();if(cSeen.has(bk))throw Error('Duplicate custom box number: '+cb.box.trim()+'.');cSeen.add(bk);
    if(cb.amount!==null&&(!Number.isFinite(cb.amount)||Math.abs(cb.amount)>1e12||Math.abs(cb.amount*100-Math.round(cb.amount*100))>.001))throw Error('Custom box '+cb.box.trim()+' requires a valid CAD amount with at most two decimals.');
   }
  }
  if(slip.type==='T4'&&d.year<2024&&['16A','17A'].some(k=>(slip.boxes[k]||0)!==0))throw Error('T4 boxes 16A/17A are only applicable from 2024 onward.');
  for(const [k,v] of Object.entries(slip.boxes))if(v!==null&&(!Number.isFinite(v)||v<0&&!(slip.type==='T3'&&k==='42')||Math.abs(v)>1e12||Math.abs(v*100-Math.round(v*100))>.001))throw Error('Mapped slip boxes require non-negative CAD amounts with at most two decimals; T3 box 42 is a signed reference field. Enter amended replacement amounts, not differences.');
  if(slip.state==='AMENDED'&&!slip.replaces)throw Error('An amended slip must identify the earlier slip.');if(slip.state!=='AMENDED'&&slip.replaces)throw Error('Only amended slips may replace another slip.');
 }
 for(const slip of d.slips||[]){if(!slip.replaces)continue;const seen=new Set([slip.id]);let current=slip;while(current.replaces){const parent=(d.slips||[]).find(s=>s.id===current.replaces);if(!parent||parent.type!==slip.type||seen.has(parent.id))throw Error('Invalid or circular amended-slip reference.');if(parent.issuer.trim().toUpperCase()!==slip.issuer.trim().toUpperCase()||parent.account.trim().toUpperCase()!==slip.account.trim().toUpperCase())throw Error('Amended slip must match the earlier issuer and account; use consistent verified labels.');seen.add(parent.id);current=parent;}}
 for(const c of d.contributions||[]){if(c.target!==undefined&&!['12000','12100'].includes(c.target)||c.kind==='HSBC'&&componentTarget(c)!=='12100')throw Error('Invalid component target.');if(c.rowKeys!==undefined&&(!Array.isArray(c.rowKeys)||c.rowKeys.length>2000||c.rowKeys.some(k=>typeof k!=='string'||k.length>100)||new Set(c.rowKeys).size!==c.rowKeys.length))throw Error('Invalid HSBC row selection.');}
 return d;
}
function activeSlips(d){const all=d.slips||[],slips=all.filter(s=>s.included&&s.state!=='CANCELLED'),replaced=new Set();for(const slip of slips){let current=slip;const seen=new Set();while(current?.replaces&&!seen.has(current.replaces)){seen.add(current.replaces);replaced.add(current.replaces);current=all.find(s=>s.id===current.replaces);}}return slips.filter(s=>!replaced.has(s.id));}
function rowKey(row,index){return hash({row,index});}
function hsbcRowAllowed(r){return Number.isFinite(r.grossCad)&&!/return of capital|capital gain|canadian security|unmatched withholding/i.test(r.classification||'');}
function investmentSummary(d,groups=[],available=false){
 const totals={'12000':0,'12010':0,'12100':0,'40425':0,foreignTaxPaid:0},rows=[],blockers=[],notices=[],slips=activeSlips(d).filter(s=>['T5','T3'].includes(s.type)),seen=new Set();
 function add(line,amount,label,source){if(amount===null||amount===undefined||amount===0)return;totals[line]+=amount;rows.push({line,amount,label,source});}
 for(const slip of slips){
  const dup=JSON.stringify([slip.type,slip.issuer.trim().toUpperCase(),slip.account.trim().toUpperCase(),slip.reference.trim().toUpperCase()]);if(seen.has(dup))blockers.push('Possible duplicate active '+slip.type+' slip: '+slip.issuer+'. Exclude it or use distinct verified references.');seen.add(dup);
  for(const issue of slipIssues(slip))blockers.push(slip.type+' / '+slip.issuer+': '+issue);
  const box=k=>slip.boxes[k]??0,prefix=slip.type+' / '+slip.issuer+(slip.account?' / '+slip.account:'');
  for(const k of slip.type==='T5'?['11','25']:['32','50'])add('12000',box(k),prefix+' box '+k,'SLIP');
  add('12010',box(slip.type==='T5'?'11':'32'),prefix+' non-eligible taxable dividend subset','SUPPORT_ONLY');
  for(const k of slip.type==='T5'?['13','14','15','30']:['25'])add('12100',box(k),prefix+' box '+k,'SLIP');
  for(const k of slip.type==='T5'?['12','26']:['39','51'])add('40425',box(k),prefix+' box '+k,'CREDIT_SUPPORT');
  const foreign=box(slip.type==='T5'?'16':'34');totals.foreignTaxPaid+=foreign;
  if(foreign)notices.push(prefix+': '+fmt(foreign)+' foreign tax paid is support only, not an automatic line 40500 claim.');
  const separate=slip.type==='T4E'?['7','20','21','23','24','30']:slip.type==='T4'?['39','41','42','43','52','55','66','67','74','75','77','85']:slip.type==='T5'?['17','18','19']:['21','24','26','31','33','42'];for(const k of separate)if(box(k))notices.push(prefix+' box '+k+' '+fmt(box(k))+': not included in 12000/12100; complete its separate treatment.');
 }
 for(const c of d.contributions.filter(c=>c.included))add(componentTarget(c),c.amount,c.label,c.kind);
 if(d.contributions.some(c=>c.included&&componentTarget(c)==='12000'))notices.push('Line 12010 and dividend-credit support contain entered-slip amounts only. Classify manual 12000 additions and complete any additional credit/subset amounts separately.');
 const stale=staleComponents(d,groups,available);if(stale.length)blockers.push(stale.length+' included HSBC component(s) changed or cannot be checked; refresh/reselect before applying.');
 if(slips.length&&d.contributions.some(c=>c.included&&c.kind==='MANUAL')&&!d.slipReviewConfirmed)blockers.push('Review legacy/manual components for amounts already included on slips, then confirm the duplicate-review checkbox.');
 for(const k of Object.keys(totals))totals[k]=Math.round(totals[k]*100)/100;
 return {totals,rows,blockers:[...new Set(blockers)],notices:[...new Set(notices)],slips};
}
function investmentBasis(d,groups=[],available=false){return 'INV2:'+hash({slips:(d.slips||[]).filter(s=>['T5','T3'].includes(s.type)),components:d.contributions.filter(c=>c.included),duplicateReview:!!d.slipReviewConfirmed,stale:staleComponents(d,groups,available).map(c=>c.id)});}
function slipLabel(s){return s.type+' / '+s.issuer+(s.account?' / '+s.account:'')+(s.reference?' / '+s.reference:'');}


function employmentSummary(d){
 const slips=activeSlips(d).filter(s=>s.type==='T4'),totals={'10100':0,'43700':0,'20700':0,'21200':0,cpp:0,cpp2:0,qpp:0,qpp2:0,ei:0,donations:0,pensionAdjustment:0},blockers=[],seen=new Set();
 for(const s of slips){const k=JSON.stringify([s.issuer.trim().toUpperCase(),s.account.trim().toUpperCase(),s.reference.trim().toUpperCase()]);if(seen.has(k))blockers.push('Possible duplicate active T4: '+s.issuer);seen.add(k);blockers.push(...slipIssues(s).map(i=>s.issuer+': '+i));for(const [target,box] of Object.entries({'10100':'14','43700':'22','20700':'20','21200':'44',cpp:'16',cpp2:'16A',qpp:'17',qpp2:'17A',ei:'18',donations:'46',pensionAdjustment:'52'}))totals[target]+=s.boxes[box]??0;}
 for(const k of Object.keys(totals))totals[k]=Math.round(totals[k]*100)/100;
 return {slips,totals,blockers:[...new Set(blockers)]};
}
const employmentBasis=d=>'EMP3:'+hash((d.slips||[]).filter(s=>s.type==='T4'));
function t4aSummary(d){
 const slips=activeSlips(d).filter(s=>s.type==='T4A');
 const totals={pension:0,otherIncome:0,scholarships:0,selfEmployed:0,otherEmployment:0,taxDeducted:0,healthPremiums:0};
 const blockers=[],seen=new Set();
 for(const s of slips){
  const k=JSON.stringify([s.issuer.trim().toUpperCase(),s.account.trim().toUpperCase(),s.reference.trim().toUpperCase()]);
  if(seen.has(k))blockers.push('Possible duplicate active T4A: '+s.issuer);
  seen.add(k);
  blockers.push(...slipIssues(s).map(i=>s.issuer+': '+i));
  const b=c=>s.boxes[c]??0;
  let b105=s.boxes['105'];
  if((b105===null||b105===undefined)&&Array.isArray(s.customBoxes)){
   const cb=s.customBoxes.find(x=>/^0*105$/i.test(String(x?.box||'').trim())&&Number.isFinite(x.amount));
   if(cb)b105=cb.amount;
  }
  totals.pension+=b('016')+b('024')+b('194');
  totals.otherIncome+=b('018')+b('026')+b('027')+b('028')+b('130')+b('200');
  totals.scholarships+=b105??0;
  totals.selfEmployed+=b('020')+b('048');
  totals.otherEmployment+=b('107')+b('117')+b('150');
  totals.taxDeducted+=b('022');
  totals.healthPremiums+=b('135');
 }
 for(const k of Object.keys(totals))totals[k]=Math.round(totals[k]*100)/100;
 return {slips,totals,blockers:[...new Set(blockers)]};
}
function t2202Summary(d){
 const slips=activeSlips(d).filter(s=>s.type==='T2202');
 const totals={tuition:0,partTimeMonths:0,fullTimeMonths:0,transfer:0};
 const blockers=[],seen=new Set();
 for(const s of slips){
  const k=JSON.stringify([s.issuer.trim().toUpperCase(),s.account.trim().toUpperCase(),s.reference.trim().toUpperCase()]);
  if(seen.has(k))blockers.push('Possible duplicate active T2202: '+s.issuer);
  seen.add(k);
  blockers.push(...slipIssues(s).map(i=>s.issuer+': '+i));
  const b=c=>s.boxes[c]??0;
  totals.tuition+=b('A');
  totals.partTimeMonths+=b('B');
  totals.fullTimeMonths+=b('C');
  totals.transfer+=b('TRANSFER');
 }
 for(const k of Object.keys(totals))totals[k]=Math.round(totals[k]*100)/100;
 return {slips,totals,blockers:[...new Set(blockers)]};
}
function tuitionCfStorageKey_(d){
 return 't1TuitionCF:'+String(d?.taxpayer?.id||'patrick').toLowerCase()+':'+Number(d?.year||2025);
}
function readTuitionCf_(d){
 try{
  const raw=localStorage.getItem(tuitionCfStorageKey_(d));
  if(!raw)return '';
  return String(raw);
 }catch(e){return '';}
}
function saveTuitionCf_(d,val){
 try{
  localStorage.setItem(tuitionCfStorageKey_(d),String(val??''));
 }catch(e){}
}
function computeTuitionCarryforward_(d){
 if(!d)return {priorCf:0,currentTuition:0,totalAvailable:0,used32300:0,transferRaw:0,transferEffective:0,outstanding:0};
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 const rawPrior=readTuitionCf_(d).trim().replace(/,/g,'');
 const priorCf=rawPrior!==''&&Number.isFinite(Number(rawPrior))&&Number(rawPrior)>=0?r2(Number(rawPrior)):0;
 const t2202=t2202Summary(d);
 const currentTuition=r2(t2202.totals.tuition);
 const totalAvailable=r2(priorCf+currentTuition);
 const used32300=r2(Math.max(0,Number(d.lines?.['32300']?.amount)||0));
 const usedFromCurrent=Math.max(0,r2(used32300-priorCf));
 const transferRaw=r2(t2202.totals.transfer);
 const maxTransferable=Math.max(0,r2(Math.min(5000,currentTuition-usedFromCurrent)));
 const transferEffective=r2(Math.min(transferRaw,maxTransferable));
 const outstanding=r2(Math.max(0,totalAvailable-used32300-transferEffective));
 return {priorCf,currentTuition,totalAvailable,used32300,transferRaw,transferEffective,maxTransferable,outstanding};
}
function t2202Tab(){
 const x=t2202Summary(draft);
 const t13010Calc=compute13010ForDraft_(draft)||{taxable:0};
 const cf=computeTuitionCarryforward_(draft);
 const priorRaw=readTuitionCf_(draft);
 return `<section><h4>T2202 Tuition &amp; Enrolment summary (Schedule 11 support)</h4><p>Federal tuition tax credits are claimed via <strong>Schedule 11</strong> (Line 32300 for the student, or Line 32400 when transferred from a spouse/child). Full-time and part-time months determine whether T4A Box 105 scholarships are exempt. Review these totals before updating Step 4.</p>${x.blockers.length?`<div class="t1-warning"><strong>Resolve before relying on these totals:</strong><ul>${x.blockers.map(b=>`<li>${esc(b)}</li>`).join('')}</ul></div>`:''}<div class="t1-scroll"><table><thead><tr><th>T2202 field</th><th>Destination / purpose</th><th class="num">Total</th></tr></thead><tbody><tr><td>Eligible tuition fees (Box A)</td><td>Schedule 11 / Line 32300 support</td><td class="num">CAD ${fmt(x.totals.tuition)}</td></tr><tr><td>Part-time months (Box B)</td><td>Enrolment reference (max 12/year)</td><td class="num">${x.totals.partTimeMonths}</td></tr><tr><td>Full-time months (Box C)</td><td>Enrolment reference / T4A Box 105 exemption</td><td class="num">${x.totals.fullTimeMonths}</td></tr><tr><td>Designated transfer (TRANSFER)</td><td>Line 32400 on parent's return (cached for ${draft.year}; max $5,000/child)</td><td class="num">CAD ${fmt(x.totals.transfer)}</td></tr><tr><td>Calculated Line 13010 (from T4A b105 + T2202)</td><td>Taxable scholarships → Total income (15000)</td><td class="num">CAD ${fmt(t13010Calc.taxable)}</td></tr></tbody></table></div>
 <h5 style="margin:.75rem 0 .35rem">Schedule 11 — Unused Federal Tuition Carryforward (${draft.year})</h5>
 <div class="t1-scroll"><table><thead><tr><th>Item</th><th>Notes</th><th class="num">Amount (CAD)</th></tr></thead><tbody>
  <tr><td>Prior-year unused federal tuition carryforward</td><td><small>From ${draft.year-1} Notice of Assessment (auto-saved in browser)</small></td><td class="num"><input data-tuition-cf inputmode="decimal" value="${esc(priorRaw)}" placeholder="0.00" style="width:7.5rem" aria-label="Prior-year unused federal tuition carryforward"></td></tr>
  <tr><td>+ Current-year eligible tuition (T2202 Box A)</td><td><small>From included T2202 slips above</small></td><td class="num">${fmt(cf.currentTuition)}</td></tr>
  <tr><td>= Total tuition available</td><td><small>Prior-year carryforward + Box A</small></td><td class="num"><strong>${fmt(cf.totalAvailable)}</strong></td></tr>
  <tr><td>− Claimed on this return (Line 32300)</td><td><small>Prior-year carryforward is used first</small></td><td class="num">${fmt(cf.used32300)}</td></tr>
  <tr><td>− Transferred to parent/spouse (TRANSFER)</td><td><small>Capped at lesser of $5,000 or unused Box A ($${fmt(cf.maxTransferable)})</small></td><td class="num">${fmt(cf.transferEffective)}${cf.transferRaw>cf.transferEffective?` <small>(entered $${fmt(cf.transferRaw)})</small>`:''}</td></tr>
  <tr><td><strong>= Outstanding tuition to carry forward to ${draft.year+1}</strong></td><td><small>Schedule 11 unused federal tuition balance</small></td><td class="num"><strong>CAD ${fmt(cf.outstanding)}</strong></td></tr>
 </tbody></table></div>
 <div class="t1-controls" style="margin-top:.5rem"><button type="button" data-action="prefill-single" data-code="13010">Apply Line 13010 ($${fmt(t13010Calc.taxable)})</button><button type="button" data-action="step" data-index="3">Go to Step 4 (Lines 32300 / 32400) →</button></div></section>`;
}
function t4aTab(){
 const x=t4aSummary(draft);
 const c13010=compute13010ForDraft_(draft)||{taxable:0};
 return `<section><h4>T4A supporting summary (manual line entry)</h4><p>T4A boxes map to different T1 lines depending on income type and eligibility. Review these subtotals and enter the supported amounts on the corresponding T1 lines (or in <em>Other Income</em> / <em>Medical Expenses</em>). Use <strong>+ Add box</strong> for any unlisted CRA T4A box code.</p>${x.blockers.length?`<div class="t1-warning"><strong>Resolve before relying on these subtotals:</strong><ul>${x.blockers.map(b=>`<li>${esc(b)}</li>`).join('')}</ul></div>`:''}<div class="t1-scroll"><table><thead><tr><th>T4A category / boxes</th><th>Suggested T1 line / schedule</th><th class="num">CAD subtotal</th></tr></thead><tbody><tr><td>Pension, annuities, PRPP (016, 024, 194)</td><td>Line 11500 (review eligibility)</td><td class="num">${fmt(x.totals.pension)}</td></tr><tr><td>Other income, lump sums, retiring allowances, grants (018, 026, 027, 028, 130, 200)</td><td>Line 13000</td><td class="num">${fmt(x.totals.otherIncome)}</td></tr><tr><td>Scholarships, fellowships, bursaries, grants (105)</td><td>Line 13010 (auto-calculated using T2202)</td><td class="num">${fmt(x.totals.scholarships)}</td></tr><tr><td><strong>Calculated Line 13010 (after T2202 exemption)</strong></td><td>Taxable scholarships → Total income (15000)</td><td class="num"><strong>${fmt(c13010.taxable)}</strong></td></tr><tr><td>Self-employed commissions / fees for services (020, 048)</td><td>Form T2125 (13500 / 13700)</td><td class="num">${fmt(x.totals.selfEmployed)}</td></tr><tr><td>Wage-loss, loan benefits, labour adjustment (107, 117, 150)</td><td>Line 10400 (review box 150)</td><td class="num">${fmt(x.totals.otherEmployment)}</td></tr><tr><td>Income tax deducted (022)</td><td>Line 43700 (add to T4/T4E withholding)</td><td class="num">${fmt(x.totals.taxDeducted)}</td></tr><tr><td>Private health-plan premiums (135)</td><td>Medical Expenses worksheet (Line 33200)</td><td class="num">${fmt(x.totals.healthPremiums)}</td></tr></tbody></table></div><div class="t1-controls" style="margin-top:.5rem"><button type="button" data-action="prefill-single" data-code="13010">Apply Line 13010 ($${fmt(c13010.taxable)})</button></div></section>`;
}
function validateDispositions(d){
 if(d.dispositions===undefined)return;if(!Array.isArray(d.dispositions)||d.dispositions.length>300)throw Error('Invalid T5008 transaction list.');
 const allowed=['id','issuer','account','source','reference','state','replaces','included','date','security','isin','quantity','currency','reportedCost','reportedProceeds','reviewedAcbCad','proceedsCad','sellingCostsCad','proceedsBasis','classification','confirmed','acbConfirmed','fxConfirmed','ownershipConfirmed','overlapReviewed','matchedImportKey','overlapNote','note'];
 const ids=new Set();for(const r of d.dispositions){
  if(!r||Object.keys(r).some(k=>!allowed.includes(k))||typeof r.id!=='string'||!r.id||r.id.length>200||ids.has(r.id))throw Error('Invalid/duplicate T5008 identity.');ids.add(r.id);
  for(const k of ['issuer','account','source','reference','replaces','date','security','isin','currency','matchedImportKey','overlapNote','note'])if(typeof r[k]!=='string'||r[k].length>(['note','overlapNote'].includes(k)?6000:300))throw Error('Invalid T5008 text field: '+k);
  if(!r.issuer.trim()||!['IBKR','HSBC','OTHER'].includes(r.source)||!['ORIGINAL','AMENDED','CANCELLED'].includes(r.state)||!['GROSS','NET'].includes(r.proceedsBasis)||!['CAPITAL','INCOME','REVIEW'].includes(r.classification)||!(/^[A-Z]{3}$/).test(r.currency))throw Error('Invalid T5008 metadata.');
  if(r.date){const parsed=new Date(r.date+'T12:00:00Z');if(!(/^\d{4}-\d{2}-\d{2}$/).test(r.date)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==r.date||Number(r.date.slice(0,4))!==d.year)throw Error('T5008 date must be valid and in the selected tax year.');}
  for(const k of ['included','confirmed','acbConfirmed','fxConfirmed','ownershipConfirmed','overlapReviewed'])if(typeof r[k]!=='boolean')throw Error('Invalid T5008 confirmation flag.');
  for(const k of ['quantity','reportedCost','reportedProceeds','reviewedAcbCad','proceedsCad','sellingCostsCad'])if(r[k]!==null&&(!Number.isFinite(r[k])||r[k]<0||r[k]>1e12||(k!=='quantity'&&Math.abs(r[k]*100-Math.round(r[k]*100))>.001)))throw Error('Invalid T5008 number: '+k);
  if(r.state==='AMENDED'&&!r.replaces||r.state!=='AMENDED'&&r.replaces)throw Error('Invalid T5008 amendment reference.');
  if(r.confirmed&&dispositionStructuralIssues(r).length)throw Error('Resolve T5008 review fields before marking confirmed: '+dispositionStructuralIssues(r).join('; '));
 }
 for(const r of d.dispositions){const seen=new Set([r.id]);let current=r;while(current.replaces){const parent=d.dispositions.find(p=>p.id===current.replaces);if(!parent||seen.has(parent.id))throw Error('Missing/circular T5008 amendment reference.');if(parent.issuer.trim().toUpperCase()!==r.issuer.trim().toUpperCase()||parent.account.trim().toUpperCase()!==r.account.trim().toUpperCase()||parent.source!==r.source)throw Error('T5008 amendment must match earlier broker/source/account.');seen.add(parent.id);current=parent;}}
}
function dispositionStructuralIssues(r){const out=[];
 if(!r.date||!r.security.trim()||!r.account.trim()||r.quantity===null||r.quantity<=0)out.push('date, security, account and positive quantity required');
 if(!r.confirmed)out.push('final transaction review not confirmed');if(!r.acbConfirmed)out.push('independent CAD ACB not confirmed');if(!r.fxConfirmed)out.push('CAD conversion/proceeds not confirmed');if(!r.ownershipConfirmed)out.push('taxpayer and taxable account not confirmed');if(!r.overlapReviewed)out.push('overlap with imported broker sales not reviewed');
 if(r.classification==='REVIEW')out.push('capital/income classification unresolved');
 if([r.reviewedAcbCad,r.proceedsCad,r.sellingCostsCad].some(v=>v===null))out.push('reviewed CAD ACB, CAD proceeds and explicit selling costs required');
 if(r.proceedsBasis==='NET'&&r.sellingCostsCad!==null&&r.sellingCostsCad!==0)out.push('NET proceeds already include costs: additional selling costs must be zero');return out;
}
function activeDispositions(d){const all=d.dispositions||[],items=all.filter(r=>r.included&&r.state!=='CANCELLED'),replaced=new Set();for(const r of items){let current=r;const seen=new Set();while(current?.replaces&&!seen.has(current.replaces)){seen.add(current.replaces);replaced.add(current.replaces);current=all.find(x=>x.id===current.replaces);}}return items.filter(r=>!replaced.has(r.id));}
function capitalImportKey(r){return hash({source:String(r.source||r._source||'').toUpperCase(),account:String(r.account||r.accountId||''),date:String(r.date||'').slice(0,10),security:String(r.symbol||'').toUpperCase(),qty:r.qtySold??r.quantity??null,proceeds:r.proceedsCad??null,acb:r.acbCad??null,reference:r.raw?.reference||r.reference||''});}
function matchingCapitalSales(r,snap){return (snap?.capitalSales||[]).filter(x=>String(x.source||x._source||'').toUpperCase()===r.source&&String(x.account||x.accountId||'')===r.account&&String(x.date||'').slice(0,10)===r.date&&(String(x.symbol||'').toUpperCase()===r.security.trim().toUpperCase()||r.isin&&String(x.raw?.isin||'').toUpperCase()===r.isin.trim().toUpperCase()));}
function dispositionIssues(r,snap,d){const out=dispositionStructuralIssues(r),imports=snap?.capitalSales||[];
 if(r.matchedImportKey&&(!snap||snap.capitalError||!imports.some(x=>capitalImportKey(x)===r.matchedImportKey)))out.push('linked imported sale is unavailable or changed; refresh and re-review');
 const match=imports.find(x=>capitalImportKey(x)===r.matchedImportKey);
 if(match&&(String(match.source||match._source||'').toUpperCase()!==r.source||String(match.account||match.accountId||'')!==r.account))out.push('linked sale belongs to a different source/account');
 if(match&&(!matchingCapitalSales(r,snap).some(x=>capitalImportKey(x)===r.matchedImportKey)||(Number.isFinite(match.qtySold)&&r.quantity!==null&&Math.abs(match.qtySold-r.quantity)>1e-8))&&!r.overlapNote.trim())out.push('linked sale date/security/quantity differs; document the reconciliation');
 if(!r.matchedImportKey&&matchingCapitalSales(r,snap).length&&!r.overlapNote.trim())out.push('possible imported match: link it or explain why it is not the same sale');
 if(snap&&d){const p=resolveSettings(snap.records||[],d.year,r.source,r.account);if(p.registration&&p.registration!=='NON_REGISTERED'&&!['UNCONFIRMED','OTHER_REVIEW'].includes(p.registration))out.push('account is confirmed registered; exclude from this taxable-sales review');if(p.owner&&p.owner.trim().toLowerCase()!==d.taxpayer.name.trim().toLowerCase())out.push('account owner differs from selected taxpayer');}
 return [...new Set(out)];
}
function dispositionGain(r){if([r.proceedsCad,r.reviewedAcbCad,r.sellingCostsCad].some(v=>!Number.isFinite(v))||r.proceedsBasis==='NET'&&r.sellingCostsCad!==0)return null;return Math.round((r.proceedsCad-r.reviewedAcbCad-(r.proceedsBasis==='GROSS'?r.sellingCostsCad:0))*100)/100;}
function dispositionSummary(d,snap){const active=activeDispositions(d),rows=[],blockers=[],groups=new Map(),counts=new Map(),links=new Map();
 const identity=r=>JSON.stringify([r.source,r.issuer.trim().toUpperCase(),r.account,r.reference.trim()||[r.date,r.security,r.quantity,r.reportedProceeds].join('|')]);
 for(const r of active){const key=identity(r);counts.set(key,(counts.get(key)||0)+1);if(r.matchedImportKey)links.set(r.matchedImportKey,(links.get(r.matchedImportKey)||0)+1);}
 for(const r of active){const issues=dispositionIssues(r,snap,d);if(counts.get(identity(r))>1)issues.push('possible duplicate active T5008 transaction');if(r.matchedImportKey&&links.get(r.matchedImportKey)>1)issues.push('same imported sale linked more than once');blockers.push(...issues.map(s=>r.issuer+' / '+r.security+': '+s));const gain=dispositionGain(r);rows.push({record:r,gain,issues});
 if(!issues.length&&r.classification==='CAPITAL'){const id=r.source+' / '+r.account;if(!groups.has(id))groups.set(id,{account:id,proceeds:0,acb:0,expenses:0,gain:0,count:0});const g=groups.get(id);g.proceeds+=r.proceedsCad;g.acb+=r.reviewedAcbCad;g.expenses+=r.proceedsBasis==='GROSS'?r.sellingCostsCad:0;g.gain+=gain;g.count++;}}
 for(const g of groups.values())for(const k of ['proceeds','acb','expenses','gain'])g[k]=Math.round(g[k]*100)/100;
 return {rows,groups:[...groups.values()],blockers:[...new Set(blockers)]};
}


function validateBenefits(d){for(const s of d.slips||[]){if(s.type!=='T4E')continue;const v=s.boxes;if(v['7']!==null&&v['7']!==undefined&&![0,30].includes(v['7']))throw Error('T4E box 7 is a percentage: enter 0 or 30.');if(s.confirmed&&s.included&&s.state!=='CANCELLED'){if(v['14']==null)throw Error('A confirmed T4E requires box 14 (explicit zero is allowed).');if((v['18']||0)>v['14'])throw Error('T4E tax-exempt box 18 exceeds total benefits in box 14.');}}}
const benefitsBasis=d=>'EI4:'+hash((d.slips||[]).filter(s=>s.type==='T4E'));
const withholdingBasis=d=>'WITH4:'+hash({slips:(d.slips||[]).filter(s=>['T4','T4E'].includes(s.type)),province:d.province,provinceConfirmed:d.provinceConfirmed});
function benefitsSummary(d){const slips=activeSlips(d).filter(s=>s.type==='T4E'),totals={'11900':0,'23200':0,'25600':0,withheld:0,quebecTax:0},blockers=[],seen=new Set();for(const s of slips){const k=JSON.stringify([s.issuer.trim().toUpperCase(),s.account.trim().toUpperCase(),s.reference.trim().toUpperCase()]);if(seen.has(k))blockers.push('Possible duplicate active T4E: '+s.issuer);seen.add(k);blockers.push(...slipIssues(s).map(x=>s.issuer+': '+x));if(s.boxes['14']==null)blockers.push('T4E '+s.issuer+': box 14 required.');if((s.boxes['18']||0)>(s.boxes['14']||0))blockers.push('T4E box 18 exceeds box 14.');totals['11900']+=(s.boxes['14']||0)-(s.boxes['18']||0);totals['23200']+=s.boxes['30']||0;totals['25600']+=s.boxes['21']||0;totals.withheld+=(s.boxes['22']||0)+(s.boxes['24']||0);totals.quebecTax+=s.boxes['23']||0;}
 if(totals.quebecTax&&(!d.provinceConfirmed||!d.province))blockers.push('Confirm year-end province before assigning T4E box 23.');if(d.provinceConfirmed&&d.province&&d.province!=='QC')totals.withheld+=totals.quebecTax;for(const k of Object.keys(totals))totals[k]=Math.round(totals[k]*100)/100;return {slips,totals,blockers:[...new Set(blockers)]};}
function freshSchedule3(){return {version:1,rows:[],coverageConfirmed:false,overlapConfirmed:false,scopeConfirmed:false,note:''};}
function scheduleState(d){return d.schedule3||freshSchedule3();}
const S3_NUMBERS=['proceeds','acb','expenses','capitalAmount','adjustment'];
function validateSchedule3(d){if(d.schedule3===undefined)return;const c=d.schedule3;if(!c||Array.isArray(c)||Object.keys(c).some(k=>!['version','rows','coverageConfirmed','overlapConfirmed','scopeConfirmed','note'].includes(k))||c.version!==1||!Array.isArray(c.rows)||c.rows.length>300||['coverageConfirmed','overlapConfirmed','scopeConfirmed'].some(k=>typeof c[k]!=='boolean')||typeof c.note!=='string'||c.note.length>6000)throw Error('Invalid Schedule 3 settings.');const ids=new Set();const allowed=['id','origin','ref','source','account','label','acquisitionYear','date','proceeds','acb','expenses','capitalAmount','adjustment','reason','included','reviewed','upstreamHash','linkedImportKey'];for(const r of c.rows){if(!r||Object.keys(r).some(k=>!allowed.includes(k))||['id','origin','ref','source','account','label','acquisitionYear','date','reason','upstreamHash','linkedImportKey'].some(k=>typeof r[k]!=='string'||r[k].length>(k==='reason'?6000:300))||!r.id||ids.has(r.id)||!['IMPORT','T5008','SLIP','MANUAL'].includes(r.origin)||typeof r.included!=='boolean'||typeof r.reviewed!=='boolean')throw Error('Invalid/duplicate Schedule 3 row.');ids.add(r.id);for(const k of S3_NUMBERS)if(r[k]!==null&&(!Number.isFinite(r[k])||Math.abs(r[k])>1e12||Math.abs(r[k]*100-Math.round(r[k]*100))>.001||['proceeds','acb','expenses'].includes(k)&&r[k]<0))throw Error('Invalid Schedule 3 amount: '+k);if(r.adjustment===null)throw Error('Schedule 3 adjustment must be explicit (zero if none).');if(r.origin!=='MANUAL'&&(!r.ref||!r.upstreamHash))throw Error('Schedule 3 source reference is required.');if(r.origin==='MANUAL'&&(r.ref||r.upstreamHash||r.linkedImportKey))throw Error('Manual Schedule 3 rows cannot impersonate source links.');if(r.origin==='SLIP'&&[r.proceeds,r.acb,r.expenses].some(v=>v!==null)||r.origin!=='SLIP'&&r.capitalAmount!==null)throw Error('Invalid Schedule 3 row amount layout.');if(r.acquisitionYear&&!(/^\d{4}$/.test(r.acquisitionYear)&&Number(r.acquisitionYear)>=1800&&Number(r.acquisitionYear)<=d.year)&&r.acquisitionYear!=='Various')throw Error('Enter an acquisition year no later than the tax year, or Various.');if(r.date){const t=new Date(r.date+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(t.getTime())||t.toISOString().slice(0,10)!==r.date||Number(r.date.slice(0,4))!==d.year)throw Error('Schedule 3 disposition date must be in the selected year.');}if(r.reviewed&&scheduleRowIssues(r).length)throw Error('Resolve Schedule 3 row before confirming: '+scheduleRowIssues(r).join('; '));}}
function scheduleRowIssues(r){const out=[];if(!r.reviewed)out.push('row not reviewed');if(!r.label.trim())out.push('description required');if(r.origin==='SLIP'){if(r.capitalAmount===null)out.push('slip capital gain required');}else{if(!r.source.trim()||!r.account.trim()||!r.date||!r.acquisitionYear)out.push('source/account/disposition date/acquisition year required');if([r.proceeds,r.acb,r.expenses].some(v=>v===null))out.push('CAD proceeds, ACB and explicit expenses required');}if(r.adjustment&&!r.reason.trim())out.push('adjustment requires evidence/reason');return out;}
function scheduleRowGain(r){const cents=v=>Math.round(v*100);if(r.origin==='SLIP')return r.capitalAmount===null?null:(cents(r.capitalAmount)+cents(r.adjustment))/100;if([r.proceeds,r.acb,r.expenses].some(v=>v===null))return null;return (cents(r.proceeds)-cents(r.acb)-cents(r.expenses)+cents(r.adjustment))/100;}
function scheduleCandidates(d,snap){const list=[],occurrences=new Map();const shape={origin:'',ref:'',source:'',account:'',label:'',acquisitionYear:'',date:'',proceeds:null,acb:null,expenses:null,capitalAmount:null,adjustment:0,reason:'',included:true,reviewed:false,upstreamHash:'',linkedImportKey:''};
 for(const x of snap?.capitalSales||[]){if(String(x.date||'').slice(0,4)!==String(d.year)||x.forecast||x.includeInTotals===false)continue;const source=String(x.source||x._source||'').toUpperCase(),account=String(x.account||x.accountId||''),p=resolveSettings(snap.records||[],d.year,source,account),issues=[];if(snap.capitalError)issues.push('capital calculation unavailable');if(String(p.owner||'').trim().toLowerCase()!==d.taxpayer.name.trim().toLowerCase()||p.registration!=='NON_REGISTERED')issues.push('confirm selected taxpayer ownership and NON_REGISTERED account first');if(!Number.isFinite(x.proceedsCad)||x.proceedsCad<0||!Number.isFinite(x.acbCad)||x.acbCad<0)issues.push('CAD proceeds/ACB unavailable');if(x.outlaysCad)issues.push('unexpected imported outlays: reconcile externally before entry');if(Number.isFinite(x.gainCad)&&Number.isFinite(x.proceedsCad)&&Number.isFinite(x.acbCad)&&Math.abs(x.gainCad-(x.proceedsCad-x.acbCad))>.02)issues.push('imported gain does not reconcile to net proceeds minus ACB');const base=hash({source,account,date:String(x.date||'').slice(0,10),symbol:String(x.symbol||''),quantity:x.qtySold??x.quantity??null,identity:String(x.raw?.id||x.raw?.reference||x.raw?.statementKey||x.reference||'')}),ordinal=occurrences.get(base)||0;occurrences.set(base,ordinal+1);const ref=base+':'+ordinal,r={...shape,origin:'IMPORT',ref,source,account,label:String(x.symbol||'Security'),date:String(x.date||'').slice(0,10),proceeds:Number.isFinite(x.proceedsCad)?Math.round(x.proceedsCad*100)/100:null,acb:Number.isFinite(x.acbCad)?Math.round(x.acbCad*100)/100:null,expenses:0,linkedImportKey:capitalImportKey(x)};r.upstreamHash=hash({r,rawCad:[x.proceedsCad,x.acbCad,x.gainCad],quantity:x.qtySold??null,owner:p.owner,registration:p.registration,issues});list.push({row:r,issues,label:source+' / '+account+' / '+r.date+' / '+r.label});}
 const ds=dispositionSummary(d,snap);for(const x of ds.rows){const v=x.record;if(v.classification!=='CAPITAL')continue;const r={...shape,origin:'T5008',ref:v.id,source:v.source,account:v.account,label:v.security,date:v.date,proceeds:v.proceedsCad,acb:v.reviewedAcbCad,expenses:v.proceedsBasis==='GROSS'?v.sellingCostsCad:0,linkedImportKey:v.matchedImportKey};r.upstreamHash=hash(v);list.push({row:r,issues:x.issues,label:'T5008 / '+v.source+' / '+v.account+' / '+v.security});}
 for(const x of activeSlips(d)){const box=x.type==='T3'?'21':x.type==='T5'?'18':null;if(!box||!x.boxes[box])continue;const r={...shape,origin:'SLIP',ref:x.id,source:x.type,account:x.account,label:x.type+' '+x.issuer+' box '+box,capitalAmount:x.boxes[box]};r.upstreamHash=hash(x);list.push({row:r,issues:slipIssues(x),label:r.label});}return list;}
function scheduleSummary(d,snap){const c=scheduleState(d),available=scheduleCandidates(d,snap),out=[],rows=[],seen=new Set(),imports=new Set(c.rows.filter(r=>r.included&&r.origin==='IMPORT').map(r=>r.linkedImportKey||r.ref));let cents=0;
 if(!c.coverageConfirmed)out.push('Confirm complete capital source coverage, or explicitly no applicable amounts.');if(!c.overlapConfirmed)out.push('Confirm duplicate/overlap reconciliation.');if(!c.scopeConfirmed)out.push('Confirm ordinary capital treatment and review of special Schedule 3 cases.');const rate=d.year>=2021&&d.year<=2025?.5:null;if(rate===null)out.push('Automatic inclusion calculation is verified only for 2021–2025 ordinary capital amounts; use the correct year-specific external Schedule 3 for this year.');
 for(const r of c.rows.filter(r=>r.included)){const issues=scheduleRowIssues(r),source=available.find(x=>x.row.origin===r.origin&&x.row.ref===r.ref);if(r.origin!=='MANUAL'){const k=r.origin+':'+r.ref;if(seen.has(k))issues.push('same source accepted more than once');seen.add(k);if(!source)issues.push('source unavailable/excluded; refresh or remove this row');else{if(r.upstreamHash!==source.row.upstreamHash)issues.push('source changed; refresh this row and review again');issues.push(...source.issues);if(['source','account','label','date','linkedImportKey',...S3_NUMBERS].some(k=>r[k]!==source.row[k])&&!r.reason.trim())issues.push('edited source values require evidence/reason');}}
 if(r.origin==='T5008'){if(r.linkedImportKey&&imports.has(r.linkedImportKey))issues.push('same disposition included as imported sale AND T5008; exclude one representation');const v=(d.dispositions||[]).find(x=>x.id===r.ref);if(v&&!v.matchedImportKey&&matchingCapitalSales(v,snap).some(x=>imports.has(capitalImportKey(x))))issues.push('possible imported/T5008 overlap: select one representation');}
 const gain=scheduleRowGain(r);if(gain===null)issues.push('gain unavailable');else cents+=Math.round(gain*100);out.push(...issues.map(x=>r.label+': '+x));rows.push({record:r,gain,issues:[...new Set(issues)]});}
 if(!Number.isSafeInteger(cents)||Math.abs(cents)>1e14)out.push('Schedule total exceeds the supported amount range.');const raw=cents/100,taxable=rate===null?null:Math.round(Math.max(0,cents)*rate)/100,loss=rate===null?null:Math.round(Math.max(0,-cents)*rate)/100;return {rows,blockers:[...new Set(out)],raw,rate,taxable,loss};}
function scheduleBasis(d,snap){const c=scheduleState(d),sources=scheduleCandidates(d,snap);return 'S34:'+hash({year:d.year,taxpayer:d.taxpayer,config:c,live:c.rows.filter(r=>r.included&&r.origin!=='MANUAL').map(r=>{const x=sources.find(x=>x.row.origin===r.origin&&x.row.ref===r.ref);return [r.origin,r.ref,x?.row.upstreamHash||'UNAVAILABLE',x?.issues||[]];})});}


function planT5008FilingSelection(d, snap, reference) {
  const candidate = scheduleCandidates(d, snap).find(
    x => x.row.origin === 'T5008' && x.row.ref === reference
  );
  if (!candidate || candidate.issues.length) {
    throw Error(candidate?.issues.join('; ') || 'Reviewed T5008 source unavailable.');
  }
  const transaction = activeDispositions(d).find(x => x.id === reference);
  const key = transaction?.matchedImportKey;
  const warnings = [];

  const matches = key ? (snap?.capitalSales || []).filter(x => capitalImportKey(x) === key) : [];
  const imported = matches.length === 1 ? matches[0] : null;
  const exact = !!(imported && matchingCapitalSales(transaction, snap).includes(imported) &&
    Number.isFinite(imported.qtySold) && Number.isFinite(transaction.quantity) &&
    Math.abs(imported.qtySold - transaction.quantity) <= 1e-8);
  if (!exact) warnings.push('MANUAL RECONCILIATION: no exact one-to-one imported-sale link. No imported rows will be excluded automatically. Exclude any overlapping imported/manual rows before approving Schedule 3.');

  const next = JSON.parse(JSON.stringify(d));
  const config = next.schedule3 || (next.schedule3 = freshSchedule3());
  const old = config.rows.filter(x => x.origin === 'T5008' && x.ref === reference);
  if (old.length > 1) throw Error('Resolve duplicate accepted T5008 rows first.');

  const excluded = [];
  for (const row of config.rows) {
    if (exact && row.origin === 'IMPORT' && row.included &&
        (row.linkedImportKey || row.ref) === key) {
      excluded.push({id: row.id, label: row.label, proceeds: row.proceeds, acb: row.acb});
      row.included = false;
    }
  }

  const annotation = 'Filing source: reviewed T5008. Source reference: ' + reference +
    (exact ? '. Exact imported-sale link reviewed; matching included import rows excluded.' : '. Manual overlap reconciliation required; no automatic import exclusions.');
  const previousReason = old[0]?.reason || '';
  const reason = previousReason.includes(annotation) ? previousReason : [previousReason, annotation].filter(Boolean).join('\n');
  if (reason.length > 6000) throw Error('Shorten the existing evidence note before continuing.');

  const selected = {
    ...candidate.row,
    id: old[0]?.id || 's3:t5008:' + reference,
    acquisitionYear: old[0]?.acquisitionYear || '',
    reason,
    included: true,
    reviewed: false
  };
  config.rows = config.rows.filter(x => !(x.origin === 'T5008' && x.ref === reference));
  config.rows.unshift(selected);

  config.coverageConfirmed = false;
  config.overlapConfirmed = false;
  config.scopeConfirmed = false;
  validateDraft(next);
  return {draft: next, selected, excluded, replaced: old[0] || null, warnings, exact};
}


function t3OtherIncomeBasis(d){
 return 'T3O1:'+hash({year:d.year,taxpayer:d.taxpayer,slips:(d.slips||[]).filter(s=>s.type==='T3')});
}
function t3OtherIncomeSummary(d){
 const slips=activeSlips(d).filter(s=>s.type==='T3'),rows=[],blockers=[],seen=new Set();
 let cents=0;
 for(const s of slips){
  const key=JSON.stringify([s.issuer.trim().toUpperCase(),s.account.trim().toUpperCase(),s.reference.trim().toUpperCase()]);
  if(seen.has(key))blockers.push('Possible duplicate included T3: '+s.issuer);seen.add(key);
  blockers.push(...slipIssues(s).map(x=>s.issuer+': '+x));
  const box26=s.boxes['26']??0,box31=s.boxes['31']??0;
  if(!Number.isFinite(box26)||!Number.isFinite(box31)||box26<0||box31<0){blockers.push(s.issuer+': invalid box26/31 amount.');continue;}
  if(box31>box26)blockers.push(s.issuer+': box31 exceeds box26. Check both boxes before applying.');
  const amountCents=Math.round(box26*100)-Math.round(box31*100);
  cents+=amountCents;rows.push({id:s.id,label:slipLabel(s),box26,box31,amount:amountCents/100});
 }
 if(!Number.isSafeInteger(cents)||Math.abs(cents)>1e14)blockers.push('T3 other-income subtotal exceeds the supported range.');
 return {slips,rows,amount:cents/100,blockers:[...new Set(blockers)]};
}
function planT3OtherIncome(d){
 const x=t3OtherIncomeSummary(d);
 if(!x.slips.length)throw Error('No included T3 slips.');
 if(x.blockers.length)throw Error(x.blockers.join('; '));
 const next=JSON.parse(JSON.stringify(d));
 next.lines['13000']={...emptyLine(),...(next.lines['13000']||{}),amount:x.amount,status:'ENTERED',
  source:'T3 box26 less box31 subtotal — verify whole-line coverage and special treatment',
  basisHash:t3OtherIncomeBasis(next),componentHash:''};
 validateDraft(next);return next;
}


const F5_CORE=['10100','11900','12000','12100','12600','12700','13000','13010'];
const F5_RENT=['rent','otherIncome','advertising','insurance','interest','management','repairs','taxes','utilities','otherExpenses'];
const F5_EMP=['supplies','travel','motor','other','workspace'];
function freshForms5(){return {version:1,income:{extra:null,note:'',coverage:false},cpp:{mode:'BASIC',reviewed:false,scope:false,note:'',deduction:null,base:null,overpayment:null},rental:{mode:'BASIC',reviewed:false,scope:false,note:'',gross:null,net:null,properties:[]},employment:{mode:'BASIC',reviewed:false,scope:false,note:'',amount:null,expenses:Object.fromEntries(F5_EMP.map(k=>[k,null]))}};}
function forms5State(d){return d.forms5||freshForms5();}
function validateForms5(d){
 if(d.forms5===undefined)return;
 const f=d.forms5,keys=(o,a)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===a.length&&Object.keys(o).every(k=>a.includes(k));
 const money=(v,signed=false)=>v===null||Number.isFinite(v)&&Math.abs(v)<=1e12&&(signed||v>=0)&&Math.abs(v*100-Math.round(v*100))<.001;
 if(!keys(f,['version','income','cpp','rental','employment'])||f.version!==1)throw Error('Invalid supporting forms.');
 if(!keys(f.income,['extra','note','coverage'])||!money(f.income.extra,true)||typeof f.income.coverage!=='boolean'||typeof f.income.note!=='string'||f.income.note.length>6000)throw Error('Invalid total-income inputs.');
 const specs={cpp:['mode','reviewed','scope','note','deduction','base','overpayment'],rental:['mode','reviewed','scope','note','gross','net','properties'],employment:['mode','reviewed','scope','note','amount','expenses']};
 for(const k of Object.keys(specs)){const a=f[k];if(!keys(a,specs[k])||!['BASIC','EXTERNAL','NONE'].includes(a.mode)||typeof a.reviewed!=='boolean'||typeof a.scope!=='boolean'||typeof a.note!=='string'||a.note.length>6000)throw Error('Invalid '+k+' form settings.');}
 for(const k of ['deduction','base','overpayment'])if(!money(f.cpp[k]))throw Error('Invalid Schedule8 result.');
 if(!money(f.rental.gross)||!money(f.rental.net,true)||!Array.isArray(f.rental.properties)||f.rental.properties.length>25)throw Error('Invalid T776 inputs.');
 const ids=new Set();for(const p of f.rental.properties){if((!keys(Object.fromEntries(Object.entries(p).filter(([k])=>!['foreignCountry','foreignTaxPaid'].includes(k))),['id','label','included',...F5_RENT])||(p.foreignCountry!==undefined&&(typeof p.foreignCountry!=='string'||p.foreignCountry.length>120))||(p.foreignTaxPaid!==undefined&&!money(p.foreignTaxPaid)))||typeof p.id!=='string'||!p.id||p.id.length>200||ids.has(p.id)||typeof p.label!=='string'||p.label.length>300||typeof p.included!=='boolean'||F5_RENT.some(k=>!money(p[k])))throw Error('Invalid rental property.');ids.add(p.id);}
 if(!money(f.employment.amount)||!keys(f.employment.expenses,F5_EMP)||F5_EMP.some(k=>!money(f.employment.expenses[k])))throw Error('Invalid T777 inputs.');
}
function form5Basis(d,key,snap=null){
 const f=forms5State(d);
 if(key==='income')return 'F5:income:'+hash({year:d.year,settings:f.income,lines:F5_CORE.map(c=>[c,d.lines[c]?.amount,statusOf(d,c,snap?investmentCandidates({...snap,records:snap.records||[],dividendRows:snap.dividendRows||[]},d):[],!!snap,snap),d.lines[c]?.basisHash||''])});
 return 'F5:'+key+':'+hash({...(key==='cpp'?{calculationVersion:'S8P3-2025-v1'}:{}),year:d.year,province:d.province,profile:d.profileConfirmed,provinceConfirmed:d.provinceConfirmed,form:f[key],t4:key==='cpp'||key==='employment'?(d.slips||[]).filter(s=>s.type==='T4'):[]});
}
function schedule8Part3_2025(slips) {
  const L={}, used=[];
  const put=(n,v)=>{L[n]=v;used.push(n);return v;};
  const rate=(n,p,q)=>Number((BigInt(n)*BigInt(p)+BigInt(q)/2n)/BigInt(q));
  const blank=v=>v===null||v===undefined||v==='';
  const cad=(v,label)=>{if(blank(v)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e9||Math.abs(v*100-Math.round(v*100))>.001)throw Error('Enter a valid nonnegative CAD amount for '+label+' (explicit 0 if none).');return Math.round(v*100);};
  if(!Array.isArray(slips)||!slips.length)throw Error('Include at least one reviewed T4.');
  let earnings=0,contrib=0,cpp2=0;
  slips.forEach((s,i)=>{const b=s.boxes||{},prefix='T4 '+(i+1)+' ';if((b['17']||0)>0||(b['17A']||0)>0)throw Error('QPP contributions require RC381, not this Schedule8.');
    earnings+=Math.min(8120000,cad(blank(b['26'])?b['14']:b['26'],prefix+(blank(b['26'])?'box14 (box26 blank)':'box26')));
    contrib+=cad(b['16'],prefix+'box16');cpp2+=cad(b['16A'],prefix+'box16A');
  });
  // Part2: full12-month eligibility only. Other Part2 cases use EXTERNAL mode.
  put(1,earnings);put(2,Math.min(8120000,L[1]));put(3,7130000);
  put(4,Math.max(0,L[2]-L[3]));put(5,Math.max(0,L[2]-L[4]));put(6,350000);
  put(7,Math.max(0,L[5]-L[6]));put(8,contrib);put(9,rate(L[8],831933,1000000));put(10,L[8]-L[9]);
  put(11,rate(L[7],495,10000));put(12,rate(L[7],1,100));put(13,L[11]+L[12]);
  put(14,L[9]);put(15,L[11]);put(16,L[14]-L[15]);put(17,L[10]);put(18,L[12]);
  put(19,L[17]-L[18]);put(20,L[16]+L[19]);put(21,cpp2);put(22,rate(L[4],4,100));
  put(23,L[21]-L[22]);put(24,L[20]+L[23]);
  let branch,results;
  if(L[24]>0){
    branch='3a';put(25,L[15]);put(26,L[18]);put(27,L[22]);put(28,L[26]+L[27]);put(29,L[24]);
    results={'30800':L[25]/100,'22215':L[28]/100,'44800':L[29]/100};
  }else{
    branch='3b';
    if(L[16]>=0){put(30,L[15]);put(36,L[15]);}
    else{put(30,L[14]);put(31,-L[16]);put(32,L[19]>0?Math.min(L[19],L[31]):0);put(33,L[31]-L[32]);put(34,L[30]+L[32]);put(35,L[23]>0&&L[33]>0?Math.min(L[23],L[33]):0);put(36,L[34]+L[35]);}
    if(L[19]>=0){put(37,L[18]);put(43,L[18]);}
    else{put(37,L[17]);put(38,-L[19]);put(39,L[16]>0?Math.min(L[16],L[38]):0);put(40,L[38]-L[39]);put(41,L[37]+L[39]);put(42,L[23]>0&&L[40]>0?Math.min(L[40],L[23]-(L[35]||0)):0);put(43,L[41]+L[42]);}
    if(L[23]>=0){put(44,L[22]);put(47,L[22]);}
    else{put(44,L[21]);put(45,-L[23]);put(46,L[20]>0?Math.min(L[20],L[45]):0);put(47,L[44]+L[46]);}
    put(48,L[43]+L[47]);results={'30800':L[36]/100,'22215':L[48]/100,'44800':0};
  }
  return {lines:L,used,branch,results};
}
function form5Summary(d,key,snap=null){
 const state=forms5State(d),f=state[key],out={blockers:[],results:{},steps:[]};
 const block=t=>out.blockers.push(t),cents=v=>Math.round(v*100),val=(v,label)=>{if(v===null||!Number.isFinite(v)){block('Enter '+label+' (explicit zero if none).');return 0;}return cents(v);};
 if(key==='income'){
  let total=0;
  for(const c of F5_CORE){const l=d.lines[c],status=statusOf(d,c,snap?investmentCandidates({...snap,records:snap.records||[],dividendRows:snap.dividendRows||[]},d):[],!!snap,snap);if(!l||l.amount===null||!['ENTERED','CONFIRMED','NA'].includes(status))block('Review/enter income line '+c+'; unanswered/stale inputs are not zero.');if(Number.isFinite(l?.amount)){total+=cents(l.amount);out.steps.push(c+' = '+l.amount.toFixed(2));}}
  total+=val(f.extra,'other applicable income not displayed');out.steps.push('Other income not displayed = '+(f.extra===null?'unanswered':f.extra.toFixed(2)));
  if(!f.coverage)block('Confirm all applicable total-income sources, including unlisted pension/business/other payments.');
  if(f.extra!==null&&f.extra!==0&&!f.note.trim())block('Document the unlisted income lines and amounts.');
  if(!Number.isSafeInteger(total)||Math.abs(total)>1e14)block('Total income exceeds the supported amount range.');out.results['15000']=total/100;return out;
 }
 if(!f.reviewed)block('Review '+key+' inputs/results.');if(!f.scope)block('Confirm scope/eligibility and supporting records.');
 if(f.mode==='EXTERNAL'){
  if(!f.note.trim())block('Reference the completed official form/schedule and any adjustments.');
  if(key==='cpp'){out.results={'22215':val(f.deduction,'reviewed22215')/100,'30800':val(f.base,'reviewed30800')/100,'44800':val(f.overpayment,'reviewed44800')/100};}
  if(key==='rental'){out.results={'12599':val(f.gross,'reviewed gross rental reporting12599')/100,'12600':val(f.net,'reviewed net rental12600')/100};}
  if(key==='employment')out.results['22900']=val(f.amount,'reviewed allowable T777 result')/100;
  out.steps.push('Externally calculated and reviewed results; no form engine applied.');return out;
 }
 if(f.mode==='NONE'){
  if(key==='cpp'&&activeSlips(d).some(s=>s.type==='T4'&&['16','16A','17','17A'].some(k=>(s.boxes[k]||0)>0)))block('T4 contributions exist; use the applicable schedule rather than no-CPP mode.');
  out.results=key==='cpp'?{'22215':0,'30800':0,'44800':0}:key==='rental'?{'12599':0,'12600':0}:{'22900':0};out.steps.push('Explicit no-applicable-income/deduction selection; not inferred from blank fields.');return out;
 }
 if(d.year!==2025)block('Basic calculation verified for2025 only. Use reviewed external results for other years.');
 if(key==='cpp'){
  // S8P3-2025-v1: Part3 including3a/3b; Part2 fixed at12 months.
  const slips=activeSlips(d).filter(s=>s.type==='T4');
  if(!d.provinceConfirmed||!d.province||d.province==='QC')block('Confirm non-Quebec year-end residency.');
  if(d.year!==2025)block('This Part3 implementation is for2025 only.');
  slips.forEach(s=>out.blockers.push(...slipIssues(s)));
  try{
    const calc=schedule8Part3_2025(slips);out.results=calc.results;
    out.steps.push('2025 Schedule8 Part2: A=12, B=71300.00, C=9900.00, D=81200.00, E=3500.00. Confirm full-year eligibility; use EXTERNAL for all proration or Part5 cases.');
    out.steps.push(...calc.used.map(n=>'Part3 line '+n+' = '+(calc.lines[n]/100).toFixed(2)));
    out.steps.push('Line24 '+(calc.lines[24]>0?'>0: Part3a':'<=0: Part3b (no election for additional contributions)'),calc.branch==='3a'?'30800 <- line25; 22215 <- line28; 44800 <- line29.':'30800 <- line36; 22215 <- line48; 44800=0 under Part3b.');
  }catch(err){block(err.message);}
 }
 if(key==='rental'){
  const properties=f.properties.filter(p=>p.included);if(!properties.length)block('Add an included property, or explicitly choose no rental activity.');
  let gross=0,expenses=0;
  for(const p of properties){if(!p.label.trim())block('Enter property description.');let pg=0,pe=0;for(const k of F5_RENT){const n=val(p[k],p.label+' '+k);if(k==='rent'||k==='otherIncome')pg+=n;else pe+=n;}gross+=pg;expenses+=pe;out.steps.push((p.label||'Property')+': gross '+(pg/100).toFixed(2)+' − expenses '+(pe/100).toFixed(2)+' = '+((pg-pe)/100).toFixed(2));}
  out.results={'12599':gross/100,'12600':(gross-expenses)/100};
 }
 if(key==='employment'){
  let total=0;for(const k of F5_EMP){const n=val(f.expenses[k],'reviewed allowable '+k);total+=n;out.steps.push(k+' = '+(n/100).toFixed(2));}
  if(total>0&&!f.note.trim())block('Reference your allowable-expense/T777 workings, including any workspace or motor limits.');
  out.results['22900']=total/100;out.steps.push('Only previously determined allowable amounts after reimbursements, allocations and all applicable limits are summed.');
 }
 for(const v of Object.values(out.results))if(!Number.isFinite(v)||Math.abs(v)>1e12)block('Form result outside supported amount range.');
 return out;
}
function planForm5(d,key,snap=null){
 const result=form5Summary(d,key,snap);if(result.blockers.length)throw Error(result.blockers.join('; '));
 const next=JSON.parse(JSON.stringify(d));for(const [c,amount] of Object.entries(result.results))next.lines[c]={...emptyLine(),...(next.lines[c]||{}),amount,status:'ENTERED',source:'Reviewed '+key+' supporting worksheet — verify complete line coverage',basisHash:form5Basis(d,key,snap),componentHash:''};
 validateDraft(next);return next;
}


function freshForeign25(){return {version:2,mode:'CALC',scope:false,reviewed:false,note:'',netIncome:null,tax42900:null,dividend40425:null,ab63:null,ab68:null,other23200:null,externalFederal:null,externalAlberta:null,external23200:null,countries:[],provincial:{amount:null,basis:''},proposed2012:0,provisionalAbDividendCredit:0};}
function validateForeign25(d){
 if(d.foreignTax===undefined)return;const f=d.foreignTax;
 const keys=(o,ks)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&Object.keys(o).every(k=>ks.includes(k));
 const money=v=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1e9&&Math.abs(v*100-Math.round(v*100))<.001;
 const text=(v,max)=>typeof v==='string'&&v.length<=max;

const fields=[
'version','mode','scope','reviewed','note','netIncome','tax42900',
'dividend40425','ab63','ab68','other23200','externalFederal',
'externalAlberta','external23200','countries','provincial',
'returnInputs','proposed2012','provisionalAbDividendCredit',
'provisional2012'
];

const provisionalAbDividendCredit =
  f.provisionalAbDividendCredit === null ||
  f.provisionalAbDividendCredit === undefined
    ? 0
    : f.provisionalAbDividendCredit;

if(!money(provisionalAbDividendCredit)) {
  throw Error('Invalid provisional Alberta dividend credit.');
}

if(provisionalAbDividendCredit < 0) {
  throw Error('Provisional Alberta dividend credit cannot be negative.');
}

if(f.provisional2012 !== undefined) {
  if(
    typeof f.provisional2012 !== 'object' ||
    f.provisional2012 === null ||
    !Number.isFinite(f.provisional2012.d12)
  ) {
    throw Error('Invalid provisional 20(12) estimate.');
  }
}

const requiredFields=[
  'version','mode','scope','reviewed','note','netIncome','tax42900',
  'dividend40425','ab63','ab68','other23200','externalFederal',
  'externalAlberta','external23200','countries','provincial'
];

const optionalFields=[
  'returnInputs','proposed2012','provisionalAbDividendCredit','provisional2012',  'prefilledReturnInputs'
];

if(f.prefilledReturnInputs!==undefined){
  if(
    typeof f.prefilledReturnInputs!=='object'||
    f.prefilledReturnInputs===null||
    Array.isArray(f.prefilledReturnInputs)
  ){
    throw Error('Invalid prefilled return inputs.');
  }
}

const hasAllRequiredFields=requiredFields.every(
  (k)=>Object.prototype.hasOwnProperty.call(f,k)
);

const hasOnlyAllowedFields=Object.keys(f).every(
  (k)=>requiredFields.includes(k)||optionalFields.includes(k)
);



if(
  !hasAllRequiredFields ||
  !hasOnlyAllowedFields ||
  f.version!==2 ||
  !['CALC','EXTERNAL','NONE'].includes(f.mode) ||
  typeof f.scope!=='boolean' ||
  typeof f.reviewed!=='boolean' ||
  !text(f.note,6000)
) {
  throw Error('Invalid foreignTax v2 settings.');
}

 for(const k of ['netIncome','tax42900','dividend40425','ab63','ab68','other23200','externalFederal','externalAlberta','external23200'])if(!money(f[k]))throw Error('Invalid foreign-tax amount: '+k);
 if(!Array.isArray(f.countries)||f.countries.length>40)throw Error('Too many foreign country records.');
 const ids=new Set(),names=new Set();for(const c of f.countries){if(!keys(c,['id','country','netBefore','taxBefore','d11','d12','reference'])||!text(c.id,150)||!c.id||ids.has(c.id)||!text(c.country,120)||!text(c.reference,3000)||['netBefore','taxBefore','d11','d12'].some(k=>!money(c[k])))throw Error('Invalid foreign country record.');ids.add(c.id);const name=c.country.trim().toUpperCase();if(name&&names.has(name))throw Error('Use one consolidated row per country, preserving account details in references.');if(name)names.add(name);}
 //if(!keys(f.provincial,['amount','basis'])||!money(f.provincial.amount)||!text(f.provincial.basis,200))throw Error('Invalid accepted provincial worksheet result.');
if(!keys(f.provincial,['amount','basis'])||!money(f.provincial.amount)||!text(f.provincial.basis,200))throw Error('Invalid accepted provincial worksheet result.');
 if(f.returnInputs!==undefined){
  if(typeof f.returnInputs!=='object'||f.returnInputs===null||Array.isArray(f.returnInputs))throw Error('Invalid foreign-tax return inputs.');
  const allowed=['plus68360','less24400','less25395','less25400','less25600','tax42900','ab63','ab68','other23200','note','reviewed','basis','appliedBasis'];
  if(Object.keys(f.returnInputs).some(k=>!allowed.includes(k)))throw Error('Invalid foreign-tax return-input field.');
  for(const k of ['plus68360','less24400','less25395','less25400','less25600','tax42900','ab63','ab68','other23200'])if(f.returnInputs[k]!==null&&!money(f.returnInputs[k]))throw Error('Invalid foreign-tax return-input amount: '+k);
  if(typeof f.returnInputs.note!=='string'||f.returnInputs.note.length>6000)throw Error('Invalid foreign-tax return-input note.');
  if(typeof f.returnInputs.reviewed!=='boolean')throw Error('Invalid foreign-tax return-input reviewed flag.');
  if(typeof f.returnInputs.basis!=='string'||f.returnInputs.basis.length>200)throw Error('Invalid foreign-tax return-input basis.');
  if(typeof f.returnInputs.appliedBasis!=='string'||f.returnInputs.appliedBasis.length>200)throw Error('Invalid foreign-tax return-input applied basis.');
 }
}
//
// if(!money(f.proposed2012))throw Error('Invalid proposed 20(12) amount.');
// if(f.proposed2012<0)throw Error('20(12) cannot be negative.');
//}
function foreign25Basis(d){const f=JSON.parse(JSON.stringify(d.foreignTax||freshForeign25()));delete f.provincial;delete f.baseline2012;delete f.comparison2012;delete f.recalculated;const downstream=new Set(['40500','23200','26000','35000','42000','42800','43500','43700','44800','45200','45300','47600','48200','48400','48500']);return 'FT25:'+hash({year:d.year,province:d.province,provinceConfirmed:d.provinceConfirmed,taxpayer:d.taxpayer,form:f,deductionLine:d.lines?.['23200']?.amount??null,lines:Object.fromEntries(Object.entries(d.lines||{}).filter(([k])=>!downstream.has(k))),slips:d.slips,contributions:d.contributions,forms5:d.forms5});}

function inferHsbcTaxCountry(r){
  const explicit=String(r?.country||r?.taxCountry||'').trim();
  if(explicit)return explicit;
  const shareType=String(r?.shareType||'').trim();
  const sym=String(r?.symbol||'').trim().toUpperCase();
  const desc=String(r?.description||'').trim();
  const ccy=String(r?.currency||'').trim().toUpperCase();
  const isUnitTrust=/^U\d+/i.test(sym)||/\(UNT\)|\bUT\s+CASH\s+DIVIDEND\b/i.test(desc);
  if(/\b(H[- ]?SHARE|CHINA|PRC|MAINLAND|RED[- ]?CHIP|A[- ]?SHARE)\b/i.test(shareType))return 'China';
  if(/\b(US|U\.S\.|USA|UNITED STATES|ADR)\b/i.test(shareType))return 'United States';
  if(/\b(CANADA|CANADIAN|CDN)\b/i.test(shareType))return 'Canada';
  if(/\b(HK|HONG KONG)\b/i.test(shareType))return 'Hong Kong';
  if(!isUnitTrust&&/(?:-\s*H\s*SHS?\b|\bH[- ]?SHS?\b|\bH[- ]?SHARES?\b|\bCHINA\b)/i.test(desc)&&/^\d{4,5}(?:\.HK)?$/i.test(sym)){
    return 'China';
  }
  if(isUnitTrust)return 'Hong Kong';
  if(ccy==='USD'&&!/^\d{4,5}(?:\.HK)?$/i.test(sym))return 'United States';
  if(ccy==='HKD'||/^\d{4,5}(?:\.HK)?$/i.test(sym))return 'Hong Kong';
  if(ccy==='CNH'||ccy==='CNY')return 'China';
  if(ccy==='CAD')return 'Canada';
  return 'Other / Verify Country';
}

function extractAcceptedHsbcForeign(d, snap){
  if(!snap || !Array.isArray(snap.dividendRows)){
    throw Error('Load investment data before extracting HSBC withholding.');
  }

  if(snap.dividendError){
    throw Error('Dividend worksheet error: '+snap.dividendError);
  }

  const components=(d.contributions||[]).filter(c=>
    c.kind==='HSBC' &&
    c.included &&
    componentTarget(c)==='12100'
  );

  if(!components.length){
    throw Error('No included HSBC foreign-income components are available.');
  }

  const groups=investmentCandidates(snap,d);
  const usedRows=new Set();
  const accounts=[];
  const countryBuckets=new Map();
  let incomeCents=0;
  let taxCents=0;
  let unresolved=0;

  for(const component of components){
    const group=groups.find(g=>
      g.id===component.id &&
      g.account===component.account
    );

    if(!group || group.snapshot!==component.snapshot){
      throw Error(
        'HSBC '+component.account+
        ': source data or account settings changed. '+
        'Re-select and accept the income component in HSBC Income first.'
      );
    }

    if(!Array.isArray(component.rowKeys) || !component.rowKeys.length){
      throw Error(
        'HSBC '+component.account+
        ': this older component has no saved payment selection. '+
        'Re-select and accept the payments in HSBC Income first.'
      );
    }

    const wanted=new Set(component.rowKeys);
    const selected=group.rows
      .map((row,index)=>({row,key:rowKey(row,index)}))
      .filter(item=>wanted.has(item.key));

    if(selected.length!==wanted.size){
      throw Error(
        'HSBC '+component.account+
        ': one or more accepted payments cannot be matched. '+
        'Re-select and accept the payments first.'
      );
    }

    let accountGross=0;
    let accountTax=0;
    let accountUnresolved=0;
    let configuredZeros=0;
    let reviewFlags=0;

    for(const item of selected){
      const r=item.row;
      const identity=JSON.stringify([group.id,item.key]);

      if(usedRows.has(identity)){
        throw Error('The same HSBC payment is included in more than one component.');
      }
      usedRows.add(identity);

      if(!hsbcRowAllowed(r)){
        throw Error(
          'HSBC '+component.account+
          ': an accepted payment is no longer eligible for the income selection.'
        );
      }

      const rowGrossCents=Math.round((Number(r.grossCad)||0)*100);
      accountGross+=r.grossCad;

      const paired=Number(r.pairedTaxCount)>0;
      const configuredZero=
        !paired &&
        r.withholdingBasis==='Configured zero (Stock_list)' &&
        r.withholdingCad===0;

      const validRecordedTax=
        paired &&
        Number.isFinite(r.withholdingCad) &&
        r.withholdingCad>=0;

      const rowTaxCents=validRecordedTax ? Math.round(r.withholdingCad*100) : 0;
      const rowUnresolved=!validRecordedTax && !configuredZero;
      const rowReviewFlag=
        /ambiguous|missing|unavailable|differs/i.test(
          String(r.withholdingReview||'')
        ) ||
        /Ambiguous withholding match/i.test(String(r.status||''));

      if(validRecordedTax){
        accountTax+=r.withholdingCad;
      }else if(configuredZero){
        configuredZeros++;
      }else{
        accountUnresolved++;
      }

      if(rowReviewFlag){
        reviewFlags++;
      }

      const country=inferHsbcTaxCountry(r);
      if(!countryBuckets.has(country)){
        countryBuckets.set(country,{
          country,
          payments:0,
          incomeCents:0,
          taxCents:0,
          unresolved:0,
          configuredZeros:0,
          reviewFlags:0,
          symbols:new Set(),
          accounts:new Set()
        });
      }
      const bucket=countryBuckets.get(country);
      bucket.payments++;
      bucket.incomeCents+=rowGrossCents;
      bucket.taxCents+=rowTaxCents;
      if(rowUnresolved)bucket.unresolved++;
      if(configuredZero)bucket.configuredZeros++;
      if(rowReviewFlag)bucket.reviewFlags++;
      if(r.symbol)bucket.symbols.add(String(r.symbol).trim().toUpperCase());
      bucket.accounts.add(component.account);
    }

    const grossCents=Math.round(accountGross*100);
    const recordedTaxCents=Math.round(accountTax*100);

    if(
      !Number.isFinite(component.amount) ||
      grossCents!==Math.round(component.amount*100)
    ){
      throw Error(
        'HSBC '+component.account+
        ': selected income does not reconcile to the accepted component. '+
        'Re-select and accept the payments first.'
      );
    }

    const standalone=snap.dividendRows.filter(r=>
      r.source==='HSBC' &&
      r.account===component.account &&
      String(r.date).slice(0,4)===String(d.year) &&
      r.classification==='Unmatched withholding'
    ).length;

    accounts.push({
      account:component.account,
      payments:selected.length,
      income:grossCents/100,
      recordedTax:recordedTaxCents/100,
      unresolved:accountUnresolved,
      configuredZeros,
      reviewFlags,
      standalone
    });

    incomeCents+=grossCents;
    taxCents+=recordedTaxCents;
    unresolved+=accountUnresolved;
  }

  const standaloneTotal=accounts.reduce((s,a)=>s+a.standalone,0);
  const countryOrder={'United States':1,'China':2,'Hong Kong':3,'Canada':4,'Other / Verify Country':99};
  const countryGroups=[...countryBuckets.values()]
    .sort((a,b)=>(countryOrder[a.country]||50)-(countryOrder[b.country]||50)||a.country.localeCompare(b.country))
    .map(b=>{
      const symbols=[...b.symbols].sort();
      const accts=[...b.accounts].sort();
      const symSummary=symbols.length<=8 ? symbols.join(', ') : symbols.slice(0,8).join(', ')+' (+'+(symbols.length-8)+' more)';
      const ref=(
        'HSBC '+b.country+' ('+accts.join(', ')+'): '+
        b.payments+' payment(s)'+
        (symSummary ? ' ['+symSummary+']' : '')+
        ', gross CAD '+(b.incomeCents/100).toFixed(2)+
        ', recorded withholding CAD '+(b.taxCents/100).toFixed(2)+
        ', unresolved '+b.unresolved+
        ', configured-zero '+b.configuredZeros+
        ', review flags '+b.reviewFlags+
        (standaloneTotal ? ', account standalone tax excluded '+standaloneTotal : '')+
        '. Country inferred from Stock_list/symbol/CCY — verify treaty country & consolidate across brokers on final T2209.'
      ).slice(0,3000);
      return {
        country:b.country,
        label:b.country+' (HSBC)',
        payments:b.payments,
        income:b.incomeCents/100,
        recordedTax:b.taxCents/100,
        tax:b.unresolved ? null : b.taxCents/100,
        unresolved:b.unresolved,
        configuredZeros:b.configuredZeros,
        reviewFlags:b.reviewFlags,
        symbols,
        accounts:accts,
        reference:ref
      };
    });

  const reference=accounts.map(a=>
    'HSBC '+a.account+
    ': '+a.payments+' selected payments'+
    ', gross CAD '+a.income.toFixed(2)+
    ', recorded withholding CAD '+a.recordedTax.toFixed(2)+
    ', unresolved withholding '+a.unresolved+
    ', configured-zero payments '+a.configuredZeros+
    ', review flags '+a.reviewFlags+
    ', standalone tax records excluded '+a.standalone
  ).join('; ')+
    '; Imported payment-date CAD snapshot. '+
    'Recorded withholding is review support, not automatic eligible tax. '+
    'Allocate by actual country and reconcile against slips before applying.';

  if(reference.length>3000){
    throw Error(
      'HSBC extraction references exceed the worksheet limit. '+
      'Prepare smaller, country-specific reviewed entries instead.'
    );
  }

  return {
    income:incomeCents/100,
    recordedTax:taxCents/100,
    tax:unresolved ? null : taxCents/100,
    unresolved,
    accounts,
    countryGroups,
    reference
  };
}

function investmentForeignExtract(d){
  const slipSources=[];
  let slipIncomeCents=0,slipTaxCents=0;

  for(const s of activeSlips(d).filter(s=>['T5','T3'].includes(s.type))){
    const income=s.type==='T5'?s.boxes[15]:s.boxes[25];
    const tax=s.type==='T5'?s.boxes[16]:s.boxes[34];
    const incomeCents=Math.round((income||0)*100);
    const taxCents=Math.round((tax||0)*100);

    if(incomeCents||taxCents){
      slipSources.push(
        s.type+' '+s.issuer+(s.account?' '+s.account:'')+
        ': income '+(incomeCents/100).toFixed(2)+
        ', tax '+(taxCents/100).toFixed(2)
      );
    }

    slipIncomeCents+=incomeCents;
    slipTaxCents+=taxCents;
  }

  const hsbcComponents=d.contributions.filter(c=>
    c.kind==='HSBC'&&c.included&&c.target==='12100'&&Number.isFinite(c.amount)
  );

  const hsbcIncomeCents=Math.round(
    hsbcComponents.reduce((sum,c)=>sum+c.amount,0)*100
  );

  const hsbcSources=hsbcComponents.map(c=>
    'HSBC '+c.account+': accepted foreign-income component '+c.amount.toFixed(2)
  );

return{
  income:slipIncomeCents/100,
  tax:slipTaxCents/100,
  hsbcIncome:hsbcIncomeCents/100,
  reference:slipSources.join('; ').slice(0,3000),
  hsbcReference:[
    ...hsbcSources,
    'HSBC withholding has not been extracted. Review and enter it separately.'
  ].join('; ').slice(0,3000)
};
}

function upsertForeignCountry(f,country,netBefore,taxBefore,reference){
  const name=country.trim().toUpperCase();
  let row=f.countries.find(c=>c.country.trim().toUpperCase()===name);

  if(row){
    row.netBefore=netBefore;
    row.taxBefore=taxBefore;
    row.reference=reference;
    return row;
  }

  row={
    id:'foreignExtract'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    country:country.trim(),
    netBefore,
    taxBefore,
    d11:0,
    d12:0,
    reference
  };

  f.countries.push(row);
  return row;
}

function foreign25Summary(d){
 const f=d.foreignTax||freshForeign25(),r={blockers:[],countries:[],federal:0,alberta:0,deductions:0,total23200:0};
 const block=t=>r.blockers.push(t),get=(v,label)=>{if(v===null||typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e9){block('Enter '+label+'; explicit0 if none.');return 0;}return Math.round(v*100);};
 const ratio=(n,t,den)=>Number((BigInt(n)*BigInt(t)+BigInt(den)/2n)/BigInt(den));
 if(d.year!==2025||d.province!=='AB'||!d.provinceConfirmed)block('Requires2025 and confirmed Alberta year-end residence.');
 if(!f.scope)block('Confirm the displayed eligibility/scope and updated return inputs.');if(!f.reviewed)block('Review these country records and results.');
 if(f.mode==='EXTERNAL'){if(!f.note.trim())block('Reference the completed official forms/software results.');r.federal=get(f.externalFederal,'reviewed T2209 line13')/100;r.alberta=get(f.externalAlberta,'reviewed T2036 total line5')/100;r.total23200=get(f.external23200,'reviewed COMPLETE line23200')/100;return r;}
 if(f.mode==='NONE'){r.total23200=get(f.other23200,'non-foreign deductions for23200')/100;return r;}
 const den=get(f.netIncome,'T2209 note3 adjusted net income AFTER selected deductions'),federalCap=get(f.tax42900,'T1 line42900 AFTER selected deductions'),basic=federalCap+get(f.dividend40425,'line40425'),abTax=get(f.ab63,'AB428 line63 AFTER selected deductions')+get(f.ab68,'AB428 line68 AFTER selected deductions');
 const other=get(f.other23200,'other non-foreign23200 deductions');if(den<=0)block('Zero/negative adjusted net income requires reviewed external results.');
 if(!f.countries.length)block('Add one reviewed consolidated row per country, or select NONE.');
 let totalFed=0,totalProv=0,ded=0;
 for(const c of f.countries){
  if(!c.country.trim()||!c.reference.trim())block('Each country needs a name and source/eligibility/deduction reference.');
  const isHongKong=/HONG KONG/i.test(c.country||'');
  const net=get(c.netBefore,c.country+' net income before20(11)/(12)'),tax=get(c.taxBefore,c.country+' reviewed eligible tax before20(11)/(12)'),d11=get(c.d11,c.country+' reviewed20(11) deductible tax'),d12=get(c.d12,c.country+' selected reviewed20(12) deduction (the row value is the only source; the Proposed field is never added)');
  if(d11+d12>tax)block(c.country+': deductions exceed the reviewed eligible foreign-tax budget.');
  const line1=Math.max(0,tax-d11-d12),foreign=Math.min(Math.max(0,net-d11-d12),den),line2=den>0?ratio(foreign,basic,den):0;
  const line3=Math.min(line1,line2,federalCap),p3=Math.max(0,line1-line3),p4=den>0?ratio(foreign,abTax,den):0,p5=Math.min(p3,p4,abTax);
  r.countries.push({country:c.country,t2209:{line1:line1/100,netForeign:foreign/100,line2:line2/100,line3:line3/100,line12:line3/100,line13:line3/100},t2036:{line1:line1/100,line2:line3/100,line3:p3/100,line4:p4/100,line5:p5/100},deduction:(d11+d12)/100,unused:(line1-line3-p5)/100});
  totalFed+=line3;totalProv+=p5;ded+=d11+d12;
 }
 if(totalFed>federalCap)block('Country credit totals exceed federal limit; reviewed external allocation is required.');if(totalProv>abTax)block('Country credit totals exceed Alberta tax otherwise payable; use reviewed external allocation.');
 r.federal=totalFed/100;r.alberta=totalProv/100;r.deductions=ded/100;r.total23200=(ded+other)/100;
 for(const v of [r.federal,r.alberta,r.total23200])if(v>1e9)block('Result exceeds supported range.');return r;
}
function planForeign25(d,provincialOnly=false){const r=foreign25Summary(d);if(r.blockers.length)throw Error(r.blockers.join('; '));const next=JSON.parse(JSON.stringify(d));next.foreignTax=next.foreignTax||freshForeign25();if(provincialOnly)next.foreignTax.provincial={amount:r.alberta,basis:foreign25Basis(d)};else{for(const [c,amount] of Object.entries({'40500':r.federal,'23200':r.total23200}))next.lines[c]={...emptyLine(),...(next.lines[c]||{}),amount,status:'ENTERED',source:'Reviewed T2209 / foreign-tax deduction worksheet (complete line)',basisHash:'',componentHash:''};const basis=foreign25Basis(next);next.lines['40500'].basisHash=basis;next.lines['23200'].basisHash=basis;}validateDraft(next);return next;}

const federalPrefillByYear = {};
const _federalPrefillInFlight = {};
let _federalPrefillLoading = false;
let _federalPrefillError = '';

function getFederalForYear_(year) {
  const y = Number(year);
  if (taxParams && Number(taxParams.year) === y && taxParams.federal) {
    return taxParams.federal;
  }
  return federalPrefillByYear[y] || null;
}

function get31260MaxForYear(year) {
  const fed = getFederalForYear_(year);
  if (fed && Number(fed.employmentAmount) > 0) {
    return Number(fed.employmentAmount);
  }
  return null;
}

function compute31260TargetForDraft_(d) {
  if (!d || !d.lines) return null;
  const maxAmt = get31260MaxForYear(d.year);
  if (!maxAmt) return null;
  const emp10100 = Number(d.lines['10100']?.amount) || 0;
  const emp10400 = Number(d.lines['10400']?.amount) || 0;
  const empIncome = emp10100 + emp10400;
  const amount = Math.round(Math.min(maxAmt, Math.max(0, empIncome)) * 100) / 100;
  return { amount, maxAmt, empIncome };
}

function get30000BpaForYear(year, netIncome) {
  const fed = getFederalForYear_(year);
  if (!fed) return null;
  const bpaMax = Number(fed.bpa);
  const bpaMin = Number(fed.bpaMin);
  const phaseStart = Number(fed.bpaPhaseStart);
  const phaseEnd = Number(fed.bpaPhaseEnd);
  if (!(isFinite(bpaMax) && bpaMax > 0)) return null;
  if (!(isFinite(bpaMin) && isFinite(phaseStart) && isFinite(phaseEnd) && phaseEnd > phaseStart)) {
    return { amount: bpaMax, bpaMax, bpaMin: bpaMax };
  }
  const inc = Number(netIncome);
  let amount = bpaMax;
  if (isFinite(inc) && inc > phaseStart) {
    if (inc >= phaseEnd) {
      amount = bpaMin;
    } else {
      amount = bpaMax - (bpaMax - bpaMin) * ((inc - phaseStart) / (phaseEnd - phaseStart));
    }
  }
  return { amount: Math.round(amount * 100) / 100, bpaMax, bpaMin };
}

function apply30000Prefill(d, forceOverwrite = false) {
  if (!d || !d.lines) return false;
  const net23600 = Number(d.lines['23600']?.amount);
  const info = get30000BpaForYear(d.year, isFinite(net23600) ? net23600 : 0);
  if (!info) return false;
  const cur = d.lines['30000'] || emptyLine();
  if (!forceOverwrite) {
    const isAuto = typeof cur.source === 'string' && cur.source.indexOf('Auto-prefill (CRA 30000') === 0;
    const isBlank = cur.amount === null || cur.amount === undefined || cur.amount === '' ||
      (Number(cur.amount) === 0 && cur.status === 'UNANSWERED');
    if (!isBlank && !isAuto) return false;
    if (cur.status === 'CONFIRMED' || cur.status === 'NA') return false;
  }
  const target = info.amount;
  const nextSource = 'Auto-prefill (CRA 30000 ' + d.year + ' BPA)';
  if (cur.amount === target && cur.source === nextSource && cur.status === 'ENTERED') return false;
  d.lines['30000'] = {
    ...emptyLine(),
    ...cur,
    amount: target,
    status: 'ENTERED',
    basisHash: '',
    componentHash: '',
    source: nextSource,
    note: isFinite(net23600) && net23600 > 0
      ? 'Phase-out applied using line 23600 ($' + net23600.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '); range $' + info.bpaMin.toLocaleString('en-CA') + '–$' + info.bpaMax.toLocaleString('en-CA') + '.'
      : 'Defaulted to ' + d.year + ' maximum BPA ($' + info.bpaMax.toLocaleString('en-CA') + '); will adjust for phase-out once line 23600 is entered.'
  };
  return true;
}

async function ensureFederalPrefillForYear(year, forceRefresh = false) {
  const y = Number(year);
  if (!Number.isInteger(y) || y < 2021 || y > 2200) return null;
  if (!forceRefresh && get31260MaxForYear(y) && get30000BpaForYear(y, 0)) {
    return getFederalForYear_(y);
  }
  const url = typeof backendUrl === 'function' ? backendUrl() : '';
  if (!url) {
    _federalPrefillError = 'Apps Script Web App URL is not configured yet.';
    return null;
  }
  const inflightKey = y + ':' + (forceRefresh ? '1' : '0');
  if (_federalPrefillInFlight[inflightKey]) return _federalPrefillInFlight[inflightKey];
  if (!forceRefresh && !forceRefresh && _federalPrefillError && _federalPrefillInFlight['failed:' + y]) return null;
  _federalPrefillLoading = true;
  _federalPrefillError = '';
  const p = (async () => {
    try {
      const sep = url.includes('?') ? '&' : '?';
      const resp = await fetch(url + sep + 'action=getFederalPrefillParams&year=' + encodeURIComponent(y) + (forceRefresh ? '&refresh=1' : ''));
      const data = await resp.json();
      if (!resp.ok || !data || !data.success) {
        throw Error((data && data.error) || 'Could not load CRA federal parameters for ' + y + '.');
      }
      if (data.byYear && typeof data.byYear === 'object') {
        for (const [yk, yv] of Object.entries(data.byYear)) {
          if (yv && typeof yv === 'object') federalPrefillByYear[Number(yk)] = yv;
        }
      }
      if (data.federal && typeof data.federal === 'object') {
        federalPrefillByYear[y] = data.federal;
      }
      delete _federalPrefillInFlight['failed:' + y];
      _federalPrefillLoading = false;
      const c1 = apply30000Prefill(draft, false);
      const c2 = apply31260Prefill(draft, false);
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      const editingInput = activeEl && host && host.contains(activeEl) && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);
      if ((c1 || c2 || draft.step === 3 || forceRefresh) && !editingInput) {
        render();
      }
      return getFederalForYear_(y);
    } catch (err) {
      _federalPrefillLoading = false;
      _federalPrefillError = err?.message || String(err);
      _federalPrefillInFlight['failed:' + y] = true;
      if (draft.step === 3 || forceRefresh) render();
      return null;
    } finally {
      delete _federalPrefillInFlight[inflightKey];
    }
  })();
  _federalPrefillInFlight[inflightKey] = p;
  return p;
}

const _autoParamFetchTried = {};
async function ensureTaxParamsForYear(year) {
  if (!year) return;
  ensureFederalPrefillForYear(year, false);
  if (taxParams && Number(taxParams.year) === Number(year)) return;
  // Full 26-key tax parameters (including Alberta / EI) use authenticated route when token is available.
  if (!token || _autoParamFetchTried[year] || busy) return;
  _autoParamFetchTried[year] = true;
  try {
    const res = await request('getTaxParameters');
    if (res && res.params && Number(res.params.year) === Number(year)) {
      taxParams = res.params;
      if (res.params.federal) federalPrefillByYear[Number(year)] = { ...res.params.federal, status: res.params.status, updatedAt: res.params.updatedAt };
      const c1 = apply31260Prefill(draft, false);
      const c2 = apply30000Prefill(draft, false);
      if (c1 || c2) render();
    }
  } catch (e) {
    // Silent background check; federal prefill already runs via getFederalPrefillParams.
  }
}

function apply31260Prefill(d, forceOverwrite = false) {
  const calc = compute31260TargetForDraft_(d);
  if (!calc) return false;
  const { amount: target, maxAmt, empIncome } = calc;
  const cur = d.lines['31260'] || emptyLine();
  if (!forceOverwrite) {
    const isAuto = typeof cur.source === 'string' && cur.source.indexOf('Auto-prefill (CRA 31260') === 0;
    const isBlank = cur.amount === null || cur.amount === undefined || cur.amount === '' ||
      (Number(cur.amount) === 0 && cur.status === 'UNANSWERED');
    if (!isBlank && !isAuto) return false;
    if (cur.status === 'CONFIRMED' || cur.status === 'NA') return false;
  }
  const nextSource = 'Auto-prefill (CRA 31260 ' + d.year + ' max $' + maxAmt.toLocaleString('en-CA') + ')';
  if (cur.amount === target && cur.source === nextSource && cur.status === 'ENTERED') return false;
  d.lines['31260'] = {
    ...emptyLine(),
    ...cur,
    amount: target,
    status: 'ENTERED',
    basisHash: '',
    componentHash: '',
    source: nextSource,
    note: empIncome > 0
      ? 'Lesser of ' + d.year + ' max ($' + maxAmt.toLocaleString('en-CA') + ') and lines 10100+10400 ($' + empIncome.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ').'
      : 'Defaulted to ' + d.year + ' max ($' + maxAmt.toLocaleString('en-CA') + '); will cap at lines 10100+10400 once entered.'
  };
  return true;
}

const PROVISIONAL_EXTRA_CREDIT_LINES = ['31200','30300','32300','32400','32600','33200'];

let taxParams = null;

function taxParamsEngine(p) {
  const caps = (rows) => rows.map(([cap, rate]) => [cap === null ? Infinity : cap, rate]);
  return {
    federal: { brackets: caps(p.federal.brackets), bpa: p.federal.bpa, creditRate: p.federal.creditRate, employmentAmount: p.federal.employmentAmount },
    alberta: { brackets: caps(p.alberta.brackets), bpa: p.alberta.bpa, creditRate: p.alberta.creditRate }
  };
}

function provisionalParams(d) {
  if (!taxParams || taxParams.year !== d.year) {
    throw Error('Tax parameters for ' + d.year + ' are not loaded. Press "Load tax parameters" first.');
  }
  return taxParamsEngine(taxParams);
}

function explainPrefillSkip_(code, d) {
  const cur = (d && d.lines && d.lines[code]) || emptyLine();
  if (cur.status === 'CONFIRMED' || cur.status === 'NA') return code + ': skipped (' + cur.status + ')';
  const hasVal = !(cur.amount === null || cur.amount === undefined || cur.amount === '' ||
    (Number(cur.amount) === 0 && cur.status === 'UNANSWERED'));
  if (hasVal) return code + ': kept existing ' + cur.amount + ' (' + cur.status + ')';
  return code + ': no parameter for ' + d.year;
}

async function loadTaxParameters(refresh) {
  if (busy) return;
  busy = true;
  message = refresh ? 'Refreshing tax parameters from CRA / Alberta…' : 'Loading tax parameters…';
  render();
  try {
    await ensureFederalPrefillForYear(draft.year, Boolean(refresh));
    if (token) {
      const res = await request(refresh ? 'refreshTaxParameters' : 'getTaxParameters');
      taxParams = res.params;
      if (res.params && res.params.federal) {
        federalPrefillByYear[Number(res.params.year)] = {
          ...res.params.federal,
          status: res.params.status,
          updatedAt: res.params.updatedAt
        };
      }
      const p31260 = apply31260Prefill(draft, false);
      const p30000 = apply30000Prefill(draft, false);
      if (p30000 || p31260) touch();
      const notes = [];
      notes.push(p30000 ? '30000=' + draft.lines['30000'].amount : explainPrefillSkip_('30000', draft));
      notes.push(p31260 ? '31260=' + draft.lines['31260'].amount : explainPrefillSkip_('31260', draft));
      message = 'Tax parameters ' + res.params.year + ' loaded (' + res.params.status + '). [' + notes.join(' | ') + ']' +
        (res.changes && res.changes.length ? ' ' + res.changes.length + ' value(s) changed in the Tax_Parameters sheet; review them and set Status to APPROVED.' : '') +
        (res.warnings && res.warnings.length ? ' Warnings: ' + res.warnings.join(' | ') : '');
    } else {
      const p31260 = apply31260Prefill(draft, false);
      const p30000 = apply30000Prefill(draft, false);
      if (p30000 || p31260) touch();
      const notes = [];
      notes.push(p30000 ? '30000=' + draft.lines['30000'].amount : explainPrefillSkip_('30000', draft));
      notes.push(p31260 ? '31260=' + draft.lines['31260'].amount : explainPrefillSkip_('31260', draft));
      message = 'CRA federal parameters for ' + draft.year + ' loaded. [' + notes.join(' | ') + ']';
    }
  } catch (err) {
    const p31260 = apply31260Prefill(draft, false);
    const p30000 = apply30000Prefill(draft, false);
    if (p30000 || p31260) touch();
    message = err.message;
  } finally {
    busy = false;
    render();
  }
}

function taxParamsStatusHtml() {
  const ok = taxParams && Number(taxParams.year) === Number(draft.year);
  return '<p>' + (ok
    ? 'Tax parameters ' + taxParams.year + ': ' + esc(taxParams.status) + (taxParams.updatedAt ? ' · ' + esc(taxParams.updatedAt) : '')
    : ft25Badge(false, 'Tax parameters for ' + draft.year + ' are not loaded')) + '</p>' +
    '<button type="button" data-ft25-action="load-tax-params">Load tax parameters</button>' +
    '<button type="button" data-ft25-action="refresh-tax-params">Refresh from CRA / Alberta (updates sheet)</button>' +
    '<button type="button" data-ft25-action="prefill-30000-31260">Prefill 30000 &amp; 31260</button>';
}



function provisionalTaxFromBrackets(income, brackets) {
  let remaining = Math.max(0, Math.round(income * 100) / 100);
  let tax = 0;
  let previousCap = 0;

  for (const [cap, rate] of brackets) {
    const amount = Math.min(remaining, cap - previousCap);
    if (amount <= 0) break;
    tax += amount * rate;
    remaining -= amount;
    previousCap = cap;
  }

  return tax;
}

function provisional2025Return(d, d12) {
  const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
  const line = (code) => {
    const value = d.lines?.[code]?.amount;
    return Number.isFinite(value) ? value : 0;
  };

  const foreignTax = d.foreignTax || freshForeign25();
  const hongKong = (foreignTax.countries || []).find(
    (c) => /HONG KONG/i.test(c.country || '')
  ) || { netBefore: 0, taxBefore: 0, d11: 0 };

  const foreignNet = hongKong.netBefore ?? 0;
  const foreignTaxPaid = hongKong.taxBefore ?? 0;
  const d11 = hongKong.d11 ?? 0;
  const abDividendCredit = foreignTax.provisionalAbDividendCredit ?? 0;

  const otherForeignDeductions = (foreignTax.countries || [])
    .filter((c) => c !== hongKong)
    .reduce((sum, c) => sum + (c.d11 ?? 0) + (c.d12 ?? 0), 0);

  const netIncome =
    line('15000')
    - line('20700')
    - line('21200')
    - line('22100')
    - line('22215')
    - line('22900')
    - (foreignTax.other23200 ?? 0)
    - otherForeignDeductions
    - d11
    - d12
    - line('24900')
    - line('25000')
    - line('25300');

  const adjustedIncome = netIncome;
  const taxableIncome = adjustedIncome;

const taxP = provisionalParams(d);
const federal = taxP.federal;
const alberta = taxP.alberta;


  const employmentAmount = Math.min(
    federal.employmentAmount,
    line('10100') + line('10400')
  );

  const extraCreditBase = PROVISIONAL_EXTRA_CREDIT_LINES
    .reduce((sum, code) => sum + line(code), 0);

  const federalCredits =
    (federal.bpa + line('30800') + employmentAmount + extraCreditBase) * federal.creditRate
    + line('40425')
    + line('34900');

  const albertaCredits =
    (alberta.bpa + line('30800') + extraCreditBase) * alberta.creditRate
    + abDividendCredit;

  const federalTax = provisionalTaxFromBrackets(
    taxableIncome,
    federal.brackets
  );

  const tax42900 = Math.max(0, federalTax - federalCredits);



  const albertaTax = provisionalTaxFromBrackets(
    taxableIncome,
    alberta.brackets
  );

  const ab68 = Math.max(0, albertaTax - albertaCredits);
  const ab63 = abDividendCredit;

  const line1 = Math.max(0, foreignTaxPaid - d11 - d12);
  const foreignIncome = Math.min(
    Math.max(0, foreignNet - d11 - d12),
    adjustedIncome
  );

  const line2 =
    adjustedIncome > 0
      ? (foreignIncome / adjustedIncome) * (tax42900 + line('40425'))
      : 0;

  const federalCredit = Math.min(
    line1,
    line2,
    tax42900 + line('40425')
  );

  const t2036Line4 =
    adjustedIncome > 0
      ? (foreignIncome / adjustedIncome) * (ab63 + ab68)
      : 0;

  const albertaCredit = Math.min(
    Math.max(0, line1 - federalCredit),
    t2036Line4,
    ab63 + ab68
  );

  const unusedForeignTax = Math.max(
    0,
    line1 - federalCredit - albertaCredit
  );

  const combinedTax =
    (tax42900 - federalCredit) + (ab68 - albertaCredit);

  return {
  d12: round2(d12),
  extraCreditBase: round2(extraCreditBase),
  netIncome: round2(netIncome),
  adjustedIncome: round2(adjustedIncome),
  taxableIncome: round2(taxableIncome),
  tax42900: round2(tax42900),
  ab63: round2(ab63),
  ab68: round2(ab68),
  federalCredit: round2(federalCredit),
  albertaCredit: round2(albertaCredit),
  unusedForeignTax: round2(unusedForeignTax),
  combinedTax: round2(combinedTax)
};
}

function provisional2025Optimize2012(d) {
  const foreignTax = d.foreignTax || freshForeign25();
  const hongKong = (foreignTax.countries || []).find(
    (c) => /HONG KONG/i.test(c.country || '')
  );

  const maxD12 = Math.max(0, (hongKong?.taxBefore ?? 0) - (hongKong?.d11 ?? 0));
  const maxCents = Math.round(maxD12 * 100);

  let best = provisional2025Return(d, 0);
  let bestCents = 0;

  const coarseStepCents = Math.max(1, Math.round(maxCents / 100));

  for (let cents = 0; cents <= maxCents; cents += coarseStepCents) {
    const result = provisional2025Return(d, cents / 100);
    if (result.combinedTax < best.combinedTax - 0.005) {
      best = result;
      bestCents = cents;
    }
  }

  const lowCents = Math.max(0, bestCents - coarseStepCents);
  const highCents = Math.min(maxCents, bestCents + coarseStepCents);
  const fineStepCents = Math.max(1, Math.round(coarseStepCents / 100));

  for (let cents = lowCents; cents <= highCents; cents += fineStepCents) {
    const result = provisional2025Return(d, cents / 100);
    if (result.combinedTax < best.combinedTax - 0.005) {
      best = result;
    }
  }

  const exact = provisional2025Return(d, maxCents / 100);
  if (exact.combinedTax < best.combinedTax - 0.005) {
    best = exact;
  }

  return best;
}


function prefillForeignReturnInputs(d) {
  const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
  const foreignTax = d.foreignTax || freshForeign25();

  const proposed2012 = ft25SelectedHongKong12(foreignTax);

  const result = provisional2025Return(d, proposed2012);

  const next = JSON.parse(JSON.stringify(d));
  next.foreignTax = next.foreignTax || freshForeign25();

  next.foreignTax.netIncome = round2(result.adjustedIncome);
next.foreignTax.tax42900 = round2(result.tax42900);
  next.foreignTax.dividend40425 = result.tax42900
    ? next.foreignTax.dividend40425 ?? 0
    : next.foreignTax.dividend40425 ?? 0;
next.foreignTax.ab63 = round2(result.ab63);
next.foreignTax.ab68 = round2(result.ab68);

next.foreignTax.prefilledReturnInputs = {
  proposed2012: round2(result.d12),
  adjustedIncome: round2(result.adjustedIncome),
  tax42900: round2(result.tax42900),
  dividend40425: round2(next.foreignTax.dividend40425 ?? 0),
  ab63: round2(result.ab63),
  ab68: round2(result.ab68),
  federalCredit: round2(result.federalCredit),
  albertaCredit: round2(result.albertaCredit),
  unusedForeignTax: round2(result.unusedForeignTax),
  combinedTax: round2(result.combinedTax)
};

  next.foreignTax.scope = false;
  next.foreignTax.reviewed = false;

  return {
    draft: next,
    result
  };
}


function ft25SelectedHongKong12(f){
  const hk=(f.countries||[]).find((c)=>/HONG KONG/i.test(c.country||''));
  if(hk&&typeof hk.d12==='number'&&Number.isFinite(hk.d12))return hk.d12;
  return typeof f.proposed2012==='number'&&Number.isFinite(f.proposed2012)?f.proposed2012:0;
}
const FT25_DEDUCTION_LINES=['20700','21200','22100','22215','22900'];
const FT25_NOTE3_LINES=['24900','25000','25300'];
function ft25Cents(v){return typeof v==='number'&&Number.isFinite(v)?Math.round(v*100):null;}
function ft25Line(d,code){const l=d.lines&&d.lines[code];if(l&&l.status==='NA')return {ok:true,cents:0,status:'NA'};if(l&&typeof l.amount==='number'&&Number.isFinite(l.amount)&&['ENTERED','CONFIRMED'].includes(l.status))return {ok:true,cents:Math.round(l.amount*100),status:l.status};return {ok:false,cents:null,status:l?l.status:'UNANSWERED'};}
function foreign25Check(d){
 const f=d.foreignTax||freshForeign25(),out={countries:[],issues:[],other:null,total23200:null,current23200:null,state:'NOT_SET',formula:'',proposedConflict:null};
 let ded=0,complete=true;
 for(const c of f.countries){const tax=ft25Cents(c.taxBefore),d11=ft25Cents(c.d11),d12=ft25Cents(c.d12);
  if(tax===null||d11===null||d12===null){complete=false;out.issues.push((c.country||'Country')+': enter eligible tax and explicit 0 for 20(11)/20(12).');out.countries.push({country:c.country,tax:null,d11:null,d12:null,remaining:null,over:false});continue;}
  const over=d11+d12>tax;if(over)out.issues.push(c.country+': 20(11)+20(12) exceeds the eligible tax.');
  ded+=d11+d12;out.countries.push({country:c.country,tax:tax/100,d11:d11/100,d12:d12/100,remaining:Math.max(0,tax-d11-d12)/100,over});}
 const other=ft25Cents(f.other23200);if(other===null){complete=false;out.issues.push('Enter other non-foreign 23200 deductions (0 if none).');}
 out.other=other===null?null:other/100;
 if(complete&&f.mode==='CALC'){const tot=ded+other;out.total23200=tot/100;out.formula='20(11) + 20(12) of all country rows '+(ded/100).toFixed(2)+' + other non-foreign '+(other/100).toFixed(2)+' = '+(tot/100).toFixed(2);}
 const hk=f.countries.find(c=>/HONG KONG/i.test(c.country||''));
 if(hk&&typeof f.proposed2012==='number'&&f.proposed2012>0&&ft25Cents(hk.d12)!==ft25Cents(f.proposed2012))out.proposedConflict={row:hk.d12,proposed:f.proposed2012};
 const cur=d.lines&&d.lines['23200'];out.current23200=cur&&typeof cur.amount==='number'?cur.amount:null;
 if(out.current23200===null)out.state='NOT_SET';else if(out.total23200===null)out.state='UNKNOWN';else out.state=Math.round(out.current23200*100)===Math.round(out.total23200*100)?'MATCH':'DIFFERENT';
 return out;
}
function foreign25NetIncome(d){
 const f=d.foreignTax||freshForeign25(),issues=[],rows=[],name=Object.fromEntries(LINES.map(l=>[l[0],l[1]]));
 const t=ft25Line(d,'15000');if(!t.ok)issues.push('Line 15000 (total income) is unanswered; apply the reviewed total first.');
 let ded=0;for(const c of FT25_DEDUCTION_LINES){const x=ft25Line(d,c);rows.push({line:c,label:name[c]||c,amount:x.ok?x.cents/100:null,status:x.status});if(x.ok)ded+=x.cents;else issues.push('Line '+c+' ('+(name[c]||c)+') is unanswered; enter or confirm 0.');}
 let fx=0,fxOk=true;for(const c of f.countries){const a=ft25Cents(c.d11),b=ft25Cents(c.d12);if(a===null||b===null){fxOk=false;issues.push((c.country||'Country')+': enter explicit 0 for 20(11)/20(12).');}else fx+=a+b;}
 const other=ft25Cents(f.other23200);if(other===null)issues.push('Enter other non-foreign 23200 deductions (0 if none).');
 const ded23200=fxOk&&other!==null?fx+other:null;
 rows.push({line:'23200',label:'Other deductions = 20(11) + 20(12) + other non-foreign (this worksheet)',amount:ded23200===null?null:ded23200/100,status:'WORKSHEET'});
 let proposed23600=null,note3=null;
 if(t.ok&&ded23200!==null){proposed23600=t.cents-ded-ded23200;}
 const n3=[];let n3c=0,n3ok=true;for(const c of FT25_NOTE3_LINES){const x=ft25Line(d,c);n3.push({line:c,label:name[c]||c,amount:x.ok?x.cents/100:null,status:x.status});if(x.ok)n3c+=x.cents;else{n3ok=false;issues.push('Line '+c+' ('+(name[c]||c)+') is unanswered; it reduces note-3 net income. Confirm 0 if none.');}}
 if(proposed23600!==null&&n3ok)note3=proposed23600-n3c;
 if(proposed23600!==null&&proposed23600<0)issues.push('Proposed net income is negative; use reviewed external results.');
 const cur=d.lines&&d.lines['23600'];
 return {rows,note3Rows:n3,issues:[...new Set(issues)],total15000:t.ok?t.cents/100:null,proposed23600:proposed23600===null?null:proposed23600/100,note3:note3===null?null:note3/100,current23600:cur&&typeof cur.amount==='number'?cur.amount:null,worksheetNetIncome:typeof f.netIncome==='number'?f.netIncome:null};
}
const API={LINES,blank,parseMoney,hash,validateDraft,resolveSettings,investmentCandidates,componentHash,staleComponents,statusOf,refundSuggestions,refundBasis,SLIP_BOXES,migrateInvestment,validateInvestment,activeSlips,investmentSummary,investmentBasis,rowKey,hsbcRowAllowed,employmentSummary,employmentBasis,validateDispositions,activeDispositions,dispositionStructuralIssues,dispositionIssues,dispositionGain,dispositionSummary,capitalImportKey,matchingCapitalSales,validateBenefits,benefitsSummary,benefitsBasis,withholdingBasis,freshSchedule3,scheduleState,validateSchedule3,scheduleCandidates,scheduleRowIssues,scheduleRowGain,scheduleSummary,scheduleBasis,planT5008FilingSelection,t3OtherIncomeBasis,t3OtherIncomeSummary,planT3OtherIncome,freshForms5,forms5State,validateForms5,form5Basis,form5Summary,planForm5,freshForeign25,validateForeign25,foreign25Basis,foreign25Summary,planForeign25,foreign25Check,foreign25NetIncome,provisional2025Return,provisional2025Optimize2012,prefillForeignReturnInputs};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}

let draft=blank(),revision=0,dirty=false,token,host,snapshot=null,candidates,busy=false,message='Draft not yet saved. Financial data is not stored in browser localStorage.';
let rememberToken=false;
let autoLoadAttempted=false;
let lineFilter='ALL';
let familySummaryView=false;
let familySummaryFilter='ALL';
let _familyDraftCache={};
let _familySummaryLoading=false;
const FAMILY_SUMMARY_KEY_LINES=['10100','11900','12000','12100','12600','12700','13000','13010','15000','23600','25300','26000','30000','31200','31260','32300','32400','33200','34900','35000','40425','40500','42000','42800','43500','43700','48200','48400','48500'];

function familySummaryKey_(year,id){
 return Number(year)+':'+String(id||'').toLowerCase();
}
function getMemberDraftForSummary_(m){
 if(m.id===draft.taxpayer.id){
  return {draft,revision,state:'ACTIVE',dirty,error:''};
 }
 const cached=_familyDraftCache[familySummaryKey_(draft.year,m.id)];
 if(cached)return cached;
 return {draft:null,revision:0,state:'UNLOADED',dirty:false,error:''};
}
async function loadAllFamilyDrafts_(force=false){
 const url=backendUrl();
 if(!url||!token){
  message='Enter your write token (and ensure Apps Script URL is set) to load other family members from Sheets.';
  render();
  return;
 }
 if(_familySummaryLoading)return;
 _familySummaryLoading=true;
 message='Loading saved '+draft.year+' drafts for all family members…';
 render();
 let loaded=0,empty=0,failed=0;
 try{
  const others=familyProfiles.filter(m=>m.id!==draft.taxpayer.id);
  for(const m of others){
   const key=familySummaryKey_(draft.year,m.id);
   if(!force&&_familyDraftCache[key]&&_familyDraftCache[key].state!=='ERROR')continue;
   try{
    const resp=await fetch(url,{
     method:'POST',
     headers:{'Content-Type':'text/plain;charset=utf-8'},
     body:JSON.stringify({action:'getT1PreparationDraft',writeToken:token,taxpayerId:m.id,year:draft.year})
    });
    const data=await resp.json();
    if(!resp.ok||!data.success)throw Error(data.error||'Request failed');
    if(data.draft){
     const valid=validateDraft(data.draft);
     migrateInvestment(valid);
     _familyDraftCache[key]={draft:valid,revision:data.revision||0,state:'OK',dirty:false,error:''};
     loaded++;
    }else{
     _familyDraftCache[key]={draft:null,revision:0,state:'EMPTY',dirty:false,error:''};
     empty++;
    }
   }catch(err){
    _familyDraftCache[key]={draft:null,revision:0,state:'ERROR',dirty:false,error:err.message||'Failed'};
    failed++;
   }
  }
  message='Family summary updated for '+draft.year+': '+loaded+' saved draft(s) loaded'+(empty?', '+empty+' empty':'')+(failed?', '+failed+' error(s)':'')+'.';
 }finally{
  _familySummaryLoading=false;
  render();
 }
}
function familySummaryRows_(){
 const members=familyProfiles.map(m=>({m,entry:getMemberDraftForSummary_(m)}));
 return LINES.filter(([c])=>{
  if(familySummaryFilter==='KEY')return FAMILY_SUMMARY_KEY_LINES.includes(c);
  if(familySummaryFilter==='NONZERO'){
   return members.some(({entry})=>{
    const l=entry.draft?.lines?.[c];
    if(!l)return false;
    return (l.amount!==null&&l.amount!==undefined&&Number(l.amount)!==0)||l.status==='CONFIRMED';
   });
  }
  return true;
 });
}
let _spOptA='';
let _spOptB='';
let _spOptMedTotal='';
let _spOptDonTotal='';
let _spOptTuitionTotal='';

function spOptBracketTax_(income,brackets){
 let remaining=Math.max(0,Number(income)||0),prev=0,tax=0;
 for(const [rawCap,rate] of brackets){
  const cap=rawCap===null?Infinity:Number(rawCap);
  const slice=Math.max(0,Math.min(remaining,cap-prev));
  tax+=slice*Number(rate);
  remaining-=slice;
  prev=cap;
  if(remaining<=0)break;
 }
 return Math.round(tax*100)/100;
}
function spOptMemberMedGross_(d){
 if(!d)return 0;
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 let t4b85=0;
 for(const s of activeSlips(d).filter(s=>s.type==='T4'))t4b85+=Number(s.boxes?.['85'])||0;
 const stored=readStoredMedRows_(d);
 const rows=hasMedRowContent_(stored)?stored:parseMedRowsFromNote_(d.lines?.['33200']?.note);
 let receipts=0;
 if(rows&&rows.length){
  for(const r of rows){
   const n=Number(String(r.amount??'').replace(/,/g,''));
   if(Number.isFinite(n)&&n>0)receipts+=n;
  }
 }
 return r2(t4b85+receipts);
}
function spOptMemberDonBase_(d){
 if(!d)return 0;
 const note=String(d.lines?.['34900']?.note||'');
 const m=note.match(/Eligible claimed\s*\$([0-9,]+(?:\.[0-9]+)?)/i);
 if(m)return Math.round(Number(m[1].replace(/,/g,''))*100)/100;
 let emp=0;
 for(const s of activeSlips(d).filter(s=>s.type==='T4'))emp+=Number(s.boxes?.['46'])||0;
 return Math.round(emp*100)/100;
}
function spOptTaxConfig_(year){
 const y=Number(year)||2025;
 const fed=taxParams&&Number(taxParams.year)===y&&taxParams.federal?taxParams.federal:null;
 const ab=taxParams&&Number(taxParams.year)===y&&taxParams.alberta?taxParams.alberta:null;
 const fedLowRate=fed&&Number(fed.creditRate)>0?Number(fed.creditRate):(y===2025?0.145:y>=2026?0.14:0.15);
 const fedBrackets=fed&&Array.isArray(fed.brackets)&&fed.brackets.length?fed.brackets:null;
 const fedTopThreshold=fedBrackets&&fedBrackets.length>=2&&fedBrackets[fedBrackets.length-2][0]?Number(fedBrackets[fedBrackets.length-2][0]):253414;
 const medRate=fed&&Number(fed.medicalRate)>0?Number(fed.medicalRate):0.03;
 const medCap=fed&&Number(fed.medicalCap)>0?Number(fed.medicalCap):(_MED_CAP_FALLBACK[y]||2834);
 const abBrackets=ab&&Array.isArray(ab.brackets)&&ab.brackets.length?ab.brackets:null;
 const abBpa=ab&&Number(ab.bpa)>0?Number(ab.bpa):22323;
 const abCreditRate=ab&&Number(ab.creditRate)>0?Number(ab.creditRate):0.08;
 return {y,hasFedParams:!!fedBrackets,hasAbParams:!!abBrackets,fedLowRate,fedBrackets,fedTopThreshold,medRate,medCap,abBrackets,abBpa,abCreditRate};
}
function simMemberTax_(d,ov,cfg){
 if(!d)return {fedTax:0,abTax:0,total:0,med33200:0,donFedCredit:0,donAbCredit:0};
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 const l=c=>Number(d.lines?.[c]?.amount)||0;
 const net23600=Math.max(0,l('23600'));
 const taxable26000=Math.max(0,l('26000'));
 const medThreshold=net23600>0?r2(Math.min(net23600*cfg.medRate,cfg.medCap)):cfg.medCap;
 const med33200=ov.medGross!==undefined?r2(Math.max(0,ov.medGross-medThreshold)):Math.max(0,l('33200'));
 const donBase=Math.max(0,ov.donBase!==undefined?ov.donBase:spOptMemberDonBase_(d));
 const t32400=Math.max(0,ov.t32400!==undefined?ov.t32400:l('32400'));

 // Federal donation credit (first $200 at lowRate, excess at 29% / 33%)
 const dFirst=Math.min(donBase,200);
 const dExcess=Math.max(0,donBase-200);
 const topIncome=Math.max(0,taxable26000-cfg.fedTopThreshold);
 const dTop=Math.min(dExcess,topIncome);
 const dMid=Math.max(0,dExcess-dTop);
 const donFedCredit=r2(dFirst*cfg.fedLowRate+dMid*0.29+dTop*0.33);

 const fedBase=r2(l('30000')+l('30300')+l('30800')+l('31200')+l('31260')+l('32300')+t32400+l('32600')+med33200);
 const fedNrc=r2(fedBase*cfg.fedLowRate+donFedCredit);
 const fedGross=cfg.fedBrackets?spOptBracketTax_(taxable26000,cfg.fedBrackets):r2(Math.max(0,l('42000')+l('35000')+Math.max(0,l('40425'))+Math.max(0,l('40500'))));
 const fedTax=r2(Math.max(0,fedGross-fedNrc-Math.max(0,l('40425'))-Math.max(0,l('40500'))));

 let abTax=0,donAbCredit=0;
 if(d.province==='AB'||!d.province){
  donAbCredit=donBase>0?r2(Math.min(donBase,200)*0.60+Math.max(0,donBase-200)*0.21):0;
  // Alberta excludes 31260 and 32400 (eliminated since 2020)
  const abBase=r2(cfg.abBpa+l('30300')+l('30800')+l('31200')+l('32600')+med33200);
  const abNrc=r2(abBase*cfg.abCreditRate+donAbCredit);
  const divs=ab428GetDivTotals_(d);
  const ab63=r2(divs.eligible*0.0812+divs.nonEligible*0.0218);
  const provFtc=Math.max(0,Number(d.foreignTax?.provincial?.amount)||0);
  const abGross=cfg.abBrackets?spOptBracketTax_(taxable26000,cfg.abBrackets):r2(Math.max(0,l('42800')+abNrc+ab63+provFtc));
  abTax=r2(Math.max(0,abGross-abNrc-ab63-provFtc));
 }
 return {fedTax,abTax,total:r2(fedTax+abTax),med33200,donFedCredit,donAbCredit,medThreshold};
}
function spousalOptimizerUI_(members){
 const loaded=members.filter(({entry})=>!!entry.draft);
 if(loaded.length<2){
  return `<section class="ft25-panel" style="margin-top:1rem">
   <h4>Spousal Tax Optimizer (${draft.year})</h4>
   <p><small>Load at least <strong>2 family member drafts</strong> from Google Sheets (click <em>Refresh all from Sheets</em> above) to compare spousal allocations for medical expenses (33200), donations (34900 / AB 58969), and child tuition transfers (32400).</small></p>
  </section>`;
 }
 if(!_spOptA||!loaded.some(({m})=>m.id===_spOptA)){
  const pref=loaded.find(({m})=>m.id==='patrick')||loaded[0];
  _spOptA=pref.m.id;
 }
 if(!_spOptB||_spOptB===_spOptA||!loaded.some(({m})=>m.id===_spOptB)){
  const sp=loaded.find(({m})=>m.id!==_spOptA&&/spouse|partner/i.test(m.relation||''))||loaded.find(({m})=>m.id!==_spOptA);
  _spOptB=sp?sp.m.id:'';
 }
 const recA=loaded.find(({m})=>m.id===_spOptA);
 const recB=loaded.find(({m})=>m.id===_spOptB);
 if(!recA||!recB)return '';
 const dA=recA.entry.draft,dB=recB.entry.draft;
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 const cfg=spOptTaxConfig_(draft.year);
 const parsePool=(raw,fallback)=>{
  const s=String(raw??'').trim().replace(/,/g,'');
  if(!s)return fallback;
  const n=Number(s);
  return Number.isFinite(n)&&n>=0?r2(n):fallback;
 };
 const famRows=readStoredFamilyMedRows_(draft.year);
 let sharedReceipts=0;
 if(hasMedRowContent_(famRows)){
  for(const r of famRows){
   if(r.included===false)continue;
   const n=Number(String(r.amount??'').replace(/,/g,''));
   if(Number.isFinite(n)&&n>0)sharedReceipts+=n;
  }
 }
 let t4b85A=0,t4b85B=0;
 for(const s of activeSlips(dA).filter(s=>s.type==='T4'))t4b85A+=Number(s.boxes?.['85'])||0;
 for(const s of activeSlips(dB).filter(s=>s.type==='T4'))t4b85B+=Number(s.boxes?.['85'])||0;
 const autoMed=hasMedRowContent_(famRows)?r2(sharedReceipts+t4b85A+t4b85B):r2(spOptMemberMedGross_(dA)+spOptMemberMedGross_(dB));
 const autoDon=r2(spOptMemberDonBase_(dA)+spOptMemberDonBase_(dB));
 const tCache=readTuitionTransferCache_(draft.year);
 let autoTuition=0;
 for(const [id,ent] of Object.entries(tCache)){
  if(id===dA.taxpayer.id||id===dB.taxpayer.id)continue;
  const rel=String(ent?.relation||'').toLowerCase();
  if(rel==='spouse / partner'||rel==='spouse'||rel==='partner')continue;
  autoTuition+=Math.min(5000,Number(ent?.amount)||0);
 }
 if(autoTuition<=0)autoTuition=(Number(dA.lines?.['32400']?.amount)||0)+(Number(dB.lines?.['32400']?.amount)||0);
 autoTuition=r2(autoTuition);

 const medPool=parsePool(_spOptMedTotal,autoMed);
 const donPool=parsePool(_spOptDonTotal,autoDon);
 const tuitionPool=parsePool(_spOptTuitionTotal,autoTuition);

 const curA=simMemberTax_(dA,{},cfg);
 const curB=simMemberTax_(dB,{},cfg);
 const curTotal=r2(curA.total+curB.total);

 const donOptions=[
  {key:'allA',label:'All on '+recA.m.name,dA:donPool,dB:0},
  {key:'allB',label:'All on '+recB.m.name,dA:0,dB:donPool}
 ];
 if(donPool>200){
  donOptions.push({key:'split200A',label:'$200 on '+recB.m.name+', rest on '+recA.m.name,dA:r2(donPool-200),dB:200});
  donOptions.push({key:'split200B',label:'$200 on '+recA.m.name+', rest on '+recB.m.name,dA:200,dB:r2(donPool-200)});
 }
 let best=null;
 const scenarios=[];
 for(const medOwner of ['A','B']){
  for(const donOpt of donOptions){
   for(const tuOwner of ['A','B']){
    const sA=simMemberTax_(dA,{medGross:medOwner==='A'?medPool:0,donBase:donOpt.dA,t32400:tuOwner==='A'?tuitionPool:0},cfg);
    const sB=simMemberTax_(dB,{medGross:medOwner==='B'?medPool:0,donBase:donOpt.dB,t32400:tuOwner==='B'?tuitionPool:0},cfg);
    const total=r2(sA.total+sB.total);
    const sc={medOwner,donOpt,tuOwner,sA,sB,total};
    scenarios.push(sc);
    if(!best||total<best.total-0.005)best=sc;
   }
  }
 }
 const savingsVsCur=r2(Math.max(0,curTotal-best.total));
 const paramBadge=cfg.hasFedParams&&cfg.hasAbParams
  ?`<span class="cra-pill cra-pill-ok">Using ${cfg.y} Tax_Parameters</span>`
  :`<span class="cra-pill cra-pill-warn">Partial fallback rates (load ${cfg.y} Tax Parameters for exact brackets)</span>`;
 return `<section class="ft25-panel" id="t1-spousal-optimizer" style="margin-top:1rem">
  <div class="t1-header-row">
   <h4>Spousal Tax Optimizer (${draft.year})</h4>
   ${paramBadge}
  </div>
  <p><small>Read-only simulation comparing combined federal + Alberta tax across all allocations of pooled medical receipts (<code>33200</code> / AB <code>58689</code>), charitable donations (<code>34900</code> / AB <code>58969</code> — including splitting <strong>$200 each</strong> for the 60% AB first-tier credit), and child tuition transfers (<code>32400</code> — federal only).</small></p>
  <div class="t1-controls" style="margin:.5rem 0">
   <label>Spouse A <select data-sp-opt="a">${loaded.map(({m})=>`<option value="${esc(m.id)}" ${m.id===_spOptA?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>
   <label>Spouse B <select data-sp-opt="b">${loaded.map(({m})=>`<option value="${esc(m.id)}" ${m.id===_spOptB?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>
   <label>Pooled medical receipts (CAD) <input data-sp-opt="med" inputmode="decimal" value="${esc(_spOptMedTotal)}" placeholder="${autoMed.toFixed(2)}" style="width:7.5rem"></label>
   <label>Pooled donations eligible base (CAD) <input data-sp-opt="don" inputmode="decimal" value="${esc(_spOptDonTotal)}" placeholder="${autoDon.toFixed(2)}" style="width:7.5rem"></label>
   <label>Child tuition transfer (CAD) <input data-sp-opt="tuition" inputmode="decimal" value="${esc(_spOptTuitionTotal)}" placeholder="${autoTuition.toFixed(2)}" style="width:7.5rem"></label>
  </div>
  <dl style="margin:.6rem 0">
   <dt>Current combined tax (${esc(recA.m.name)} + ${esc(recB.m.name)})</dt><dd>CAD ${fmt(curTotal)} (${esc(recA.m.name)}: $${fmt(curA.total)} · ${esc(recB.m.name)}: $${fmt(curB.total)})</dd>
   <dt>Recommended optimal combined tax</dt><dd><strong>CAD ${fmt(best.total)}</strong> (${esc(recA.m.name)}: $${fmt(best.sA.total)} · ${esc(recB.m.name)}: $${fmt(best.sB.total)})</dd>
   <dt>Estimated savings vs. current drafts</dt><dd><strong>${savingsVsCur>0?'CAD '+fmt(savingsVsCur):'Already optimal ($0.00)'}</strong></dd>
  </dl>
  <div class="t1-scroll"><table>
   <thead><tr><th>Optimizable item</th><th>Best allocation</th><th class="num">${esc(recA.m.name)}</th><th class="num">${esc(recB.m.name)}</th><th>Why</th></tr></thead>
   <tbody>
    <tr>
     <td>Medical expenses (<code>33200</code> / AB <code>58689</code>)</td>
     <td>${medPool>0?`Claim all on <strong>${esc(best.medOwner==='A'?recA.m.name:recB.m.name)}</strong>`:'None entered'}</td>
     <td class="num">${fmt(best.sA.med33200)}</td>
     <td class="num">${fmt(best.sB.med33200)}</td>
     <td><small>Threshold: ${esc(recA.m.name)} $${fmt(best.sA.medThreshold)} vs ${esc(recB.m.name)} $${fmt(best.sB.medThreshold)}</small></td>
    </tr>
    <tr>
     <td>Donations eligible base (<code>34900</code> / AB <code>58969</code>)</td>
     <td>${donPool>0?`<strong>${esc(best.donOpt.label)}</strong>`:'None entered'}</td>
     <td class="num">${fmt(best.donOpt.dA)}</td>
     <td class="num">${fmt(best.donOpt.dB)}</td>
     <td><small>Tests AB 60% first-$200 tier on both spouses + fed 29%/33%</small></td>
    </tr>
    <tr>
     <td>Child tuition transfer (<code>32400</code>)</td>
     <td>${tuitionPool>0?`Claim on <strong>${esc(best.tuOwner==='A'?recA.m.name:recB.m.name)}</strong>`:'None entered'}</td>
     <td class="num">${fmt(best.tuOwner==='A'?tuitionPool:0)}</td>
     <td class="num">${fmt(best.tuOwner==='B'?tuitionPool:0)}</td>
     <td><small>Federal credit only (AB eliminated new tuition transfers)</small></td>
    </tr>
   </tbody>
  </table></div>
  <p><small>Simulation only — does not overwrite saved drafts. Verify final allocations in CRA-certified tax software before filing.</small></p>
 </section>`;
}
function familySummaryUI(){
 const members=familyProfiles.map(m=>({m,entry:getMemberDraftForSummary_(m)}));
 const statusPill=entry=>{
  if(entry.state==='ACTIVE')return `<span class="cra-pill cra-pill-ok">Active${entry.dirty?' (unsaved)':''}</span>`;
  if(entry.state==='OK')return `<span class="cra-pill cra-pill-ok">Rev ${entry.revision}</span>`;
  if(entry.state==='EMPTY')return `<span class="cra-pill cra-pill-warn">No draft</span>`;
  if(entry.state==='ERROR')return `<span class="cra-pill cra-pill-bad" title="${esc(entry.error)}">Error</span>`;
  return `<span class="cra-pill cra-pill-warn">Not loaded</span>`;
 };
 const lineCell=(d,c)=>{
  if(!d)return '<td class="num"><small>—</small></td>';
  const l=d.lines?.[c];
  if(!l||l.amount===null||l.amount===undefined)return '<td class="num"><small>—</small></td>';
  const short=l.status==='CONFIRMED'?'C':l.status==='NA'?'N/A':l.status==='ENTERED'?'E':'';
  return `<td class="num">${fmt(Number(l.amount))}${short?` <small class="t1-fs-st" title="${esc(l.status)}">${short}</small>`:''}</td>`;
 };
 const lineTotal=c=>{
  let sum=0,any=false;
  for(const {entry} of members){
   const amt=entry.draft?.lines?.[c]?.amount;
   if(amt!==null&&amt!==undefined&&Number.isFinite(Number(amt))){sum+=Number(amt);any=true;}
  }
  return any?Math.round(sum*100)/100:null;
 };
 const rows=familySummaryRows_();
 const fmtOpt=v=>v===null?'—':fmt(v);
 return `<section class="t1-family-summary" id="t1-family-summary">
  <div class="t1-header-row">
   <h3>Family Tax Summary — All Members (${draft.year})</h3>
   <div class="t1-controls">
    <button type="button" data-action="family-summary-refresh" ${_familySummaryLoading?'disabled':''}>${_familySummaryLoading?'Loading…':'Refresh all from Sheets'}</button>
    <button type="button" data-action="family-summary-csv">Export Family CSV</button>
    <button type="button" data-action="print">Print</button>
   </div>
  </div>
  <p><small>Shows the live in-memory draft for the active taxpayer (<strong>${esc(draft.taxpayer.name)}</strong>) alongside saved Google Sheets drafts for every other member in your family list for <strong>${draft.year}</strong>. Status tags: <strong>C</strong> = Confirmed, <strong>E</strong> = Entered, <strong>N/A</strong> = Zero / Not applicable.</small></p>
  <h4>Member overview (${draft.year})</h4>
  <div class="t1-scroll"><table>
   <thead><tr><th>Member</th><th>Prov</th><th>Draft status</th><th class="num">15000 Total Inc</th><th class="num">23600 Net Inc</th><th class="num">26000 Taxable</th><th class="num">43500 Payable</th><th class="num">48200 Credits</th><th class="num">48400 Refund</th><th class="num">48500 Owing</th><th class="num">Tuition C/F</th></tr></thead>
   <tbody>${members.map(({m,entry})=>{const cf=entry.draft?computeTuitionCarryforward_(entry.draft):null;return `<tr>
    <td><strong>${esc(m.name)}</strong><br><small>${esc(m.relation||'Family member')}</small></td>
    <td>${esc(entry.draft?.province||'—')}</td>
    <td>${statusPill(entry)}</td>
    ${['15000','23600','26000','43500','48200','48400','48500'].map(c=>lineCell(entry.draft,c)).join('')}
    <td class="num">${cf&&(cf.totalAvailable>0||cf.outstanding>0)?fmt(cf.outstanding):'<small>—</small>'}</td>
   </tr>`;}).join('')}</tbody>
   <tfoot><tr><th colspan="3">Family Total</th>${['15000','23600','26000','43500','48200','48400','48500'].map(c=>`<th class="num">${fmtOpt(lineTotal(c))}</th>`).join('')}<th class="num">${(()=>{const t=members.reduce((s,{entry})=>s+(entry.draft?computeTuitionCarryforward_(entry.draft).outstanding:0),0);return t>0?fmt(Math.round(t*100)/100):'—';})()}</th></tr></tfoot>
  </table></div>
  <div class="t1-line-filters" style="margin:.75rem 0">
   <span class="t1-line-filter-label">Show lines:</span>
   <button type="button" data-action="family-summary-filter" data-filter="ALL" aria-pressed="${familySummaryFilter==='ALL'}">All lines (${LINES.length})</button>
   <button type="button" data-action="family-summary-filter" data-filter="NONZERO" aria-pressed="${familySummaryFilter==='NONZERO'}">Non-zero / Confirmed</button>
   <button type="button" data-action="family-summary-filter" data-filter="KEY" aria-pressed="${familySummaryFilter==='KEY'}">Key lines (${FAMILY_SUMMARY_KEY_LINES.length})</button>
  </div>
  <div class="t1-scroll"><table>
   <thead><tr><th>Line</th><th>Description</th>${members.map(({m})=>`<th class="num">${esc(m.name)}</th>`).join('')}<th class="num">Family Total</th></tr></thead>
   <tbody>${rows.map(([c,label])=>`<tr>
    <td><strong>${c}</strong></td>
    <td>${esc(label)}</td>
    ${members.map(({entry})=>lineCell(entry.draft,c)).join('')}
    <td class="num"><strong>${fmtOpt(lineTotal(c))}</strong></td>
   </tr>`).join('')||`<tr><td colspan="${members.length+3}">No lines match this filter.</td></tr>`}</tbody>
  </table></div>
  ${spousalOptimizerUI_(members)}
 </section>`;
}
let step2CalcView='none';
const ft25OpenSteps=new Set(['A','B','C','D']);
const TOKEN_STORAGE_PREFIX='t1WriteToken:';
const FAMILY_STORAGE_KEY='t1FamilyProfiles:v1';
let familyManagerOpen=false;

function slugifyTaxpayerId(value){
  return String(value||'')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g,'-')
    .replace(/^-+|-+$/g,'')
    .slice(0,64);
}
function defaultFamilyProfiles(){
  return [{id:'patrick',name:'Patrick',relation:'Primary',pureTaxInput:false}];
}
function loadFamilyProfiles(){
  try{
    const raw=localStorage.getItem(FAMILY_STORAGE_KEY);
    if(!raw)return defaultFamilyProfiles();
    const parsed=JSON.parse(raw);
    if(!Array.isArray(parsed)||!parsed.length)return defaultFamilyProfiles();
    const clean=[];const seen=new Set();
    for(const item of parsed){
      const id=String(item?.id||'').trim().toLowerCase();
      const name=String(item?.name||'').trim().slice(0,120);
      if(!(/^[a-z0-9][a-z0-9_-]{0,63}$/).test(id)||!name||seen.has(id))continue;
      seen.add(id);
      clean.push({
        id,
        name,
        relation:String(item?.relation||'Family member').trim().slice(0,40)||'Family member',
        pureTaxInput:Boolean(item?.pureTaxInput)
      });
    }
    if(!seen.has('patrick'))clean.unshift({id:'patrick',name:'Patrick',relation:'Primary',pureTaxInput:false});
    return clean.length?clean:defaultFamilyProfiles();
  }catch(e){
    return defaultFamilyProfiles();
  }
}
let familyProfiles=loadFamilyProfiles();
function saveFamilyProfiles(){
  try{localStorage.setItem(FAMILY_STORAGE_KEY,JSON.stringify(familyProfiles));}catch(e){}
}
function getMemberProfile(id){
  const key=String(id||draft.taxpayer.id||'').trim().toLowerCase();
  return familyProfiles.find(m=>m.id===key)||null;
}
function isPureTaxInput(targetDraft=draft){
  const m=getMemberProfile(targetDraft?.taxpayer?.id);
  if(m)return Boolean(m.pureTaxInput);
  return String(targetDraft?.taxpayer?.id||'').trim().toLowerCase()!=='patrick';
}
function ensureCurrentMemberInList(){
  const id=String(draft?.taxpayer?.id||'').trim().toLowerCase();
  const name=String(draft?.taxpayer?.name||'').trim();
  if(!id||!name)return;
  if(!familyProfiles.some(m=>m.id===id)){
    familyProfiles.push({id,name,relation:'Family member',pureTaxInput:id!=='patrick'});
    saveFamilyProfiles();
  }
}
function resetHelperRowsForYear(year){
  _t1436Rows=[{period:String(Math.max(2021,Number(year||draft.year)-1)),amount:''}];
  _sched9Rows=[{label:'',amount:''}];
  loadMedRows_(draft);
}
async function switchTaxpayerProfile(id,name,year=draft.year){
  const cleanId=String(id||'').trim().toLowerCase();
  const cleanName=String(name||'').trim();
  const targetYear=Number(year);
  if(!(/^[a-z0-9][a-z0-9_-]{0,63}$/).test(cleanId)||!cleanName)throw Error('Enter a valid taxpayer ID and display name.');
  if(!Number.isInteger(targetYear)||targetYear<2021||targetYear>2200)throw Error('Invalid T1 tax year.');
  if(busy)throw Error('Wait for the current T1 request to finish.');
  if(slipEditorDirty||dispositionDirty)throw Error('Save or cancel the open slip or transaction editor before switching taxpayer.');
  if(cleanId===draft.taxpayer.id&&targetYear===draft.year){
    if(draft.taxpayer.name!==cleanName){
      draft.taxpayer.name=cleanName;
      draft.profileConfirmed=false;
      touch();
    }
    ensureCurrentMemberInList();
    refreshSuggestions();
    render();
    return true;
  }
  if(!discard())return false;
  draft=blank(targetYear,cleanId,cleanName);
  revision=0;
  dirty=false;
  slipEditor=null;
  dispositionEditor=null;
  slipEditorDirty=false;
  dispositionDirty=false;
  autoLoadAttempted=false;
  resetHelperRowsForYear(targetYear);
  ensureCurrentMemberInList();
  refreshSuggestions();
  message='Opened '+cleanName+' ('+targetYear+') draft.'+(isPureTaxInput(draft)?' Pure tax-input mode (portfolio extraction off).':'');
  render();
  if(token&&backendUrl())await autoLoadServerDraft();
  return true;
}

function backendUrl(){
  return snapshot?.url||localStorage.getItem('ibkr_gas_url')||'';
}

function tokenKey(){
  const url=backendUrl();
  if(!url)throw Error('Backend URL unavailable. Load investment data or configure your existing Apps Script URL.');
  return TOKEN_STORAGE_PREFIX+hash(url);
}

function readStoredToken(){
  try{
    return localStorage.getItem(tokenKey())||'';
  }catch(e){
    return '';
  }
}

function storeToken(value){
  try{
    if(value)localStorage.setItem(tokenKey(),value);
    else localStorage.removeItem(tokenKey());
  }catch(e){
    throw Error('Browser storage is unavailable. The token cannot be remembered.');
  }
}

async function autoLoadServerDraft(){
  if(autoLoadAttempted||busy||dirty||slipEditorDirty||dispositionDirty)return;
  if(!backendUrl()||!token)return;
  autoLoadAttempted=true;
  busy=true;
  try{
    const result=await request('getT1PreparationDraft');
    if(result.draft){
      draft=validateDraft(result.draft);
      loadMedRows_(draft,false);
      refreshSuggestions();
      dirty=false;
      revision=result.revision||0;
      const p1=apply30000Prefill(draft,false);
      const p2=apply31260Prefill(draft,false);
      message='Saved draft loaded automatically'+(p1||p2?' (lines 30000/31260 auto-prefilled for '+draft.year+').':'.');
    }else{
      message='No saved draft found for this taxpayer and year.';
    }
    render();
  }catch(err){
    autoLoadAttempted=false;
    message=err.message;
    render();
  }finally{
    busy=false;
    ensureFederalPrefillForYear(draft.year,false);
    ensureTaxParamsForYear(draft.year);
  }
}
function touch(){dirty=true;}
function refreshSuggestions(){
  const rawSnap=typeof window.getT1InvestmentSnapshot==='function'?window.getT1InvestmentSnapshot():null;
  if(isPureTaxInput(draft)){
    snapshot=rawSnap?{url:rawSnap.url,dividendRows:[],capitalSales:[],capitalError:'',dividendError:'',records:[]}:null;
    candidates=[];
    return;
  }
  snapshot=rawSnap;
  candidates=investmentCandidates(snapshot,draft);
}
function warnings(){const out=[];out.push(...benefitsSummary(draft).blockers);if(draft.schedule3)out.push(...scheduleSummary(draft,snapshot).blockers);const emp=employmentSummary(draft);out.push(...emp.blockers);if((draft.dispositions||[]).length){const cap=dispositionSummary(draft,snapshot);out.push(...cap.blockers);if(cap.rows.some(x=>x.record.classification==='INCOME'))out.push('T5008 income-account transactions require separate reporting and are excluded from capital subtotals.');}if((draft.slips||[]).length||draft.contributions.some(c=>c.included)){const x=investmentSummary(draft,candidates,!!snapshot);out.push(...x.blockers);out.push(...x.notices);for(const c of ['12000','12100'])if(Number.isFinite(draft.lines[c]?.amount)&&Math.abs(draft.lines[c].amount-x.totals[c])>.005)out.push('Line '+c+' differs from the proposed investment summary; review/apply or document the independently supported amount. No overwrite was made.');}if(!draft.profileConfirmed||!draft.provinceConfirmed||!draft.province)out.push('Confirm taxpayer, province and residency profile.');if(draft.year!==2025)out.push('Verify all lines against this year’s return. Only the listed ordinary Schedule 3 calculation is enabled for supported years; other tax/credit calculations remain manual.');if(!draft.otherLinesReviewed)out.push('Review other applicable T1 lines/schedules; the listed lines are not the complete return.');if(snapshot?.capitalError)out.push('Existing capital calculation error: '+snapshot.capitalError);if(snapshot?.dividendError)out.push('Existing dividend calculation error: '+snapshot.dividendError);const missing=LINES.filter(([c])=>!['CONFIRMED','NA'].includes(statusOf(draft,c,candidates,!!snapshot,snapshot)));if(missing.length)out.push(missing.length+' listed lines are unanswered, unconfirmed or need re-review.');if(staleComponents(draft,candidates,!!snapshot).length)out.push('An accepted HSBC component changed or cannot currently be checked. Refresh/review it.');for(const c of ['12700','43500','48200','48400','48500'])if((draft.lines[c]?.amount??0)<0)out.push('Line '+c+' requires a non-negative amount; review the supporting calculation.');const f=refundSuggestions(draft);if(f&&['48400','48500'].some(c=>draft.lines[c]?.amount!==null&&Math.abs(draft.lines[c].amount-f[c])>.005))out.push('Entered refund/balance differs from confirmed payable/credits arithmetic.');return out;}
function helper(code){return ({'12000':'Canadian taxable dividend amount, not cash received. Foreign dividends do not go here.','12100':'Include all relevant interest and foreign investment income. HSBC candidates need income-character verification. Do not duplicate IBKR slip amounts.','12600':'Net amount from the rental schedule, not gross rent.','12700':'Use the Schedule 3 tab to review selected dispositions and slip gains, current-year losses and the supported inclusion rate. Prior-year net capital loss claims remain separate at 25300. Special cases require external schedules.','13010':'Auto-calculated from T4A Box 105 and T2202 Boxes A/B/C: full-time (Box C > 0) = $0 exempt; part-time (Box B > 0) = max(0, Box 105 − ($500 + Box A)); no enrolment months = max(0, Box 105 − $500). Verify post-doctoral/materials exceptions manually.','15000':'Review the live arithmetic below the amount, include any unlisted income in the supporting total-income panel, and explicitly apply the reviewed complete total.','22100':'Enter eligible expenses from supporting records; no automatic fee deduction is made.','22215':'Use the applicable CPP/QPP schedule; not the entire CPP contribution.','23600':'Use the complete net-income calculation, including applicable deductions/repayments not shown here.','25300':'Enter the supported claim, not your entire loss carryforward balance.','26000':'Auto-calculated as Line 23600 − (24900 + 25000 + 25300), floored at $0. Verify no other unmodelled deductions (e.g. 24400, 25400, 25600) apply before confirming.','30000':(()=>{const b=typeof draft!=='undefined'?get30000BpaForYear(draft.year,draft.lines?.['23600']?.amount||0):null;return 'Year- and income-dependent basic personal amount'+(b?' ('+draft.year+' range from Tax Parameters: $'+b.bpaMin.toLocaleString('en-CA')+'–$'+b.bpaMax.toLocaleString('en-CA')+')':' (enter token / press Load tax parameters for '+draft.year+')')+'.';})(),'31260':(()=>{const m=typeof draft!=='undefined'?get31260MaxForYear(draft.year):null;return 'Year-dependent Canada employment amount'+(m?' ('+draft.year+' max from Tax Parameters: $'+m.toLocaleString('en-CA')+')':' (press Load/Refresh tax parameters for '+draft.year+')')+'; claim the lesser of the annual maximum and lines 10100 + 10400.';})(),'33200':'Use the applicable medical-expense worksheet and thresholds.','34900':'Use the Schedule 9 calculator to compute the federal donations tax credit (75% of net income limit; lowest rate on first $200, 29%/33% on excess). Enter the credit amount on Line 34900; AB428 uses the eligible donation amount separately.','35000':'Auto-calculated from Step 4 personal amounts (30000–33200) × lowest federal rate + Line 34900 (Schedule 9 donations credit). Verify against your official return/software.','40425':'Canadian dividend tax credit from the applicable slip/schedule.','40500':'Use the allowable foreign-tax-credit calculation, not simply total withholding.','41500':'Verify this line’s applicability and label for the selected year.','42000':'Auto-calculated as federal bracket tax on Line 26000 − 35000 − 40425 (floored at $0) − 40500 (floored at $0). Verify against your official return/software.','42800':'Use the AB428 calculator below to compute Alberta tax, non-refundable credits, dividend tax credit (8.12% / 2.18%), donations (60% / 21%), and T2036 foreign tax credit — or enter the result from your tax software.','43500':'Auto-calculated as Line 42000 (net federal tax) + Line 42800 (provincial tax). Verify no extra repayments/CPP self-employment amounts apply.','43700':'Canadian income tax deducted; do not insert foreign dividend withholding.','48200':'Auto-calculated as 43700 + 44800 + 45200 + 45300 + 47600. Verify no other refundable credits or payments apply before confirming.'})[code]||'Enter the applicable amount from the tax slip, supporting schedule or tax software. Zero / not applicable must be explicitly confirmed.';}
function statusBadge(s){
 const cls=s==='CONFIRMED'?'confirmed':s==='NA'?'na':s==='ENTERED'?'entered':s==='NEEDS_REVIEW'?'review':'unanswered';
 const label=s==='NA'?'ZERO / N/A':s.replace(/_/g,' ');
 return `<span class="t1-badge t1-badge-${cls}">${esc(label)}</span>`;
}
function matchesLineFilter(s){
 if(lineFilter==='ATTN')return s==='UNANSWERED'||s==='NEEDS_REVIEW';
 if(lineFilter==='ENTERED')return s==='ENTERED';
 if(lineFilter==='DONE')return s==='CONFIRMED'||s==='NA';
 return true;
}
function lineFilterBar(rows){
 const counts={ALL:rows.length,ATTN:0,ENTERED:0,DONE:0};
 for(const [c] of rows){const s=statusOf(draft,c,candidates,!!snapshot,snapshot);if(s==='UNANSWERED'||s==='NEEDS_REVIEW')counts.ATTN++;else if(s==='ENTERED')counts.ENTERED++;else counts.DONE++;}
 return `<div class="t1-line-filter-bar"><span>Filter lines:</span>${[['ALL','All ('+counts.ALL+')'],['ATTN','Needs attention ('+counts.ATTN+')'],['ENTERED','Entered ('+counts.ENTERED+')'],['DONE','Confirmed / N/A ('+counts.DONE+')']].map(([k,t])=>`<button type="button" data-action="line-filter" data-filter="${k}" aria-pressed="${lineFilter===k}">${esc(t)}</button>`).join('')}</div>`;
}
function step4ParamsBar(){
 const net23600=Number(draft.lines?.['23600']?.amount);
 const bpa=get30000BpaForYear(draft.year,isFinite(net23600)?net23600:0);
 const max31260=get31260MaxForYear(draft.year);
 const fed=getFederalForYear_(draft.year);
 if(bpa&&max31260){
  return `<div class="t1-line-filter-bar" style="margin-bottom:.5rem"><span><strong>CRA ${draft.year} parameters</strong> (${esc(fed?.status||'FETCHED')}): Line 30000 BPA <strong>$${fmt(bpa.amount)}</strong> (range $${bpa.bpaMin.toLocaleString('en-CA')}–$${bpa.bpaMax.toLocaleString('en-CA')}) · Line 31260 max <strong>$${max31260.toLocaleString('en-CA')}</strong></span> <button type="button" data-action="prefill-30000-31260-step4">Apply ${draft.year} prefill to 30000 &amp; 31260</button> <button type="button" data-action="refresh-fed-prefill">Refresh from CRA</button></div>`;
 }
 if(_federalPrefillLoading){
  return `<div class="t1-line-filter-bar" style="margin-bottom:.5rem"><span>Loading ${draft.year} CRA personal tax parameters from Tax_Parameters / CRA…</span></div>`;
 }
 return `<div class="t1-line-filter-bar" style="margin-bottom:.5rem"><span>CRA ${draft.year} parameters not loaded yet${_federalPrefillError?' ('+esc(_federalPrefillError)+')':''}.</span> <button type="button" data-action="refresh-fed-prefill">Load ${draft.year} CRA parameters</button></div>`;
}
const _EI_MAX_FALLBACK={2021:889.54,2022:952.74,2023:1002.45,2024:1049.12,2025:1077.48,2026:1098.81};

function compute31200ForDraft_(d){
 if(!d||!d.lines)return null;
 let eiTotal=0,slipCount=0;
 for(const s of activeSlips(d).filter(s=>s.type==='T4')){
  slipCount++;
  eiTotal+=Number(s.boxes?.['18'])||0;
 }
 eiTotal=Math.round(eiTotal*100)/100;
 const fed=taxParams&&Number(taxParams.year)===Number(d.year)&&taxParams.federal?taxParams.federal:null;
 const capFromParams=fed&&Number(fed.eiMaxPremium)>0?Number(fed.eiMaxPremium):null;
 const maxPremium=capFromParams!==null?capFromParams:(_EI_MAX_FALLBACK[Number(d.year)]||null);
 const amount=maxPremium!==null?Math.round(Math.min(eiTotal,maxPremium)*100)/100:eiTotal;
 const overpaid=maxPremium!==null?Math.round(Math.max(0,eiTotal-maxPremium)*100)/100:0;
 return {eiTotal,slipCount,maxPremium,capSource:capFromParams!==null?'Tax Parameters':'fallback',amount,overpaid};
}

function apply31200Prefill(d,forceOverwrite=false){
 const calc=compute31200ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['31200']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (T4 box 18')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-calculated (T4 box 18'+(calc.maxPremium!==null?' capped at '+calc.maxPremium.toFixed(2):'')+')';
 const nextNote='T4 box 18 total $'+fmt(calc.eiTotal)+' across '+calc.slipCount+' active T4 slip(s)'+(calc.maxPremium!==null?', capped at '+d.year+' EI max $'+fmt(calc.maxPremium)+' ('+calc.capSource+')':'')+(calc.overpaid>0?'. Overpayment $'+fmt(calc.overpaid)+' — review Line 45000.':'.');
 if(cur.amount===calc.amount&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['31200']={...emptyLine(),...cur,amount:calc.amount,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line31200Details_(){
 const calc=compute31200ForDraft_(draft);
 if(!calc)return '';
 return `<small style="display:block;margin-top:.2rem">T4 b18 (${fmt(calc.eiTotal)})${calc.maxPremium!==null?' · '+draft.year+' cap $'+fmt(calc.maxPremium):''} → <strong>$${fmt(calc.amount)}</strong>${calc.overpaid>0?' (overpaid $'+fmt(calc.overpaid)+')':''}</small>`;
}

const STEP4_ZERO_DEFAULTS={
 '30300':'Spouse/common-law partner amount — override manually if claiming.',
 '32300':'Tuition amount — override from Schedule 11 / T2202 if applicable.',
 '32600':'Amounts transferred from partner — override from Schedule 2 if applicable.'
};

const TUITION_TRANSFER_KEY_PREFIX='t1TuitionTransfers:';
function tuitionTransferStorageKey_(year){
 return TUITION_TRANSFER_KEY_PREFIX+Number(year||draft.year||2025);
}
function readTuitionTransferCache_(year){
 try{
  const raw=localStorage.getItem(tuitionTransferStorageKey_(year));
  if(!raw)return {};
  const obj=JSON.parse(raw);
  return obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:{};
 }catch(e){return {};}
}
function syncTuitionTransferCache_(d){
 if(!d||!d.taxpayer||!d.taxpayer.id)return;
 try{
  const id=String(d.taxpayer.id).toLowerCase();
  const member=familyProfiles.find(m=>m.id===id);
  const relation=member?.relation||'Family member';
  const transfer=Math.round(Math.max(0,Number(t2202Summary(d).totals.transfer)||0)*100)/100;
  const cache=readTuitionTransferCache_(d.year);
  if(transfer>0){
   cache[id]={name:String(d.taxpayer.name||id),relation,amount:transfer,updatedAt:new Date().toISOString()};
  }else if(Object.prototype.hasOwnProperty.call(cache,id)){
   delete cache[id];
  }else{
   return;
  }
  localStorage.setItem(tuitionTransferStorageKey_(d.year),JSON.stringify(cache));
 }catch(e){}
}
function compute32400ForDraft_(d){
 if(!d||!d.lines||!d.taxpayer)return null;
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 const myId=String(d.taxpayer.id||'').toLowerCase();
 const myMember=familyProfiles.find(m=>m.id===myId);
 const myRel=String(myMember?.relation||'').toLowerCase();
 if(myRel==='child'||myRel==='dependent')return {amount:0,rawTotal:0,sources:[],isChild:true};
 const cache=readTuitionTransferCache_(d.year);
 const sources=[];
 let rawTotal=0,cappedTotal=0;
 for(const [id,entry] of Object.entries(cache)){
  if(id===myId||!entry||typeof entry!=='object')continue;
  const amt=r2(Number(entry.amount)||0);
  if(amt<=0)continue;
  const rel=String(entry.relation||'').toLowerCase();
  if(rel==='spouse / partner'||rel==='spouse'||rel==='partner')continue;
  const capped=r2(Math.min(5000,amt));
  rawTotal=r2(rawTotal+amt);
  cappedTotal=r2(cappedTotal+capped);
  sources.push({id,name:String(entry.name||id),relation:String(entry.relation||'Family member'),raw:amt,capped});
 }
 return {amount:cappedTotal,rawTotal,sources,isChild:false};
}
function apply32400Prefill(d,forceOverwrite=false){
 const calc=compute32400ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['32400']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&(cur.source.indexOf('Auto-prefill (default $0')===0||cur.source.indexOf('Auto-calculated (T2202 child transfer')===0);
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const hasSources=calc.sources.length>0;
 const nextSource=hasSources?'Auto-calculated (T2202 child transfer)':'Auto-prefill (default $0 — override if applicable)';
 const nextNote=hasSources
  ?'From child T2202 TRANSFER: '+calc.sources.map(s=>s.name+' $'+fmt(s.raw)+(s.raw>5000?' (capped at $5,000.00)':'')).join('; ')+' = $'+fmt(calc.amount)+'. Verify Schedule 11 unused portion & parent/grandparent eligibility.'
  :'Tuition transferred from a child — enter TRANSFER on the child\'s T2202 slip (max $5,000 federal) to auto-prefill here.';
 if(cur.amount===calc.amount&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['32400']={...emptyLine(),...cur,amount:calc.amount,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}
function line32400Details_(){
 const calc=compute32400ForDraft_(draft);
 if(!calc||!calc.sources.length)return `<small style="display:block;margin-top:.2rem">Tuition transferred from a child — enter TRANSFER on the child's T2202 slip (max $5,000 federal).</small>`;
 return `<small style="display:block;margin-top:.2rem">From child T2202: ${calc.sources.map(s=>esc(s.name)+' $'+fmt(s.raw)+(s.raw>5000?' → $5,000.00 cap':'')).join(' + ')} = <strong>$${fmt(calc.amount)}</strong></small>`;
}

function applyStep4DefaultLine_(d,code,forceOverwrite=false){
 if(!d||!d.lines||!STEP4_ZERO_DEFAULTS[code])return false;
 const cur=d.lines[code]||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-prefill (default $0')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-prefill (default $0 — override if applicable)';
 const nextNote=STEP4_ZERO_DEFAULTS[code];
 if(cur.amount===0&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines[code]={...emptyLine(),...cur,amount:0,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function applyStep4DefaultsPrefill(d,forceOverwrite=false){
 let changed=false;
 for(const code of Object.keys(STEP4_ZERO_DEFAULTS)){
  if(applyStep4DefaultLine_(d,code,forceOverwrite))changed=true;
 }
 return changed;
}

function compute13010ForDraft_(d){
 if(!d||!d.lines)return null;
 const r2=v=>Math.round((Number(v)||0)*100)/100;
 const t4a=t4aSummary(d);
 const t2202=t2202Summary(d);
 const box105=r2(t4a.totals.scholarships);
 const tuitionA=r2(t2202.totals.tuition);
 const partTimeB=r2(t2202.totals.partTimeMonths);
 const fullTimeC=r2(t2202.totals.fullTimeMonths);
 let mode='none',exemption=0,taxable=0;
 if(box105<=0){
  mode='none';exemption=0;taxable=0;
 }else if(fullTimeC>0){
  mode='full-time';exemption=box105;taxable=0;
 }else if(partTimeB>0){
  mode='part-time';exemption=r2(500+tuitionA);taxable=r2(Math.max(0,box105-exemption));
 }else{
  mode='basic';exemption=500;taxable=r2(Math.max(0,box105-500));
 }
 return {box105,tuitionA,partTimeB,fullTimeC,mode,exemption,taxable};
}

function apply13010Prefill(d,forceOverwrite=false){
 const calc=compute13010ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['13010']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (T4A b105')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const ruleDesc=calc.mode==='none'?'No T4A Box 105 scholarships':calc.mode==='full-time'?'Full-time (T2202 Box C = '+calc.fullTimeC+' mo) — fully exempt':calc.mode==='part-time'?'Part-time (T2202 Box B = '+calc.partTimeB+' mo) — $500 + Box A ($'+fmt(calc.tuitionA)+')':'No T2202 enrolment months — $500 basic exemption';
 const nextSource='Auto-calculated (T4A b105 / T2202)';
 const nextNote='T4A b105 ($'+fmt(calc.box105)+') − exemption ($'+fmt(calc.exemption)+') = $'+fmt(calc.taxable)+' ['+ruleDesc+']. Verify post-doctoral/program-materials exceptions manually.';
 if(cur.amount===calc.taxable&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['13010']={...emptyLine(),...cur,amount:calc.taxable,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line13010Details_(){
 const calc=compute13010ForDraft_(draft);
 if(!calc)return '';
 if(calc.mode==='none')return `<small style="display:block;margin-top:.2rem">T4A b105: $0.00 → <strong>$0.00</strong></small>`;
 if(calc.mode==='full-time')return `<small style="display:block;margin-top:.2rem">T4A b105 (${fmt(calc.box105)}) — Full-time (T2202 C=${calc.fullTimeC} mo) → <strong>$0.00 exempt</strong></small>`;
 if(calc.mode==='part-time')return `<small style="display:block;margin-top:.2rem">T4A b105 (${fmt(calc.box105)}) − ($500 + Box A ${fmt(calc.tuitionA)}) = <strong>$${fmt(calc.taxable)}</strong></small>`;
 return `<small style="display:block;margin-top:.2rem">T4A b105 (${fmt(calc.box105)}) − $500 = <strong>$${fmt(calc.taxable)}</strong></small>`;
}

function compute24900ForDraft_(d){
 if(!d||!d.lines)return null;
 let b39=0,b41=0,slipCount=0;
 for(const s of activeSlips(d).filter(s=>s.type==='T4')){
  slipCount++;
  b39+=Number(s.boxes?.['39'])||0;
  b41+=Number(s.boxes?.['41'])||0;
 }
 b39=Math.round(b39*100)/100;
 b41=Math.round(b41*100)/100;
 const total=Math.round((b39+b41)*100)/100;
 return {b39,b41,total,slipCount};
}

function apply24900Prefill(d,forceOverwrite=false){
 const calc=compute24900ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['24900']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (T4 box 39/41')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-calculated (T4 box 39/41)';
 const nextNote='T4 box 39 ($'+fmt(calc.b39)+') + box 41 ($'+fmt(calc.b41)+') = $'+fmt(calc.total)+' across '+calc.slipCount+' active T4 slip(s). Verify no T4PS/other stock-option deductions apply.';
 if(cur.amount===calc.total&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['24900']={...emptyLine(),...cur,amount:calc.total,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line24900Details_(){
 const calc=compute24900ForDraft_(draft);
 if(!calc)return '';
 return `<small style="display:block;margin-top:.2rem">T4 b39 (${fmt(calc.b39)}) + b41 (${fmt(calc.b41)}) = <strong>$${fmt(calc.total)}</strong></small>`;
}

function compute25000ForDraft_(d){
 if(!d||!d.lines)return null;
 return {amount:0};
}

function apply25000Prefill(d,forceOverwrite=false){
 const calc=compute25000ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['25000']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (25000')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-calculated (25000 — no T5007 lines modelled)';
 const nextNote='Default $0.00 (no separate 14400/14500/14600 lines in this worksheet). Override manually if you received T5007 workers\' compensation, social assistance, or net federal supplements.';
 if(cur.amount===calc.amount&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['25000']={...emptyLine(),...cur,amount:calc.amount,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line25000Details_(){
 return '<small style="display:block;margin-top:.2rem">Calc: $0.00 unless you have T5007 (lines 14400/14500/14600)</small>';
}

function compute26000ForDraft_(d){
 if(!d||!d.lines)return null;
 const l23600=d.lines['23600'];
 if(!l23600||l23600.amount===null||l23600.amount===undefined||l23600.amount===''||!Number.isFinite(Number(l23600.amount)))return null;
 const net=Number(l23600.amount);
 const d24900=Number(d.lines['24900']?.amount)||0;
 const d25000=Number(d.lines['25000']?.amount)||0;
 const d25300=Number(d.lines['25300']?.amount)||0;
 const missing=['24900','25000','25300'].filter(c=>!d.lines[c]||d.lines[c].status==='UNANSWERED');
 const taxable=Math.round(Math.max(0,net-d24900-d25000-d25300)*100)/100;
 return {net,d24900,d25000,d25300,taxable,missing};
}

function apply26000Prefill(d,forceOverwrite=false){
 const calc=compute26000ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['26000']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (23600')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-calculated (23600 − 24900/25000/25300)';
 const nextNote='23600 ($'+fmt(calc.net)+') − 24900 ($'+fmt(calc.d24900)+') − 25000 ($'+fmt(calc.d25000)+') − 25300 ($'+fmt(calc.d25300)+')'+(calc.missing.length?' [unanswered treated as $0: '+calc.missing.join(', ')+']':'')+'. Verify no unmodelled deductions (e.g. 24400, 25400, 25600) apply.';
 if(cur.amount===calc.taxable&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['26000']={...emptyLine(),...cur,amount:calc.taxable,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line26000Details_(){
 const calc=compute26000ForDraft_(draft);
 if(!calc)return '<small style="display:block;margin-top:.2rem">Enter Line 23600 to auto-calculate Taxable income.</small>';
 return `<small style="display:block;margin-top:.2rem">Calc: 23600 (${fmt(calc.net)}) − 24900 (${fmt(calc.d24900)}) − 25000 (${fmt(calc.d25000)}) − 25300 (${fmt(calc.d25300)}) = <strong>$${fmt(calc.taxable)}</strong>${calc.missing.length?' · confirm/zero '+calc.missing.join(', '):''}</small>`;
}

const STEP5_NRC_LINES=['30000','30300','30800','31200','31260','32300','32400','32600','33200'];

function computeStep5ForDraft_(d){
 if(!d||!d.lines)return null;
 const round2=v=>Math.round((Number(v)||0)*100)/100;
 const lineAmt=c=>Number(d.lines?.[c]?.amount)||0;
 const hasFed=!!(taxParams&&Number(taxParams.year)===Number(d.year)&&taxParams.federal);
 const fed=hasFed?taxParams.federal:null;
 const creditRate=fed&&Number(fed.creditRate)>0?Number(fed.creditRate):(d.year===2025?0.145:d.year>=2026?0.14:0.15);

 // 35000: Federal non-refundable tax credits
 const nrcBase=round2(STEP5_NRC_LINES.reduce((s,c)=>s+Math.max(0,lineAmt(c)),0));
 const don34900=Math.max(0,lineAmt('34900'));
 const calc35000=round2(nrcBase*creditRate+don34900);

 // 42000: Net federal tax
 const taxable26000=Math.max(0,lineAmt('26000'));
 let fedBracketTax=null,tax42900=null,calc42000=null;
 if(fed&&Array.isArray(fed.brackets)){
  const caps=fed.brackets.map(([cap,rate])=>[cap===null?Infinity:Number(cap),Number(rate)]);
  fedBracketTax=round2(provisionalTaxFromBrackets(taxable26000,caps));
  const use35000=d.lines?.['35000']?.amount!==null&&d.lines?.['35000']?.amount!==undefined&&d.lines?.['35000']?.amount!==''
   ? Number(d.lines['35000'].amount)
   : calc35000;
  const div40425=Math.max(0,lineAmt('40425'));
  const ftc40500=Math.max(0,lineAmt('40500'));
  tax42900=round2(Math.max(0,fedBracketTax-use35000-div40425));
  calc42000=round2(Math.max(0,tax42900-ftc40500));
 }

 // 42800: Alberta AB428 (when province is AB and taxParams.alberta is loaded)
 const ab=d.province==='AB'?ab428Compute_(d):{ready:false};
 const calc42800=ab.ready?ab.final42800:null;

 // 43500: Total payable = 42000 + 42800
 const use42000=calc42000!==null?calc42000:(d.lines?.['42000']?.amount!==null&&d.lines?.['42000']?.amount!==''?Number(d.lines['42000'].amount):null);
 const use42800=calc42800!==null?calc42800:(d.lines?.['42800']?.amount!==null&&d.lines?.['42800']?.amount!==''?Number(d.lines['42800'].amount):null);
 const calc43500=(use42000!==null&&Number.isFinite(use42000)&&use42800!==null&&Number.isFinite(use42800))
  ? round2(Math.max(0,use42000)+Math.max(0,use42800))
  : null;

 return {hasFed,creditRate,nrcBase,don34900,calc35000,taxable26000,fedBracketTax,tax42900,calc42000,calc42800,calc43500};
}

function applyStep5Prefill(d,forceOverwrite=false){
 const s5=computeStep5ForDraft_(d);
 if(!s5)return false;
 let changed=false;
 const setAuto=(code,amount,source,note)=>{
  if(amount===null||!Number.isFinite(amount))return;
  const cur=d.lines[code]||emptyLine();
  if(!forceOverwrite){
   const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (')===0;
   const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
   if(!isBlank&&!isAuto)return;
   if(cur.status==='CONFIRMED'||cur.status==='NA')return;
  }
  if(cur.amount===amount&&cur.source===source&&cur.status==='ENTERED'&&cur.note===note)return;
  d.lines[code]={...emptyLine(),...cur,amount,status:'ENTERED',basisHash:'',componentHash:'',source,note};
  changed=true;
 };
 if(s5.hasFed){
  setAuto('35000',s5.calc35000,'Auto-calculated (Step 4 × '+(s5.creditRate*100).toFixed(2)+'% + 34900)','Base $'+fmt(s5.nrcBase)+' × '+(s5.creditRate*100).toFixed(2)+'% + donations credit $'+fmt(s5.don34900)+' = $'+fmt(s5.calc35000)+'.');
  if(s5.calc42000!==null){
   setAuto('42000',s5.calc42000,'Auto-calculated (Fed tax − 35000 − 40425 − 40500)','Bracket tax $'+fmt(s5.fedBracketTax)+' − 35000 − 40425 = L42900 $'+fmt(s5.tax42900)+' − 40500 = $'+fmt(s5.calc42000)+'.');
  }
 }
 if(s5.calc42800!==null){
  setAuto('42800',s5.calc42800,'Auto-calculated (AB428 worksheet)','Calculated from AB428 brackets, credits, dividends (8.12%/2.18%), donations (60%/21%), and T2036.');
 }
 if(s5.calc43500!==null){
  setAuto('43500',s5.calc43500,'Auto-calculated (42000 + 42800)','Net federal tax (42000) + provincial tax (42800) = $'+fmt(s5.calc43500)+'. Verify no extra repayments apply.');
 }
 return changed;
}

function step5LineDetails_(c){
 const s5=computeStep5ForDraft_(draft);
 if(!s5)return '';
 if(c==='35000')return `<small style="display:block;margin-top:.2rem">Calc: $${fmt(s5.nrcBase)} × ${(s5.creditRate*100).toFixed(2)}% + 34900 ($${fmt(s5.don34900)}) = <strong>$${fmt(s5.calc35000)}</strong></small>`;
 if(c==='42000'&&s5.calc42000!==null)return `<small style="display:block;margin-top:.2rem">Calc: Fed $${fmt(s5.fedBracketTax)} − 35000 − 40425 = L42900 $${fmt(s5.tax42900)} − 40500 = <strong>$${fmt(s5.calc42000)}</strong></small>`;
 if(c==='42800'&&s5.calc42800!==null)return `<small style="display:block;margin-top:.2rem">AB428 calc: <strong>$${fmt(s5.calc42800)}</strong></small>`;
 if(c==='43500'&&s5.calc43500!==null)return `<small style="display:block;margin-top:.2rem">Calc: 42000 + 42800 = <strong>$${fmt(s5.calc43500)}</strong></small>`;
 return '';
}

function step5CalcBar_(){
 const s5=computeStep5ForDraft_(draft);
 if(!s5||!s5.hasFed){
  return `<div class="t1-line-filter-bar" style="margin-bottom:.5rem"><span>Load ${draft.year} tax parameters (requires write token) to auto-calculate Lines <strong>35000</strong>, <strong>42000</strong>, <strong>42800</strong>, and <strong>43500</strong>.</span> <button type="button" data-ft25-action="load-tax-params">Load ${draft.year} tax parameters</button></div>`;
 }
 return `<div class="t1-line-filter-bar" style="margin-bottom:.5rem"><span><strong>${draft.year} Auto-calc:</strong> 35000 = <strong>$${fmt(s5.calc35000)}</strong> · 42000 = <strong>${s5.calc42000===null?'—':'$'+fmt(s5.calc42000)}</strong> · 42800 = <strong>${s5.calc42800===null?'—':'$'+fmt(s5.calc42800)}</strong> · 43500 = <strong>${s5.calc43500===null?'—':'$'+fmt(s5.calc43500)}</strong></span> <button type="button" data-action="step5-apply-all">Apply all calculated</button></div>`;
}

const STEP6_CREDIT_LINES=['43700','44800','45200','45300','47600'];

function compute48200ForDraft_(d){
 if(!d||!d.lines)return null;
 const hasAny=STEP6_CREDIT_LINES.some(c=>d.lines[c]&&d.lines[c].amount!==null&&d.lines[c].amount!==undefined&&d.lines[c].amount!==''&&Number.isFinite(Number(d.lines[c].amount)));
 if(!hasAny)return null;
 const parts=STEP6_CREDIT_LINES.map(c=>({code:c,amount:Math.max(0,Number(d.lines[c]?.amount)||0)}));
 const missing=STEP6_CREDIT_LINES.filter(c=>!d.lines[c]||d.lines[c].status==='UNANSWERED');
 const total=Math.round(parts.reduce((s,p)=>s+p.amount,0)*100)/100;
 return {parts,missing,total};
}

function apply48200Prefill(d,forceOverwrite=false){
 const calc=compute48200ForDraft_(d);
 if(!calc)return false;
 const cur=d.lines['48200']||emptyLine();
 if(!forceOverwrite){
  const isAuto=typeof cur.source==='string'&&cur.source.indexOf('Auto-calculated (43700')===0;
  const isBlank=cur.amount===null||cur.amount===undefined||cur.amount===''||(Number(cur.amount)===0&&cur.status==='UNANSWERED');
  if(!isBlank&&!isAuto)return false;
  if(cur.status==='CONFIRMED'||cur.status==='NA')return false;
 }
 const nextSource='Auto-calculated (43700 + 44800 + 45200 + 45300 + 47600)';
 const nextNote=calc.parts.map(p=>p.code+' $'+fmt(p.amount)).join(' + ')+' = $'+fmt(calc.total)+(calc.missing.length?' [unanswered treated as $0: '+calc.missing.join(', ')+']':'')+'. Verify no other refundable credits apply.';
 if(cur.amount===calc.total&&cur.source===nextSource&&cur.status==='ENTERED'&&cur.note===nextNote)return false;
 d.lines['48200']={...emptyLine(),...cur,amount:calc.total,status:'ENTERED',basisHash:'',componentHash:'',source:nextSource,note:nextNote};
 return true;
}

function line48200Details_(){
 const calc=compute48200ForDraft_(draft);
 if(!calc)return '<small style="display:block;margin-top:.2rem">Enter payment/credit lines (43700–47600) to auto-calculate Total credits.</small>';
 return `<small style="display:block;margin-top:.2rem">Calc: ${calc.parts.map(p=>p.code+' ('+fmt(p.amount)+')').join(' + ')} = <strong>$${fmt(calc.total)}</strong>${calc.missing.length?' · confirm/zero '+calc.missing.join(', '):''}</small>`;
}

function rowPrefillBtnHtml_(c,l){
 if(c==='48200'){
  const calc=compute48200ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.total)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="48200">Use calculated ($${fmt(calc.total)})</button>`;
 }
 if(c==='35000'||c==='42000'||c==='42800'||c==='43500'){
  const s5=computeStep5ForDraft_(draft);
  const val=s5?(c==='35000'?s5.calc35000:c==='42000'?s5.calc42000:c==='42800'?s5.calc42800:s5.calc43500):null;
  if(val===null||!Number.isFinite(val))return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-val)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="${c}">Use calculated ($${fmt(val)})</button>`;
 }
 if(c==='13010'){
  const calc=compute13010ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.taxable)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="13010">Use calculated ($${fmt(calc.taxable)})</button>`;
 }
 if(c==='24900'){
  const calc=compute24900ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.total)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="24900">Use calculated ($${fmt(calc.total)})</button>`;
 }
 if(c==='25000'){
  if(l.amount!==null&&Math.abs(Number(l.amount)-0)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="25000">Use default ($0.00)</button>`;
 }
 if(c==='26000'){
  const calc=compute26000ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.taxable)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="26000">Use calculated ($${fmt(calc.taxable)})</button>`;
 }
 if(c==='30000'){
  const net23600=Number(draft.lines?.['23600']?.amount);
  const info=get30000BpaForYear(draft.year,isFinite(net23600)?net23600:0);
  if(!info)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-info.amount)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="30000">Use ${draft.year} CRA BPA ($${fmt(info.amount)})</button>`;
 }
 if(c==='31200'){
  const calc=compute31200ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.amount)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="31200">Use calculated ($${fmt(calc.amount)})</button>`;
 }
 if(c==='32400'){
  const calc=compute32400ForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.amount)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="32400">Use ${calc.sources.length?'child transfer':'default'} ($${fmt(calc.amount)})</button>`;
 }
 if(STEP4_ZERO_DEFAULTS[c]){
  if(l.amount!==null&&Math.abs(Number(l.amount)-0)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="${c}">Use default ($0.00)</button>`;
 }
 if(c==='31260'){
  const calc=compute31260TargetForDraft_(draft);
  if(!calc)return '';
  if(l.amount!==null&&Math.abs(Number(l.amount)-calc.amount)<=0.005)return '';
  return ` <button type="button" data-action="prefill-single" data-code="31260">Use ${draft.year} CRA amount ($${fmt(calc.amount)})</button>`;
 }
 return '';
}
function row([c,label]){const l=draft.lines[c]||emptyLine(),s=statusOf(draft,c,candidates,!!snapshot,snapshot);return `<tr><td>${c}</td><td>${esc(label)}<small>${esc(helper(c))}</small>${rowPrefillBtnHtml_(c,l)}${c==='12700'?'<button type="button" data-action="open-schedule">Open Schedule 3</button>':''}${c==='25300'?'<button type="button" data-action="open-t1436">Open T1436 / 25300 calculator</button>':''}${c==='34900'?'<button type="button" data-action="open-sched9">Open Schedule 9 calculator</button>':''}${c==='33200'?'<button type="button" data-action="open-med">Open medical expenses calculator</button>':''}${c==='42800'?'<button type="button" data-action="open-ab428">Open AB428 calculator</button>':''}${['22215','30800','44800','12600','12599','22900'].includes(c)?`<button type="button" data-f5-action="open" data-name="${['22215','30800','44800'].includes(c)?'cpp':['12600','12599'].includes(c)?'rental':'employment'}">Open supporting form</button>`:''}${['23200','23600','40500'].includes(c)?'<button type="button" data-action="open-foreign">Open T2209 / T2036</button>':''}</td><td><input aria-label="Line ${c} CAD" inputmode="decimal" data-line="${c}" data-field="amount" value="${l.amount===null?'':l.amount}" placeholder="Unanswered">${c==='13010'?line13010Details_():c==='15000'?income15000Details():c==='24900'?line24900Details_():c==='25000'?line25000Details_():c==='26000'?line26000Details_():c==='31200'?line31200Details_():c==='32400'?line32400Details_():STEP4_ZERO_DEFAULTS[c]?`<small style="display:block;margin-top:.2rem">${esc(STEP4_ZERO_DEFAULTS[c])}</small>`:c==='48200'?line48200Details_():['35000','42000','42800','43500'].includes(c)?step5LineDetails_(c):''}</td><td><select data-line="${c}" data-field="status" aria-label="Line ${c} status">${['UNANSWERED','ENTERED','CONFIRMED','NA'].map(v=>`<option value="${v}" ${l.status===v?'selected':''}>${v==='NA'?'ZERO / NOT APPLICABLE':v}</option>`).join('')}</select><div>${statusBadge(s)}</div><small>${s==='NEEDS_REVIEW'?'Source/dependencies changed — needs review':''}</small></td><td><input data-line="${c}" data-field="source" aria-label="Line ${c} source" value="${esc(l.source)}" placeholder="Slip / schedule / source"><input data-line="${c}" data-field="note" aria-label="Line ${c} note" value="${esc(l.note)}" placeholder="Optional note"></td></tr>`;}

let slipEditor=null,slipEditorDirty=false;
function freshSlip(type){return {id:'slip:'+Date.now()+':'+Math.random().toString(36).slice(2,9),type,issuer:'',account:'',reference:'',state:'ORIGINAL',replaces:'',included:true,confirmed:false,cadConfirmed:false,ownershipConfirmed:false,otherBoxesReviewed:false,boxes:Object.fromEntries(Object.keys(SLIP_BOXES[type]).map(k=>[k,null])),note:''};}

let dispositionEditor=null,dispositionDirty=false;
function employmentTab(){const x=employmentSummary(draft);return `<section><h4>T4 employment and payment subtotals</h4><p>CPP/QPP boxes 16/17 and 16A/17A require Schedule 8/RC381 calculations. EI box 18 needs annual-limit/overpayment review. These amounts are not automatically copied to 30800, 22215 or 31200. Boxes 40/42 are not added to employment income again. Commissions may still require line 10120; pension adjustment, stock-option deductions, retiring allowances, health premiums and past-service items require separate return/schedule review. Only the displayed standard subtotals have apply buttons.</p><div class="t1-scroll"><table><thead><tr><th>Purpose</th><th>T4 subtotal CAD</th></tr></thead><tbody>${[['10100','Employment income (box 14)'],['43700','Income tax deducted (box 22)'],['20700','RPP contributions support (box 20)'],['21200','Union dues support (box 44)'],['cpp','CPP contributions'],['cpp2','Second CPP contributions'],['qpp','QPP contributions'],['qpp2','Second QPP contributions'],['ei','EI premiums support'],['donations','Payroll donations support (not all donations)'],['pensionAdjustment','Pension adjustment — review line 20600 separately']].map(([k,label])=>`<tr><td>${esc(label)}</td><td>${fmt(x.totals[k])}</td></tr>`).join('')}</tbody></table></div><ul>${x.blockers.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><button type="button" data-work-action="apply-employment" data-target="10100" ${!x.slips.length||x.blockers.length?'disabled':''}>Use T4 employment subtotal for 10100</button> <button type="button" data-work-action="apply-employment" data-target="43700" ${!x.slips.length||x.blockers.length?'disabled':''}>Use T4 tax-deducted subtotal for 43700</button> <button type="button" data-work-action="apply-employment" data-target="20700,21200" ${!x.slips.length||x.blockers.length?'disabled':''}>Use T4 deduction subtotals for 20700 / 21200</button><p>Each action replaces the selected WHOLE line(s) only after approval, preserves notes and marks ENTERED. These subtotals can be incomplete: combine other applicable income, withholding, pension deductions or dues manually when necessary. Do not replace a supported combined total with a partial T4 subtotal.</p></section>`;}
function freshDisposition(){return {id:'t5008:'+Date.now()+':'+Math.random().toString(36).slice(2,9),issuer:'',account:'',source:'IBKR',reference:'',state:'ORIGINAL',replaces:'',included:true,date:'',security:'',isin:'',quantity:null,currency:'CAD',reportedCost:null,reportedProceeds:null,reviewedAcbCad:null,proceedsCad:null,sellingCostsCad:null,proceedsBasis:'GROSS',classification:'REVIEW',confirmed:false,acbConfirmed:false,fxConfirmed:false,ownershipConfirmed:false,overlapReviewed:false,matchedImportKey:'',overlapNote:'',note:''};}
function dispositionTab(){const data=draft.dispositions||[],active=new Set(activeDispositions(draft).map(r=>r.id));return `<p>Manual T5008 entry and reviewed-disposition worksheet only. Box 20 is reported book value, NOT automatically verified ACB. Enter independently supported CAD ACB and proceeds. No imported trade or ACB pool is changed, and no taxable gain is automatically placed on 12700.</p><button type="button" data-work-action="add-disposition">Add T5008 transaction</button><div class="t1-scroll"><table><thead><tr><th>Include</th><th>Broker / account / security</th><th>Date / version</th><th>Draft gain CAD</th><th>Review</th><th>Action</th></tr></thead><tbody>${data.map((r,i)=>`<tr><td><input type="checkbox" data-disp-include="${i}" ${r.included?'checked':''} ${r.state==='CANCELLED'?'disabled':''} aria-label="Include ${esc(r.security)}"></td><td>${esc(r.source+' / '+r.issuer+' / '+r.account+' / '+r.security)}</td><td>${esc(r.date+' / '+r.state)}</td><td>${fmt(dispositionGain(r))}</td><td>${!active.has(r.id)?'Excluded / superseded':esc(dispositionIssues(r,snapshot,draft).join('; ')||'Reviewed — reference only')}</td><td><button type="button" data-work-action="edit-disposition" data-index="${i}">Edit</button> <button type="button" data-work-action="remove-disposition" data-index="${i}">Remove</button></td></tr>`).join('')||'<tr><td colspan="6">No T5008 transactions entered.</td></tr>'}</tbody></table></div>${dispositionEditor?dispositionEditorUI():''}${dispositionOverview()}`;}
function dispositionEditorUI(){const r=dispositionEditor,records=snapshot?.capitalSales||[],matches=matchingCapitalSales(r,snapshot);const text=(k,label,type='text')=>`<label>${label}<input type="${type}" data-disp-field="${k}" value="${esc(r[k]??'')}" maxlength="300"></label>`;
 return `<fieldset><legend>T5008 transaction — ${esc(draft.taxpayer.name)} / ${draft.year}</legend><div class="t1-controls">${text('issuer','Broker / issuer *')}${text('account','Taxable account *')}${text('reference','Unique transaction reference')}<label>Source<select data-disp-field="source">${['IBKR','HSBC','OTHER'].map(v=>`<option ${r.source===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Version<select data-disp-field="state">${['ORIGINAL','AMENDED','CANCELLED'].map(v=>`<option ${r.state===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Earlier transaction replaced<select data-disp-field="replaces"><option value="">None</option>${(draft.dispositions||[]).filter(p=>p.id!==r.id).map(p=>`<option value="${esc(p.id)}" ${r.replaces===p.id?'selected':''}>${esc(p.issuer+' / '+p.account+' / '+p.date+' / '+p.security+' / '+p.reference)}</option>`).join('')}</select></label>${text('date','Disposition date *','date')}${text('security','Symbol / security *')}${text('isin','ISIN / CUSIP (optional)')}${text('quantity','Quantity *')}${text('currency','Reported currency (3-letter code)')}</div><div class="t1-scroll"><table><thead><tr><th>Field</th><th>Amount</th><th>Meaning</th></tr></thead><tbody>${[['reportedCost','Box 20 — reported cost/book value','Reported currency; reference only, never copied into reviewed ACB'],['reportedProceeds','Box 21 — reported proceeds','Reported currency; convert as appropriate outside this worksheet'],['proceedsCad','Reviewed proceeds CAD','State gross or net below; no automatic FX conversion'],['reviewedAcbCad','Independently reviewed ACB CAD','Required even when box 20 is present; explicit zero is allowed if supported'],['sellingCostsCad','Additional selling expenses CAD','Enter explicit zero when none; must be zero for NET proceeds']].map(([k,label,help])=>`<tr><td>${esc(label)}</td><td><input data-disp-field="${k}" inputmode="decimal" value="${esc(r[k]??'')}" placeholder="Unanswered" aria-label="${esc(label)}"></td><td>${esc(help)}</td></tr>`).join('')}</tbody></table></div><label>CAD proceeds basis<select data-disp-field="proceedsBasis">${['GROSS','NET'].map(v=>`<option ${r.proceedsBasis===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Tax treatment<select data-disp-field="classification">${['REVIEW','CAPITAL','INCOME'].map(v=>`<option ${r.classification===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Link imported sale for reconciliation (not added again)<select data-disp-field="matchedImportKey"><option value="">No linked sale — review overlap below</option>${records.filter(x=>String(x.date||'').slice(0,4)===String(draft.year)).map(x=>`<option value="${esc(capitalImportKey(x))}" ${r.matchedImportKey===capitalImportKey(x)?'selected':''}>${esc([x.source,x.account,String(x.date||'').slice(0,10),x.symbol].join(' / '))} — net proceeds ${fmt(x.proceedsCad)}, calculated ACB ${fmt(x.acbCad)}</option>`).join('')}</select></label><p>${matches.length} possible imported match(es) by source/account/date/security. Imported values are reference only and are not copied or counted in the T5008 subtotal. For aggregate/consolidated records, document the reconciliation explicitly.</p><label>Overlap explanation / reconciliation<textarea data-disp-field="overlapNote" maxlength="6000">${esc(r.overlapNote)}</textarea></label>${[['included','Include this transaction (unless superseded/cancelled)'],['acbConfirmed','I independently reviewed CAD ACB; box 20 was not assumed tax-correct'],['fxConfirmed','CAD proceeds/conversions are supported; selling expenses are not deducted twice'],['ownershipConfirmed','This is the selected taxpayer’s taxable account, not a registered account'],['overlapReviewed','I reconciled overlaps and will not add this sale again from imported broker records'],['confirmed','Transaction reviewed; classification and supporting figures are complete']].map(([k,label])=>`<label><input type="checkbox" data-disp-field="${k}" ${r[k]?'checked':''}> ${esc(label)}</label>`).join('')}<label>Evidence / notes<textarea data-disp-field="note" maxlength="6000">${esc(r.note)}</textarea></label><button type="button" data-work-action="save-disposition">Save transaction to draft</button><button type="button" data-work-action="cancel-disposition">Cancel editing</button></fieldset>`;
}
function dispositionOverview(){const x=dispositionSummary(draft,snapshot);return `<section><h4>T5008 disposition-review summary</h4><p>Only included, fully reviewed CAPITAL transactions appear in these subtotals. INCOME transactions need separate income-account reporting; unresolved rows are excluded. These are T5008-only reference totals: do not add them again to matching imported gains. Complete Schedule 3 and other applicable calculations before entering taxable capital gains on line 12700. No inclusion rate is assumed.</p><div class="t1-scroll"><table><thead><tr><th>Source / account</th><th>Transactions</th><th>Reviewed proceeds</th><th>Reviewed ACB</th><th>Additional expenses</th><th>Raw gain / loss CAD</th></tr></thead><tbody>${x.groups.map(g=>`<tr><td>${esc(g.account)}</td><td>${g.count}</td><td>${fmt(g.proceeds)}</td><td>${fmt(g.acb)}</td><td>${fmt(g.expenses)}</td><td>${fmt(g.gain)}</td></tr>`).join('')||'<tr><td colspan="6">No fully reviewed capital transactions.</td></tr>'}</tbody></table></div><ul>${x.blockers.map(n=>`<li>${esc(n)}</li>`).join('')}${x.rows.filter(x=>x.record.classification==='INCOME').map(x=>`<li>${esc(x.record.issuer+' / '+x.record.security)} classified INCOME: excluded from capital subtotals; report separately as appropriate.</li>`).join('')}</ul><button type="button" data-work-action="export-dispositions">Export T5008 review CSV</button> <button type="button" data-action="open-schedule">Open Schedule 3 supporting calculation</button></section>`;}
function installWorkEvents(){
 function update(t){if(!dispositionEditor)return;const k=t.dataset.dispField;dispositionEditor[k]=t.type==='checkbox'?t.checked:t.value;if(t.type!=='checkbox'&&!['note','overlapNote'].includes(k)){dispositionEditor.confirmed=false;const check=host.querySelector('[data-disp-field="confirmed"]');if(check)check.checked=false;}dispositionDirty=true;touch();}
 host.addEventListener('input',e=>{if(e.target.dataset.dispField===undefined)return;e.stopImmediatePropagation();update(e.target);},true);
 host.addEventListener('change',e=>{const t=e.target;if(t.dataset.dispField!==undefined){e.stopImmediatePropagation();update(t);return;}if(t.dataset.dispInclude!==undefined){e.stopImmediatePropagation();draft.dispositions[Number(t.dataset.dispInclude)].included=t.checked;touch();render();return;}},true);
 host.addEventListener('click',e=>{
  const b=e.target.closest('button[data-work-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;const a=b.dataset.workAction;
  try{
   if(a==='add-disposition'||a==='edit-disposition'){if(slipEditorDirty||dispositionDirty)throw Error('Save/cancel the open slip or transaction form first.');dispositionEditor=a==='add-disposition'?freshDisposition():JSON.parse(JSON.stringify(draft.dispositions[Number(b.dataset.index)]));dispositionDirty=false;}
   if(a==='cancel-disposition'){if(dispositionDirty&&!confirm('Discard uncommitted transaction edits?'))return;dispositionEditor=null;dispositionDirty=false;}
   if(a==='save-disposition'){
    const edit=JSON.parse(JSON.stringify(dispositionEditor));if(!edit)throw Error('No transaction form is open.');for(const k of ['reportedCost','reportedProceeds','reviewedAcbCad','proceedsCad','sellingCostsCad'])edit[k]=parseMoney(edit[k]);
    const q=String(edit.quantity??'').trim().replace(/,/g,'');edit.quantity=q===''?null:/^\d+(?:\.\d{0,8})?$/.test(q)?Number(q):NaN;edit.currency=edit.currency.trim().toUpperCase();if(edit.state==='CANCELLED')edit.included=false;
    const proposed=JSON.parse(JSON.stringify(draft)),i=proposed.dispositions.findIndex(r=>r.id===edit.id);if(i<0)proposed.dispositions.push(edit);else proposed.dispositions[i]=edit;validateDraft(proposed);
    if(edit.confirmed&&dispositionIssues(edit,snapshot,proposed).length)throw Error(dispositionIssues(edit,snapshot,proposed).join('; '));
    if(edit.state==='AMENDED'){if(!confirm('Replace the earlier T5008 transaction? It will be excluded but retained. Enter replacement amounts, not differences.'))return;proposed.dispositions.find(r=>r.id===edit.replaces).included=false;}
    draft.dispositions=proposed.dispositions;dispositionEditor=null;dispositionDirty=false;touch();message='T5008 transaction saved in memory. Save draft to Sheets to persist it.';
   }
   if(a==='remove-disposition'){const r=draft.dispositions[Number(b.dataset.index)];if(draft.dispositions.some(p=>p.replaces===r.id))throw Error('A later amendment refers to this transaction. Retain/exclude it, or remove the amendment first.');if(confirm('Remove this T5008 draft transaction? Imported broker records remain unchanged.')){draft.dispositions.splice(Number(b.dataset.index),1);if(dispositionEditor?.id===r.id){dispositionEditor=null;dispositionDirty=false;}touch();}}
   if(a==='apply-employment'){
    if(slipEditorDirty||dispositionDirty)throw Error('Save/cancel the open slip or transaction form first.');const x=employmentSummary(draft);if(!x.slips.length||x.blockers.length)throw Error(x.blockers.join('; ')||'No included T4 slips.');const targets=b.dataset.target.split(',');if(targets.some(c=>!['10100','43700','20700','21200'].includes(c)))throw Error('Invalid employment target.');
    if(!confirm('REPLACE '+targets.map(c=>'line '+c+' with the T4 subtotal '+fmt(x.totals[c])+' CAD').join(' and ')+'?\nThis may be incomplete if other slips/amounts apply. Preserve a supported combined total instead when needed. Notes are kept; amounts become ENTERED, not CONFIRMED.'))return;
    for(const c of targets)draft.lines[c]={...emptyLine(),...(draft.lines[c]||{}),amount:x.totals[c],status:'ENTERED',source:'T4 subtotal — verify whole-line coverage, limits and eligibility',basisHash:employmentBasis(draft),componentHash:''};touch();
   }
   if(a==='export-dispositions'){if(slipEditorDirty||dispositionDirty)throw Error('Save/cancel the open slip or transaction form before exporting.');const x=dispositionSummary(draft,snapshot),q=v=>'"'+String(v??'').replace(/^[=+@\t\r\n-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Taxpayer','Year','Source','Account','Security','Date','CAD proceeds','Reviewed ACB CAD','Additional expenses CAD','Basis','Classification','Raw gain CAD','Review issues','Matched import','Note'],...x.rows.map(({record:r,gain,issues})=>[draft.taxpayer.name,draft.year,r.source,r.account,r.security,r.date,r.proceedsCad??'',r.reviewedAcbCad??'',r.sellingCostsCad??'',r.proceedsBasis,r.classification,gain??'',issues.join('; '),r.matchedImportKey,r.note])];download('T5008_review_'+draft.taxpayer.id+'_'+draft.year+'.csv','\uFEFF'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8;');}
   render();
  }catch(err){message=err.message;render();}
 },true);
}



function t3OtherIncomeTab(){
 const x=t3OtherIncomeSummary(draft);
 return `<section><h4>T3 other income — line 13000</h4>
 <p>Proposed subtotal = box 26 minus box 31 from included, current-version T3 slips. Box 31 is already in box 26; handle its pension-income reporting separately at 11500. Blank supported boxes count as not applicable only after slip review.</p>
 <div class="t1-scroll"><table><thead><tr><th>Included T3</th><th>Box 26 CAD</th><th>Box 31 CAD</th><th>13000 subtotal CAD</th></tr></thead><tbody>${x.rows.map(r=>`<tr><td>${esc(r.label)}</td><td>${fmt(r.box26)}</td><td>${fmt(r.box31)}</td><td>${fmt(r.amount)}</td></tr>`).join('')||'<tr><td colspan="4">No included T3 slips.</td></tr>'}</tbody></table></div>
 <p>Proposed T3 box 26 less box 31 subtotal: ${fmt(x.amount)} CAD. Current whole line 13000: ${fmt(draft.lines['13000']?.amount)} CAD.</p>
 <ul>${x.blockers.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
 <button type="button" data-supp-action="apply-t3-other" ${!x.slips.length||x.blockers.length?'disabled':''}>Apply T3 box 26 − box 31 to 13000</button>
 <p>Approval REPLACES the whole line, preserves notes and marks ENTERED, not CONFIRMED. This is not all possible 13000 income: box22 lump-sum pension income, other slips or income may also apply. Death-benefit exemptions (including box35) and other special treatment are NOT calculated. If those affect the subtotal, enter a supported adjusted/combined line manually instead. Do not apply an incomplete subtotal over a correct combined total. Save draft to Sheets to persist.</p></section>`;
}

function benefitsTab(){const x=benefitsSummary(draft),e=employmentSummary(draft),blocked=x.blockers.length;return `<section><h4>T4E / line 11900</h4><p>11900 = box 14 minus box 18. Do not add boxes 15/17/33/36/37 again. Box 30 repayments are separate 23200 support, not a second subtraction from 11900. Box 7 at 30% requires the T4E repayment chart and separate 23500/42200 review; no benefit clawback is calculated here.</p><div class="t1-scroll"><table><thead><tr><th>Purpose</th><th>CAD subtotal</th></tr></thead><tbody>${[['11900','Proposed EI/other benefits'],['23200','T4E repayments support (box 30)'],['25600','Non-taxable tuition assistance support (box 21; handle separately)'],['withheld','T4E federal income-tax-deducted support'],['quebecTax','Box 23 (included in federal support only when appropriate)']].map(([k,label])=>`<tr><td>${esc(label)}</td><td>${fmt(x.totals[k])}</td></tr>`).join('')}<tr><td>Combined T4 + T4E tax deducted (not necessarily complete 43700)</td><td>${fmt(e.totals['43700']+x.totals.withheld)}</td></tr></tbody></table></div><ul>${x.blockers.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><button type="button" data-supp-action="apply-benefits" data-target="11900" ${!x.slips.length||blocked?'disabled':''}>Use T4E subtotal for 11900</button> <button type="button" data-supp-action="apply-benefits" data-target="23200" ${!x.slips.length||blocked?'disabled':''}>Use T4E repayment subtotal for 23200</button> <button type="button" data-supp-action="apply-benefits" data-target="43700" ${!x.slips.length&&!e.slips.length||blocked||e.blockers.length?'disabled':''}>Use combined T4 + T4E tax deducted for 43700</button><p>Approval replaces the WHOLE selected draft line, preserves notes and marks ENTERED. Other tax slips, deductions or withholding may also apply: do not overwrite a supported combined amount with an incomplete subtotal. Box 21 requires separate line 25600 handling outside this abbreviated panel. Update complete-return totals such as 15000/23600 separately. Use Save draft to Sheets to persist.</p></section>`;}
let scheduleFeedback = '';
function scheduleTab() {
  const c = scheduleState(draft);
  const x = scheduleSummary(draft, snapshot);
  const items = scheduleCandidates(draft, snapshot);

  const added = new Set(
    c.rows
      .filter(r => r.origin !== 'MANUAL')
      .map(r => r.origin + ':' + r.ref)
  );

  const edit = (r, i, k, label) => `
    <input
      data-s3-index="${i}"
      data-s3-field="${k}"
      value="${esc(r[k] ?? '')}"
      aria-label="${esc(label)}"
      ${S3_NUMBERS.includes(k) ? 'inputmode="decimal"' : ''}
    >
  `;

  return `
    <section>
      <h4>Schedule 3 — ordinary securities supporting worksheet</h4>
      ${scheduleFeedback ? `<p data-s3-feedback role="status" aria-live="polite" style="padding:10px;border:1px solid #8eb9dc;border-radius:4px">${esc(scheduleFeedback)}</p>` : ''}

      <p>
        This is a supporting calculation for ordinary capital stock/fund
        dispositions and ordinary T3/T5 capital gains, not the complete CRA
        five-part form. It does not determine whether you are trading on
        income account, verify tax-correct ACB pooling, or calculate
        superficial losses, reserves, donations/zero-inclusion gains,
        principal-residence exemptions, QSBC/farm deductions, LPP restrictions,
        AMT or partnership adjustments. If those treatments apply, complete
        the official schedules externally and enter the supported 12700
        manually. Existing source/account-separated ledgers remain unchanged.
      </p>

      <p>
        Only 2021–2025 ordinary calculations are enabled at a 50% inclusion
        rate. Other years require external year-specific calculation.
        Current-year losses offset current-year gains before inclusion.
        Prior-year losses belong in a separate supported 25300 claim,
        NOT as a subtraction here.
      </p>

      <details>
        <summary>
          Add source amounts for review (${items.length} candidates)
        </summary>

        <p>
          Imported sale proceeds are already NET of selling commissions,
          so additional expenses start at zero. Do not subtract commissions
          again. CAD amounts are rounded to cents per supporting row;
          underlying ledger precision is preserved. Penny differences from
          aggregate unrounded totals may need reconciliation. Net source
          proceeds are not a substitute for a separately reconciled
          gross-proceeds figure on an official form. Candidates are NOT
          automatically included. Select one representation for each sale:
          imported, T5008 or manual.
        </p>

        <button
          type="button"
          data-supp-action="s3-add-imports"
        >
          Add eligible imported sales as unreviewed rows
        </button>

        <div class="t1-scroll">
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Raw gain CAD</th>
                <th>Source checks</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              ${
                items.map((v, i) => `
                  <tr>
                    <td>${esc(v.label)}</td>

                    <td>${fmt(scheduleRowGain(v.row))}</td>

                    <td>
                      ${
                        esc(
                          v.issues.join('; ') ||
                          'Available — independent review still required'
                        )
                      }
                    </td>

                    <td>
                      ${
                        v.row.origin === 'T5008'
                          ? `
                            <button
                              type="button"
                              data-supp-action="s3-use-t5008"
                              data-ref="${esc(v.row.ref)}"
                              ${v.issues.length ? 'disabled' : ''}
                            >
                              Use reviewed T5008 for filing
                            </button>
                          `
                          : `
                            <button
                              type="button"
                              data-supp-action="s3-add"
                              data-index="${i}"
                              ${
                                v.issues.length ||
                                added.has(
                                  v.row.origin + ':' + v.row.ref
                                )
                                  ? 'disabled'
                                  : ''
                              }
                            >
                              ${
                                added.has(
                                  v.row.origin + ':' + v.row.ref
                                )
                                  ? 'Already added'
                                  : 'Add for review'
                              }
                            </button>
                          `
                      }
                    </td>
                  </tr>
                `).join('') ||
                `
                  <tr>
                    <td colspan="4">
                      No source candidates. Load source data, verify account
                      settings, or add a supported manual disposition.
                    </td>
                  </tr>
                `
              }
            </tbody>
          </table>
        </div>
      </details>

      <button
        type="button"
        data-supp-action="s3-manual"
      >
        Add manual stock/fund disposition
      </button>

      <div class="t1-scroll">
        <table>
          <thead>
            <tr>
              <th>Include / reviewed</th>
              <th>Source / account / description</th>
              <th>Acquisition year / disposition date</th>
              <th>Proceeds CAD (source basis)</th>
              <th>ACB CAD</th>
              <th>Additional expenses CAD</th>
              <th>Slip gain CAD</th>
              <th>Signed gain adjustment CAD</th>
              <th>Raw adjusted gain/loss</th>
              <th>Evidence / review / action</th>
            </tr>
          </thead>

          <tbody>
            ${
              c.rows.map((r, i) => {
                const review = x.rows.find(
                  v => v.record.id === r.id
                );

                return `
                  <tr>
                    <td>
                      <label>
                        <input
                          type="checkbox"
                          data-s3-index="${i}"
                          data-s3-field="included"
                          ${r.included ? 'checked' : ''}
                        >
                        Include
                      </label>

                      <label>
                        <input
                          type="checkbox"
                          data-s3-index="${i}"
                          data-s3-field="reviewed"
                          ${r.reviewed ? 'checked' : ''}
                        >
                        Reviewed
                      </label>
                    </td>

                    <td>
                      ${esc(r.origin)}

                      ${
                        r.origin === 'MANUAL'
                          ? edit(r, i, 'source', 'Source') +
                            edit(r, i, 'account', 'Account')
                          : esc(r.source + ' / ' + r.account)
                      }

                      ${edit(r, i, 'label', 'Description')}
                    </td>

                    <td>
                      ${
                        r.origin === 'SLIP'
                          ? 'Slip-reported capital gain'
                          : edit(
                              r,
                              i,
                              'acquisitionYear',
                              'Acquisition year or Various'
                            ) +
                            edit(
                              r,
                              i,
                              'date',
                              'Disposition YYYY-MM-DD'
                            )
                      }
                    </td>

                    <td>
                      ${
                        r.origin === 'SLIP'
                          ? '—'
                          : edit(r, i, 'proceeds', 'CAD proceeds')
                      }
                    </td>

                    <td>
                      ${
                        r.origin === 'SLIP'
                          ? '—'
                          : edit(r, i, 'acb', 'CAD ACB')
                      }
                    </td>

                    <td>
                      ${
                        r.origin === 'SLIP'
                          ? '—'
                          : edit(
                              r,
                              i,
                              'expenses',
                              'Additional expenses CAD'
                            )
                      }
                    </td>

                    <td>
                      ${
                        r.origin === 'SLIP'
                          ? edit(
                              r,
                              i,
                              'capitalAmount',
                              'Slip capital gain'
                            )
                          : '—'
                      }
                    </td>

                    <td>
                      ${
                        edit(
                          r,
                          i,
                          'adjustment',
                          'Signed supported gain adjustment'
                        )
                      }
                    </td>

                    <td>${fmt(scheduleRowGain(r))}</td>

                    <td>
                      <textarea
                        data-s3-index="${i}"
                        data-s3-field="reason"
                        maxlength="6000"
                        aria-label="Evidence and correction reason"
                      >${esc(r.reason)}</textarea>

                      <small>
                        ${
                          esc(
                            review?.issues.join('; ') ||
                            (
                              r.included
                                ? 'Reviewed ordinary row'
                                : 'Excluded'
                            )
                          )
                        }
                      </small>

                      ${
                        r.origin !== 'MANUAL'
                          ? `
                            <button
                              type="button"
                              data-supp-action="s3-refresh"
                              data-index="${i}"
                            >
                              Refresh source
                            </button>
                          `
                          : ''
                      }

                      <button
                        type="button"
                        data-supp-action="s3-remove"
                        data-index="${i}"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                `;
              }).join('') ||
              `
                <tr>
                  <td colspan="10">
                    No accepted source rows. No transactions is not proof
                    of zero gains.
                  </td>
                </tr>
              `
            }
          </tbody>
        </table>
      </div>

      <p>
        Adjustments are signed changes to gain/loss, not to tax. Example:
        a separately established disallowed $100 loss is +100 to the
        gain/loss calculation. Document all adjustments. This does not
        update the source ACB ledger or carryforward records. T3 box 21
        and T5 box 18 must not be duplicated in other accepted entries,
        and special slip treatments need external review.
      </p>

      ${
        [
          [
            'coverageConfirmed',
            'All applicable ordinary capital amounts are covered ' +
            '(or I explicitly confirm none), including sources not loaded here.'
          ],
          [
            'overlapConfirmed',
            'I reconciled imported sales, T5008 totals, slips and manual ' +
            'entries; no disposition is counted twice.'
          ],
          [
            'scopeConfirmed',
            'Only supported ordinary capital amounts are included. ' +
            'I reviewed all other Schedule 3 parts/special cases; none ' +
            'needs an unmodelled calculation here.'
          ]
        ].map(([k, t]) => `
          <label>
            <input
              type="checkbox"
              data-s3-setting="${k}"
              ${c[k] ? 'checked' : ''}
            >
            ${esc(t)}
          </label>
        `).join('')
      }

      <label>
        Schedule 3 evidence / other-parts review
        <textarea
          data-s3-setting="note"
          maxlength="6000"
        >${esc(c.note)}</textarea>
      </label>

      <dl>
        <dt>Net ordinary capital gains / losses before inclusion</dt>
        <dd>${fmt(x.raw)} CAD</dd>

        <dt>Supported ordinary inclusion rate</dt>
        <dd>
          ${
            x.rate === null
              ? 'Not enabled for this year'
              : (x.rate * 100) + '%'
          }
        </dd>

        <dt>
          Preview taxable capital gains for 12700 (not tax payable)
        </dt>
        <dd>${fmt(x.taxable)} CAD</dd>

        <dt>Provisional current-year net capital loss, if applicable</dt>
        <dd>
          ${fmt(x.loss)} CAD — review outside this panel;
          not automatically carried forward
        </dd>

        <dt>Current draft 12700</dt>
        <dd>${fmt(draft.lines['12700']?.amount)} CAD</dd>
      </dl>

      <ul>
        ${
          x.blockers.map(t => `<li>${esc(t)}</li>`).join('') ||
          `
            <li>
              No worksheet blockers. Verify complete reporting before applying.
            </li>
          `
        }
      </ul>

      <button
        type="button"
        data-supp-action="s3-apply"
        ${x.blockers.length ? 'disabled' : ''}
      >
        Apply reviewed calculation to 12700
      </button>

      <button
        type="button"
        data-supp-action="s3-export"
      >
        Export Schedule 3 supporting CSV
      </button>

      <p>
        Applying replaces only 12700, preserves notes and marks ENTERED.
        Negative net gains give zero at 12700; the loss is retained in
        this worksheet for separate review. No tax payable, prior-year
        loss claim, gross-up or filing is performed.
      </p>
    </section>
  `;
}
function installSupplementEvents(){
 const ensure=()=>draft.schedule3||(draft.schedule3=freshSchedule3());
 const unconfirm=c=>{c.coverageConfirmed=false;c.overlapConfirmed=false;c.scopeConfirmed=false;};
 host.addEventListener('change',e=>{const t=e.target;if(t.dataset.s3Setting===undefined&&t.dataset.s3Field===undefined)return;e.stopImmediatePropagation();try{const c=ensure();if(t.dataset.s3Setting!==undefined){const k=t.dataset.s3Setting;if(!['coverageConfirmed','overlapConfirmed','scopeConfirmed','note'].includes(k))throw Error('Invalid Schedule setting.');c[k]=t.type==='checkbox'?t.checked:t.value;}else{const r=c.rows[Number(t.dataset.s3Index)],k=t.dataset.s3Field;if(!r||!['included','reviewed','source','account','label','acquisitionYear','date','reason',...S3_NUMBERS].includes(k))throw Error('Invalid Schedule field.');const value=t.type==='checkbox'?t.checked:S3_NUMBERS.includes(k)?parseMoney(t.value):t.value;const proposed={...r,[k]:value};if(k==='reviewed'&&value){const issues=scheduleRowIssues(proposed);if(issues.length)throw Error(issues.join('; '));}r[k]=value;if(!['included','reviewed'].includes(k))r.reviewed=false;unconfirm(c);}touch();render();}catch(err){message=err.message;render();}},true);
 host.addEventListener('click',e=>{const button=e.target.closest('button[data-supp-action]');if(!button)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;try{if(slipEditorDirty||dispositionDirty)throw Error('Save/cancel the open slip or transaction form first.');const a=button.dataset.suppAction;

 if(a==='apply-t3-other'){
  const x=t3OtherIncomeSummary(draft),next=planT3OtherIncome(draft);
  if(!confirm('REPLACE the WHOLE line 13000 with '+fmt(x.amount)+' CAD (included T3 box26 minus box31)? Current line: '+fmt(draft.lines['13000']?.amount)+' CAD.\n\nThis omits other13000 income and does NOT calculate death-benefit exemptions or other special treatment. Continue only if this unadjusted subtotal is appropriate and complete for your line. Otherwise cancel and enter a supported combined/adjusted total manually.\nNotes are preserved; status becomes ENTERED.'))return;
  draft=next;touch();message='Line13000 replaced from reviewed T3 box26 less box31. Verify whole-line coverage, confirm when appropriate, then save to Sheets.';render();
  host.querySelector('[data-line="13000"][data-field="amount"]')?.scrollIntoView?.({block:'center'});
  return;
 }
 if(a==='apply-benefits'){const x=benefitsSummary(draft),v=employmentSummary(draft),target=button.dataset.target;if(!['11900','23200','43700'].includes(target))throw Error('Invalid benefit target.');if(x.blockers.length||target==='43700'&&v.blockers.length)throw Error([...x.blockers,...(target==='43700'?v.blockers:[])].join('; '));if(target!=='43700'&&!x.slips.length||target==='43700'&&!x.slips.length&&!v.slips.length)throw Error('No applicable included slips.');const amount=target==='43700'?x.totals.withheld+v.totals['43700']:x.totals[target];if(!confirm('REPLACE the WHOLE line '+target+' with '+fmt(amount)+' CAD from '+(target==='43700'?'combined T4/T4E withholding':'the T4E subtotal')+'? Other slips/deductions may apply; retain a supported combined amount instead if needed. Notes are preserved; amount becomes ENTERED.'))return;draft.lines[target]={...emptyLine(),...(draft.lines[target]||{}),amount:Math.round(amount*100)/100,status:'ENTERED',source:target==='43700'?'Combined T4/T4E tax deducted — verify all other withholding':'T4E subtotal — verify whole-line coverage',basisHash:target==='43700'?withholdingBasis(draft):benefitsBasis(draft),componentHash:''};touch();}
 if (a === 's3-use-t5008') {
  const plan = planT5008FilingSelection(
    draft,
    snapshot,
    button.dataset.ref
  );

  const chosen = plan.selected;
  const replaced = plan.replaced;

  const details = [
    'Use reviewed T5008 as the filing source for ' +
      chosen.label + '?',

    'Proceeds CAD: ' + fmt(chosen.proceeds),
    'Reviewed ACB CAD: ' + fmt(chosen.acb),
    'Additional expenses CAD: ' + fmt(chosen.expenses),

    'The selected supporting row will require review again.'
  ];

  if (replaced) {
    details.push(
      'Replace existing supporting-row values: proceeds ' +
      fmt(replaced.proceeds) +
      ', ACB ' + fmt(replaced.acb) +
      ', expenses ' + fmt(replaced.expenses) +
      ', adjustment ' + fmt(replaced.adjustment) +
      '. Amount corrections/adjustments reset to current ' +
      'reviewed T5008 source values; notes retained.'
    );
  }

  details.push(...plan.warnings);
  details.push(
    ...plan.excluded.map(x =>
      'Exclude imported row ' + x.label +
      ': proceeds ' + fmt(x.proceeds) +
      ', ACB ' + fmt(x.acb)
    )
  );

  details.push(
    'Original trades and ACB pools remain unchanged. ' +
    'Line 12700 is NOT replaced.'
  );

  if (!confirm(details.join('\n'))) return;

  draft = plan.draft;
  touch();

  message =
    'T5008 filing source selected in memory. ' +
    'Review the row, reconfirm coverage/overlap/scope, ' +
    'then apply 12700 and save to Sheets.';

  scheduleFeedback = 'Last Schedule 3 action: added ' + chosen.label +
    ' at the TOP of the supporting table with Include checked and Reviewed unchecked. ' +
    plan.excluded.length + ' matching imported row(s) excluded. ' + plan.warnings.join(' ') +
    ' Review the row, then apply 12700 and save to Sheets.';
  render();
  const selectedControl = host.querySelector('input[data-s3-field="included"][data-s3-index="0"]');
  const selectedRow = selectedControl?.closest('tr');
  if (selectedRow) {
    selectedRow.style.outline = '2px solid #8ed1ff';
    selectedRow.scrollIntoView?.({block:'center', inline:'nearest'});
    selectedControl.focus?.({preventScroll:true});
  }
  return;
}

 if(a.startsWith('s3-')){const c=ensure(),items=scheduleCandidates(draft,snapshot);const add=item=>{if(!item||item.issues.length)throw Error(item?.issues.join('; ')||'Source unavailable.');if(c.rows.some(r=>r.origin===item.row.origin&&r.ref===item.row.ref))throw Error('Source already added (include its existing row instead).');c.rows.push({...item.row,id:'s3:'+Date.now()+':'+Math.random().toString(36).slice(2,10)});};
 if(a==='s3-add'){add(items[Number(button.dataset.index)]);unconfirm(c);touch();}
 if(a==='s3-add-imports'){const eligible=items.filter(v=>v.row.origin==='IMPORT'&&!v.issues.length&&!c.rows.some(r=>r.origin===v.row.origin&&r.ref===v.row.ref));if(!eligible.length)throw Error('No new eligible imported rows. Confirm account settings and source availability.');if(!confirm('Add '+eligible.length+' imported sales as UNREVIEWED Schedule 3 rows? Imported proceeds are net; choose one representation for each sale and do not duplicate T5008 totals.'))return;eligible.forEach(add);unconfirm(c);touch();}
 if(a==='s3-manual'){c.rows.push({id:'s3:manual:'+Date.now()+':'+Math.random().toString(36).slice(2,10),origin:'MANUAL',ref:'',source:'OTHER',account:'',label:'',acquisitionYear:'',date:'',proceeds:null,acb:null,expenses:null,capitalAmount:null,adjustment:0,reason:'',included:true,reviewed:false,upstreamHash:'',linkedImportKey:''});unconfirm(c);touch();}
 if(a==='s3-remove'){if(confirm('Remove this Schedule 3 supporting row? Original imported trades/slips remain unchanged.')){c.rows.splice(Number(button.dataset.index),1);unconfirm(c);touch();}}
 if(a==='s3-refresh'){const r=c.rows[Number(button.dataset.index)],v=items.find(x=>x.row.origin===r?.origin&&x.row.ref===r?.ref);if(!v||v.issues.length)throw Error(v?.issues.join('; ')||'Source unavailable. Restore/review the source or exclude/remove this row.');if(!confirm('Replace this Schedule 3 row with current source values? Manual amount corrections and adjustments will be reset; notes/acquisition year retained. Review again before applying.'))return;Object.assign(r,v.row,{id:r.id,acquisitionYear:r.acquisitionYear,reason:r.reason,reviewed:false});unconfirm(c);touch();}
 if(a==='s3-apply'){validateDraft(draft);const x=scheduleSummary(draft,snapshot);if(x.blockers.length)throw Error(x.blockers.join('; '));if(!confirm('REPLACE line 12700 with '+fmt(x.taxable)+' CAD? Net ordinary gains/losses '+fmt(x.raw)+' × '+(x.rate*100)+'%, floored at zero for T1. This is taxable income, not tax payable. Prior-year losses remain separate at 25300.'))return;draft.lines['12700']={...emptyLine(),...(draft.lines['12700']||{}),amount:x.taxable,status:'ENTERED',source:'Reviewed ordinary Schedule 3 supporting calculation — '+draft.year,basisHash:scheduleBasis(draft,snapshot),componentHash:''};touch();}
 if(a==='s3-export'){const x=scheduleSummary(draft,snapshot),quote=v=>'"'+String(v??'').replace(/^[=+@\t\r\n-]/,"'$&").replace(/"/g,'""')+'"',rows=[['Taxpayer','Year','Origin','Source','Account','Description','Acquisition year','Disposition date','Proceeds CAD (source basis; net for imports)','ACB CAD','Additional expenses CAD','Slip gain CAD','Gain adjustment CAD','Raw adjusted gain/loss CAD','Review issues','Evidence'],...x.rows.map(({record:r,gain,issues})=>[draft.taxpayer.name,draft.year,r.origin,r.source,r.account,r.label,r.acquisitionYear,r.date,r.proceeds??'',r.acb??'',r.expenses??'',r.capitalAmount??'',r.adjustment,gain??'',issues.join('; '),r.reason]),['SUMMARY',draft.year,'Net ordinary gain/loss',x.raw],['SUMMARY',draft.year,'Inclusion rate',x.rate??''],['SUMMARY',draft.year,'Preview 12700',x.taxable??''],['SUMMARY',draft.year,'Provisional loss',x.loss??''],...x.blockers.map(t=>['BLOCKER',draft.year,t])];download('Schedule3_support_'+draft.taxpayer.id+'_'+draft.year+'.csv','\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8;');}}
 render();}catch(err){
  message=err.message;
  if(button.dataset.suppAction.startsWith('s3-')) scheduleFeedback='Last Schedule 3 action blocked: '+err.message;
  render();
  host.querySelector('[data-s3-feedback]')?.scrollIntoView?.({block:'center'});
 }},true);
}


let forms5Tab='cpp';
function forms5UI(){
 const all=forms5State(draft),key=forms5Tab,f=all[key],r=form5Summary(draft,key,snapshot);
 const titles={cpp:'Schedule 8 — CPP support',rental:'T776 — rental support',employment:'T777 — employment-expense support',income:'Line 15000 — total-income calculation'};
 const num=(k,label,v)=>`<label>${esc(label)}<input inputmode="decimal" data-f5-key="${key}" data-f5-field="${k}" value="${esc(v??'')}"></label>`;
 const note=key==='income'?f.note:f.note;
 let body='';
 if(key==='income')body=num('extra','Other applicable income NOT in the listed lines (explicit 0 if none)',f.extra)+`<p>Enter only the net total of other applicable income lines: e.g.10400, pensions including11500, business net income, other payments14700. Do not repeat12599 gross rent, taxable dividend subsets12010, raw capital gains, or components already on displayed lines. This is NOT a complete list of the return’s income lines.</p><label><input type="checkbox" data-f5-key="income" data-f5-field="coverage" ${f.coverage?'checked':''}> All applicable total-income sources are accounted for exactly once, including unlisted income and required residency/year treatment.</label>`;
 else{
  body=`<label>Calculation method<select data-f5-key="${key}" data-f5-field="mode">${[['BASIC','Limited supporting calculation'],['EXTERNAL','Reviewed result from official form/software'],['NONE','Explicitly not applicable / zero']].map(([v,t])=>`<option value="${v}" ${f.mode===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
  if(f.mode==='BASIC'){
   if(key==='cpp')body+=`<p>2025 Schedule8 Part3, including Part3a and3b, using ALL included reviewed T4s. Part2 is restricted to12-month eligibility: B71300, C9900, D81200, E3500. Check scope only if you had no Quebec earned income or QPP, no self-employment/Part5 income or election for additional CPP, no CPP retirement commencement requiring basic-exemption proration, and no age/disability/election/death proration. Other cases require EXTERNAL reviewed results.</p><p>Box26 is used for each slip, falling back to box14 only when box26 is blank; explicit box26=0 stays0. Line8 uses box16 totals; line21 uses box16A totals (enter explicit0 if none). Positive line24 follows3a:30800=line25,22215=line28,44800=line29. Otherwise3b:30800=line36,22215=line48,44800=0. Amounts are rounded in integer cents; no dollar-to-cent conversion is applied twice.</p>`;
   if(key==='rental')body+=`<p>2025 basic scope: ordinary eligible rental, 100% owned, no personal use, no CCA/recapture/terminal loss, partnership, non-compliant short-term rental, capital-expense classification issue or special adjustment. Enter reviewed allowable CURRENT expenses only; not mortgage principal or capital improvements. Co-ownership/allocations, CCA and special cases require EXTERNAL mode. No automatic CCA calculation is implemented.</p><button type="button" data-f5-action="add-property">Add property</button>${f.properties.map((p,i)=>`<fieldset><legend>Property ${i+1}</legend><label><input type="checkbox" data-f5-prop="${i}" data-f5-field="included" ${p.included?'checked':''}> Include</label><label>Description<input data-f5-prop="${i}" data-f5-field="label" maxlength="300" value="${esc(p.label)}"></label><label>Foreign country (blank for Canadian property)<input data-f5-prop="${i}" data-f5-field="foreignCountry" maxlength="120" value="${esc(p.foreignCountry??'')}"></label><label>Your portion of foreign tax paid (if any) CAD<input inputmode="decimal" data-f5-prop="${i}" data-f5-field="foreignTaxPaid" value="${esc(p.foreignTaxPaid??'')}" placeholder="Explicit 0 if foreign property has no tax"></label><small>Foreign income tax only, not municipal property tax. Enter your CAD share. Not deducted as a rental expense. Current BASIC mode is restricted to 100% ownership; use EXTERNAL for co-ownership or other unsupported cases.</small>${F5_RENT.map(k=>`<label>${esc(k)} CAD<input inputmode="decimal" data-f5-prop="${i}" data-f5-field="${k}" value="${esc(p[k]??'')}"></label>`).join('')}<button type="button" data-f5-action="remove-property" data-index="${i}">Remove supporting property</button></fieldset>`).join('')}`;
   if(key==='employment')body+=`<p>2025 support only: enter ALREADY DETERMINED ALLOWABLE amounts from your T777 workings, after reimbursements, personal-use allocation and limits. This panel sums those amounts; it does NOT decide eligibility, calculate motor-vehicle/CCA limits, commission-employee limits, work-space apportionment, income caps or carryforwards. Workspace must already be the allowable amount AFTER its income limit. Complete those calculations externally first, or use EXTERNAL for the final T777 result. Review T2200/employer certification where required. This is not a salary-based automatic deduction.</p>${F5_EMP.map(k=>num('expense:'+k,'Reviewed allowable '+k+' CAD',f.expenses[k])).join('')}`;
  }
  if(f.mode==='EXTERNAL'){
   if(key==='cpp')body+=num('deduction','Official reviewed22215 deduction',f.deduction)+num('base','Official reviewed30800 contribution credit BASE (not tax credit at a rate)',f.base)+num('overpayment','Official reviewed44800 overpayment',f.overpayment);
   if(key==='rental')body+=num('gross','Official reviewed12599 gross rental income',f.gross)+num('net','Official reviewed12600 net income / loss (negative permitted)',f.net);
   if(key==='employment')body+=num('amount','Official reviewed22900 allowable expense claim',f.amount);
  }
  if(f.mode==='NONE')body+='<p>This explicitly replaces the affected lines with zero after approval. No missing input is inferred as zero.</p>';
  body+=`<label><input type="checkbox" data-f5-key="${key}" data-f5-field="scope" ${f.scope?'checked':''}> I verified eligibility and records; the displayed BASIC restrictions all apply, or I have completed the correct official schedules externally. This is not a tax-compliance certification.</label><label><input type="checkbox" data-f5-key="${key}" data-f5-field="reviewed" ${f.reviewed?'checked':''}> I reviewed these inputs/results for this taxpayer and tax year.</label>`;
 }
 return `<section class="t1-supporting-forms"><h3>${esc(titles[key])}</h3><details class="t1-help-toggle"><summary>? Scope &amp; form rules</summary><p>Supporting worksheets, NOT complete reproductions of the official forms. Read scope restrictions before using any result. Unsupported cases require reviewed official-form/software results.</p></details>${body}<label>Evidence / form references / unlisted income details<textarea maxlength="6000" data-f5-key="${key}" data-f5-field="note">${esc(note)}</textarea></label><div>${r.steps.map(t=>`<div>${esc(t)}</div>`).join('')}</div><ul>${Object.entries(r.results).map(([c,v])=>`<li>Proposed ${c}: ${fmt(v)} CAD; current line: ${fmt(draft.lines[c]?.amount)} CAD.</li>`).join('')}${r.blockers.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><button type="button" data-f5-action="apply" data-name="${key}" ${r.blockers.length?'disabled':''}>Apply reviewed result(s) to T1 draft</button><p><small>Approval replaces the WHOLE affected line(s), preserves notes and marks ENTERED. It does not add to existing totals, confirm the lines or save to Sheets automatically.</small></p></section>`;
}
function income15000Details(){
 const r=form5Summary(draft,'income',snapshot);
 return `<div class="t1-income-breakdown"><small>Displayed-income calculation (not complete until all sources are reviewed):</small>${r.steps.map(t=>`<small>${esc(t)}</small>`).join('')}<small>Proposed15000 = ${fmt(r.results['15000'])} CAD</small>${r.blockers.map(t=>`<small>${esc(t)}</small>`).join('')}<button type="button" data-f5-action="open" data-name="income">Review / apply total income</button></div>`;
}
function installForms5Events(){
 const ensure=()=>draft.forms5||(draft.forms5=freshForms5());
 host.addEventListener('change',e=>{const t=e.target;if(t.dataset.f5Key===undefined&&t.dataset.f5Prop===undefined)return;e.stopImmediatePropagation();if(busy)return;try{const f=ensure(),field=t.dataset.f5Field;
  if(t.dataset.f5Prop!==undefined){const p=f.rental.properties[Number(t.dataset.f5Prop)];if(!p||!['label','included','foreignCountry','foreignTaxPaid',...F5_RENT].includes(field))throw Error('Invalid property field.');p[field]=t.type==='checkbox'?t.checked:['label','foreignCountry'].includes(field)?t.value:parseMoney(t.value);f.rental.reviewed=false;f.rental.scope=false;}
  else{const key=t.dataset.f5Key,a=f[key];if(!a)throw Error('Invalid form.');if(field.startsWith('expense:')){const name=field.slice(8);if(key!=='employment'||!F5_EMP.includes(name))throw Error('Invalid expense.');a.expenses[name]=parseMoney(t.value);}else{if(!Object.hasOwn(a,field)||['properties','expenses'].includes(field))throw Error('Invalid form field.');a[field]=t.type==='checkbox'?t.checked:['note','mode'].includes(field)?t.value:parseMoney(t.value);}if(key==='income'){if(field!=='coverage')a.coverage=false;}else if(!['reviewed','scope'].includes(field)){a.reviewed=false;a.scope=false;}}
  touch();render();
 }catch(err){message=err.message;render();}},true);
 host.addEventListener('click',e=>{const b=e.target.closest('button[data-f5-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;try{
  if(slipEditorDirty||dispositionDirty)throw Error('Save/cancel the open slip/transaction editor first.');
  const a=b.dataset.f5Action,key=b.dataset.name;
  if(a==='open'){if(!['cpp','rental','employment','income'].includes(key))throw Error('Invalid form.');forms5Tab=key;step2CalcView=key;draft.step=2;touch();render();host.querySelector('.t1-supporting-forms,.t1-calc-switcher')?.scrollIntoView?.({block:'start'});return;}
  if(a==='add-property'){const f=ensure();if(f.rental.properties.length>=25)throw Error('Maximum25 supporting properties.');f.rental.properties.push({id:'property:'+Date.now()+':'+Math.random().toString(36).slice(2,8),label:'',included:true,...Object.fromEntries(F5_RENT.map(k=>[k,null]))});f.rental.reviewed=false;f.rental.scope=false;touch();}
  if(a==='remove-property'){if(!confirm('Remove this supporting property? Previously applied T1 amounts are not automatically replaced.'))return;const f=ensure();f.rental.properties.splice(Number(b.dataset.index),1);f.rental.reviewed=false;f.rental.scope=false;touch();}
  if(a==='apply'){if(!['cpp','rental','employment','income'].includes(key))throw Error('Invalid form.');const r=form5Summary(draft,key,snapshot),next=planForm5(draft,key,snapshot);const prompt=['REPLACE WHOLE T1 lines with these reviewed '+key+' results?',...Object.entries(r.results).map(([c,v])=>c+': '+fmt(draft.lines[c]?.amount)+' -> '+fmt(v)+' CAD'),...r.steps,'Other applicable amounts may exist. Cancel if these are incomplete whole-line totals. Notes kept; status ENTERED, not CONFIRMED. No Sheets save or filing is performed.'];if(!confirm(prompt.join('\n')))return;draft=next;touch();message='Supporting '+key+' results applied as ENTERED. Review and save draft to Sheets.';}
  render();
 }catch(err){message=err.message;render();}},true);
}



function planT776ForeignTransfer(d){
 const rental=forms5State(d).rental;
 if(rental.mode!=='BASIC')throw Error('This transfer supports BASIC T776 property calculations only. For EXTERNAL results, enter reviewed country totals directly in T2209.');
 const result=form5Summary(d,'rental',snapshot);
 if(result.blockers.length)throw Error(result.blockers.join(' '));
 if(!Number.isFinite(d.lines['12600']?.amount)||Math.abs(d.lines['12600'].amount-result.results['12600'])>.005){
  throw Error('Apply the reviewed T776 results to line 12600 before transferring foreign rental income.');
 }
 const groups=new Map();
 for(const p of rental.properties.filter(p=>p.included)){
  const country=String(p.foreignCountry||'').trim().toUpperCase();
  if(!country){
   if((p.foreignTaxPaid||0)!==0)throw Error(p.label+': enter the foreign country for this tax.');
   continue;
  }
  if(['CA','CANADA','CANADIAN'].includes(country))throw Error('Only foreign rental properties belong in this transfer. Leave foreign country blank for Canadian properties.');
  if(p.foreignTaxPaid===null||p.foreignTaxPaid===undefined)throw Error(p.label+': enter your portion of foreign tax paid, including explicit 0 if none.');
  const cents=k=>Math.round(p[k]*100);
  const income=cents('rent')+cents('otherIncome')-F5_RENT.filter(k=>!['rent','otherIncome'].includes(k)).reduce((sum,k)=>sum+cents(k),0);
  if(!groups.has(country))groups.set(country,{country,income:0,tax:0,properties:[]});
  const group=groups.get(country);group.income+=income;group.tax+=Math.round(p.foreignTaxPaid*100);group.properties.push(p.label);
 }
 if(!groups.size)throw Error('No included foreign rental property has a country.');
 const next=JSON.parse(JSON.stringify(d));
 next.foreignTax=next.foreignTax||freshForeign25();
 const f=next.foreignTax;
 if(f.mode!=='CALC')throw Error('Select the T2209 CALC method before transferring. Other methods require reviewed external results.');
 const marker='T776-RENTAL-V1 ';
 for(const group of groups.values()){
  if(group.income<0)throw Error(group.country+': net rental loss requires external foreign-tax-credit review.');
  const matching=f.countries.filter(c=>c.country.trim().toUpperCase()===group.country);
  if(matching.length>1)throw Error(group.country+': consolidate duplicate country rows before transferring.');
  let row=matching[0];
  if(row){
   let previous;
   try{if(row.reference.startsWith(marker))previous=JSON.parse(row.reference.slice(marker.length));}catch(error){}
   if(!previous||hash({netBefore:row.netBefore,taxBefore:row.taxBefore})!==previous.amountHash){
    throw Error(group.country+': an existing country row contains other or manually changed amounts. No transfer was made. Consolidate the rental and other income/tax manually; this transfer will not overwrite or add duplicate totals.');
   }
  }else{
   if(f.countries.length>=40)throw Error('Maximum 40 country rows.');
   row={id:'t776foreign'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),country:group.country,netBefore:null,taxBefore:null,d11:0,d12:null,reference:''};
   f.countries.push(row);
  }
  row.netBefore=group.income/100;row.taxBefore=group.tax/100;
  row.d11=0;row.d12=null;
  row.reference=marker+JSON.stringify({
   year:d.year,properties:group.properties,
   amountHash:hash({netBefore:row.netBefore,taxBefore:row.taxBefore}),
   note:'Your CAD share. Net rental income before foreign income tax and 20(12). Foreign income tax is not an ordinary T776 expense. Review eligible tax, treaty/refund limits and other country income. 20(11)=0 for real-property rent; 20(12) remains unanswered.'
  });
  if(row.reference.length>3000)throw Error('Rental references exceed 3000 characters; shorten property descriptions.');
 }
 f.scope=false;f.reviewed=false;
 validateDraft(next);
 return {draft:next,groups:[...groups.values()]};
}

let _t1436Rows=[{period:'2024',amount:''}];

function t1436Factor_(period){
 const p=String(period||'').trim();
 if(p==='1988-1989'||p==='1988'||p==='1989')return {factor:0.75,rate:'66.67%',label:'1988–1989 (66.67% → 50%, ×0.75)'};
 if(p==='1990-2000a'||(/^199\d$/.test(p)))return {factor:2/3,rate:'75%',label:'1990–Feb 27, 2000 (75% → 50%, ×2/3)'};
 if(p==='2000b')return {factor:0.75,rate:'66.67%',label:'Feb 28–Oct 17, 2000 (66.67% → 50%, ×0.75)'};
 return {factor:1,rate:'50%',label:p||'Oct 18, 2000+ (50% → 50%, ×1.00)'};
}

function t1436Compute_(d){
 const capGain=Number(d.lines?.['12700']?.amount);
 const line12700=Number.isFinite(capGain)&&capGain>0 ? Math.round(capGain*100)/100 : 0;
 let poolCents=0;
 const details=[];
 for(const r of _t1436Rows){
  const raw=String(r.amount??'').trim().replace(/,/g,'');
  if(!raw)continue;
  const n=Number(raw);
  if(!Number.isFinite(n)||n<0)continue;
  const f=t1436Factor_(r.period);
  const adjCents=Math.round(n*f.factor*100);
  poolCents+=adjCents;
  details.push({period:r.period,raw:n,factor:f.factor,rate:f.rate,adjusted:adjCents/100});
 }
 const adjustedPool=poolCents/100;
 const suggestedClaim=Math.round(Math.min(adjustedPool,line12700)*100)/100;
 const remaining=Math.round(Math.max(0,adjustedPool-suggestedClaim)*100)/100;
 return {line12700,adjustedPool,suggestedClaim,remaining,details};
}

function t1436UI(){
 const x=t1436Compute_(draft);
 const cur=draft.lines?.['25300']||emptyLine();
 const periodOpts=[
  ...Array.from({length:Math.max(1,draft.year-2020)},(_,i)=>String(draft.year-1-i)).map(y=>[y,y+' (50% → ×1.00)']),
  ['2000c','Oct 18, 2000 – 2020 (50% → ×1.00)'],
  ['2000b','Feb 28 – Oct 17, 2000 (66.67% → ×0.75)'],
  ['1990-2000a','1990 – Feb 27, 2000 (75% → ×2/3)'],
  ['1988-1989','1988 – 1989 (66.67% → ×0.75)'],
  ['pre1988','Before 1988 (50% → ×1.00)']
 ];
 return `<section id="t1436-worksheet" class="ft25-panel">
  <h4>T1436 — Net capital losses of other years (Line 25300)</h4>
  <p><small>Enter your <strong>unapplied net capital loss</strong> balances from CRA My Account / Notice of Assessment (not gross capital losses). The worksheet applies the CRA historical inclusion-rate adjustment to match the current 50% inclusion rate and caps your claim at Line 12700 (taxable capital gains). This keeps your T1 draft schema unchanged — saving writes the result and breakdown note into Line 25300.</small></p>
  <div class="t1-scroll"><table><thead><tr><th>Loss year / period</th><th class="num">Unapplied net capital loss (CAD)</th><th class="num">Factor to 50%</th><th class="num">Adjusted loss (CAD)</th><th>Action</th></tr></thead><tbody>
   ${_t1436Rows.map((r,i)=>{
    const f=t1436Factor_(r.period);
    const raw=Number(String(r.amount??'').trim().replace(/,/g,''));
    const adj=Number.isFinite(raw)&&raw>=0&&String(r.amount??'').trim()!=='' ? raw*f.factor : null;
    return `<tr>
     <td><select data-t1436-row="${i}" data-t1436-field="period" aria-label="Loss period">${periodOpts.map(([v,t])=>`<option value="${v}" ${r.period===v?'selected':''}>${esc(t)}</option>`).join('')}</select></td>
     <td class="num"><input data-t1436-row="${i}" data-t1436-field="amount" inputmode="decimal" value="${esc(r.amount??'')}" placeholder="0.00" aria-label="Unapplied net capital loss CAD"></td>
     <td class="num">×${f.factor===2/3?'0.6667':f.factor.toFixed(2)}</td>
     <td class="num">${adj===null?'—':fmt(adj)}</td>
     <td><button type="button" data-action="t1436-remove" data-index="${i}">Remove</button></td>
    </tr>`;
   }).join('')}
  </tbody></table></div>
  <div class="t1-controls" style="margin:.5rem 0">
   <button type="button" data-action="t1436-add">+ Add prior-year loss</button>
   <button type="button" data-action="t1436-apply">Apply $${fmt(x.suggestedClaim)} to Line 25300</button>
   <button type="button" data-action="t1436-zero">Set Line 25300 to $0 (none)</button>
  </div>
  <dl>
   <dt>Total adjusted unapplied loss pool (at 50%)</dt><dd>CAD ${fmt(x.adjustedPool)}</dd>
   <dt>Current Line 12700 (maximum claim allowed)</dt><dd>CAD ${fmt(x.line12700)}${draft.lines?.['12700']?.amount===null?' (not entered yet — enter/apply Schedule 3 first)':''}</dd>
   <dt>Suggested Line 25300 claim</dt><dd><strong>CAD ${fmt(x.suggestedClaim)}</strong></dd>
   <dt>Estimated remaining carryforward (at 50%)</dt><dd>CAD ${fmt(x.remaining)}</dd>
   <dt>Current draft Line 25300</dt><dd>${cur.amount===null?'Unanswered':'CAD '+fmt(cur.amount)} (${esc(cur.status)})</dd>
  </dl>
  <p><small>Note: Applying replaces Line 25300 as <code>ENTERED</code> and records the year breakdown in its note. Remember to update T2209 Note 3 adjusted net income / Line 26000 afterwards, then click <strong>Save draft to Sheets</strong>.</small></p>
 </section>`;
}

let _medRows=[{patient:'',date:'',label:'',amount:'',included:true}];
const _MED_CAP_FALLBACK={2021:2421,2022:2479,2023:2635,2024:2759,2025:2834,2026:2905};

function medFamilyStorageKey_(year){
  return 't1MedRowsFamily:'+Number(year||2025);
}
function medStorageKey_(d){
  return 't1MedRows:'+String(d?.taxpayer?.id||'patrick').toLowerCase()+':'+Number(d?.year||2025);
}
function medPatientName_(val){
  const s=String(val||'').trim();
  if(!s)return 'Unassigned';
  const m=familyProfiles.find(p=>p.id===s.toLowerCase()||p.name.toLowerCase()===s.toLowerCase());
  return m?m.name:s;
}
function normalizeMedRows_(rows,defaultPatient=''){
  if(!Array.isArray(rows))return [];
  return rows.filter(r=>r&&typeof r==='object').map(r=>({
    patient:String(r.patient||defaultPatient||'').trim(),
    date:String(r.date||'').slice(0,10),
    label:String(r.label||''),
    amount:r.amount===null||r.amount===undefined?'':String(r.amount),
    included:r.included===undefined?true:Boolean(r.included)
  }));
}
function hasMedRowContent_(rows){
  return Array.isArray(rows)&&rows.some(r=>String(r.date||'').trim()||String(r.label||'').trim()||String(r.amount||'').trim());
}
function saveMedRows_(d){
  try{
    localStorage.setItem(medFamilyStorageKey_(d?.year||draft.year),JSON.stringify(normalizeMedRows_(_medRows)));
  }catch(e){}
}
function readStoredFamilyMedRows_(year){
  try{
    const raw=localStorage.getItem(medFamilyStorageKey_(year));
    if(!raw)return null;
    const parsed=normalizeMedRows_(JSON.parse(raw));
    return parsed.length?parsed:null;
  }catch(e){return null;}
}
function readStoredMedRows_(d){
  const fam=readStoredFamilyMedRows_(d?.year||draft.year);
  if(fam)return fam;
  try{
    const raw=localStorage.getItem(medStorageKey_(d));
    if(!raw)return null;
    const parsed=normalizeMedRows_(JSON.parse(raw),d?.taxpayer?.id||'');
    return parsed.length?parsed:null;
  }catch(e){return null;}
}
function parseMedRowsFromNote_(note,defaultPatient=''){
  const s=String(note||'');
  const sep=s.indexOf(' | ');
  if(sep<0)return [];
  const tail=s.slice(sep+3).trim();
  if(!tail)return [];
  const out=[];
  for(const part of tail.split(';')){
    const m=part.trim().match(/^(?:(\d{4}-\d{2}-\d{2})\s+)?(?:\[([^\]]+)\]\s+)?(.*?):\s*\$([0-9,]+(?:\.[0-9]+)?)$/);
    if(m){
      const rawPat=(m[2]||defaultPatient||'').trim();
      const matched=familyProfiles.find(p=>p.id===rawPat.toLowerCase()||p.name.toLowerCase()===rawPat.toLowerCase());
      out.push({patient:matched?matched.id:rawPat,date:m[1]||'',label:m[3].trim(),amount:m[4].replace(/,/g,''),included:true});
    }
  }
  return out;
}
function migrateLegacyMedRowsForYear_(year){
  const collected=[];
  try{
    for(const m of familyProfiles){
      const raw=localStorage.getItem('t1MedRows:'+m.id+':'+Number(year));
      if(!raw)continue;
      const rows=normalizeMedRows_(JSON.parse(raw),m.id).filter(r=>String(r.date||'').trim()||String(r.label||'').trim()||String(r.amount||'').trim());
      collected.push(...rows);
    }
  }catch(e){}
  return collected;
}
function loadMedRows_(d,preferNote=false){
  const year=Number(d?.year||draft.year||2025);
  const myId=String(d?.taxpayer?.id||'patrick').toLowerCase();
  const famStored=readStoredFamilyMedRows_(year);
  const fromNote=parseMedRowsFromNote_(d?.lines?.['33200']?.note,myId);
  if(hasMedRowContent_(famStored)){
    _medRows=famStored;
    return;
  }
  if(!preferNote){
    const migrated=migrateLegacyMedRowsForYear_(year);
    if(migrated.length){
      _medRows=migrated;
      saveMedRows_(d);
      return;
    }
  }
  if(fromNote.length){
    _medRows=fromNote;
    saveMedRows_(d);
    return;
  }
  _medRows=famStored&&famStored.length?famStored:[{patient:myId,date:'',label:'',amount:'',included:true}];
}

function medCompute_(d){
  const round2=v=>Math.round((Number(v)||0)*100)/100;
  const parseAmt=raw=>{
    const s=String(raw??'').trim().replace(/,/g,'');
    if(!s)return 0;
    const n=Number(s);
    return Number.isFinite(n)&&n>0 ? n : 0;
  };
  let t4Box85=0;
  for(const s of activeSlips(d).filter(s=>s.type==='T4')){
    t4Box85+=Number(s.boxes['85'])||0;
  }
  t4Box85=round2(t4Box85);
  const byMember={};
  let manualTotal=0;
  for(const r of _medRows){
    if(r.included===false)continue;
    const amt=parseAmt(r.amount);
    if(amt<=0)continue;
    manualTotal+=amt;
    const who=medPatientName_(r.patient);
    byMember[who]=round2((byMember[who]||0)+amt);
  }
  manualTotal=round2(manualTotal);
  const totalExpenses=round2(t4Box85+manualTotal);

  const net23600=Math.max(0,Number(d.lines?.['23600']?.amount)||0);
  const fed=taxParams&&Number(taxParams.year)===Number(d.year)&&taxParams.federal ? taxParams.federal : null;
  const rate=fed&&Number(fed.medicalRate)>0 ? Number(fed.medicalRate) : 0.03;
  const capFromParams=fed&&Number(fed.medicalCap)>0 ? Number(fed.medicalCap) : null;
  const cap=capFromParams!==null ? capFromParams : (_MED_CAP_FALLBACK[Number(d.year)]||2834);
  const pctThreshold=round2(net23600*rate);
  const threshold=net23600>0 ? round2(Math.min(pctThreshold,cap)) : cap;
  const allowable33200=round2(Math.max(0,totalExpenses-threshold));
  return {
    t4Box85,
    manualTotal,
    byMember,
    totalExpenses,
    net23600,
    rate,
    cap,
    capSource:capFromParams!==null?'Tax Parameters':'fallback estimate',
    pctThreshold,
    threshold,
    allowable33200
  };
}

function medUI(){
  const x=medCompute_(draft);
  const cur=draft.lines?.['33200']||emptyLine();
  const memberEntries=Object.entries(x.byMember);
  const patientOpts=selected=>{
    const sel=String(selected||'').trim();
    const list=familyProfiles.map(m=>`<option value="${esc(m.id)}" ${m.id===sel.toLowerCase()||m.name.toLowerCase()===sel.toLowerCase()?'selected':''}>${esc(m.name)}</option>`).join('');
    const hasMatch=!sel||familyProfiles.some(m=>m.id===sel.toLowerCase()||m.name.toLowerCase()===sel.toLowerCase());
    return `<option value="" ${!sel?'selected':''}>— Select —</option>${list}${!hasMatch?`<option value="${esc(sel)}" selected>${esc(sel)}</option>`:''}`;
  };
  return `<section id="med-worksheet" class="ft25-panel">
    <h4>Shared Family Medical Expenses — Line 33200 (${draft.year})</h4>
    <p><small>Shared across all family members for <strong>${draft.year}</strong>. Tag each receipt with the <strong>family member / patient</strong> it belongs to. Auto-pulls <strong>T4 Box 85</strong> from the active taxpayer's (${esc(draft.taxpayer.name)}) included T4 slips. <em>Reminder:</em> Line 33200 covers you, your spouse/partner, and minor children (under 18); adult dependants (18+) go on Line 33199 with a separate threshold.</small></p>
    <div class="t1-scroll"><table><thead><tr><th>Include</th><th>Family member</th><th>Date (optional)</th><th>Description / provider</th><th class="num">Amount (CAD)</th><th>Action</th></tr></thead><tbody>
      <tr><td>✓</td><td>${esc(draft.taxpayer.name)}</td><td>—</td><td>T4 Box 85 — employee-paid health-plan premiums (auto-pulled)</td><td class="num">${fmt(x.t4Box85)}</td><td><small>From T4 slips</small></td></tr>
      ${_medRows.map((r,i)=>`<tr>
        <td><input type="checkbox" data-med-row="${i}" data-med-field="included" ${r.included!==false?'checked':''} aria-label="Include expense"></td>
        <td><select data-med-row="${i}" data-med-field="patient" aria-label="Family member">${patientOpts(r.patient)}</select></td>
        <td><input type="date" data-med-row="${i}" data-med-field="date" value="${esc(r.date)}" aria-label="Expense date"></td>
        <td><input data-med-row="${i}" data-med-field="label" value="${esc(r.label)}" placeholder="e.g. Dental, prescription, optometry" aria-label="Medical expense description"></td>
        <td class="num"><input data-med-row="${i}" data-med-field="amount" inputmode="decimal" value="${esc(r.amount)}" placeholder="0.00" aria-label="Medical expense amount CAD"></td>
        <td><button type="button" data-action="med-remove" data-index="${i}">Remove</button></td>
      </tr>`).join('')}
    </tbody></table></div>
    <div class="t1-controls" style="margin:.5rem 0">
      <button type="button" data-action="med-add">+ Add medical expense</button>
      <button type="button" data-action="med-apply">Apply $${fmt(x.allowable33200)} to ${esc(draft.taxpayer.name)}'s Line 33200</button>
      <button type="button" data-action="med-zero">Set ${esc(draft.taxpayer.name)}'s Line 33200 to $0 (keep shared list)</button>
    </div>
    <dl>
      <dt>Included receipts by family member</dt><dd>${memberEntries.length?memberEntries.map(([k,v])=>`${esc(k)}: CAD ${fmt(v)}`).join(' · '):'CAD 0.00'}</dd>
      <dt>Total eligible medical expenses (Line 33099 — Box 85 + included receipts)</dt><dd>CAD ${fmt(x.totalExpenses)}</dd>
      <dt>${(x.rate*100).toFixed(1)}% of Line 23600${x.net23600>0?'':' (enter Line 23600 first to apply income threshold)'}</dt><dd>${x.net23600>0?'CAD '+fmt(x.pctThreshold):'Using cap until 23600 is entered'}</dd>
      <dt>${draft.year} federal medical expense cap (${esc(x.capSource)})</dt><dd>CAD ${fmt(x.cap)}</dd>
      <dt>Threshold deducted (lesser of ${(x.rate*100).toFixed(1)}% of 23600 or cap)</dt><dd>CAD ${fmt(x.threshold)}</dd>
      <dt>Allowable medical expenses (Line 33200)</dt><dd><strong>CAD ${fmt(x.allowable33200)}</strong></dd>
      <dt>Current draft Line 33200</dt><dd>${cur.amount===null?'Unanswered':'CAD '+fmt(cur.amount)} (${esc(cur.status)})</dd>
    </dl>
    <p><small>Schema-safe: shared family rows auto-save in this browser (<code>localStorage</code>) as you type. Clicking <strong>Apply</strong> stores the allowable amount in <strong>${esc(draft.taxpayer.name)}'s</strong> Line 33200 and tags each receipt with <code>[Member]</code> in its note (persisted to Google Sheets when you click <strong>Save draft to Sheets</strong>). Setting Line 33200 to $0 keeps the shared list intact so the other spouse can claim it.</small></p>
  </section>`;
}

let _sched9Rows=[{label:'',amount:''}];
let _sched9Carryforward='';

function sched9Compute_(d){
  const round2=v=>Math.round((Number(v)||0)*100)/100;
  const parseAmt=raw=>{
    const s=String(raw??'').trim().replace(/,/g,'');
    if(!s)return 0;
    const n=Number(s);
    return Number.isFinite(n)&&n>0 ? n : 0;
  };
  const empDonations=Number(employmentSummary(d).totals.donations)||0;
  const manualDonations=_sched9Rows.reduce((sum,r)=>sum+parseAmt(r.amount),0);
  const carryforward=parseAmt(_sched9Carryforward);
  const totalEligible=round2(empDonations+manualDonations+carryforward);

  const net23600=Math.max(0,Number(d.lines?.['23600']?.amount)||0);
  const taxable26000=Math.max(0,Number(d.lines?.['26000']?.amount)||0);
  const fed=taxParams&&Number(taxParams.year)===Number(d.year)&&taxParams.federal ? taxParams.federal : null;
  const firstAmount=fed&&Number(fed.donationFirst)>0 ? Number(fed.donationFirst) : 200;
  const limitRate=fed&&Number(fed.donationLimit)>0 ? Number(fed.donationLimit) : 0.75;
  const lowRate=fed&&Number(fed.creditRate)>0 ? Number(fed.creditRate) : (d.year===2025?0.145:d.year>=2026?0.14:0.15);
  const highRate=fed&&Number(fed.donationHighRate)>0 ? Number(fed.donationHighRate) : 0.29;
  const topRate=fed&&Number(fed.donationTopRate)>0 ? Number(fed.donationTopRate) : 0.33;
  const topThreshold=fed&&Number(fed.bpaPhaseEnd)>0 ? Number(fed.bpaPhaseEnd) : null;

  const annualLimit=net23600>0 ? round2(net23600*limitRate) : totalEligible;
  const eligibleClaimed=round2(Math.min(totalEligible,annualLimit));
  const excessCarryforward=round2(Math.max(0,totalEligible-eligibleClaimed));

  const firstPart=round2(Math.min(eligibleClaimed,firstAmount));
  const over200=round2(Math.max(0,eligibleClaimed-firstAmount));
  const incomeOverTop=topThreshold!==null ? Math.max(0,taxable26000-topThreshold) : 0;
  const topPart=round2(Math.min(over200,incomeOverTop));
  const midPart=round2(Math.max(0,over200-topPart));

  const lowCredit=round2(firstPart*lowRate);
  const midCredit=round2(midPart*highRate);
  const topCredit=round2(topPart*topRate);
  const fedCredit=round2(lowCredit+midCredit+topCredit);

  const abCredit=eligibleClaimed>0 ? round2(Math.min(eligibleClaimed,firstAmount)*0.60+Math.max(0,eligibleClaimed-firstAmount)*0.21) : 0;
  return {
    empDonations:round2(empDonations),
    manualDonations:round2(manualDonations),
    carryforward:round2(carryforward),
    totalEligible,
    net23600,
    annualLimit,
    hasNetCap:net23600>0,
    eligibleClaimed,
    excessCarryforward,
    firstAmount,
    lowRate,
    highRate,
    topRate,
    topThreshold,
    firstPart,
    midPart,
    topPart,
    lowCredit,
    midCredit,
    topCredit,
    fedCredit,
    abCredit
  };
}

function sched9EligibleForAb428_(d){
  const x=sched9Compute_(d);
  if(x.totalEligible>0)return x.eligibleClaimed;
  const note=String(d.lines?.['34900']?.note||'');
  const m=note.match(/Eligible claimed\s+\$([\d,]+(?:\.\d{1,2})?)/i);
  if(m){
    const n=Number(m[1].replace(/,/g,''));
    if(Number.isFinite(n)&&n>=0)return n;
  }
  return Math.max(0,Number(d.lines?.['34900']?.amount)||0);
}

function sched9UI(){
  const x=sched9Compute_(draft);
  const cur=draft.lines?.['34900']||emptyLine();
  return `<section id="sched9-worksheet" class="ft25-panel">
    <h4>Schedule 9 — Donations and Gifts (${draft.year})</h4>
    <p><small>Enter your <strong>eligible donation receipt amounts</strong> (not the tax credit). Applies the 75% of Line 23600 limit, computes the federal credit for <strong>Line 34900</strong>, and passes the eligible donation amount directly to <strong>AB428</strong> (60% first $200, 21% excess).</small></p>
    <div class="t1-scroll"><table><thead><tr><th>Donation source / charity</th><th class="num">Eligible amount (CAD)</th><th>Action</th></tr></thead><tbody>
      <tr><td>T4 Box 46 — payroll donations (auto-pulled)</td><td class="num">${fmt(x.empDonations)}</td><td><small>From T4 slips</small></td></tr>
      <tr><td>Prior-year unused donations carryforward (up to 5 yrs)</td><td class="num"><input data-s9-carryforward inputmode="decimal" value="${esc(_sched9Carryforward)}" placeholder="0.00" aria-label="Prior-year unused donations"></td><td><small>Optional</small></td></tr>
      ${_sched9Rows.map((r,i)=>`<tr>
        <td><input data-s9-row="${i}" data-s9-field="label" value="${esc(r.label)}" placeholder="Charity / receipt ref" aria-label="Charity name"></td>
        <td class="num"><input data-s9-row="${i}" data-s9-field="amount" inputmode="decimal" value="${esc(r.amount)}" placeholder="0.00" aria-label="Donation amount CAD"></td>
        <td><button type="button" data-action="s9-remove" data-index="${i}">Remove</button></td>
      </tr>`).join('')}
    </tbody></table></div>
    <div class="t1-controls" style="margin:.5rem 0">
      <button type="button" data-action="s9-add">+ Add donation receipt</button>
      <button type="button" data-action="s9-apply">Apply $${fmt(x.fedCredit)} to Line 34900 (Fed credit)</button>
      <button type="button" data-action="s9-zero">Set Line 34900 to $0 (none)</button>
    </div>
    <dl>
      <dt>Total eligible donations (Box 46 + receipts + carryforward)</dt><dd>CAD ${fmt(x.totalEligible)}</dd>
      <dt>Annual limit (75% of Line 23600${x.hasNetCap?'':' — enter 23600 to enforce cap'})</dt><dd>${x.hasNetCap?'CAD '+fmt(x.annualLimit):'Not capped yet'}</dd>
      <dt>Eligible donations claimed (Schedule 9 Line 13 → feeds AB428)</dt><dd><strong>CAD ${fmt(x.eligibleClaimed)}</strong>${x.excessCarryforward>0?' (carry forward CAD '+fmt(x.excessCarryforward)+')':''}</dd>
      <dt>Federal credit — first $${x.firstAmount} × ${(x.lowRate*100).toFixed(2)}%</dt><dd>CAD ${fmt(x.lowCredit)}</dd>
      <dt>Federal credit — next $${fmt(x.midPart)} × ${(x.highRate*100).toFixed(2)}%</dt><dd>CAD ${fmt(x.midCredit)}</dd>
      ${x.topPart>0?`<dt>Federal credit — top bracket $${fmt(x.topPart)} × ${(x.topRate*100).toFixed(2)}%</dt><dd>CAD ${fmt(x.topCredit)}</dd>`:''}
      <dt>Total federal donations credit (Line 34900)</dt><dd><strong>CAD ${fmt(x.fedCredit)}</strong></dd>
      <dt>Preview AB428 provincial credit (60% first $200, 21% excess)</dt><dd>CAD ${fmt(x.abCredit)}</dd>
      <dt>Current draft Line 34900</dt><dd>${cur.amount===null?'Unanswered':'CAD '+fmt(cur.amount)} (${esc(cur.status)})</dd>
    </dl>
    <p><small>Schema-safe: stores the federal credit in Line 34900 and records <code>Eligible claimed $...</code> in its note so AB428 picks up the exact donation base even after reload.</small></p>
  </section>`;
}

let _ab428Overrides={
  caregiverDepIncome:'',
  caregiver58400:'',
  tuitionCarryforward:'0',
  donationsCredit:'',
  eligibleDiv:'',
  nonEligibleDiv:'',
  t2036Credit:'',
  otherCredits:'0'
};
const _AB_CAREGIVER_PARAMS={
  2024:{base:32811,max:12669},
  2025:{base:33467,max:12922},
  2026:{base:34136,max:13180}
};

function ab428GetDivTotals_(d){
  let eligible=0,nonEligible=0;
  for(const s of activeSlips(d).filter(s=>['T5','T3'].includes(s.type))){
    if(s.type==='T5'){
      eligible+=Number(s.boxes['25'])||0;
      nonEligible+=Number(s.boxes['11'])||0;
    }else{
      eligible+=Number(s.boxes['50'])||0;
      nonEligible+=Number(s.boxes['32'])||0;
    }
  }
  return {eligible:Math.round(eligible*100)/100,nonEligible:Math.round(nonEligible*100)/100};
}

function ab428Compute_(d){
  if(!taxParams||Number(taxParams.year)!==Number(d.year)||!taxParams.alberta){
    return {ready:false,reason:'Tax parameters for '+d.year+' (Alberta brackets & BPA) are not loaded yet.'};
  }
  const ab=taxParams.alberta;
  const round2=v=>Math.round((Number(v)||0)*100)/100;
  const lineAmt=c=>Number(d.lines?.[c]?.amount)||0;
  const parseOpt=(raw,fallback)=>{
    const s=String(raw??'').trim().replace(/,/g,'');
    if(!s)return fallback;
    const n=Number(s);
    return Number.isFinite(n)&&n>=0 ? n : fallback;
  };

  const taxableIncome=Math.max(0,lineAmt('26000'));
  // Part A: progressive bracket breakdown
  const bracketRows=[];
  let remaining=taxableIncome,prevCap=0,taxOnIncome=0;
  for(const [rawCap,rate] of ab.brackets){
    const cap=rawCap===null?Infinity:Number(rawCap);
    const slice=Math.max(0,Math.min(remaining,cap-prevCap));
    const sliceTax=slice*Number(rate);
    bracketRows.push({from:prevCap,to:rawCap,rate:Number(rate),slice:round2(slice),tax:round2(sliceTax)});
    taxOnIncome+=sliceTax;
    remaining-=slice;
    prevCap=cap;
    if(remaining<=0)break;
  }
  taxOnIncome=round2(taxOnIncome);

  // Part B: Alberta non-refundable tax credits
  const abBpa=Number(ab.bpa)||0;
  const creditRate=Number(ab.creditRate)||0.08;
  const ab58120=lineAmt('30300');
  const ab58240=lineAmt('30800');
  const ab58300=lineAmt('31200');
  const cgParams=_AB_CAREGIVER_PARAMS[Number(d.year)]||_AB_CAREGIVER_PARAMS[2025];
  const cgIncomeRaw=String(_ab428Overrides.caregiverDepIncome??'').trim().replace(/,/g,'');
  const cgDepIncome=cgIncomeRaw!==''&&Number.isFinite(Number(cgIncomeRaw))&&Number(cgIncomeRaw)>=0?round2(Number(cgIncomeRaw)):null;
  const calcAb58400=cgDepIncome!==null?round2(Math.min(cgParams.max,Math.max(0,cgParams.base-cgDepIncome))):0;
  const ab58400=round2(parseOpt(_ab428Overrides.caregiver58400,calcAb58400));
  const ab58560=parseOpt(_ab428Overrides.tuitionCarryforward,0);
  const ab58600=0; // Alberta eliminated new tuition credits (including child transfers) starting in 2020
  const ab58640=lineAmt('32600');
  const ab58689=lineAmt('33200');
  const creditBase=round2(abBpa+ab58120+ab58240+ab58300+ab58400+ab58560+ab58600+ab58640+ab58689);
  const baseCredits=round2(creditBase*creditRate);

  const don34900=sched9EligibleForAb428_(d);
  const calcDonationsCredit=don34900>0 ? round2(Math.min(don34900,200)*0.60+Math.max(0,don34900-200)*0.21) : 0;
  const donationsCredit=round2(parseOpt(_ab428Overrides.donationsCredit,calcDonationsCredit));
  const totalNonRefCredits=round2(baseCredits+donationsCredit);

  // Part C: Alberta dividend tax credit (AB428 line 63 / 61520) & tax
  const slipDivs=ab428GetDivTotals_(d);
  const eligDiv=round2(parseOpt(_ab428Overrides.eligibleDiv,slipDivs.eligible));
  const nonEligDiv=round2(parseOpt(_ab428Overrides.nonEligibleDiv,slipDivs.nonEligible));
  const ab63=round2(eligDiv*0.0812+nonEligDiv*0.0218);

  const ab68=round2(Math.max(0,taxOnIncome-totalNonRefCredits-ab63));

  const ftSum=foreign25Summary(d);
  const autoT2036=d.foreignTax?.provincial?.amount!==null&&Number.isFinite(Number(d.foreignTax?.provincial?.amount))
    ? Number(d.foreignTax.provincial.amount)
    : (ftSum.blockers.length===0 ? ftSum.alberta : 0);
  const t2036Credit=round2(parseOpt(_ab428Overrides.t2036Credit,autoT2036));
  const otherCredits=round2(parseOpt(_ab428Overrides.otherCredits,0));

  const final42800=round2(Math.max(0,ab68-t2036Credit-otherCredits));
  return {
    ready:true,
    year:d.year,
    taxableIncome,
    bracketRows,
    taxOnIncome,
    creditRate,
    abBpa,
    ab58120,
    ab58240,
    ab58300,
    cgParams,
    cgDepIncome,
    calcAb58400,
    ab58400,
    ab58560,
    ab58600,
    ab58640,
    ab58689,
    creditBase,
    baseCredits,
    don34900,
    calcDonationsCredit,
    donationsCredit,
    totalNonRefCredits,
    eligDiv,
    nonEligDiv,
    slipDivs,
    ab63,
    ab68,
    autoT2036,
    t2036Credit,
    otherCredits,
    final42800
  };
}

function ab428UI(){
  const x=ab428Compute_(draft);
  if(!x.ready){
    return `<section id="ab428-worksheet" class="ft25-panel">
      <h4>AB428 — Alberta Tax and Credits (${draft.year})</h4>
      <p>${ft25Badge(false,x.reason)}</p>
      <p><small>Load tax parameters (requires your write token) so AB428 can read the official ${draft.year} Alberta brackets, rates, and basic personal amount from <code>Tax_Parameters</code>.</small></p>
      <button type="button" data-ft25-action="load-tax-params">Load ${draft.year} tax parameters</button>
    </section>`;
  }
  const cur42800=draft.lines?.['42800']||emptyLine();
  return `<section id="ab428-worksheet" class="ft25-panel">
    <h4>AB428 — Alberta Tax and Credits (${x.year})</h4>
    <p><small>Uses <code>Tax_Parameters</code> (${esc(taxParams.status||'FETCHED')}) for Alberta brackets and BPA. Note: Alberta has <strong>no</strong> Canada employment amount (line 31260 is excluded), and new AB tuition credits were eliminated in 2020 (enter only prior-year carryforward if applicable).</small></p>

    <h5>Part A — Alberta tax on taxable income (Line 26000: CAD ${fmt(x.taxableIncome)})</h5>
    <div class="t1-scroll"><table><thead><tr><th>Bracket</th><th class="num">Rate</th><th class="num">Income in bracket</th><th class="num">Alberta tax</th></tr></thead><tbody>
      ${x.bracketRows.map(b=>`<tr><td>$${b.from.toLocaleString('en-CA')} – ${b.to===null?'and over':'$'+Number(b.to).toLocaleString('en-CA')}</td><td class="num">${(b.rate*100).toFixed(2)}%</td><td class="num">${fmt(b.slice)}</td><td class="num">${fmt(b.tax)}</td></tr>`).join('')}
      <tr><td colspan="3"><strong>Total Alberta tax on taxable income</strong></td><td class="num"><strong>CAD ${fmt(x.taxOnIncome)}</strong></td></tr>
    </tbody></table></div>

    <h5>Part B — Alberta non-refundable tax credits</h5>
    <div class="t1-scroll"><table><thead><tr><th>AB Line</th><th>Credit base</th><th class="num">Amount (CAD)</th></tr></thead><tbody>
      <tr><td>58040</td><td>Alberta basic personal amount (from Tax_Parameters)</td><td class="num">${fmt(x.abBpa)}</td></tr>
      <tr><td>58120</td><td>Spouse / common-law partner amount (from 30300)</td><td class="num">${fmt(x.ab58120)}</td></tr>
      <tr><td>58240</td><td>CPP/QPP contributions (from 30800)</td><td class="num">${fmt(x.ab58240)}</td></tr>
      <tr><td>58300</td><td>EI premiums (from 31200)</td><td class="num">${fmt(x.ab58300)}</td></tr>
      <tr><td>58400</td><td>Caregiver amount (optional — verify eligibility)<br><small>Dependant net income (Line 23600): <input data-ab428-field="caregiverDepIncome" inputmode="decimal" value="${esc(_ab428Overrides.caregiverDepIncome)}" placeholder="e.g. 25000" style="width:7rem" aria-label="Dependant net income for AB428 line 58400"> → min($${fmt(x.cgParams.max)}, max(0, $${fmt(x.cgParams.base)} − net income)) = $${fmt(x.calcAb58400)}</small></td><td class="num"><input data-ab428-field="caregiver58400" inputmode="decimal" value="${esc(_ab428Overrides.caregiver58400)}" placeholder="${x.calcAb58400.toFixed(2)}" aria-label="AB428 line 58400 caregiver amount"></td></tr>
      <tr><td>58560</td><td>Unused AB tuition carryforward (optional)</td><td class="num"><input data-ab428-field="tuitionCarryforward" inputmode="decimal" value="${esc(_ab428Overrides.tuitionCarryforward)}" aria-label="AB tuition carryforward"></td></tr>
      <tr><td>58600</td><td>Tuition transferred from child (eliminated in AB since 2020; federal Line 32400 only)</td><td class="num">${fmt(x.ab58600)}</td></tr>
      <tr><td>58640</td><td>Amounts transferred from spouse (from 32600)</td><td class="num">${fmt(x.ab58640)}</td></tr>
      <tr><td>58689</td><td>Medical expenses (from 33200 — verify AB threshold)</td><td class="num">${fmt(x.ab58689)}</td></tr>
      <tr><td colspan="2">Subtotal × <strong>${(x.creditRate*100).toFixed(2)}%</strong> = ${fmt(x.creditBase)} × ${(x.creditRate*100).toFixed(2)}%</td><td class="num"><strong>${fmt(x.baseCredits)}</strong></td></tr>
      <tr><td>58969</td><td>Donations &amp; gifts (Eligible base from Schedule 9: $${fmt(x.don34900)} → 60% first $200, 21% excess; auto $${fmt(x.calcDonationsCredit)})</td><td class="num"><input data-ab428-field="donationsCredit" inputmode="decimal" value="${esc(_ab428Overrides.donationsCredit)}" placeholder="${x.calcDonationsCredit.toFixed(2)}" aria-label="AB donations credit override"></td></tr>
      <tr><td colspan="2"><strong>Total Alberta non-refundable tax credits (Line 61500)</strong></td><td class="num"><strong>CAD ${fmt(x.totalNonRefCredits)}</strong></td></tr>
    </tbody></table></div>

    <h5>Part C — Dividend tax credit, T2036 &amp; final Line 42800</h5>
    <div class="t1-scroll"><table><thead><tr><th>Item</th><th>Input / Source</th><th class="num">Amount (CAD)</th></tr></thead><tbody>
      <tr><td>Eligible dividends (taxable)</td><td>Auto from T5 b25 + T3 b50: $${fmt(x.slipDivs.eligible)} × <strong>8.12%</strong></td><td class="num"><input data-ab428-field="eligibleDiv" inputmode="decimal" value="${esc(_ab428Overrides.eligibleDiv)}" placeholder="${x.slipDivs.eligible.toFixed(2)}" aria-label="Eligible taxable dividends"></td></tr>
      <tr><td>Non-eligible dividends (taxable)</td><td>Auto from T5 b11 + T3 b32: $${fmt(x.slipDivs.nonEligible)} × <strong>2.18%</strong></td><td class="num"><input data-ab428-field="nonEligibleDiv" inputmode="decimal" value="${esc(_ab428Overrides.nonEligibleDiv)}" placeholder="${x.slipDivs.nonEligible.toFixed(2)}" aria-label="Non-eligible taxable dividends"></td></tr>
      <tr><td><strong>AB428 Line 63 (61520)</strong></td><td>Alberta dividend tax credit</td><td class="num"><strong>CAD ${fmt(x.ab63)}</strong></td></tr>
      <tr><td><strong>AB428 Line 68</strong></td><td>Alberta tax after non-refundable &amp; dividend credits</td><td class="num"><strong>CAD ${fmt(x.ab68)}</strong></td></tr>
      <tr><td>T2036 Foreign tax credit</td><td>Auto from T2209/T2036: $${fmt(x.autoT2036)}</td><td class="num"><input data-ab428-field="t2036Credit" inputmode="decimal" value="${esc(_ab428Overrides.t2036Credit)}" placeholder="${x.autoT2036.toFixed(2)}" aria-label="T2036 Alberta foreign tax credit"></td></tr>
      <tr><td>Other AB credits / adjustments</td><td>Optional (e.g. political contributions)</td><td class="num"><input data-ab428-field="otherCredits" inputmode="decimal" value="${esc(_ab428Overrides.otherCredits)}" aria-label="Other Alberta credits"></td></tr>
      <tr><td colspan="2"><strong>Calculated AB428 / Line 42800 (Provincial tax)</strong></td><td class="num"><strong>CAD ${fmt(x.final42800)}</strong></td></tr>
    </tbody></table></div>

    <div class="t1-controls" style="margin:.6rem 0">
      <button type="button" data-action="ab428-apply">Apply $${fmt(x.final42800)} to Line 42800</button>
      <button type="button" data-action="ab428-sync-t2036">Copy AB428 L63 &amp; L68 → T2209 / T2036</button>
    </div>
    <p><small>Current draft Line 42800: ${cur42800.amount===null?'Unanswered':'CAD '+fmt(cur42800.amount)} (${esc(cur42800.status)}). Applying updates Line 42800 as <code>ENTERED</code> and keeps the full breakdown in its note — remember to click <strong>Save draft to Sheets</strong>.</small></p>
  </section>`;
}

function step2CalculatorsUI(){
 const items=[['none','Hide calculators'],['income','Line 15000 (Total Income)'],['cpp','Schedule 8 (CPP)'],['rental','T776 (Rental)'],['employment','T777 (Employment Exp.)'],['t1436','T1436 (Line 25300 Losses)'],['med','Medical Expenses (33200)'],['sched9','Schedule 9 (Donations)'],['foreign','T2209 / T2036 (Foreign Tax)'],['ab428','AB428 (Alberta Tax)'],['all','Show all']];
 const badge=k=>{
  if(k==='none'||k==='all')return '';
  if(k==='t1436'){const st=draft.lines?.['25300']?.status;return st==='CONFIRMED'||st==='NA'?' ✓':st==='ENTERED'?' •':'';}
  if(k==='med'){const st=draft.lines?.['33200']?.status;return st==='CONFIRMED'||st==='NA'?' ✓':st==='ENTERED'?' •':'';}
  if(k==='sched9'){const st=draft.lines?.['34900']?.status;return st==='CONFIRMED'||st==='NA'?' ✓':st==='ENTERED'?' •':'';}
  if(k==='ab428'){const st=draft.lines?.['42800']?.status;return st==='CONFIRMED'||st==='NA'?' ✓':st==='ENTERED'?' •':'';}
  if(k==='foreign'){const b=foreign25Summary(draft).blockers.length;return b?' ('+b+')':' ✓';}
  const b=form5Summary(draft,k,snapshot).blockers.length;return b?' ('+b+')':' ✓';
 };
 let panel='';
 if(['income','cpp','rental','employment'].includes(step2CalcView)){forms5Tab=step2CalcView;panel=forms5UI();}
 else if(step2CalcView==='t1436'){panel=t1436UI();}
 else if(step2CalcView==='med'){panel=medUI();}
 else if(step2CalcView==='sched9'){panel=sched9UI();}
 else if(step2CalcView==='foreign'){panel=foreign25UI();}
 else if(step2CalcView==='ab428'){panel=ab428UI();}
 else if(step2CalcView==='all'){
  const saved=forms5Tab;
  panel=['income','cpp','rental','employment'].map(k=>{forms5Tab=k;return forms5UI();}).join('')+t1436UI()+medUI()+sched9UI()+foreign25UI()+ab428UI();
  forms5Tab=saved;
 }
 return `<section class="t1-calc-switcher"><h3>Step 2 Supporting Calculators</h3><nav class="t1-controls" aria-label="Step 2 supporting calculators">${items.map(([k,t])=>`<button type="button" data-action="step2-calc" data-calc="${k}" aria-pressed="${step2CalcView===k}">${esc(t+badge(k))}</button>`).join('')}</nav>${panel}</section>`;
}

function foreign25UI(){
 const f=draft.foreignTax||freshForeign25(),r=foreign25Summary(draft),cCheck=foreign25Check(draft),nCheck=foreign25NetIncome(draft);
 const money=(field,label)=>`<label>${esc(label)} CAD<input inputmode="decimal" data-ft25-field="${field}" value="${esc(f[field]??'')}"></label>`;
 const fields={netIncome:'T2209 adjusted net income (Note 3, AFTER deductions)',tax42900:'T1 line 42900 basic federal tax (AFTER deductions)',dividend40425:'Federal dividend tax credit (40425)',ab63:'AB428 line 63 (AFTER deductions)',ab68:'AB428 line 68 (AFTER deductions)',other23200:'Other 23200 deductions EXCLUDING foreign tax'};
 const stepAOk=f.mode!=='CALC'||(f.countries.length>0&&f.countries.every(c=>c.country.trim()&&c.reference.trim()&&Number.isFinite(c.netBefore)&&Number.isFinite(c.taxBefore)));
 const stepBOk=f.mode==='CALC'?(cCheck.issues.length===0&&Number.isFinite(f.netIncome)&&Number.isFinite(f.tax42900)&&Number.isFinite(f.dividend40425)&&Number.isFinite(f.ab63)&&Number.isFinite(f.ab68)):f.mode==='EXTERNAL'?([f.externalFederal,f.externalAlberta,f.external23200].every(Number.isFinite)&&!!f.note.trim()):Number.isFinite(f.other23200);
 const stepCOk=nCheck.proposed23600!==null&&nCheck.current23600!==null&&Math.round(nCheck.proposed23600*100)===Math.round(nCheck.current23600*100);
 const stepDOk=r.blockers.length===0;
 const pill=(ok,yes='Ready',no='Needs input')=>`<span class="ft25-step-badge ${ok?'is-ready':'is-pending'}">${ok?yes:no}</span>`;

 const sumFed=r.countries.reduce((s,x)=>s+x.t2209.line3,0);
 const sumProv=r.countries.reduce((s,x)=>s+x.t2036.line5,0);
 const sumDed=r.countries.reduce((s,x)=>s+x.deduction,0);
 const sumUnused=r.countries.reduce((s,x)=>s+x.unused,0);

 const stepA=f.mode!=='CALC'?'':`<details class="ft25-step" data-ft25-step="A" ${ft25OpenSteps.has('A')?'open':''}>
  <summary><span>Step A — Gather foreign income &amp; eligible tax by country (${f.countries.length})</span>${pill(stepAOk)}</summary>
  <div class="ft25-step-body">
   <div class="t1-controls">
    <button type="button" data-ft25-action="extract-rental">Use reviewed T776 foreign rent &amp; tax</button>
    <button type="button" data-ft25-action="extract-slips">Use included T5/T3 foreign income &amp; tax</button>
    ${isPureTaxInput(draft)?'':`<button type="button" data-ft25-action="extract-hsbc">Use accepted HSBC income &amp; withholding</button>`}
    <button type="button" data-ft25-action="fill-zero-deductions">Set blank 20(11)/20(12) to 0</button>
    <button type="button" data-ft25-action="add">+ Add country</button>
   </div>
   <div class="t1-scroll">
    <table class="ft25-country-table">
     <thead>
      <tr>
       <th>Country</th>
       <th>Net income before 20(11)/(12) CAD</th>
       <th>Eligible foreign tax CAD</th>
       <th>20(11) deduction CAD</th>
       <th>20(12) deduction CAD</th>
       <th>Action</th>
      </tr>
     </thead>
     <tbody>
      ${f.countries.map((c,i)=>`
       <tr>
        <td><input data-ft25-row="${i}" data-ft25-field="country" value="${esc(c.country)}" maxlength="120" placeholder="e.g. UNITED STATES"></td>
        <td><input inputmode="decimal" data-ft25-row="${i}" data-ft25-field="netBefore" value="${esc(c.netBefore??'')}" placeholder="Required"${c.netBefore===null?' style="border-color:#e06c75"':''}></td>
        <td><input inputmode="decimal" data-ft25-row="${i}" data-ft25-field="taxBefore" value="${esc(c.taxBefore??'')}" placeholder="Required"${c.taxBefore===null?' style="border-color:#e06c75"':''}></td>
        <td><input inputmode="decimal" data-ft25-row="${i}" data-ft25-field="d11" value="${esc(c.d11??'')}" placeholder="Type 0 if none"${c.d11===null?' style="border-color:#e06c75"':''}></td>
        <td><input inputmode="decimal" data-ft25-row="${i}" data-ft25-field="d12" value="${esc(c.d12??'')}" placeholder="Type 0 if none"${c.d12===null?' style="border-color:#e06c75"':''}></td>
        <td><button type="button" data-ft25-action="remove" data-index="${i}">Remove</button></td>
       </tr>
       <tr class="ft25-ref-row">
        <td colspan="6">
         <label>Source / account references &amp; eligibility evidence (${esc(c.country||'Country '+(i+1))})
          <textarea rows="2" data-ft25-row="${i}" data-ft25-field="reference" maxlength="3000" placeholder="Account numbers, slips, and tax-eligibility basis">${esc(c.reference)}</textarea>
         </label>
        </td>
       </tr>`).join('')||'<tr><td colspan="6">No countries added yet. Use an extract button above or click + Add country.</td></tr>'}
     </tbody>
    </table>
   </div>
   <details class="t1-help-toggle"><summary>? Country eligibility &amp; 20(11)/20(12) rules</summary>
    <p>One consolidated row per country in CAD. Eligible tax must exclude refundable/treaty-excess/TFSA/exempt/other-person amounts and satisfy property-tax limits. Do not also deduct these taxes in T776. Countries with net losses or unsupported limits require EXTERNAL mode.</p>
   </details>
  </div>
 </details>`;

 const stepB=`<details class="ft25-step" data-ft25-step="B" ${ft25OpenSteps.has('B')?'open':''}>
  <summary><span>Step B — Choose 20(11)/20(12) &amp; enter return tax inputs</span>${pill(stepBOk)}</summary>
  <div class="ft25-step-body">
   ${f.mode==='CALC'?`
    ${ft25DeductionCheckHtml(cCheck)}
    <details class="ft25-provisional-box">
     <summary>Optional 2025 provisional 20(12) optimizer &amp; prefill</summary>
     <div class="ft25-input-grid">
      <label>Provisional AB dividend credit (AB428 L63) CAD<input inputmode="decimal" data-ft25-field="provisionalAbDividendCredit" value="${esc(f.provisionalAbDividendCredit??'')}"></label>
      <label>Proposed 20(12) deduction CAD<input inputmode="decimal" min="0" data-ft25-field="proposed2012" value="${esc(f.proposed2012??'')}"></label>
     </div>
     <div class="t1-controls">
      <button type="button" data-ft25-action="provisional-2012-optimize">Calculate provisional 20(12) optimum</button> ${taxParamsStatusHtml()} 
      <button type="button" data-ft25-action="prefill-return-inputs-provisional">Prefill provisional return inputs</button>
     </div>
     <p><small>Provisional estimate only (assumes no other net-income deductions or other fed/AB credits). Recalculate in official tax software before finalizing.</small></p>
    </details>
    <div class="ft25-input-grid">${Object.entries(fields).map(([k,v])=>money(k,v)).join('')}</div>
    <div class="t1-controls">
     <button type="button" data-ft25-action="fill-return-inputs">Copy reviewed line 40425 from T1 draft</button>
    </div>
   `:f.mode==='EXTERNAL'?`<div class="ft25-input-grid">${money('externalFederal','Completed T2209 line 13 / COMPLETE 40500')+money('externalAlberta','Completed T2036 total line 5')+money('external23200','COMPLETE 23200 including non-foreign deductions')}</div>`
    :`<div class="ft25-input-grid">${money('other23200','Other non-foreign 23200 deductions (retained with no foreign claim)')}</div>`}
  </div>
 </details>`;

 const stepC=`<details class="ft25-step" data-ft25-step="C" ${ft25OpenSteps.has('C')?'open':''}>
  <summary><span>Step C — Verify &amp; apply Net Income (Line 23600)</span>${pill(stepCOk,'Matches','Review / apply')}</summary>
  <div class="ft25-step-body">
   ${ft25NetIncomeCheckHtml(cCheck,nCheck)}
  </div>
 </details>`;

 const stepD=`<details class="ft25-step" data-ft25-step="D" ${ft25OpenSteps.has('D')?'open':''}>
  <summary><span>Step D — Review T2209 / T2036 results &amp; apply credits (40500 / 23200)</span>${pill(stepDOk,'Ready to apply','Blocked')}</summary>
  <div class="ft25-step-body">
   <div class="t1-scroll">
    <table class="ft25-results-table">
     <thead>
      <tr>
       <th>Country</th>
       <th class="num">Net Foreign (L43300)</th>
       <th class="num">Fed Line 1</th>
       <th class="num">Fed Line 2</th>
       <th class="num">Fed Credit (40500)</th>
       <th class="num">T2036 Line 3</th>
       <th class="num">T2036 Line 4</th>
       <th class="num">AB Credit (L5)</th>
       <th class="num">20(11)+20(12)</th>
       <th class="num">Unused Tax</th>
      </tr>
     </thead>
     <tbody>
      ${r.countries.map(c=>`
       <tr>
        <td><strong>${esc(c.country)}</strong></td>
        <td class="num">${fmt(c.t2209.netForeign)}</td>
        <td class="num">${fmt(c.t2209.line1)}</td>
        <td class="num">${fmt(c.t2209.line2)}</td>
        <td class="num"><strong>${fmt(c.t2209.line3)}</strong></td>
        <td class="num">${fmt(c.t2036.line3)}</td>
        <td class="num">${fmt(c.t2036.line4)}</td>
        <td class="num"><strong>${fmt(c.t2036.line5)}</strong></td>
        <td class="num">${fmt(c.deduction)}</td>
        <td class="num">${fmt(c.unused)}</td>
       </tr>`).join('')||'<tr><td colspan="10">No calculated country rows yet.</td></tr>'}
     </tbody>
     ${r.countries.length?`
      <tfoot>
       <tr>
        <th scope="row">Total (${r.countries.length} countr${r.countries.length===1?'y':'ies'})</th>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">${fmt(sumFed)}</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">${fmt(sumProv)}</td>
        <td class="num">${fmt(sumDed)}</td>
        <td class="num">${fmt(sumUnused)}</td>
       </tr>
      </tfoot>`:''}
    </table>
   </div>
   <p><strong>Proposed COMPLETE 40500 = ${fmt(r.federal)} CAD</strong> · <strong>COMPLETE 23200 = ${fmt(r.total23200)} CAD</strong> · <strong>Alberta foreign credit = ${fmt(r.alberta)} CAD</strong></p>
   <label>Return recalculation / form references<textarea rows="2" maxlength="6000" data-ft25-field="note">${esc(f.note)}</textarea></label>
   <label><input type="checkbox" data-ft25-field="scope" ${f.scope?'checked':''}> I verified the displayed CALC restrictions, tax eligibility/limits, absence of double claims, and that all return inputs reflect the selected deductions; otherwise I used completed official EXTERNAL results.</label>
   <label><input type="checkbox" data-ft25-field="reviewed" ${f.reviewed?'checked':''}> I reviewed this taxpayer/year’s results and COMPLETE T1 line totals.</label>
   ${r.blockers.length?`<ul>${r.blockers.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
   <div class="t1-controls">
    <button type="button" data-ft25-action="apply" ${r.blockers.length?'disabled':''}>Review / replace 40500 and 23200</button>
    <button type="button" data-ft25-action="provincial" ${r.blockers.length?'disabled':''}>Accept Alberta credit in supporting worksheet only</button>
   </div>
   <p><small>Accepted Alberta support: ${fmt(f.provincial.amount)} ${f.provincial.basis&&f.provincial.basis!==foreign25Basis(draft)?'— NEEDS REVIEW':''}. Never writes 40500 or replaces 42800; carry to AB428.</small></p>
  </div>
 </details>`;

 return `<section id="foreign-tax-v2">
  <h3>T2209 / T2036 — Alberta 2025</h3>
  <div class="t1-controls">
   <label>Method<select data-ft25-field="mode">${[['CALC','Calculate non-business credits from reviewed inputs'],['EXTERNAL','Reviewed official-form/software results'],['NONE','Explicit no foreign credit/deduction']].map(([v,t])=>`<option value="${v}" ${f.mode===v?'selected':''}>${t}</option>`).join('')}</select></label>
  </div>
  <details class="t1-help-toggle"><summary>? Supported scope &amp; restrictions</summary>
   <p>Supported: full-year Canadian/Alberta resident, non-business foreign income only; no minimum tax, T2203 multi-jurisdiction allocation, surtax, Quebec/First Nations abatement, pension splitting, business credit/carryovers, or other special adjustments. Note 3 adjusted net income must include ALL applicable deductions. Note 4 basic federal tax is 42900 + 40425 within this restricted scope. T2036 Alberta tax otherwise payable = AB428 line 63 + line 68.</p>
  </details>
  ${stepA}${stepB}${stepC}${stepD}
 </section>`;
}

function ft25Badge(ok,text){return `<strong style="color:${ok?'#8fe3a1':'#ffb4a8'}">${esc(text)}</strong>`;}
function ft25DeductionCheckHtml(c){
 const stateText={NOT_SET:'Line 23200 is not set yet.',UNKNOWN:'Complete the worksheet to compare.',MATCH:'Line 23200 matches the worksheet.',DIFFERENT:'Line 23200 DIFFERS from the worksheet — apply in Step D before relying on it.'}[c.state];
 return `<div class="ft25-panel"><h4>Check: 20(11) / 20(12) &amp; Line 23200</h4>
  <div class="t1-scroll"><table><thead><tr><th>Country</th><th class="num">Eligible tax</th><th class="num">20(11)</th><th class="num">20(12) (row)</th><th class="num">Left for credit</th><th>Check</th></tr></thead><tbody>
  ${c.countries.map(x=>`<tr><td>${esc(x.country)}</td><td class="num">${x.tax===null?'—':fmt(x.tax)}</td><td class="num">${x.d11===null?'—':fmt(x.d11)}</td><td class="num">${x.d12===null?'—':fmt(x.d12)}</td><td class="num">${x.remaining===null?'—':fmt(x.remaining)}</td><td>${x.tax===null?'incomplete':x.over?ft25Badge(false,'over limit'):ft25Badge(true,'OK')}</td></tr>`).join('')||'<tr><td colspan="6">No countries entered.</td></tr>'}
  </tbody></table></div>
  ${c.proposedConflict?`<p>${ft25Badge(false,'Proposed 20(12) '+fmt(c.proposedConflict.proposed)+' differs from the Hong Kong row '+fmt(c.proposedConflict.row)+'. Totals use the ROW value only.')}</p>`:''}
  <p>Complete line 23200 = ${c.total23200===null?'—':esc(c.formula)} · Line 23200 now: ${c.current23200===null?'not set':'CAD '+fmt(c.current23200)} — ${ft25Badge(c.state==='MATCH',stateText)}</p>
 </div>`;
}
function ft25NetIncomeCheckHtml(c,n){
 const cmp=(label,proposed,current)=>current===null?`${esc(label)}: not entered yet`:proposed===null?`${esc(label)}: cannot compare yet`:Math.round(proposed*100)===Math.round(current*100)?ft25Badge(true,label+' matches ('+fmt(current)+')'):ft25Badge(false,label+' differs: entered '+fmt(current)+', proposed '+fmt(proposed));
 const row=l=>`<tr><td>${esc(l.line)}</td><td>${esc(l.label)}</td><td class="num">${l.amount===null?'—':'CAD '+fmt(l.amount)}</td><td>${esc(l.status)}</td></tr>`;
 return `<div class="ft25-panel">
  <div class="t1-scroll"><table><thead><tr><th>Line</th><th>Net-income reconciliation</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>
  <tr><td>15000</td><td>Total income</td><td class="num">${n.total15000===null?'—':'CAD '+fmt(n.total15000)}</td><td></td></tr>
  ${n.rows.map(row).join('')}
  <tr><td>23600</td><td><strong>Proposed net income = 15000 − deductions above</strong></td><td class="num"><strong>${n.proposed23600===null?'—':'CAD '+fmt(n.proposed23600)}</strong></td><td></td></tr>
  ${n.note3Rows.map(row).join('')}
  <tr><td>Note 3</td><td><strong>Proposed T2209 adjusted net income = 23600 − 24900/25000/25300</strong></td><td class="num"><strong>${n.note3===null?'—':'CAD '+fmt(n.note3)}</strong></td><td></td></tr>
  </tbody></table></div>
  <p>${cmp('T1 line 23600',n.proposed23600,n.current23600)}<br>${cmp('Worksheet adjusted net income',n.note3,n.worksheetNetIncome)}</p>
  ${[...c.issues,...n.issues].length?`<ul>${[...new Set([...c.issues,...n.issues])].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  <p><small>Not modelled here: lines 20800, 21000, 22000, 22200, 22400 and other deductions not listed, T1206 split income, 24400/25395/25400/25600. If any apply, use EXTERNAL results.</small></p>
  <button type="button" data-ft25-action="apply-23600" ${n.proposed23600===null||n.proposed23600<0?'disabled':''}>Apply proposed net income to line 23600</button>
 </div>`;
}
function ft25CheckHtml(){
 return ft25DeductionCheckHtml(foreign25Check(draft))+ft25NetIncomeCheckHtml(foreign25Check(draft),foreign25NetIncome(draft));
}
function installForeign25Events(){
 const ensure=()=>draft.foreignTax||(draft.foreignTax=freshForeign25());
 host.addEventListener('change',e=>{const t=e.target;if(t.dataset.ft25Field===undefined)return;e.stopImmediatePropagation();if(busy)return;try{const f=ensure(),k=t.dataset.ft25Field;if(t.dataset.ft25Row!==undefined){const c=f.countries[Number(t.dataset.ft25Row)];if(!c||!['country','netBefore','taxBefore','d11','d12','reference'].includes(k))throw Error('Invalid country field.');const value=['country','reference'].includes(k)?t.value:parseMoney(t.value);c[k]=value;}else{
  const allowedNewFields=['proposed2012','provisionalAbDividendCredit'];
  if(
    (!Object.hasOwn(f,k)&&!allowedNewFields.includes(k))||
    ['countries','provincial','version'].includes(k)
  )throw Error('Invalid foreign-tax field.');

  f[k]=t.type==='checkbox'
    ? t.checked
    : ['mode','note'].includes(k)
      ? t.value
      : parseMoney(t.value);
}if(!['scope','reviewed'].includes(k)){f.scope=false;f.reviewed=false;}touch();render();}catch(err){message=err.message;render();}},true);
 host.addEventListener('click',e=>{const b=e.target.closest('button[data-ft25-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;try{if(slipEditorDirty||dispositionDirty)throw Error('Save or cancel the open editor first.');const a=b.dataset.ft25Action;

if(a==='apply-23600'){const n=foreign25NetIncome(draft);if(n.proposed23600===null||n.proposed23600<0){alert(n.issues.join('\n')||'Cannot compute yet.');return;}
 const cur=draft.lines['23600'];if(!confirm('REPLACE the WHOLE line 23600 with CAD '+fmt(n.proposed23600)+'?\n\nCurrent: '+(cur&&cur.amount!==null?fmt(cur.amount):'unanswered')+'\nCalculated as line 15000 less lines 20700, 21200, 22100, 22215, 22900 and the worksheet 23200. It does not include deductions this app does not model. Status becomes ENTERED, not CONFIRMED.'))return;
 const wasFresh=draft.lines['40500']?.basisHash&&draft.lines['40500'].basisHash===foreign25Basis(draft);
 draft.lines['23600']={...emptyLine(),...(draft.lines['23600']||{}),amount:n.proposed23600,status:'ENTERED',source:'Computed: 15000 less listed deduction lines and worksheet 23200 — verify other deductions',basisHash:'',componentHash:''};
 if(wasFresh){const nb=foreign25Basis(draft);for(const c of ['40500','23200'])if(draft.lines[c])draft.lines[c].basisHash=nb;}
 touch();message='Line 23600 set to '+fmt(n.proposed23600)+' (ENTERED). Save the draft to persist.';render();return;}

if (a === 'load-tax-params' || a === 'refresh-tax-params') {
  loadTaxParameters(a === 'refresh-tax-params');
  return;
}

if (a === 'prefill-30000-31260') {
  if (!get31260MaxForYear(draft.year) || !get30000BpaForYear(draft.year, 0)) {
    loadTaxParameters(false);
    return;
  }
  const c1 = apply30000Prefill(draft, false);
  const c2 = apply31260Prefill(draft, false);
  if (c1 || c2) touch();
  message = 'Prefill check: [' +
    (c1 ? '30000=' + draft.lines['30000'].amount : explainPrefillSkip_('30000', draft)) + ' | ' +
    (c2 ? '31260=' + draft.lines['31260'].amount : explainPrefillSkip_('31260', draft)) + ']';
  render();
  return;
}


if (a === 'provisional-2012-optimize') {
  const result = provisional2025Optimize2012(draft);

  const approved = confirm(
    'Provisional 20(12) estimate\n\n' +
    'Recommended 20(12): CAD ' + result.d12.toFixed(2) + '\n\n' +
    'Extra credit amounts counted: CAD ' + result.extraCreditBase.toFixed(2) + '\n' +
    'Adjusted net income: CAD ' + result.adjustedIncome.toFixed(2) + '\n' +
    'Federal 42900: CAD ' + result.tax42900.toFixed(2) + '\n' +
    'Federal foreign tax credit: CAD ' + result.federalCredit.toFixed(2) + '\n' +
    'AB428 line 68: CAD ' + result.ab68.toFixed(2) + '\n' +
    'Alberta foreign tax credit: CAD ' + result.albertaCredit.toFixed(2) + '\n' +
    'Unused foreign tax: CAD ' + result.unusedForeignTax.toFixed(2) + '\n' +
    'Combined tax after foreign credits: CAD ' + result.combinedTax.toFixed(2) + '\n\n' +
    'Apply this provisional 20(12) amount to the worksheet?\n(It is written to the Hong Kong row and the Proposed field, and the provisional return inputs are refreshed to match. Only the row value is used in totals.)'
  );

  if (!approved) return;

  const next = JSON.parse(JSON.stringify(draft));
  next.foreignTax = next.foreignTax || freshForeign25();
  next.foreignTax.proposed2012 = result.d12;
  const hkRow = (next.foreignTax.countries || []).find((c) => /HONG KONG/i.test(c.country || ''));
  if (hkRow) hkRow.d12 = result.d12;
  next.foreignTax.provisional2012 = result;
  next.foreignTax.scope = false;
  next.foreignTax.reviewed = false;

  const prefilled = prefillForeignReturnInputs(next);
  validateDraft(prefilled.draft);
  draft = prefilled.draft;
  touch();

  message =
    'Provisional 20(12) estimate applied to the Hong Kong row, and the provisional return inputs were refreshed to match it. ' +
    'Replace them with your real return figures if they differ, tick Scope/Review, then apply and save explicitly.';

  render();
  return;
}

if (a === 'prefill-return-inputs-provisional') {
  const prefill = prefillForeignReturnInputs(draft);
  const result = prefill.result;

  const approved = confirm(
    'Prefill provisional T2209/T2036 return inputs?\n\n' +
    '20(12) used: CAD ' + result.d12.toFixed(2) + '\n' +
    'Adjusted net income: CAD ' + result.adjustedIncome.toFixed(2) + '\n' +
    'Federal 42900: CAD ' + result.tax42900.toFixed(2) + '\n' +
    'AB428 line 63: CAD ' + result.ab63.toFixed(2) + '\n' +
    'AB428 line 68: CAD ' + result.ab68.toFixed(2) + '\n\n' +
    'This is a provisional estimate and will clear the scope/review checkboxes.'
  );

  if (!approved) return;

  draft = prefill.draft;
  touch();

  message =
    'Provisional return inputs prefilled. ' +
    'Review the values, confirm the scope and review checkboxes, ' +
    'then save the draft explicitly.';

  render();
  return;
}


if(a==='fill-return-inputs'){
  const line=draft.lines['40425'];

  const sourceStatus=statusOf(
    draft,
    '40425',
    candidates,
    !!snapshot,
    snapshot
  );

  if(
    !line ||
    !Number.isFinite(line.amount) ||
    line.amount<0 ||
    !['CONFIRMED','NA'].includes(sourceStatus)
  ){
    alert(
      'No reviewed source amount is available yet.\n\n'+
      'Review T1 line 40425 and mark it CONFIRMED, '+
      'or explicitly mark it zero / not applicable.\n\n'+
      'The other fields cannot safely be inferred from '+
      'rental income or foreign withholding.'
    );
    return;
  }

  const current=draft.foreignTax||freshForeign25();

  if(current.mode!=='CALC'){
    alert(
      'Select the T2209 calculation method before filling '+
      'its return inputs.'
    );
    return;
  }

  const approved=confirm(
    'Copy reviewed T1 line 40425 into the foreign-tax worksheet?\n\n'+
    'Current worksheet value: '+
      (current.dividend40425===null
        ? 'unanswered'
        : fmt(current.dividend40425)+' CAD')+
    '\nReviewed T1 value: '+fmt(line.amount)+' CAD'+
    '\nTaxpayer: '+draft.taxpayer.name+
    '\nT1 year: '+draft.year+
    '\n\nOnly the dividend-tax-credit input will change.'+
    '\nOther entries will be preserved.'+
    '\nNo server save will be performed.'
  );

  if(!approved)return;

  const next=JSON.parse(JSON.stringify(draft));
  next.foreignTax=next.foreignTax||freshForeign25();

  next.foreignTax.dividend40425=line.amount;
  next.foreignTax.scope=false;
  next.foreignTax.reviewed=false;

  validateDraft(next);

  draft=next;
  touch();

  message=
    'Copied reviewed T1 line 40425 into the foreign-tax worksheet. '+
    'Other inputs were preserved. Complete the adjusted-income, '+
    'federal-tax, Alberta-tax and non-foreign deduction inputs '+
    'from your reviewed return calculations.';

  render();

  alert(message);

  host.querySelector('#foreign-tax-v2')?.scrollIntoView({
    behavior:'smooth',
    block:'start'
  });

  return;
}


if(a==='extract-rental'){
  try{
    const plan=planT776ForeignTransfer(draft);

    const preview=plan.groups.map(g=>
      g.country+
      ': net rental income CAD '+(g.income/100).toFixed(2)+
      ', foreign income tax CAD '+(g.tax/100).toFixed(2)
    ).join('\n');

    const approved=confirm(
      'Transfer reviewed T776 foreign rental amounts into T2209?\n\n'+
      preview+
      '\n\nExisting unchanged rental-only imports will be replaced, '+
      'not added again.\n'+
      '20(11) will be 0; 20(12) will be unanswered.\n'+
      'Review tax eligibility and avoid double deductions.\n'+
      'No T1 lines will be changed and no server save will be performed.'
    );

    if(!approved)return;

    draft=plan.draft;
    touch();

    message=
      'T776 foreign rental income and tax transferred to T2209. '+
      'Review the country totals, eligible foreign tax and 20(12), '+
      'then save the draft explicitly.';

    render();

    host.querySelector('#foreign-tax-v2')?.scrollIntoView({
      behavior:'smooth',
      block:'start'
    });

    alert(
      'Transfer completed.\n\n'+preview+
      '\n\nReview the T2209 country rows before applying any result.'
    );

  }catch(error){
    console.error('T776 → T2209 transfer failed:',error);

    message='T776 → T2209: '+(
      error?.message||String(error)
    );

    render();

    host.querySelector('[data-t1-message]')?.scrollIntoView({
      behavior:'smooth',
      block:'center'
    });

    alert(message);
  }

  return;
}

if(a==='extract-slips'){
  const extracted=investmentForeignExtract(draft);
  const f=ensure();

  if(!extracted.income&&!extracted.tax){
    throw Error('No included T5 box 15/16 or T3 box 25/34 amounts are available.');
  }

  upsertForeignCountry(
    f,
    'Foreign income from included T5/T3 slips',
    extracted.income,
    extracted.tax,
    extracted.reference
  );

  f.scope=false;
  f.reviewed=false;
  touch();
  message='Extracted included T5/T3 foreign income and withholding as a consolidated review row. Verify country allocation, eligibility, CAD conversion and reviewed 2011/2012 deductions before applying.';
  render();
  return;
}

if(a==='extract-hsbc'){
  const liveSnapshot=
    typeof window.getT1InvestmentSnapshot==='function'
      ? window.getT1InvestmentSnapshot()
      : null;

  const extracted=extractAcceptedHsbcForeign(draft,liveSnapshot);
  const f=draft.foreignTax||freshForeign25();
  const legacyLabel='HSBC accepted foreign-income components';
  const legacyRows=f.countries.filter(c=>
    c.country.trim().toUpperCase()===legacyLabel.toUpperCase()
  );
  const countryGroups=extracted.countryGroups||[];

  for(const g of countryGroups){
    const matches=f.countries.filter(c=>
      c.country.trim().toUpperCase()===g.label.toUpperCase()
    );
    if(matches.length>1){
      throw Error(
        'Duplicate rows exist for "'+g.label+'". '+
        'Export a backup and reconcile them before extracting again.'
      );
    }
  }

  const newRowsNeeded=countryGroups.filter(g=>
    !f.countries.some(c=>c.country.trim().toUpperCase()===g.label.toUpperCase())
  ).length;
  if(f.countries.length-legacyRows.length+newRowsNeeded>40){
    throw Error('Maximum 40 country records.');
  }

  const preview=[
    'Extract accepted HSBC income & withholding BY COUNTRY?',
    '',
    ...countryGroups.map(g=>{
      const syms=g.symbols.length<=6 ? g.symbols.join(', ') : g.symbols.slice(0,6).join(', ')+' (+'+(g.symbols.length-6)+' more)';
      return g.label+(syms?' ['+syms+']':'')+'\n'+
        '  Payments: '+g.payments+
        ' | Gross CAD: '+g.income.toFixed(2)+
        ' | Withholding CAD: '+g.recordedTax.toFixed(2)+
        (g.unresolved?' (UNRESOLVED: '+g.unresolved+' — tax left BLANK)':'');
    }),
    '',
    'TOTAL gross income CAD: '+extracted.income.toFixed(2),
    'TOTAL recorded withholding CAD: '+extracted.recordedTax.toFixed(2),
    '',
    legacyRows.length
      ? 'The old combined "'+legacyLabel+'" row will be REMOVED to avoid double counting.'
      : 'Each country row is kept separate (existing manual/IBKR rows are not overwritten).',
    'Country labels are inferred from Stock_list shareType / symbol / currency — verify each row\'s actual treaty country (especially H-shares vs Hong Kong vs US).',
    '20(11)/20(12) fields on extracted HSBC rows will be reset to unanswered.',
    'No T1 lines or server draft will be saved by this action.'
  ].join('\n');

  if(!confirm(preview))return;

  const next=JSON.parse(JSON.stringify(draft));
  next.foreignTax=next.foreignTax||freshForeign25();

  if(legacyRows.length){
    next.foreignTax.countries=next.foreignTax.countries.filter(c=>
      c.country.trim().toUpperCase()!==legacyLabel.toUpperCase()
    );
  }

  for(const g of countryGroups){
    const row=upsertForeignCountry(
      next.foreignTax,
      g.label,
      g.income,
      g.tax,
      g.reference
    );
    row.d11=null;
    row.d12=null;
  }

  next.foreignTax.scope=false;
  next.foreignTax.reviewed=false;

  validateDraft(next);
  draft=next;
  touch();

  const summaryParts=countryGroups.map(g=>
    g.label+': CAD '+g.income.toFixed(2)+
    (g.unresolved?' (tax blank — '+g.unresolved+' unresolved)':' (tax CAD '+g.recordedTax.toFixed(2)+')')
  );
  message='HSBC foreign income split into '+countryGroups.length+' country row(s): '+
    summaryParts.join(' | ')+
    '. Verify each row\'s treaty country and deduction choices, then save the draft explicitly.';

  render();
  return;
}

if(a==='fill-zero-deductions'){
  const f=ensure();
  let filled=0;
  for(const c of f.countries){
    if(c.d11===null||c.d11===undefined){c.d11=0;filled++;}
    if(c.d12===null||c.d12===undefined){c.d12=0;filled++;}
  }
  if(filled){
    f.scope=false;f.reviewed=false;touch();
    message='Set '+filled+' blank 20(11)/20(12) field(s) to explicit 0. Review Step A, then check Step C and save draft.';
  }else{
    message='No blank 20(11)/20(12) fields found.';
  }
  render();
  return;
}

if(a==='add'){const f=ensure();if(f.countries.length>=40)throw Error('Maximum40 countries.');f.countries.push({id:'country:'+Date.now()+':'+Math.random().toString(36).slice(2),country:'',netBefore:null,taxBefore:null,d11:null,d12:null,reference:''});f.reviewed=false;f.scope=false;touch();}else if(a==='remove'){if(!confirm('Remove this country worksheet? Previously applied T1 amounts stay unchanged until reapplied.'))return;const f=ensure();f.countries.splice(Number(b.dataset.index),1);f.scope=false;f.reviewed=false;touch();}else{const r=foreign25Summary(draft),prov=a==='provincial';if(!['apply','provincial'].includes(a))throw Error('Invalid action.');const next=planForeign25(draft,prov);if(!confirm(prov?'Accept Alberta worksheet credit '+fmt(r.alberta)+' CAD? This does NOT change40500,42800 or any provincial tax return. Save draft explicitly.':'REPLACE COMPLETE T1 lines?\n40500: '+fmt(draft.lines['40500']?.amount)+' -> '+fmt(r.federal)+'\n23200: '+fmt(draft.lines['23200']?.amount)+' -> '+fmt(r.total23200)+'\nCAD. Confirm other23200 deductions are included and all return inputs reflect selected foreign-tax deductions. Notes retained; ENTERED only; not automatically saved.'))return;draft=next;touch();message='Foreign-tax result accepted. Review and save draft explicitly.';}render();}catch(err){message=err.message;render();}},true);
 host.addEventListener('toggle',e=>{const d=e.target;if(d?.dataset?.ft25Step){if(d.open)ft25OpenSteps.add(d.dataset.ft25Step);else ft25OpenSteps.delete(d.dataset.ft25Step);}},true);
}

function newInvestmentUI(){
 migrateInvestment(draft);
 const pure=isPureTaxInput(draft);
 if(pure&&draft.investmentTab===2)draft.investmentTab=5;
 const tab=draft.investmentTab,view=INVESTMENT_TABS[tab];
 const countOf=i=>{
  if(i===5)return (draft.slips||[]).filter(s=>s.type==='T4').length;
  if(i===9)return (draft.slips||[]).filter(s=>s.type==='T4A').length;
  if(i===10)return (draft.slips||[]).filter(s=>s.type==='T2202').length;
  if(i===7)return (draft.slips||[]).filter(s=>s.type==='T4E').length;
  if(i===0)return (draft.slips||[]).filter(s=>s.type==='T5').length;
  if(i===1)return (draft.slips||[]).filter(s=>s.type==='T3').length;
  if(i===6)return (draft.dispositions||[]).length;
  if(i===8)return (draft.schedule3?.rows||[]).length;
  if(i===2)return (draft.contributions||[]).filter(c=>c.kind==='HSBC').length;
  if(i===3)return (draft.contributions||[]).filter(c=>c.kind==='MANUAL').length;
  return null;
 };
 const tabBtn=i=>{const n=countOf(i);return `<button type="button" data-inv-action="tab" data-index="${i}" aria-pressed="${i===tab}">${esc(INVESTMENT_TABS[i])}${n!==null&&n>0?' ('+n+')':''}</button>`;};
 const reconcileTabs=pure?[3,8,4]:[2,3,8,4];
 return `<section class="t1-investment-inputs"><h3>${pure?'Tax slips and income inputs':'Tax slips and investment inputs'}</h3>
 <details class="t1-help-toggle"><summary>? Input rules (${esc(draft.taxpayer.name)} / ${draft.year})</summary><p>Enter box amounts in CAD for this taxpayer’s supported share. No PDF/OCR extraction is performed: totals are extracted from the box fields you enter. Original slip documents remain your evidence.</p></details>
 <div class="t1-inv-groups">
  <div class="t1-inv-group"><span class="t1-inv-group-label">1. Enter slips &amp; dispositions:</span><nav class="t1-controls" aria-label="Slip and disposition tabs">${[5,9,7,0,1,6,10].map(tabBtn).join('')}</nav></div>
  <div class="t1-inv-group"><span class="t1-inv-group-label">2. Reconcile &amp; apply:</span><nav class="t1-controls" aria-label="Reconciliation tabs">${reconcileTabs.map(tabBtn).join('')}</nav></div>
 </div>
 <h4>${esc(view)}</h4>${tab===10?slipTab('T2202')+t2202Tab():tab===9?slipTab('T4A')+t4aTab():tab===7?slipTab('T4E')+benefitsTab():tab===8?scheduleTab():tab===5?slipTab('T4')+employmentTab():tab===6?dispositionTab():tab===0||tab===1?slipTab(tab===0?'T5':'T3'):tab===2?hsbcTab():tab===3?otherTab():summaryTab()+employmentTab()+benefitsTab()+dispositionOverview()}</section>`;
}
function slipTab(type){
 const all=draft.slips,active=new Set(activeSlips(draft).map(s=>s.id)),items=all.map((slip,index)=>({slip,index})).filter(x=>x.slip.type===type);
 return `<button type="button" data-inv-action="add-slip" data-type="${type}">Add ${type} slip</button><p>${type==='T2202'?'Enter Box A (eligible tuition fees in CAD), Box B (part-time months), Box C (full-time months), and optionally TRANSFER (tuition designated to transfer on the back of the certificate). Totals feed Schedule 11 review for Lines 32300 / 32400.':type==='T4A'?'Enter common CRA T4A boxes directly (016–200) and use "+ Add box" for any unlisted box code. T4A amounts are supporting inputs — review the destination line in the summary below and confirm no duplication with T4 or Other Income.':type==='T4E'?'Line 11900 uses box 14 minus box 18. Boxes 15/17/33/36/37 are not added again. Box 30 is separate deduction support; box 7 is a percentage, not CAD.':type==='T4'?'Box 14 includes commissions/benefits reported within it; do not add boxes 40/42 again. CPP/QPP and EI fields are supporting inputs, not automatic final credit/deduction claims.':'Use taxable Canadian dividend boxes directly; do not gross up again.'} Store amended slips as replacement amounts, not differences. Confirming a slip means its blank supported boxes are not applicable, and its entered amounts belong to this taxpayer/year in CAD. Conditional and unmapped boxes require separate treatment.</p><div class="t1-scroll"><table><thead><tr><th>Include</th><th>Issuer / account / reference</th><th>Version</th><th>Status</th><th>Action</th></tr></thead><tbody>${items.map(({slip:t,index})=>`<tr><td><input type="checkbox" data-inv-include="${index}" ${t.included?'checked':''} ${t.state==='CANCELLED'?'disabled':''} aria-label="Include ${esc(slipLabel(t))}"></td><td>${esc(slipLabel(t))}${(t.customBoxes?.length)?`<small>+${t.customBoxes.length} custom box${t.customBoxes.length===1?'':'es'}</small>`:''}</td><td>${esc(t.state)}${t.replaces?'<small>Replaces '+esc(all.find(s=>s.id===t.replaces)?.reference||t.replaces)+'</small>':''}</td><td>${active.has(t.id)?(slipIssues(t).length?'Needs review: '+esc(slipIssues(t).join('; ')):'Included — confirmed'):(t.included?'Superseded / cancelled':'Excluded')}</td><td><button type="button" data-inv-action="edit-slip" data-index="${index}">Edit</button> <button type="button" data-inv-action="remove-slip" data-index="${index}">Remove</button></td></tr>`).join('')||'<tr><td colspan="5">No slips entered.</td></tr>'}</tbody></table></div>${slipEditor&&slipEditor.type===type?slipEditorUI():''}${type==='T3'?t3OtherIncomeTab():''}`;
}
function slipEditorUI(){
 const e=slipEditor;
 const custom=Array.isArray(e.customBoxes)?e.customBoxes:[];
 return `<fieldset><legend>${esc(e.type)} slip entry — ${esc(draft.taxpayer.name)} / ${draft.year}</legend><div class="t1-controls">${[['issuer','Issuer *'],['account','Account / statement reference'],['reference','Unique slip reference']].map(([k,label])=>`<label>${label}<input data-inv-field="${k}" value="${esc(e[k])}" maxlength="300"></label>`).join('')}<label>Version<select data-inv-field="state">${['ORIGINAL','AMENDED','CANCELLED'].map(v=>`<option ${e.state===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Earlier slip replaced (amended only)<select data-inv-field="replaces"><option value="">None</option>${draft.slips.filter(s=>s.type===e.type&&s.id!==e.id).map(s=>`<option value="${esc(s.id)}" ${e.replaces===s.id?'selected':''}>${esc(slipLabel(s))}</option>`).join('')}</select></label></div><div class="t1-scroll"><table><thead><tr><th>Box</th><th>Meaning / destination</th><th>${e.type==='T2202'?'CAD amount / months (B, C)':e.type==='T4E'?'CAD amount / box 7 %':'CAD amount'}</th></tr></thead><tbody>${Object.entries(SLIP_BOXES[e.type]).sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([k,label])=>`<tr><td>${k}</td><td>${esc(label)}</td><td><input data-inv-box="${k}" inputmode="decimal" value="${esc(e.boxes[k]??'')}" placeholder="Not entered / not applicable" aria-label="${e.type} box ${k}"></td></tr>`).join('')}</tbody></table></div>
 <div class="t1-custom-boxes">
  <div class="t1-custom-boxes-head">
   <strong>Additional / custom boxes</strong>
   <button type="button" data-inv-action="add-custom-box">+ Add box</button>
  </div>
  <p><small>Use this to record any slip box not listed above (e.g. T4 box 81/78/30, T3 box 30/35, T5 box 27). Custom boxes are saved with the slip for reference and audit; they are not auto-added to T1 summary lines.</small></p>
  ${custom.length?`<div class="t1-scroll"><table class="t1-custom-box-table"><thead><tr><th>Box # *</th><th>Description / label</th><th>CAD amount</th><th>Action</th></tr></thead><tbody>${custom.map((cb,i)=>`<tr><td><input data-inv-custom-index="${i}" data-inv-custom-field="box" value="${esc(cb.box??'')}" maxlength="20" placeholder="e.g. 81" aria-label="Custom box number"></td><td><input data-inv-custom-index="${i}" data-inv-custom-field="label" value="${esc(cb.label??'')}" maxlength="200" placeholder="Optional description" aria-label="Custom box description"></td><td><input data-inv-custom-index="${i}" data-inv-custom-field="amount" inputmode="decimal" value="${esc(cb.amount??'')}" placeholder="0.00" aria-label="Custom box CAD amount"></td><td><button type="button" data-inv-action="remove-custom-box" data-index="${i}">Remove</button></td></tr>`).join('')}</tbody></table></div>`:''}
 </div>
 ${[['included','Include this slip (unless superseded/cancelled)'],['cadConfirmed','Amounts are CAD; any required conversion has been checked and is not applied twice'],['ownershipConfirmed','This slip belongs to the selected taxpayer/year and amounts are their supported share'],['otherBoxesReviewed','Conditional/unmapped boxes are handled separately; they are not part of these proposed totals'],['confirmed','Reviewed: supported boxes are complete; blank supported boxes are not applicable']].map(([k,label])=>`<label><input type="checkbox" data-inv-field="${k}" ${e[k]?'checked':''}> ${esc(e.type==='T4E'&&k==='otherBoxesReviewed'?'Repayment chart, tuition and province-specific items reviewed separately; included boxes are not counted twice':label)}</label>`).join('')}<label>Evidence / notes<textarea data-inv-field="note" maxlength="6000">${esc(e.note)}</textarea></label><button type="button" data-inv-action="save-slip">Save slip to draft</button><button type="button" data-inv-action="cancel-slip">Cancel editing</button><p>Save slip updates only the in-memory draft. Use “Save draft to Sheets” to persist it. Amending a slip excludes the replaced record while retaining it for reference.</p></fieldset>`;
}
function hsbcTab(){
 if(isPureTaxInput(draft)){
  return `<div class="t1-pure-note"><strong>Pure tax-input mode (${esc(draft.taxpayer.name)}):</strong> Portfolio auto-extraction is disabled for this family member. Enter all foreign dividends, bank interest, and other income directly under <em>T5 Slips</em>, <em>T3 Slips</em>, or <em>Other Income</em>.</div>${componentTable('HSBC')}`;
 }
 return `<p>Accepted HSBC foreign investment income is a named component of line 12100, separate from entered T5/T3 slips. Select the relevant payments, then accept the subtotal. Registered accounts and accounts not explicitly assigned to this taxpayer are not suggested. Gross CAD is used, not net dividend cash.</p>${candidates.map((g,i)=>{const c=draft.contributions.find(c=>c.id===g.id);return `<details open><summary>HSBC / ${esc(g.account)} — candidate gross ${fmt(g.amount)} CAD${g.missing?' · '+g.missing+' missing CAD amount(s) excluded':''}</summary><label><input type="checkbox" data-inv-hsbc-all="${i}"> Select all eligible rows in this account</label><div class="t1-scroll"><table><thead><tr><th>Include</th><th>Date</th><th>Symbol</th><th>Classification — verify</th><th>Gross CAD</th></tr></thead><tbody>${g.rows.map((r,j)=>{const allowed=hsbcRowAllowed(r),checked=c?.rowKeys?c.rowKeys.includes(rowKey(r,j)):allowed;return `<tr><td><input type="checkbox" data-inv-hsbc-row="${i}" data-row-index="${j}" ${allowed?'':'disabled'} ${allowed&&checked?'checked':''} aria-label="Select ${esc(r.date+' '+r.symbol)}"></td><td>${esc(r.date)}</td><td>${esc(r.symbol)}</td><td>${esc(r.classification)}</td><td>${fmt(r.grossCad)}</td></tr>`;}).join('')}</tbody></table></div><button type="button" data-inv-action="accept-hsbc" data-index="${i}" ${snapshot?.dividendError?'disabled':''}>Use/update selected HSBC component</button></details>`;}).join('')||'<p>No eligible HSBC accounts loaded. Refresh suggestions and verify account settings; this does not establish zero income.</p>'}<p>Known return-of-capital/capital-gain classifications and missing amounts cannot be selected. Other fund distributions still require your classification decision. The current dividend snapshot does not include HSBC interest: add verified HSBC interest in Other Income instead of assuming it is zero.</p>${componentTable('HSBC')}`;
}
function componentTable(kind){
 const rows=draft.contributions.map((c,index)=>({c,index})).filter(x=>x.c.kind===kind);
 const isManual=kind==='MANUAL';
 let sub12100=0,sub12000=0;
 if(isManual){
  for(const {c} of rows){
   if(!c.included||!Number.isFinite(c.amount))continue;
   if(componentTarget(c)==='12000')sub12000+=c.amount;
   else sub12100+=c.amount;
  }
 }
 return `<div class="t1-scroll"><table class="t1-component-table"><thead><tr><th>Include</th><th>Component</th><th>T1 line</th><th class="num">CAD</th><th>State</th><th>Action</th></tr></thead><tbody>${rows.map(({c,index})=>isManual
  ? `<tr>
   <td><input type="checkbox" data-inv-component-include="${index}" ${c.included?'checked':''} aria-label="Include ${esc(c.label||'manual component')}"></td>
   <td><input data-inv-component-index="${index}" data-inv-component-field="label" value="${esc(c.label)}" maxlength="1000" placeholder="e.g. HK Bank Interest" aria-label="Component label"></td>
   <td><select data-inv-component-index="${index}" data-inv-component-field="target" aria-label="Target T1 line"><option value="12100" ${componentTarget(c)==='12100'?'selected':''}>12100</option><option value="12000" ${componentTarget(c)==='12000'?'selected':''}>12000</option></select></td>
   <td class="num"><input data-inv-component-index="${index}" data-inv-component-field="amount" inputmode="decimal" value="${esc(Number.isFinite(c.amount)?c.amount:'')}" placeholder="0.00" aria-label="Component CAD amount"></td>
   <td><small>Manual — verify no slip duplication</small></td>
   <td><button type="button" data-inv-action="remove-component" data-index="${index}">Remove</button></td>
  </tr>`
  : `<tr><td><input type="checkbox" data-inv-component-include="${index}" ${c.included?'checked':''} aria-label="Include ${esc(c.label)}"></td><td>${esc(c.label)}</td><td>${esc(componentTarget(c))}</td><td class="num">${fmt(c.amount)}</td><td>${candidates.some(g=>g.id===c.id&&g.snapshot===c.snapshot)?'Current accepted component':'Changed/unavailable — review'}</td><td><button type="button" data-inv-action="remove-component" data-index="${index}">Remove</button></td></tr>`).join('')||'<tr><td colspan="6">No components.</td></tr>'}</tbody>${isManual&&rows.length?`<tfoot><tr><th colspan="3" scope="row">Included subtotal${sub12000>0?' (12100: CAD '+fmt(sub12100)+' · 12000: CAD '+fmt(sub12000)+')':' (Line 12100)'}</th><td class="num"><strong>${fmt(sub12100+sub12000)}</strong></td><td colspan="2"><small>Click Line Summary to apply</small></td></tr></tfoot>`:''}</table></div>`;
}
function otherTab(){return `<p>Use this for supported amounts not already on an included slip (for example, bank interest, HSBC interest, or a separately supported adjustment). Edit any row directly below, then open <strong>Line Summary</strong> to apply the combined total to Line 12000 / 12100.</p><div class="t1-controls"><button type="button" data-inv-action="manual">+ Add other/manual component</button><button type="button" data-inv-action="tab" data-index="4">Open Line Summary to apply →</button></div>${componentTable('MANUAL')}`;}
function summaryTab(){const x=investmentSummary(draft,candidates,!!snapshot);return `<p>These are proposed totals, not automatically confirmed T1 amounts. Slips are the primary inputs for IBKR; imported IBKR dividends are not added. HSBC accepted components are added to 12100 once. Review the entire breakdown before applying.</p><div class="t1-scroll"><table><thead><tr><th>Destination</th><th>Component</th><th>CAD</th></tr></thead><tbody>${x.rows.map(r=>`<tr><td>${esc(r.line)}</td><td>${esc(r.label)}</td><td>${fmt(r.amount)}</td></tr>`).join('')||'<tr><td colspan="3">No included amounts. A proposed zero is not evidence that all income is covered.</td></tr>'}</tbody></table></div><dl><dt>Proposed line 12000</dt><dd>${fmt(x.totals['12000'])}</dd><dt>Supporting line 12010 subset — entered slips only (not added again)</dt><dd>${fmt(x.totals['12010'])}</dd><dt>Current draft line 12000</dt><dd>${fmt(draft.lines['12000']?.amount)}</dd><dt>Proposed line 12100 — including HSBC components</dt><dd>${fmt(x.totals['12100'])}</dd><dt>Current draft line 12100</dt><dd>${fmt(draft.lines['12100']?.amount)}</dd><dt>Dividend credit support for 40425</dt><dd>${fmt(x.totals['40425'])}</dd><dt>Foreign tax paid support — NOT automatically 40500</dt><dd>${fmt(x.totals.foreignTaxPaid)}</dd></dl><label><input type="checkbox" data-inv-duplicate-reviewed ${draft.slipReviewConfirmed?'checked':''}> I reviewed manual/legacy components and excluded amounts already represented by the included slips</label><h4>Before applying</h4><ul>${x.blockers.map(n=>`<li>${esc(n)}</li>`).join('')||'<li>No input blockers detected. Verify all sources and applicable tax treatment.</li>'}${x.notices.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><button type="button" data-inv-action="apply-lines" ${x.blockers.length?'disabled':''}>Apply 12000 and 12100 to T1 draft</button><button type="button" data-inv-action="apply-credit" ${x.blockers.length?'disabled':''}>Apply dividend-credit support to 40425</button><button type="button" data-inv-action="export-breakdown">Export investment breakdown CSV</button><p>Applying REPLACES the whole selected line amounts and marks them ENTERED, not CONFIRMED. Empty sources require explicit zero confirmation; prior amounts are never added on top. Other interest/income, all relevant slips and conditional boxes still need review.</p>`;}
function installInvestmentEvents(){
 host.addEventListener('input',e=>{const t=e.target;if(t.dataset.invCustomIndex!==undefined){if(!slipEditor)return;e.stopImmediatePropagation();if(!Array.isArray(slipEditor.customBoxes))slipEditor.customBoxes=[];const row=slipEditor.customBoxes[Number(t.dataset.invCustomIndex)];if(row){row[t.dataset.invCustomField]=t.value;slipEditorDirty=true;touch();}return;}if(t.dataset.invField===undefined&&t.dataset.invBox===undefined)return;if(!slipEditor)return;e.stopImmediatePropagation();if(t.dataset.invBox!==undefined){slipEditor.boxes[t.dataset.invBox]=t.value;}else slipEditor[t.dataset.invField]=t.type==='checkbox'?t.checked:t.value;slipEditorDirty=true;touch();},true);
 host.addEventListener('change',e=>{const t=e.target;
  try{
   if(t.dataset.invCustomIndex!==undefined){e.stopImmediatePropagation();if(slipEditor){if(!Array.isArray(slipEditor.customBoxes))slipEditor.customBoxes=[];const row=slipEditor.customBoxes[Number(t.dataset.invCustomIndex)];if(row){row[t.dataset.invCustomField]=t.value;slipEditorDirty=true;touch();}}return;}
   if(t.dataset.invField!==undefined||t.dataset.invBox!==undefined){e.stopImmediatePropagation();if(slipEditor){if(t.dataset.invBox!==undefined)slipEditor.boxes[t.dataset.invBox]=t.value;else slipEditor[t.dataset.invField]=t.type==='checkbox'?t.checked:t.value;slipEditorDirty=true;touch();}return;}
   if(t.dataset.invHsbcRow!==undefined){e.stopImmediatePropagation();return;}
   if(t.dataset.invHsbcAll!==undefined){e.stopImmediatePropagation();host.querySelectorAll('[data-inv-hsbc-row="'+t.dataset.invHsbcAll+'"]').forEach(c=>{if(!c.disabled)c.checked=t.checked;});return;}
   if(t.dataset.invInclude!==undefined){e.stopImmediatePropagation();draft.slips[Number(t.dataset.invInclude)].included=t.checked;draft.slipReviewConfirmed=false;touch();render();return;}
   if(t.dataset.invComponentField!==undefined){
    e.stopImmediatePropagation();
    const idx=Number(t.dataset.invComponentIndex);
    const comp=draft.contributions[idx];
    if(!comp||comp.kind!=='MANUAL')return;
    const field=t.dataset.invComponentField;
    if(field==='label'){comp.label=String(t.value||'').slice(0,1000);}
    else if(field==='target'){if(!['12000','12100'].includes(t.value))throw Error('Choose 12000 or 12100.');comp.target=t.value;}
    else if(field==='amount'){const n=parseMoney(t.value);comp.amount=n===null?0:n;}
    draft.slipReviewConfirmed=false;
    touch();
    render();
    return;
   }
   if(t.dataset.invComponentInclude!==undefined){e.stopImmediatePropagation();draft.contributions[Number(t.dataset.invComponentInclude)].included=t.checked;draft.slipReviewConfirmed=false;touch();render();return;}
   if(t.matches('[data-inv-duplicate-reviewed]')){e.stopImmediatePropagation();draft.slipReviewConfirmed=t.checked;touch();render();return;}
   if(t.matches('[data-import]')&&(slipEditorDirty||dispositionDirty)){e.stopImmediatePropagation();t.value='';throw Error('Save or cancel the open slip/transaction form before restoring a draft.');}
  }catch(err){message=err.message;render();}
 },true);
 host.addEventListener('click',e=>{
  const legacy=e.target.closest('button[data-action]');if(legacy){const a=legacy.dataset.action;if((slipEditorDirty||dispositionDirty)&&['save','load','switch','json','csv','print','step','back','next','open-schedule'].includes(a)){e.preventDefault();e.stopImmediatePropagation();message='Save or cancel the open slip/transaction form before continuing; its edits are not yet part of the draft.';render();return;}if(['load','switch'].includes(a)){slipEditor=null;dispositionEditor=null;}}
  const b=e.target.closest('button[data-inv-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(busy)return;const a=b.dataset.invAction;
  try{
   migrateInvestment(draft);
   if(a==='tab'){if(slipEditorDirty||dispositionDirty)throw Error('Save or cancel the open slip/transaction form before changing investment tabs.');draft.investmentTab=Number(b.dataset.index);touch();}
   if(a==='add-slip'||a==='edit-slip'){if(slipEditorDirty)throw Error('Save or cancel the current slip form first.');slipEditor=a==='add-slip'?freshSlip(b.dataset.type):JSON.parse(JSON.stringify(draft.slips[Number(b.dataset.index)]));slipEditorDirty=false;}
   if(a==='cancel-slip'){if(slipEditorDirty&&!confirm('Discard the uncommitted slip-form edits?'))return;slipEditor=null;slipEditorDirty=false;}
   if(a==='add-custom-box'){if(!slipEditor)throw Error('Open a slip editor first.');if(!Array.isArray(slipEditor.customBoxes))slipEditor.customBoxes=[];if(slipEditor.customBoxes.length>=50)throw Error('Maximum 50 custom boxes per slip.');slipEditor.customBoxes.push({box:'',label:'',amount:''});slipEditorDirty=true;touch();render();return;}
   if(a==='remove-custom-box'){if(!slipEditor||!Array.isArray(slipEditor.customBoxes))return;slipEditor.customBoxes.splice(Number(b.dataset.index),1);slipEditorDirty=true;touch();render();return;}
   if(a==='save-slip'){
    const edit=JSON.parse(JSON.stringify(slipEditor));if(!edit)throw Error('No slip form is open.');for(const k of Object.keys(edit.boxes))edit.boxes[k]=parseMoney(edit.boxes[k]);
    if(Array.isArray(edit.customBoxes)){
     const cleaned=[];
     for(const cb of edit.customBoxes){
      const box=String(cb.box??'').trim();
      const label=String(cb.label??'').trim();
      const rawAmt=cb.amount;
      if(!box&&!label&&(rawAmt===null||rawAmt===undefined||String(rawAmt).trim()===''))continue;
      if(!box)throw Error('Enter a box number for each custom box row (or remove the blank row).');
      cleaned.push({box,label,amount:parseMoney(rawAmt)});
     }
     if(cleaned.length)edit.customBoxes=cleaned;
     else delete edit.customBoxes;
    }
    if(edit.state==='CANCELLED')edit.included=false;
    const proposed=JSON.parse(JSON.stringify(draft)),i=proposed.slips.findIndex(s=>s.id===edit.id);if(i<0)proposed.slips.push(edit);else proposed.slips[i]=edit;validateDraft(proposed);
    if(edit.confirmed&&slipIssues(edit).length)throw Error('Resolve these before marking confirmed: '+slipIssues(edit).join('; '));
    if(edit.state==='AMENDED'){if(!confirm('This amendment replaces the earlier slip, which will be excluded but retained. Entered amounts are replacement amounts, not differences. Continue?'))return;proposed.slips.find(s=>s.id===edit.replaces).included=false;}
    draft.slips=proposed.slips;draft.slipReviewConfirmed=false;slipEditor=null;slipEditorDirty=false;touch();message='Slip saved to the in-memory draft. Save draft to Sheets to persist it.';
   }
   if(a==='remove-slip'){const t=draft.slips[Number(b.dataset.index)];if(draft.slips.some(s=>s.replaces===t.id))throw Error('A later amendment refers to this slip. Retain/exclude it, or remove the later amendment first.');if(confirm('Remove this slip from the draft? Any older slip remains excluded until you explicitly include it.')){draft.slips.splice(Number(b.dataset.index),1);draft.slipReviewConfirmed=false;if(slipEditor?.id===t.id){slipEditor=null;slipEditorDirty=false;}touch();}}
   if(a==='accept-hsbc'){
    const g=candidates[Number(b.dataset.index)],chosen=[...host.querySelectorAll('[data-inv-hsbc-row="'+b.dataset.index+'"]')].filter(c=>c.checked&&!c.disabled).map(c=>Number(c.dataset.rowIndex));if(!chosen.length)throw Error('Select at least one eligible payment.');if(snapshot?.dividendError)throw Error('Dividend calculation is unavailable.');const selected=chosen.map(i=>g.rows[i]);if(selected.some(r=>!hsbcRowAllowed(r)))throw Error('Unsupported payment selected.');const amount=Math.round(selected.reduce((v,r)=>v+r.grossCad,0)*100)/100;
    if(!confirm('Use '+chosen.length+' selected HSBC payment(s) for '+g.account+', '+fmt(amount)+' CAD, as a line 12100 component?\nConfirm all selected payments are taxable foreign investment income, not return of capital or another income type. This replaces this account’s existing component. Excluded or missing payments and interest still need separate review.'))return;
    const c={id:g.id,label:'HSBC / '+g.account+' — '+chosen.length+' selected foreign-income payments',kind:'HSBC',account:g.account,amount,snapshot:g.snapshot,included:true,target:'12100',rowKeys:chosen.map(i=>rowKey(g.rows[i],i))},i=draft.contributions.findIndex(c=>c.id===g.id);if(i<0)draft.contributions.push(c);else draft.contributions[i]=c;draft.slipReviewConfirmed=false;touch();
   }
   if(a==='manual'){
    draft.contributions.push({id:'manual:'+Date.now()+':'+Math.random().toString(36).slice(2,8),label:'',kind:'MANUAL',account:'',amount:0,snapshot:'',included:true,target:'12100'});
    draft.slipReviewConfirmed=false;
    touch();
    render();
    const idx=draft.contributions.length-1;
    host.querySelector(`[data-inv-component-index="${idx}"][data-inv-component-field="label"]`)?.focus?.();
    return;
   }
   if(a==='remove-component'){if(confirm('Remove this component? Imported records are unchanged.')){draft.contributions.splice(Number(b.dataset.index),1);draft.slipReviewConfirmed=false;touch();}}
   if(a==='apply-lines'||a==='apply-credit'){
    const x=investmentSummary(draft,candidates,!!snapshot);if(x.blockers.length)throw Error(x.blockers.join(' '));const targets=a==='apply-lines'?['12000','12100']:['40425'];
    if(!confirm('REPLACE '+targets.map(c=>'line '+c+' with '+fmt(x.totals[c])+' CAD').join(' and ')+'?\nReview ALL relevant sources, including amounts not on slips. Proposed zero amounts will explicitly become zero. This does not add to previous amounts and does not mark them confirmed.'))return;
    for(const c of targets)draft.lines[c]={...emptyLine(),...(draft.lines[c]||{}),amount:x.totals[c],status:'ENTERED',source:'Investment input summary — accepted slips/components; verify complete coverage',componentHash:'',basisHash:investmentBasis(draft,candidates,!!snapshot)};touch();message='Draft lines replaced from the investment summary. Review the whole amounts before confirming them.';
   }
   if(a==='export-breakdown'){const x=investmentSummary(draft,candidates,!!snapshot),quote=v=>'"'+String(v??'').replace(/^[=+@\t\r\n-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Taxpayer','Year','Destination','Component','CAD','Source'],...x.rows.map(r=>[draft.taxpayer.name,draft.year,r.line,r.label,r.amount,r.source]),['','','FOREIGN_TAX_SUPPORT','Not automatically line 40500',x.totals.foreignTaxPaid,'SUPPORT_ONLY'],...x.blockers.map(t=>['','','BLOCKER',t,'','']),...x.notices.map(t=>['','','NOTICE',t,'',''])];download('T1_investment_'+draft.taxpayer.id+'_'+draft.year+'.csv','\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8;');}
   render();
  }catch(err){message=err.message;render();}
 },true);
}

function investments(){
 const pure=isPureTaxInput(draft);
 return newInvestmentUI()+(pure?'':`<details><summary>Capital gains — reference only</summary><p>Use Schedule 3; no raw gains are applied to 12700.</p><ul>${capitalReferences().map(x=>`<li>${esc(x.account)}: ${fmt(x.amount)} CAD raw gain/loss; ${x.missing} missing amounts.</li>`).join('')}</ul></details>`);
}
function capitalReferences(){const result=new Map();for(const r of snapshot?.capitalSales||[]){if(String(r.date||'').slice(0,4)!==String(draft.year)||String(r.source||r._source).toUpperCase()!=='HSBC')continue;const account=String(r.account||r.accountId||''),p=resolveSettings(snapshot.records||[],draft.year,'HSBC',account);if(p.registration!=='NON_REGISTERED'||String(p.owner||'').trim().toLowerCase()!==draft.taxpayer.name.trim().toLowerCase())continue;if(!result.has(account))result.set(account,{account,amount:0,count:0,missing:0});const x=result.get(account);x.count++;if(Number.isFinite(r.gainCad))x.amount+=r.gainCad;else x.missing++;}return [...result.values()];}

/* CRA header bridge v1: UI only; draft identity remains protected. */
window.craT1Header={
  state(){
    return {
      year:draft.year,
      name:draft.taxpayer.name,
      busy,
      dirty:dirty||slipEditorDirty||dispositionDirty
    };
  },
  async changeYear(value){
    const year=Number(value);
    if(!Number.isInteger(year)||year<2021||year>2200){
      throw Error('Invalid T1 tax year.');
    }
    if(busy)throw Error('Wait for the current T1 request to finish.');
    if(year===draft.year)return true;
    if(slipEditorDirty||dispositionDirty){
      throw Error('Save or cancel the open slip or transaction editor before changing the T1 year.');
    }
    if(!discard())return false;
    draft=blank(year,draft.taxpayer.id,draft.taxpayer.name);
    revision=0;
    dirty=false;
    slipEditor=null;
    dispositionEditor=null;
    autoLoadAttempted=false;
    resetHelperRowsForYear(year);
    refreshSuggestions();
    message='Opened a blank '+year+' draft. Load the server draft before editing if one exists.';
    render();
    if(token&&backendUrl())await autoLoadServerDraft();
    return true;
  }
};

function nextStepBanner(){
 const pendingOn=step=>LINES.filter(x=>x[2]===step&&!['CONFIRMED','NA'].includes(statusOf(draft,x[0],candidates,!!snapshot,snapshot))).length;
 if(!draft.profileConfirmed||!draft.provinceConfirmed||!draft.province){
  return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Confirm province and taxpayer residency profile on Step 1. <button type="button" data-action="step" data-index="0">Go to Profile</button></div>`;
 }
 const s1=pendingOn(1);
 if(s1>0){
  return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Complete <strong>${s1}</strong> pending income line(s) on Step 2 (enter slips, Schedule 3, or HSBC income, then confirm). <button type="button" data-action="step" data-index="1">Go to Income</button></div>`;
 }
 const line15000Status=statusOf(draft,'15000',candidates,!!snapshot,snapshot);
 if(!['ENTERED','CONFIRMED','NA'].includes(line15000Status)){
  return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Calculate and apply <strong>Line 15000 (Total income)</strong> before deductions and T2209. <button type="button" data-f5-action="open" data-name="income">Open Line 15000 Calculator</button></div>`;
 }
 const ft=foreign25Summary(draft);
 if(draft.year===2025&&draft.province==='AB'&&ft.blockers.length>0&&(draft.foreignTax?.countries?.length||0)>0){
  return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Finish <strong>T2209 / T2036</strong> (${ft.blockers.length} item(s) remaining), then apply Line 23600 and 40500/23200. <button type="button" data-action="open-foreign">Open T2209 / T2036</button></div>`;
 }
 const s2=pendingOn(2);
 if(s2>0){
  return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Review <strong>${s2}</strong> pending deduction/total line(s) on Step 3 (including 23200, 23600, 26000). <button type="button" data-action="step" data-index="2">Go to Deductions</button></div>`;
 }
 for(const [idx,name] of [[3,'Personal amounts & expenses'],[4,'Tax & credits'],[5,'Payments & refundable credits']]){
  const p=pendingOn(idx);
  if(p>0)return `<div class="t1-next-banner"><strong>Next recommended step:</strong> Review <strong>${p}</strong> pending line(s) on Step ${idx+1} (${esc(name)}). <button type="button" data-action="step" data-index="${idx}">Go to Step ${idx+1}</button></div>`;
 }
 return `<div class="t1-next-banner t1-next-ready"><strong>Ready for Final Review:</strong> Verify refund/balance (48400/48500), check outstanding items, and save to Google Sheets. <button type="button" data-action="step" data-index="6">Open Final Review</button></div>`;
}

function render(){if(!host)return;migrateInvestment(draft);syncTuitionTransferCache_(draft);apply13010Prefill(draft);apply24900Prefill(draft);apply25000Prefill(draft);apply26000Prefill(draft);apply31260Prefill(draft);apply30000Prefill(draft);apply31200Prefill(draft);applyStep4DefaultsPrefill(draft);apply32400Prefill(draft);applyStep5Prefill(draft);apply48200Prefill(draft);ensureTaxParamsForYear(draft.year);const w=warnings(),done=LINES.filter(([c])=>['CONFIRMED','NA'].includes(statusOf(draft,c,candidates,!!snapshot,snapshot))).length;
 const stepBadge=i=>{
  if(i===0)return draft.profileConfirmed&&draft.provinceConfirmed&&draft.province?' ✓':'';
  const rows=LINES.filter(x=>x[2]===i);
  if(!rows.length)return '';
  const left=rows.filter(([c])=>!['CONFIRMED','NA'].includes(statusOf(draft,c,candidates,!!snapshot,snapshot))).length;
  return left===0?' ✓':' ('+left+')';
 };
 ensureCurrentMemberInList();
 const pureMode=isPureTaxInput(draft);
 const familyBar=`<div class="t1-family-bar">
  <label class="t1-family-select-label">Taxpayer
   <select data-family-select aria-label="Select taxpayer">
    ${familyProfiles.map(m=>`<option value="${esc(m.id)}" ${m.id===draft.taxpayer.id?'selected':''}>${esc(m.name)}${m.relation&&m.relation!=='Primary'?' ('+esc(m.relation)+')':''}${m.pureTaxInput?' — pure input':''}</option>`).join('')}
   </select>
  </label>
  <button type="button" data-action="toggle-family-manager">${familyManagerOpen?'Close':'+ Family member'}</button>
  ${pureMode?'<span class="cra-pill cra-pill-info">Pure tax input (no portfolio)</span>':''}
 </div>
 ${familyManagerOpen?`<div class="t1-family-panel" data-family-panel>
  <h4>Manage family members</h4>
  <p><small>Each family member has their own separate draft in Google Sheets (keyed by Taxpayer ID + Year). Only names and preferences are stored in this browser; no SIN or tax amounts are saved locally.</small></p>
  <div class="t1-controls">
   <label>Display name *<input data-fm-name placeholder="e.g. Jane Smith" maxlength="120"></label>
   <label>Relationship<select data-fm-relation><option value="Spouse / Partner">Spouse / Partner</option><option value="Child">Child</option><option value="Parent">Parent</option><option value="Dependent">Dependent</option><option value="Other">Other</option></select></label>
   <label>Taxpayer ID (optional)<input data-fm-id placeholder="Auto-generated from name" maxlength="64"></label>
   <label class="t1-fm-check"><input type="checkbox" data-fm-pure checked> Pure tax input (no portfolio extraction)</label>
   <button type="button" data-action="family-add" class="cra-jump-primary">Add &amp; switch</button>
  </div>
  <div class="t1-scroll"><table class="t1-family-table"><thead><tr><th>Name</th><th>ID</th><th>Relation</th><th>Input mode</th><th>Action</th></tr></thead><tbody>
   ${familyProfiles.map(m=>`<tr>
    <td><strong>${esc(m.name)}</strong>${m.id===draft.taxpayer.id?' <span class="cra-pill cra-pill-ok">Active</span>':''}</td>
    <td><code>${esc(m.id)}</code></td>
    <td>${esc(m.relation||'Family member')}</td>
    <td><label class="t1-fm-check"><input type="checkbox" data-fm-toggle-pure="${esc(m.id)}" ${m.pureTaxInput?'checked':''}> Pure tax input</label></td>
    <td>${m.id!==draft.taxpayer.id?`<button type="button" data-action="family-switch" data-member-id="${esc(m.id)}">Switch</button> `:''}${m.id!=='patrick'?`<button type="button" data-action="family-remove" data-member-id="${esc(m.id)}">Remove from list</button>`:'<small>Primary</small>'}</td>
   </tr>`).join('')}
  </tbody></table></div>
  <p><small>Removing a member only hides them from this browser's quick-switch list. Their saved drafts remain safe in Google Sheets and can be reopened anytime by adding them back with the same ID.</small></p>
 </div>`:''}`;
 host.innerHTML=`<div class="t1-header-row"><h2>T1 Preparation <span class="cra-pill cra-pill-ok">${esc(draft.taxpayer.name)} · ${draft.year}${draft.province?' · '+esc(draft.province):''}</span></h2>
  <div class="t1-primary-actions">
   <button type="button" data-action="save" class="cra-jump-primary">Save draft to Sheets</button>
   <button type="button" data-action="load">Load server draft</button>
   ${pureMode?'':`<button type="button" data-action="refresh">Refresh suggestions</button>`}
  </div></div>
  ${familyBar}
  <div class="t1-utility-row">
   <details class="t1-more-menu">
    <summary>Token <span class="cra-pill ${token?'cra-pill-ok':'cra-pill-warn'}">${token?'Set':'Required to save'}</span></summary>
    <div class="t1-more-body">
     <label>Write token <input type="password" autocomplete="off" data-token value="${esc(token)}"></label>
     <label><input type="checkbox" data-token-remember ${rememberToken?'checked':''}> Remember token on this browser for this Apps Script deployment</label>
     <button type="button" data-action="forget">Forget token</button>
     <p><small>Optional token memory uses browser localStorage. T1 draft and financial data are not stored in browser localStorage. Reads/writes use dedicated T1Drafts / T1Audit sheets.</small></p>
    </div>
   </details>
   <details class="t1-more-menu">
    <summary>More / Taxpayer, Backup &amp; Export ▾</summary>
    <div class="t1-more-body">
     <div class="t1-controls"><label>Taxpayer ID<input data-profile-id value="${esc(draft.taxpayer.id)}"></label><label>Name<input data-profile-name value="${esc(draft.taxpayer.name)}"></label><label>Tax year<select data-select-year>${Array.from({length:Math.max(new Date().getFullYear()+1,draft.year)-2020},(_,i)=>2021+i).reverse().map(y=>`<option ${draft.year===y?'selected':''}>${y}</option>`).join('')}</select></label><button type="button" data-action="switch">Open/new selected taxpayer/year</button></div>
     <div class="t1-controls"><button type="button" data-action="json">Export JSON backup</button><button type="button" data-action="csv">Export line CSV</button><label>Restore JSON<input type="file" data-import accept=".json,application/json"></label><button type="button" data-action="print">Print worksheet</button></div>
     <p><small>Draft worksheet only. No NETFILE or complete income-tax/credit engine. All amounts CAD. Suggestions require acceptance.</small></p>
    </div>
   </details>
  </div>
  <p role="status" data-t1-message>${esc(message)} ${dirty?'Unsaved changes.':''} Revision ${revision}. ${done}/${LINES.length} listed lines confirmed or explicitly zero.</p>
  ${nextStepBanner()}
  <nav class="t1-steps">${steps.map((s,i)=>`<button type="button" data-action="step" data-index="${i}" ${!familySummaryView&&draft.step===i?'aria-current="step"':''}>${i+1}. ${esc(s)}${esc(stepBadge(i))}</button>`).join('')}<button type="button" data-action="family-summary-tab" ${familySummaryView?'aria-current="step"':''}>8. Family summary (${familyProfiles.length})</button></nav>
 ${familySummaryView?familySummaryUI():`
 ${draft.step===0?`<div class="t1-profile"><label>Province/territory at year-end<select data-province>${provinces.map(p=>`<option value="${p}" ${p===draft.province?'selected':''}>${p||'Select — not assumed'}</option>`).join('')}</select></label><label><input type="checkbox" data-province-confirmed ${draft.provinceConfirmed?'checked':''}>Province confirmed for this year</label><label>Residency / part-year / other profile notes<textarea data-residency>${esc(draft.residencyNote)}</textarea></label><label><input type="checkbox" data-profile-confirmed ${draft.profileConfirmed?'checked':''}>I have reviewed the taxpayer/year/province and applicable residency facts</label><p>No SIN or account password is required. Earlier years do not inherit 2025 tax rules or province. For 2021, review part-year residency and opening investment basis separately.</p></div>`:''}
 ${draft.step===1?investments():''}
 ${draft.step>0?(()=>{const stepRows=LINES.filter(x=>x[2]===draft.step);const filtered=stepRows.filter(([c])=>matchesLineFilter(statusOf(draft,c,candidates,!!snapshot,snapshot)));return `${draft.step===3?step4ParamsBar():draft.step===4?step5CalcBar_():''}${lineFilterBar(stepRows)}<div class="t1-scroll"><table><thead><tr><th>Line</th><th>Description / guidance</th><th>Amount CAD</th><th>Status</th><th>Source / note</th></tr></thead><tbody>${filtered.map(row).join('')||'<tr><td colspan="5">No lines match this status filter on this step.</td></tr>'}</tbody></table></div>`;})():''}
 ${draft.step===2?step2CalculatorsUI():''}${draft.step===6?`<button type="button" data-action="refund">Suggest refund / balance from confirmed 43500 and 48200</button><p>This is arithmetic only, not tax payable calculation. Both totals must come from a complete return or supporting software/schedules.</p><label><input type="checkbox" data-other-reviewed ${draft.otherLinesReviewed?'checked':''}>Other applicable return lines and schedules have been reviewed outside this abbreviated panel</label><label>Other lines / schedule references<textarea data-other-note>${esc(draft.otherLinesNote)}</textarea></label><h3>Outstanding checks</h3><ul>${w.map(x=>`<li>${esc(x)}</li>`).join('')||'<li>Listed worksheet checks complete. This is not a certification that the return is correct or ready to file.</li>'}</ul><details open><summary>All requested T1 lines</summary>${lineFilterBar(LINES)}<div class="t1-scroll"><table><thead><tr><th>Line</th><th>Description</th><th>CAD</th><th>Status</th><th>Source</th></tr></thead><tbody>${LINES.filter(([c])=>matchesLineFilter(statusOf(draft,c,candidates,!!snapshot,snapshot))).map(([c,l])=>{const st=statusOf(draft,c,candidates,!!snapshot,snapshot);return `<tr><td>${c}</td><td>${esc(l)}</td><td>${fmt(draft.lines[c]?.amount)}</td><td>${statusBadge(st)}</td><td>${esc(draft.lines[c]?.source||'')}</td></tr>`;}).join('')||'<tr><td colspan="5">No lines match this status filter.</td></tr>'}</tbody></table></div></details>`:''}<div class="t1-controls"><button type="button" data-action="back" ${draft.step===0?'disabled':''}>Back</button><button type="button" data-action="next" ${draft.step===6?'disabled':''}>Next</button></div>`}`;
}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}
async function request(action){const url=snapshot?.url||localStorage.getItem('ibkr_gas_url');if(!url)throw Error('Backend URL unavailable. Load investment data or configure your existing Apps Script URL.');if(!token)throw Error('Enter the existing readiness write token first.');const response=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,writeToken:token,taxpayerId:draft.taxpayer.id,year:draft.year,...(action==='saveT1PreparationDraft'?{draft,expectedRevision:revision}:{})})});const data=await response.json();if(!response.ok||!data.success)throw Error(data.error||'T1 backend request failed.');return data;}
function discard(){return !dirty||confirm('This draft has unsaved changes. Export a JSON backup or save first. Discard these unsaved changes and continue?');}

function review40425BeforeConfirmation(){
  const line=draft.lines['40425'];

  if(
    !line ||
    !Number.isFinite(line.amount) ||
    line.amount<0
  ){
    throw Error(
      'Enter or apply the supported dividend-tax-credit '+
      'amount to line 40425 before confirming.'
    );
  }

  /*
   * This review supports the entered T3/T5 slips only.
   * Do not silently omit manual Canadian dividend additions.
   */
  const manualCanadian=draft.contributions.filter(c=>
    c.included &&
    componentTarget(c)==='12000'
  );

  if(manualCanadian.length){
    throw Error(
      'Included additional Canadian-dividend components exist. '+
      'This T3/T5-only review cannot verify their dividend tax credit. '+
      'Complete the full Federal Worksheet before confirming '+
      'a combined amount. No line was changed.'
    );
  }

  const slips=activeSlips(draft).filter(s=>
    ['T5','T3'].includes(s.type)
  );

  /*
   * Reuse slip validation and duplicate detection without
   * depending on unrelated HSBC components or foreign tax.
   */
  const slipOnlyDraft={
    ...draft,
    contributions:[]
  };

  const summary=investmentSummary(
    slipOnlyDraft,
    [],
    false
  );

  if(summary.blockers.length){
    throw Error(
      'Resolve the following slip-review items first:\n\n'+
      summary.blockers.join('\n')
    );
  }

  let totalCents=0;
  const breakdown=[];

  for(const slip of slips){
    const boxes=slip.type==='T5'
      ? ['12','26']
      : ['39','51'];

    breakdown.push(
      slip.type+' / '+slip.issuer+
      (slip.account?' / '+slip.account:'')
    );

    for(const box of boxes){
      const amount=slip.boxes[box]??0;

      if(!Number.isFinite(amount)||amount<0){
        throw Error(
          slip.type+' '+slip.issuer+
          ': invalid dividend tax credit in box '+box+'.'
        );
      }

      const cents=Math.round(amount*100);
      totalCents+=cents;

      breakdown.push(
        '  Box '+box+': CAD '+(cents/100).toFixed(2)
      );
    }
  }

  const enteredCents=Math.round(line.amount*100);

  if(enteredCents!==totalCents){
    throw Error(
      'Line 40425 does not match the entered T3/T5 credit total.\n\n'+
      'Current line: CAD '+(enteredCents/100).toFixed(2)+'\n'+
      'Slip credit total: CAD '+(totalCents/100).toFixed(2)+'\n\n'+
      'If the slips are your complete source, apply their '+
      'dividend-credit support first.\n'+
      'If the difference is supported by other sources, '+
      'do not replace it with an incomplete subtotal. '+
      'Use the complete Federal Worksheet instead.'
    );
  }

  const prompt=[
    'Federal dividend tax credit review — line 40425',
    draft.taxpayer.name+' / '+draft.year,
    '',
    'T3/T5 slip-credit supporting calculation:',
    '',
    ...(breakdown.length
      ? breakdown
      : ['No included T3/T5 slips. A zero requires your explicit coverage confirmation.']),
    '',
    'Total credit: CAD '+(totalCents/100).toFixed(2),
    'Current line 40425: CAD '+line.amount.toFixed(2),
    '',
    'This is a T3/T5 supporting review, not the complete Federal Worksheet.',
    'Foreign dividends and foreign withholding are excluded.',
    'T4PS, T5013 and dividends without slips are not calculated here.',
    '',
    'By selecting OK, I confirm:',
    '• The entered slips and ownership/CAD allocations are correct.',
    '• These credits are my COMPLETE supported line 40425 amount.',
    '• No additional credit source or special adjustment is omitted.',
    '',
    'Confirm line 40425?',
    'Line 40500 is not required and will not be changed.'
  ].join('\n');

  return confirm(prompt);
}

function setLine(c,field,value){
  
  if(
  c==='40425' &&
  field==='status' &&
  value==='CONFIRMED'
){
  if(!review40425BeforeConfirmation()){
    render();
    return;
  }

  const line=draft.lines['40425'];

  line.status='CONFIRMED';

  /*
   * Track the source slips/components, not T2209 output.
   * Future source changes can still mark this line for review.
   */
  line.basisHash=investmentBasis(
    draft,
    candidates,
    !!snapshot
  );

  line.componentHash='';

  draft.lines['40425']=line;
  touch();

  return;
}
  const l=draft.lines[c]||emptyLine();if(field==='amount'){l.amount=parseMoney(value);l.status=l.amount===null?'UNANSWERED':'ENTERED';l.basisHash='';l.componentHash='';}else if(field==='status'){if(value==='NA'){if(!confirm('Set line '+c+' to zero / not applicable?'))return;l.amount=0;l.basisHash='';l.componentHash='';}if(value==='CONFIRMED'&&l.amount===null)throw Error('Enter an amount first; use explicit zero when appropriate.');if(value==='CONFIRMED'&&statusOf(draft,c,candidates,!!snapshot,snapshot)==='NEEDS_REVIEW')throw Error('Rebuild this amount from current source/dependencies, or manually re-enter it with a supported source before confirming.');if(value==='UNANSWERED')l.amount=null;l.status=value;}else{l[field]=value;if(l.status==='CONFIRMED')l.status='ENTERED';}draft.lines[c]=l;touch();}

const T1_THEME_V3="/* Integrated T1 dark-blue/green theme. */\n#t1-preparation{color:#e5edf5}\n#t1-preparation button{background:#253449;color:#e5edf5;border:1px solid #64768f;border-radius:5px;padding:.45rem .7rem}\n#t1-preparation button:hover:not(:disabled){background:#334863;color:#fff;border-color:#a6bfdc}\n#t1-preparation button[aria-pressed=\"true\"],#t1-preparation button[aria-selected=\"true\"],#t1-preparation button[aria-current=\"step\"]{background:#165532!important;color:#fff!important;border:2px solid #75d4a2!important;box-shadow:inset 0 -3px #75d4a2;font-weight:700}\n#t1-preparation button:disabled{opacity:.5;cursor:not-allowed}\n#t1-preparation input:not([type=checkbox]),#t1-preparation select,#t1-preparation textarea{background:#101b2c;color:#e5edf5;border:1px solid #8290a8;color-scheme:dark}\n#t1-preparation option{background:#1e2b3f;color:#e5edf5}#t1-preparation option:checked{background:#165532;color:#fff}\n#t1-preparation input[type=checkbox]{accent-color:#75d4a2}\n#t1-preparation input::placeholder,#t1-preparation textarea::placeholder{color:#adbed1;opacity:1}\n#t1-preparation button:focus-visible,#t1-preparation input:focus-visible,#t1-preparation select:focus-visible,#t1-preparation textarea:focus-visible{outline:3px solid #91d3ff;outline-offset:2px}\n#t1-preparation thead th{background:#165532;color:#fff}\n#t1-preparation tbody tr:nth-child(odd){background:#1e2b3f;color:#e5edf5}#t1-preparation tbody tr:nth-child(even){background:#253449;color:#e5edf5}\n#t1-preparation tbody tr[aria-selected=\"true\"],#t1-preparation tbody tr:has(input[type=checkbox]:checked){background:#165532;color:#fff}\n#t1-preparation tbody tr:hover{box-shadow:inset 3px 0 #75d4a2}#t1-preparation small{color:#c5d1e3}\n#t1-preparation fieldset{border:1px solid #64768f;margin:1rem 0;padding:1rem}#t1-preparation legend{color:#e5edf5}\n#t1-preparation ::selection{background:#267548;color:#fff}\n@media print{#t1-preparation,#t1-preparation table,#t1-preparation th,#t1-preparation td,#t1-preparation small{background:white!important;color:black!important}#t1-preparation tbody tr:nth-child(odd),#t1-preparation tbody tr:nth-child(even){background:white!important;color:black!important}}\n";
function installT1Theme(){if(document.getElementById('t1-theme-v3'))return;const style=document.createElement('style');style.id='t1-theme-v3';style.textContent=T1_THEME_V3;document.head.appendChild(style);}
function init(){
 installT1Theme();
 host=document.createElement('section');
 host.className='card t1-panel';
 host.id='t1-preparation';
 document.querySelector('main').appendChild(host);
 migrateInvestment(draft);
 loadMedRows_(draft,false);
 refreshSuggestions();
 token=readStoredToken();
 rememberToken=Boolean(token);
 render();
 installForms5Events();
 installForeign25Events();
 installSupplementEvents();
 installWorkEvents();
 installInvestmentEvents();
 host.oninput=e=>{
 if(e.target.matches('[data-token]')){
  token=e.target.value;
  if(rememberToken)storeToken(token);
 }else if(e.target.dataset.tuitionCf!==undefined){
  saveTuitionCf_(draft,e.target.value);
 }else if(e.target.dataset.medField!==undefined){
  const idx=Number(e.target.dataset.medRow);
  if(_medRows[idx]){_medRows[idx][e.target.dataset.medField]=e.target.type==='checkbox'?e.target.checked:e.target.value;saveMedRows_(draft);}
 }
};
 host.onchange = async e => {
  const t = e.target;
  try {
    if (t.dataset.tuitionCf !== undefined) {
      saveTuitionCf_(draft, t.value);
      render();
      return;
    }

    if (t.dataset.spOpt !== undefined) {
      const k = t.dataset.spOpt;
      if (k === 'a') _spOptA = t.value;
      else if (k === 'b') _spOptB = t.value;
      else if (k === 'med') _spOptMedTotal = t.value;
      else if (k === 'don') _spOptDonTotal = t.value;
      else if (k === 'tuition') _spOptTuitionTotal = t.value;
      render();
      return;
    }

    if (t.dataset.medField !== undefined) {
      const idx = Number(t.dataset.medRow);
      if (_medRows[idx]) { _medRows[idx][t.dataset.medField] = t.type === 'checkbox' ? t.checked : t.value; saveMedRows_(draft); }
      render();
      return;
    }

    if (t.dataset.s9Carryforward !== undefined) {
      _sched9Carryforward = t.value;
      render();
      return;
    }

    if (t.dataset.s9Field !== undefined) {
      const idx = Number(t.dataset.s9Row);
      if (_sched9Rows[idx]) _sched9Rows[idx][t.dataset.s9Field] = t.value;
      render();
      return;
    }

    if (t.dataset.ab428Field !== undefined) {
      _ab428Overrides[t.dataset.ab428Field] = t.value;
      render();
      return;
    }

    if (t.dataset.t1436Field !== undefined) {
      const idx = Number(t.dataset.t1436Row);
      if (_t1436Rows[idx]) {
        _t1436Rows[idx][t.dataset.t1436Field] = t.value;
      }
      render();
      return;
    }

    if (t.dataset.line) {
      setLine(t.dataset.line, t.dataset.field, t.value);
      render();
      return;
    }

    if (t.dataset.component !== undefined) {
      draft.contributions[Number(t.dataset.component)].included = t.checked;
      touch();
      render();
      return;
    }

    if (t.matches('[data-province]')) {
      draft.province = t.value;
      draft.provinceConfirmed = false;
      draft.profileConfirmed = false;
      touch();
    }

    if (t.matches('[data-province-confirmed]')) {
      draft.provinceConfirmed = t.checked;
      touch();
    }

    if (t.matches('[data-profile-confirmed]')) {
      draft.profileConfirmed = t.checked;
      touch();
    }

    if (t.matches('[data-residency]')) {
      draft.residencyNote = t.value;
      touch();
    }

    if (t.matches('[data-other-reviewed]')) {
      draft.otherLinesReviewed = t.checked;
      touch();
    }

    if (t.matches('[data-other-note]')) {
      draft.otherLinesNote = t.value;
      touch();
    }

    if (t.matches('[data-import]')) {
      const obj = JSON.parse(await t.files[0].text());
      const incoming = validateDraft(obj.draft || obj);
      if (!discard()) return;
      draft = incoming;
      revision = 0;
      touch();
      refreshSuggestions();
      message = 'JSON restored as unsaved work. Server revision reset to zero; saving over an existing draft will conflict. Export this copy before loading/merging the server draft.';
    }

    if (t.matches('[data-token-remember]')) {
      rememberToken = t.checked;
      if (rememberToken) {
        if (!token) throw Error('Enter the write token before remembering it.');
        storeToken(token);
      } else {
        storeToken('');
      }
    }

    if (t.matches('[data-family-select]')) {
      const m = getMemberProfile(t.value);
      if (m) await switchTaxpayerProfile(m.id, m.name, draft.year);
      return;
    }

    if (t.dataset.fmTogglePure !== undefined) {
      const m = getMemberProfile(t.dataset.fmTogglePure);
      if (m) {
        m.pureTaxInput = t.checked;
        saveFamilyProfiles();
        if (m.id === draft.taxpayer.id) {
          refreshSuggestions();
          message = (m.pureTaxInput ? 'Enabled' : 'Disabled') + ' pure tax-input mode for ' + m.name + '.';
        }
      }
      render();
      return;
    }

    if (t.matches('[data-fm-name],[data-fm-relation],[data-fm-id],[data-fm-pure]')) {
      return;
    }

    if (!t.matches('[data-token],[data-token-remember],[data-select-year],[data-profile-id],[data-profile-name]')) {
      render();
    }
  } catch (err) {
    message = err.message;
    render();
  }
};
 host.onclick=async e=>{const b=e.target.closest('button[data-action]');if(!b||busy)return;const a=b.dataset.action;try{
 if(a==='toggle-family-manager'){familyManagerOpen=!familyManagerOpen;render();return;}
 if(a==='family-add'){
  const name=String(host.querySelector('[data-fm-name]')?.value||'').trim();
  if(!name)throw Error('Enter a display name for the family member.');
  const rawId=String(host.querySelector('[data-fm-id]')?.value||'').trim();
  const id=slugifyTaxpayerId(rawId||name);
  if(!(/^[a-z0-9][a-z0-9_-]{0,63}$/).test(id))throw Error('Could not build a valid taxpayer ID. Use letters, numbers, dashes, or underscores.');
  const relation=String(host.querySelector('[data-fm-relation]')?.value||'Family member').trim();
  const pureTaxInput=Boolean(host.querySelector('[data-fm-pure]')?.checked);
  const existing=familyProfiles.find(m=>m.id===id);
  if(existing){
   existing.name=name;existing.relation=relation;existing.pureTaxInput=pureTaxInput;
  }else{
   familyProfiles.push({id,name,relation,pureTaxInput});
  }
  saveFamilyProfiles();
  familyManagerOpen=false;
  await switchTaxpayerProfile(id,name,draft.year);
  return;
 }
 if(a==='family-switch'){
  const m=getMemberProfile(b.dataset.memberId);
  if(!m)throw Error('Family member not found.');
  await switchTaxpayerProfile(m.id,m.name,draft.year);
  return;
 }
 if(a==='family-remove'){
  const id=String(b.dataset.memberId||'');
  if(!id||id==='patrick')throw Error('The primary profile cannot be removed.');
  const m=getMemberProfile(id);
  if(!confirm('Remove '+(m?m.name:id)+' from the quick-switch list?\n\nSaved Google Sheets drafts are NOT deleted and can be reopened anytime by adding the same Taxpayer ID.'))return;
  familyProfiles=familyProfiles.filter(x=>x.id!==id);
  saveFamilyProfiles();
  if(draft.taxpayer.id===id){
   const p=familyProfiles[0]||defaultFamilyProfiles()[0];
   await switchTaxpayerProfile(p.id,p.name,draft.year);
   return;
  }
  render();
  return;
 }
 if(a==='line-filter'){lineFilter=b.dataset.filter||'ALL';render();return;}
 if(a==='refresh-fed-prefill'){delete _federalPrefillInFlight['failed:'+draft.year];message='Refreshing '+draft.year+' CRA parameters…';render();const fed=await ensureFederalPrefillForYear(draft.year,true);if(fed){const c1=apply30000Prefill(draft,false);const c2=apply31260Prefill(draft,false);if(c1||c2)touch();message='CRA '+draft.year+' federal parameters refreshed (30000 BPA max $'+Number(fed.bpa).toLocaleString('en-CA')+', 31260 max $'+Number(fed.employmentAmount).toLocaleString('en-CA')+').';}else{message=_federalPrefillError||'Could not load CRA parameters for '+draft.year+'.';}render();return;}
 if(a==='prefill-30000-31260-step4'){if(!get31260MaxForYear(draft.year)||!get30000BpaForYear(draft.year,0)){await ensureFederalPrefillForYear(draft.year,false);}const c1=apply30000Prefill(draft,true);const c2=apply31260Prefill(draft,true);if(c1||c2){touch();message='Applied '+draft.year+' CRA prefill: 30000 = $'+fmt(draft.lines['30000'].amount)+', 31260 = $'+fmt(draft.lines['31260'].amount)+' (marked ENTERED).';}else{message='No CRA parameter changes needed for 30000 / 31260.';}render();return;}
 if(a==='step5-apply-all'){const changed=applyStep5Prefill(draft,true);if(changed){touch();message='Applied calculated Step 5 values (35000, 42000, 42800, 43500) as ENTERED. Review and save draft explicitly.';}else{message='Step 5 values already match the calculated amounts.';}render();return;}
 if(a==='prefill-single'){const code=b.dataset.code;if(code==='48200'){const changed=apply48200Prefill(draft,true);if(changed){touch();message='Line 48200 set to calculated total credits ($'+fmt(draft.lines['48200'].amount)+', marked ENTERED).';}render();return;}if(['35000','42000','42800','43500'].includes(code)){const s5=computeStep5ForDraft_(draft);const val=s5?(code==='35000'?s5.calc35000:code==='42000'?s5.calc42000:code==='42800'?s5.calc42800:s5.calc43500):null;if(val===null||!Number.isFinite(val))throw Error('Load tax parameters first to calculate Line '+code+'.');draft.lines[code]={...emptyLine(),...(draft.lines[code]||{}),amount:val,status:'ENTERED',source:'Auto-calculated ('+code+')',basisHash:'',componentHash:''};touch();message='Line '+code+' set to calculated amount ($'+fmt(val)+', marked ENTERED).';render();return;}if(code==='31200'){const changed=apply31200Prefill(draft,true);if(changed){touch();message='Line 31200 set to T4 box 18 capped EI premiums ($'+fmt(draft.lines['31200'].amount)+', marked ENTERED).';}render();return;}if(code==='32400'){const changed=apply32400Prefill(draft,true);if(changed){touch();message='Line 32400 set to child T2202 transfer ($'+fmt(draft.lines['32400'].amount)+', marked ENTERED).';}render();return;}if(STEP4_ZERO_DEFAULTS[code]){const changed=applyStep4DefaultLine_(draft,code,true);if(changed){touch();message='Line '+code+' set to $0.00 (marked ENTERED — override if applicable).';}render();return;}if(code==='13010'){const changed=apply13010Prefill(draft,true);if(changed){touch();message='Line 13010 set to calculated taxable scholarships ($'+fmt(draft.lines['13010'].amount)+', marked ENTERED).';}render();return;}if(code==='24900'){const changed=apply24900Prefill(draft,true);if(changed){touch();message='Line 24900 set to T4 box 39 + box 41 ($'+fmt(draft.lines['24900'].amount)+', marked ENTERED).';}render();return;}if(code==='25000'){const changed=apply25000Prefill(draft,true);if(changed){touch();message='Line 25000 set to $0.00 (marked ENTERED — override if T5007 applies).';}render();return;}if(code==='26000'){const changed=apply26000Prefill(draft,true);if(changed){touch();message='Line 26000 set to calculated taxable income ($'+fmt(draft.lines['26000'].amount)+', marked ENTERED).';}render();return;}if(!get31260MaxForYear(draft.year)||!get30000BpaForYear(draft.year,0)){await ensureFederalPrefillForYear(draft.year,false);}const changed=code==='30000'?apply30000Prefill(draft,true):code==='31260'?apply31260Prefill(draft,true):false;if(changed){touch();message='Line '+code+' set to '+draft.year+' CRA amount ($'+fmt(draft.lines[code].amount)+', marked ENTERED).';}render();return;}
 if(a==='step2-calc'){const v=b.dataset.calc;if(!['none','income','cpp','rental','employment','t1436','med','sched9','foreign','ab428','all'].includes(v))throw Error('Invalid calculator.');step2CalcView=v;if(['income','cpp','rental','employment'].includes(v))forms5Tab=v;render();return;}
 if(a==='open-med'){draft.step=2;step2CalcView='med';touch();render();host.querySelector('#med-worksheet')?.scrollIntoView?.({block:'start',behavior:'smooth'});return;}
 if(a==='med-add'){_medRows.push({patient:draft.taxpayer.id,date:'',label:'',amount:'',included:true});saveMedRows_(draft);render();return;}
 if(a==='med-remove'){_medRows.splice(Number(b.dataset.index),1);if(!_medRows.length)_medRows.push({patient:draft.taxpayer.id,date:'',label:'',amount:'',included:true});saveMedRows_(draft);render();return;}
 if(a==='med-zero'){if(!confirm('Set '+draft.taxpayer.name+'\'s Line 33200 (Medical expenses) to $0.00 / NOT APPLICABLE?\n\nThe shared family medical list will be kept intact so the other spouse can claim it.'))return;draft.lines['33200']={...emptyLine(),...(draft.lines['33200']||{}),amount:0,status:'NA',source:'Medical expenses worksheet — none claimed on this return',note:'Total claimed on this return $0.00 (shared family receipts retained).',basisHash:'',componentHash:''};touch();message='Line 33200 set to $0.00 (ZERO / NOT APPLICABLE). Shared family list preserved.';render();return;}
 if(a==='med-apply'){const x=medCompute_(draft);const items=_medRows.filter(r=>r.included!==false&&Number(String(r.amount||'').replace(/,/g,''))>0).map(r=>(r.date?r.date+' ':'')+(r.patient?'['+medPatientName_(r.patient).replace(/[\[\];|]/g,'')+'] ':'')+(String(r.label||'Expense').replace(/[;|]/g,', ').trim())+': $'+fmt(Number(String(r.amount).replace(/,/g,''))));if(!confirm('REPLACE '+draft.taxpayer.name+'\'s Line 33200 (Allowable medical expenses) with CAD '+fmt(x.allowable33200)+'?\n\nTotal eligible (Box 85 + included family receipts): CAD '+fmt(x.totalExpenses)+'\nThreshold deducted: CAD '+fmt(x.threshold)+' (lesser of '+(x.rate*100).toFixed(1)+'% of 23600 [$'+fmt(x.pctThreshold)+'] or cap [$'+fmt(x.cap)+'])\nAllowable claim (Line 33200): CAD '+fmt(x.allowable33200)+'\n\nStatus becomes ENTERED (not CONFIRMED). Save draft explicitly.'))return;const noteBase='Total $'+fmt(x.totalExpenses)+' (T4 b85 $'+fmt(x.t4Box85)+' + receipts $'+fmt(x.manualTotal)+') − threshold $'+fmt(x.threshold)+' = $'+fmt(x.allowable33200);const note=items.length?(noteBase+' | '+items.join('; ')).slice(0,5900):noteBase;draft.lines['33200']={...emptyLine(),...(draft.lines['33200']||{}),amount:x.allowable33200,status:'ENTERED',source:'Shared family medical worksheet ('+draft.year+')',note,basisHash:'',componentHash:''};saveMedRows_(draft);touch();message='Line 33200 set to CAD '+fmt(x.allowable33200)+' (ENTERED). Save draft explicitly.';render();return;}
 if(a==='open-sched9'){draft.step=2;step2CalcView='sched9';touch();render();host.querySelector('#sched9-worksheet')?.scrollIntoView?.({block:'start',behavior:'smooth'});return;}
 if(a==='s9-add'){_sched9Rows.push({label:'',amount:''});render();return;}
 if(a==='s9-remove'){_sched9Rows.splice(Number(b.dataset.index),1);if(!_sched9Rows.length)_sched9Rows.push({label:'',amount:''});render();return;}
 if(a==='s9-zero'){if(!confirm('Set Line 34900 (Donations and gifts) to $0.00 / NOT APPLICABLE?'))return;draft.lines['34900']={...emptyLine(),...(draft.lines['34900']||{}),amount:0,status:'NA',source:'Schedule 9 — no donations claimed',note:'Eligible claimed $0.00.',basisHash:'',componentHash:''};touch();message='Line 34900 set to $0.00 (ZERO / NOT APPLICABLE). Save draft to persist.';render();return;}
 if(a==='s9-apply'){const x=sched9Compute_(draft);if(!confirm('REPLACE Line 34900 (Federal donations tax credit) with CAD '+fmt(x.fedCredit)+'?\n\nEligible claimed (Schedule 9 L13): CAD '+fmt(x.eligibleClaimed)+'\nFirst $'+x.firstAmount+' × '+(x.lowRate*100).toFixed(2)+'% = $'+fmt(x.lowCredit)+'\nNext $'+fmt(x.midPart)+' × '+(x.highRate*100).toFixed(2)+'% = $'+fmt(x.midCredit)+(x.topPart>0?'\nTop $'+fmt(x.topPart)+' × '+(x.topRate*100).toFixed(2)+'% = $'+fmt(x.topCredit):'')+'\nAB428 preview (60%/21%): CAD '+fmt(x.abCredit)+'\n\nStatus becomes ENTERED (not CONFIRMED). Save draft explicitly.'))return;draft.lines['34900']={...emptyLine(),...(draft.lines['34900']||{}),amount:x.fedCredit,status:'ENTERED',source:'Schedule 9 worksheet ('+draft.year+')',note:'Eligible claimed $'+fmt(x.eligibleClaimed)+' (T4 b46 $'+fmt(x.empDonations)+' + receipts $'+fmt(x.manualDonations)+(x.carryforward?' + c/f $'+fmt(x.carryforward):'')+') → Fed credit $'+fmt(x.fedCredit)+'; AB428 preview $'+fmt(x.abCredit)+'.',basisHash:'',componentHash:''};touch();message='Line 34900 set to CAD '+fmt(x.fedCredit)+' (ENTERED; AB428 eligible base $'+fmt(x.eligibleClaimed)+'). Save draft explicitly.';render();return;}
 if(a==='open-ab428'){draft.step=2;step2CalcView='ab428';touch();render();host.querySelector('#ab428-worksheet')?.scrollIntoView?.({block:'start',behavior:'smooth'});return;}
 if(a==='ab428-apply'){const x=ab428Compute_(draft);if(!x.ready)throw Error(x.reason);if(!confirm('REPLACE Line 42800 (Alberta provincial tax) with CAD '+fmt(x.final42800)+'?\n\nTax on income: CAD '+fmt(x.taxOnIncome)+'\nNon-refundable credits: CAD '+fmt(x.totalNonRefCredits)+'\nAB dividend credit (L63): CAD '+fmt(x.ab63)+'\nAB428 L68: CAD '+fmt(x.ab68)+'\nT2036 foreign credit: CAD '+fmt(x.t2036Credit)+'\nOther AB credits: CAD '+fmt(x.otherCredits)+'\n\nStatus becomes ENTERED (not CONFIRMED). Save draft explicitly.'))return;draft.lines['42800']={...emptyLine(),...(draft.lines['42800']||{}),amount:x.final42800,status:'ENTERED',source:'AB428 worksheet ('+draft.year+')',note:'Tax $'+fmt(x.taxOnIncome)+' − NRC $'+fmt(x.totalNonRefCredits)+' − DivC(L63) $'+fmt(x.ab63)+' = L68 $'+fmt(x.ab68)+' − T2036 $'+fmt(x.t2036Credit)+(x.otherCredits?' − Other $'+fmt(x.otherCredits):'')+' = $'+fmt(x.final42800)+'.',basisHash:'',componentHash:''};touch();message='Line 42800 set to CAD '+fmt(x.final42800)+' (ENTERED). Review and save draft explicitly.';render();return;}
 if(a==='ab428-sync-t2036'){const x=ab428Compute_(draft);if(!x.ready)throw Error(x.reason);draft.foreignTax=draft.foreignTax||freshForeign25();draft.foreignTax.ab63=x.ab63;draft.foreignTax.ab68=x.ab68;draft.foreignTax.provisionalAbDividendCredit=x.ab63;draft.foreignTax.scope=false;draft.foreignTax.reviewed=false;touch();message='Copied AB428 L63 ($'+fmt(x.ab63)+') and L68 ($'+fmt(x.ab68)+') into T2209 / T2036. Review checkboxes before applying.';render();return;}
 if(a==='open-t1436'){draft.step=2;step2CalcView='t1436';touch();render();host.querySelector('#t1436-worksheet')?.scrollIntoView?.({block:'start',behavior:'smooth'});return;}
 if(a==='t1436-add'){_t1436Rows.push({period:String(Math.max(2021,draft.year-1)),amount:''});render();return;}
 if(a==='t1436-remove'){const idx=Number(b.dataset.index);_t1436Rows.splice(idx,1);if(!_t1436Rows.length)_t1436Rows.push({period:String(Math.max(2021,draft.year-1)),amount:''});render();return;}
 if(a==='t1436-zero'){if(!confirm('Set Line 25300 (Net capital losses of other years) to $0.00 / NOT APPLICABLE?'))return;draft.lines['25300']={...emptyLine(),...(draft.lines['25300']||{}),amount:0,status:'NA',source:'T1436 — no prior-year net capital losses claimed',basisHash:'',componentHash:''};touch();message='Line 25300 set to $0.00 (ZERO / NOT APPLICABLE). Save draft to persist.';render();return;}
 if(a==='t1436-apply'){const x=t1436Compute_(draft);if(!x.details.length)throw Error('Enter at least one unapplied net capital loss amount first.');const summary=x.details.map(d=>d.period+': $'+fmt(d.raw)+(d.factor!==1?' → $'+fmt(d.adjusted):'')).join(', ');if(!confirm('REPLACE Line 25300 with CAD '+fmt(x.suggestedClaim)+'?\n\nAdjusted loss pool: CAD '+fmt(x.adjustedPool)+'\nLine 12700 cap: CAD '+fmt(x.line12700)+'\nRemaining carryforward: CAD '+fmt(x.remaining)+'\nBreakdown: '+summary+'\n\nStatus becomes ENTERED (not CONFIRMED). Save draft explicitly.'))return;draft.lines['25300']={...emptyLine(),...(draft.lines['25300']||{}),amount:x.suggestedClaim,status:'ENTERED',source:'T1436 net capital loss carryforward ('+draft.year+')',note:'Applied $'+fmt(x.suggestedClaim)+' of $'+fmt(x.adjustedPool)+' adjusted loss(es) ['+summary+'] against Line 12700 ($'+fmt(x.line12700)+'). Remaining carryforward ≈ $'+fmt(x.remaining)+'.',basisHash:'',componentHash:''};touch();message='Line 25300 set to CAD '+fmt(x.suggestedClaim)+' (ENTERED). Review T2209 / Line 26000 and save the draft.';render();return;}
 if(a==='open-foreign'){draft.step=2;step2CalcView='foreign';touch();render();host.querySelector('#foreign-tax-v2')?.scrollIntoView?.({block:'start',behavior:'smooth'});return;}
 if(a==='family-summary-tab'){familySummaryView=true;render();loadAllFamilyDrafts_(false);return;}
 if(a==='family-summary-refresh'){await loadAllFamilyDrafts_(true);return;}
 if(a==='family-summary-filter'){familySummaryFilter=b.dataset.filter||'ALL';render();return;}
 if(a==='family-summary-csv'){
  const q=v=>'"'+String(v??'').replace(/^[=+@\t\r\n-]/,"'$&").replace(/"/g,'""')+'"';
  const members=familyProfiles.map(m=>({m,entry:getMemberDraftForSummary_(m)}));
  const hdr=['Line','Description',...members.map(({m})=>m.name),'Family Total'];
  const csvRows=[hdr,...LINES.map(([c,l])=>{
   let sum=0,any=false;
   const vals=members.map(({entry})=>{const amt=entry.draft?.lines?.[c]?.amount;if(amt!==null&&amt!==undefined&&Number.isFinite(Number(amt))){sum+=Number(amt);any=true;return Number(amt).toFixed(2);}return '';});
   return [c,l,...vals,any?sum.toFixed(2):''];
  })];
  download('T1_Family_Summary_'+draft.year+'.csv','\uFEFF'+csvRows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8;');
  return;
 }
 if(a==='open-schedule'){familySummaryView=false;draft.step=1;draft.investmentTab=8;touch();}if(a==='step'){familySummaryView=false;draft.step=Number(b.dataset.index);touch();}if(a==='next'||a==='back'){familySummaryView=false;draft.step=Math.max(0,Math.min(6,draft.step+(a==='next'?1:-1)));touch();}
 if(a==='switch'){const id=host.querySelector('[data-profile-id]').value.trim().toLowerCase(),name=host.querySelector('[data-profile-name]').value.trim(),year=Number(host.querySelector('[data-select-year]').value);await switchTaxpayerProfile(id,name,year);return;}
 if(a==='refresh'){refreshSuggestions();message='Investment suggestions refreshed; saved amounts were not overwritten.';}
if(a==='forget'){
 token='';
 rememberToken=false;
 storeToken('');
 message='Token forgotten from this browser.';
}
 if(a==='include'){const g=candidates[Number(b.dataset.index)];if(!g||g.missing||snapshot?.dividendError)throw Error('Candidate has unavailable amounts.');if(!confirm('Include/update '+g.account+' gross amount '+fmt(g.amount)+' CAD as a line 12100 component?\n\nConfirm that ALL listed distributions in this group are taxable foreign investment income, not return of capital, Canadian dividends or another income type. Otherwise cancel and add only the supported amount manually.'))return;const component={id:g.id,label:'HSBC / '+g.account+' — user-classified foreign investment income',kind:'HSBC',account:g.account,amount:g.amount,snapshot:g.snapshot,included:true},i=draft.contributions.findIndex(c=>c.id===g.id);if(i<0)draft.contributions.push(component);else draft.contributions[i]=component;touch();}
 if(a==='component'){const label=prompt('Component label, e.g. IBKR T5 foreign income or bank interest:');if(!label)return;const raw=prompt('CAD amount (use the relevant income amount, not withholding):');if(raw===null)return;const amount=parseMoney(raw);if(amount===null)throw Error('Amount is required.');draft.contributions.push({id:'manual:'+Date.now()+':'+Math.random().toString(36).slice(2,8),label,kind:'MANUAL',account:'',amount,snapshot:'',included:true});touch();}
 if(a==='remove-component'){if(confirm('Remove this component from the draft? Imported records remain unchanged.')){draft.contributions.splice(Number(b.dataset.index),1);touch();}}
 if(a==='components-to-line'){const chosen=draft.contributions.filter(c=>c.included&&componentTarget(c)==='12100');if(!chosen.length)throw Error('Select at least one component.');if(staleComponents(draft,candidates,!!snapshot).length)throw Error('Refresh/review stale HSBC components first.');if(!confirm('Replace the WHOLE line 12100 draft amount with the included component subtotal? Existing amounts are not added. Ensure IBKR slips, bank interest and other relevant sources are included before confirming this line.'))return;draft.lines['12100']={...emptyLine(),amount:Math.round(chosen.reduce((s,c)=>s+c.amount,0)*100)/100,status:'ENTERED',source:'Accepted component subtotal; verify all sources are included',componentHash:componentHash(draft)};touch();}
 if(a==='refund'){const f=refundSuggestions(draft);if(!f)throw Error('Confirm non-negative amounts on lines 43500 and 48200 first.');if(!confirm('Replace the refund and balance-owing draft lines with arithmetic based on confirmed payable/credits totals? This does not calculate tax payable.'))return;for(const c of ['48400','48500'])draft.lines[c]={...emptyLine(),amount:f[c],status:'ENTERED',source:'Arithmetic: confirmed lines 43500 and 48200',basisHash:refundBasis(draft)};touch();}
 if(a==='save'||a==='load'){if(a==='load'&&!discard())return;if(a==='save'){validateDraft(draft);if(!confirm('Save this private T1 draft to the dedicated T1_Drafts / T1_Audit sheets?\n'+draft.taxpayer.name+' / '+draft.year))return;}busy=true;host.querySelectorAll('button,input,select,textarea').forEach(t=>t.disabled=true);try{const result=await request(a==='save'?'saveT1PreparationDraft':'getT1PreparationDraft');if(a==='load'){if(result.draft){draft=validateDraft(result.draft);loadMedRows_(draft,true);refreshSuggestions();dirty=false;message='Server draft loaded.';}else{dirty=true;message='No server draft exists. Current in-memory draft retained; save to create it.';}}else{dirty=false;message='Draft saved to Google Sheets.';}revision=result.revision||0;}finally{busy=false;}}
 if(a==='json'){download('T1_'+draft.taxpayer.id+'_'+draft.year+'.json',JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),scope:'Draft preparation worksheet; not filed or tax-certified',draft,serverRevision:revision,checks:warnings()},null,2),'application/json');}
 if(a==='csv'){const q=v=>'"'+String(v??'').replace(/^[=+@\t\r\n-]/,"'$&").replace(/"/g,'""')+'"',rows=[['Taxpayer','Year','Province','Line','Description','CAD','Status','Source','Note'],...LINES.map(([c,l])=>[draft.taxpayer.name,draft.year,draft.province,c,l,draft.lines[c]?.amount??'',statusOf(draft,c,candidates,!!snapshot,snapshot),draft.lines[c]?.source||'',draft.lines[c]?.note||''])];download('T1_'+draft.taxpayer.id+'_'+draft.year+'.csv','\uFEFF'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8;');}
 if(a==='print'){draft.step=6;render();window.print();return;}render();
 }catch(err){busy=false;message=err.message+(a==='save'?' If the response was lost, export your draft and load server state before retrying.':'');render();}};

window.addEventListener('t1-investment-data-ready',()=>{
  refreshSuggestions();
  delete _federalPrefillInFlight['failed:'+draft.year];
  ensureFederalPrefillForYear(draft.year,false);
  autoLoadServerDraft();
}); 
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();