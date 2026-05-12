(function(){'use strict';
var $=function(id){return document.getElementById(id);};
var formType='lesson',formId='',hasSig=false,pending=null,timer=null,lastSavedId='',waiverScrolled=false;
var fields=['firstName','lastName','email','phone','dob','nationality','returnClient','guardianName','guardianPhone','guardianEmail','emergencyName','emergencyPhone','activity','lessonDate','medical','voucherCode','voucherValue','voucherOrder','voucherStaff','voucherNotes','rentalIdType','rentalIdRef','wetsuitSize','boardSize','kiteSize','harnessSize','equipmentNotes'];
var countries=['South Africa','United Kingdom','United States','Germany','Netherlands','France','Spain','Italy','Portugal','Sweden','Norway','Denmark','Switzerland','Austria','Belgium','Ireland','Australia','New Zealand','Canada','Brazil','Argentina','Namibia','Botswana','Zimbabwe','Mozambique','Kenya','India','China','Japan','South Korea','Other'];
function text(id,v){var e=$(id);if(e)e.textContent=v;}function val(id,v){var e=$(id);if(e)e.value=v;}function waiver(){return $('officialWaiver').value;}function html(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}function toast(m){var t=$('toast');t.textContent=m;t.style.display='block';setTimeout(function(){t.style.display='none';},2500);}function lines(id){return ($(id).value||'').split(String.fromCharCode(10)).map(function(x){return x.trim();}).filter(Boolean);}function opts(k){try{return JSON.parse(localStorage.getItem(k)||'[]');}catch(e){return[];}}function fill(id,arr,ph){var s=$(id);if(!s)return;s.innerHTML='<option value="">'+html(ph)+'</option>'+arr.map(function(x){return '<option>'+html(x)+'</option>';}).join('');}
function defaults(){if(!localStorage.getItem('ck_password'))localStorage.setItem('ck_password','admin123');if(!localStorage.getItem('ck_lesson_waiver_text'))localStorage.setItem('ck_lesson_waiver_text',waiver());if(!localStorage.getItem('ck_rental_waiver_text'))localStorage.setItem('ck_rental_waiver_text',waiver());if(!localStorage.getItem('ck_lesson_waiver_version'))localStorage.setItem('ck_lesson_waiver_version','v1.0 - May 2026');if(!localStorage.getItem('ck_rental_waiver_version'))localStorage.setItem('ck_rental_waiver_version','v1.0 - May 2026');if(!localStorage.getItem('ck_timeout_minutes'))localStorage.setItem('ck_timeout_minutes','5');var d={ck_rental_id_types:['ID document','Passport','Drivers licence','Other'],ck_wetsuit_sizes:['XS','S','M','L','XL','XXL'],ck_board_sizes:['125cm','130cm','135cm','138cm','140cm','145cm','Twin tip','Directional','Foil board'],ck_kite_sizes:['5m','6m','7m','8m','9m','10m','11m','12m','14m'],ck_harness_sizes:['XS','S','M','L','XL'],ck_extra_rental_options:['Pump','Bar','Leash','Helmet','Impact vest','Wetsuit','Harness','Board','Kite']};Object.keys(d).forEach(function(k){if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(d[k]));});}
function populate(){fill('nationality',countries,'Select nationality');fill('rentalIdType',opts('ck_rental_id_types'),'Select ID type');fill('wetsuitSize',opts('ck_wetsuit_sizes'),'Select size');fill('boardSize',opts('ck_board_sizes'),'Select board size');fill('kiteSize',opts('ck_kite_sizes'),'Select kite size');fill('harnessSize',opts('ck_harness_sizes'),'Select size');}
function settingsFields(){val('lessonWaiverTextSetting',localStorage.getItem('ck_lesson_waiver_text')||waiver());val('rentalWaiverTextSetting',localStorage.getItem('ck_rental_waiver_text')||waiver());val('lessonWaiverVersionSetting',localStorage.getItem('ck_lesson_waiver_version')||'v1.0 - May 2026');val('rentalWaiverVersionSetting',localStorage.getItem('ck_rental_waiver_version')||'v1.0 - May 2026');val('idTypeOptionsSetting',opts('ck_rental_id_types').join('\n'));val('wetsuitOptionsSetting',opts('ck_wetsuit_sizes').join('\n'));val('boardOptionsSetting',opts('ck_board_sizes').join('\n'));val('kiteOptionsSetting',opts('ck_kite_sizes').join('\n'));val('harnessOptionsSetting',opts('ck_harness_sizes').join('\n'));val('extraRentalOptionsSetting',opts('ck_extra_rental_options').join('\n'));}
function updateWaiver(){text('waiverText',localStorage.getItem(formType==='rental'?'ck_rental_waiver_text':'ck_lesson_waiver_text')||waiver());waiverScrolled=false;updateWaiverNotice();}


function toggleVoucherFields(){var on=$('voucherRedeemed')&&$('voucherRedeemed').checked;$('voucherFields').classList.toggle('show',!!on);progress();}
function voucherRecordFromForm(d){if(!d.voucherRedeemed)return null;return {voucherRecordId:'VCH-'+d.formId,formId:d.formId,redeemedAt:d.signedAt,clientName:((d.firstName||'')+' '+(d.lastName||'')).trim(),email:d.email||'',phone:d.phone||'',voucherCode:d.voucherCode||'',voucherValue:d.voucherValue||'',voucherOrder:d.voucherOrder||'',voucherStaff:d.voucherStaff||'',voucherNotes:d.voucherNotes||'',activity:d.activity||'',lessonDate:d.lessonDate||''};}
function saveVoucherRecord(d){var vr=voucherRecordFromForm(d);if(!vr)return;var list=JSON.parse(localStorage.getItem('ck_voucher_records')||'[]');list.unshift(vr);localStorage.setItem('ck_voucher_records',JSON.stringify(list));}
function renderVoucherRecords(){var box=$('voucherRecordList');if(!box)return;var q=($('searchInput').value||'').toLowerCase();var list=JSON.parse(localStorage.getItem('ck_voucher_records')||'[]').filter(function(v){return [v.voucherRecordId,v.formId,v.clientName,v.email,v.phone,v.voucherCode,v.voucherOrder,v.voucherValue].join(' ').toLowerCase().indexOf(q)>-1;});box.innerHTML=list.length?list.map(function(v){return '<div class=\"record\"><div><strong>'+html(v.voucherRecordId)+' · '+html(v.clientName||'Unknown client')+'</strong><br><small>Voucher: '+html(v.voucherCode||'Not entered')+' · '+html(v.voucherValue||'')+' · Form: '+html(v.formId)+'</small></div><div class=\"record-actions\"><button class=\"outline print-btn\" data-id=\"'+html(v.formId)+'\">Open Form</button></div></div>';}).join(''):'<p class=\"hint\">No voucher redemptions saved yet.</p>';box.querySelectorAll('.print-btn').forEach(function(b){b.onclick=function(){printRecord(b.dataset.id);};});}
function exportVoucherData(){var a=document.createElement('a'),blob=new Blob([localStorage.getItem('ck_voucher_records')||'[]'],{type:'application/json'});a.href=URL.createObjectURL(blob);a.download='constantly-kiting-voucher-redemptions.json';a.click();URL.revokeObjectURL(a.href);}

function currentWaiverVersion(){return localStorage.getItem(formType==='rental'?'ck_rental_waiver_version':'ck_lesson_waiver_version')||'v1.0 - May 2026';}
function updateWaiverNotice(){var n=$('waiverReadNotice');if(!n)return;n.textContent=waiverScrolled?'Waiver reviewed. You may now accept the terms.':'Please scroll to the bottom of the waiver before accepting.';n.classList.toggle('done',waiverScrolled);}
function checkWaiverScroll(){var w=$('waiverText');if(!w)return;if(w.scrollHeight<=w.clientHeight+8){waiverScrolled=true;}else if(w.scrollTop+w.clientHeight>=w.scrollHeight-12){waiverScrolled=true;}updateWaiverNotice();progress();}
function instructorOn(){return $('instructorMode')&&$('instructorMode').checked;}
function findRecord(id){return JSON.parse(localStorage.getItem('ck_records')||'[]').find(function(x){return x.formId===id;});}
function fillClientFromRecord(r){['firstName','lastName','email','phone','dob','nationality','returnClient','guardianName','guardianPhone','guardianEmail','emergencyName','emergencyPhone','medical'].forEach(function(f){if($(f)&&r[f]!=null)$(f).value=r[f];});$('returnClient').value='Yes';$('voucherRedeemed').checked=false;['voucherCode','voucherValue','voucherOrder','voucherStaff','voucherNotes'].forEach(function(f){if($(f))$(f).value='';});toggleVoucherFields();checkMinor();progress();toast('Client details autofilled.');}
function searchRepeatClients(){var q=($('repeatClientSearch').value||'').toLowerCase().trim(),box=$('repeatClientResults');if(!box)return;if(q.length<2){box.innerHTML='';return;}var rec=JSON.parse(localStorage.getItem('ck_records')||'[]'),seen={},matches=[];rec.forEach(function(r){var key=(r.email||r.phone||((r.firstName||'')+(r.lastName||''))).toLowerCase();var hay=[r.firstName,r.lastName,r.email,r.phone].join(' ').toLowerCase();if(!seen[key]&&hay.indexOf(q)>-1){seen[key]=1;matches.push(r);}});matches=matches.slice(0,5);box.innerHTML=matches.length?matches.map(function(r){var name=((r.firstName||'')+' '+(r.lastName||'')).trim();return '<div class=\"repeat-result\"><div><strong>'+html(name||'Unnamed client')+'</strong><br><small>'+html(r.email||'')+' · '+html(r.phone||'')+'</small></div><button class=\"outline autofill-client\" data-id=\"'+html(r.formId)+'\">Autofill</button></div>';}).join(''):'<p class=\"hint\">No matching previous client found.</p>';box.querySelectorAll('.autofill-client').forEach(function(b){b.onclick=function(){var r=findRecord(b.dataset.id);if(r)fillClientFromRecord(r);};});}
function shareMessage(r){var name=((r.firstName||'')+' '+(r.lastName||'')).trim();return 'Hi '+(r.firstName||name||'there')+', your Constantly Kiting indemnity form '+r.formId+' has been completed. Waiver version: '+(r.waiverVersion||'')+'. Please keep this reference for your records. If you would like a PDF copy, please ask reception to print or save one for you.';}
function sendWhatsApp(id){var r=findRecord(id||lastSavedId);if(!r){toast('No saved form selected.');return;}window.open('https://wa.me/?text='+encodeURIComponent(shareMessage(r)),'_blank');}
function emailClient(id){var r=findRecord(id||lastSavedId);if(!r){toast('No saved form selected.');return;}var subject='Constantly Kiting indemnity form '+r.formId;var body=shareMessage(r)+'%0D%0DTo save a PDF copy, please use the Print / Save PDF option at reception.';window.location.href='mailto:'+encodeURIComponent(r.email||'')+'?subject='+encodeURIComponent(subject)+'&body='+body;}
function newId(){var d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0'),p=formType==='rental'?'CKR':'CKL',key='ck_counter_'+p+'_'+y+m+day,n=Number(localStorage.getItem(key)||'0')+1;formId=p+'-'+y+m+day+'-'+String(n).padStart(4,'0');text('formId',formId);}function updateHero(){var isRental=formType==='rental';text('heroTitle',isRental?'Rental Indemnity':'Lessons Indemnity');text('heroTypeIcon',isRental?'🏄':'🪁');}
function animateHero(){var h=$('heroBar');h.classList.add('switching');setTimeout(function(){h.classList.remove('switching');},220);}
function setType(t){if(formType!==t){animateHero();}formType=t;$('lessonBtn').classList.toggle('selected',t==='lesson');$('rentalBtn').classList.toggle('selected',t==='rental');$('rentalCard').classList.toggle('show',t==='rental');$('activity').value=t==='rental'?'Kitesurfing rental':'Kitesurfing lesson';updateHero();updateWaiver();newId();progress();}
function minor(){var v=$('dob').value;if(!v)return false;var d=new Date(v),now=new Date(),a=now.getFullYear()-d.getFullYear(),m=now.getMonth()-d.getMonth();if(m<0||(m===0&&now.getDate()<d.getDate()))a--;return a<18;}function checkMinor(){$('guardian').classList.toggle('show',minor());}
function progress(){var req=['firstName','lastName','email','phone','emergencyName','emergencyPhone','lessonDate','nationality','returnClient'];if(minor())req.push('guardianName','guardianPhone');if(formType==='rental')req.push('rentalIdType','wetsuitSize','boardSize','kiteSize');if($('voucherRedeemed')&&$('voucherRedeemed').checked)req.push('voucherCode');var done=req.filter(function(id){return $(id)&&$(id).value;}).length;if($('acceptTerms').checked)done++;if($('confirmInfo').checked)done++;if($('confirmAge').checked)done++;if(hasSig)done++;if(waiverScrolled)done++;var p=Math.round(done/(req.length+5)*100);text('progressText',p+'%');$('progressFill').style.width=p+'%';}
function sig(){var c=$('signature'),ctx=c.getContext('2d'),drawing=false;ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#4b0710';function pt(e){var r=c.getBoundingClientRect(),t=e.touches?e.touches[0]:e;return{x:(t.clientX-r.left)/r.width*c.width,y:(t.clientY-r.top)/r.height*c.height};}function start(e){e.preventDefault();drawing=true;var p=pt(e);ctx.beginPath();ctx.moveTo(p.x,p.y);}function move(e){if(!drawing)return;e.preventDefault();var p=pt(e);ctx.lineTo(p.x,p.y);ctx.stroke();hasSig=true;progress();}function stop(){drawing=false;}c.addEventListener('mousedown',start);c.addEventListener('mousemove',move);window.addEventListener('mouseup',stop);c.addEventListener('touchstart',start,{passive:false});c.addEventListener('touchmove',move,{passive:false});c.addEventListener('touchend',stop);}function clearSig(){var c=$('signature');c.getContext('2d').clearRect(0,0,c.width,c.height);hasSig=false;progress();}
function collect(){var data={formId:formId,formType:formType,signedAt:new Date().toISOString(),signature:$('signature').toDataURL('image/png'),marketing:$('marketing').checked,voucherRedeemed:$('voucherRedeemed').checked,acceptTerms:$('acceptTerms').checked,confirmInfo:$('confirmInfo').checked,confirmAge:$('confirmAge').checked,isMinor:minor(),waiverText:localStorage.getItem(formType==='rental'?'ck_rental_waiver_text':'ck_lesson_waiver_text'),waiverVersion:currentWaiverVersion(),instructorMode:instructorOn()};fields.forEach(function(f){if($(f))data[f]=$(f).value;});return data;}function valid(d){var req=['firstName','lastName','email','phone','nationality','returnClient','emergencyName','emergencyPhone','lessonDate'];if(minor())req.push('guardianName','guardianPhone');if(formType==='rental')req.push('rentalIdType','wetsuitSize','boardSize','kiteSize');if($('voucherRedeemed').checked)req.push('voucherCode');for(var i=0;i<req.length;i++){if(!d[req[i]]){toast('Please complete all required fields.');return false;}}if(!waiverScrolled){toast('Please scroll to the bottom of the waiver before accepting.');return false;}if(!d.acceptTerms||!d.confirmInfo||!d.confirmAge){toast('Please accept the indemnity confirmations.');return false;}if(!hasSig){toast('Please add the client signature.');return false;}return true;}function save(){var d=collect();if(!valid(d))return;var dateKey=d.formId.split('-')[1],p=d.formType==='rental'?'CKR':'CKL';localStorage.setItem('ck_counter_'+p+'_'+dateKey,String(Number(d.formId.split('-')[2])));var rec=JSON.parse(localStorage.getItem('ck_records')||'[]');rec.unshift(d);localStorage.setItem('ck_records',JSON.stringify(rec));saveVoucherRecord(d);renderRecords();lastSavedId=d.formId;text('savedId',d.formId);reset();showSuccess();}
function reset(){fields.forEach(function(f){if($(f))$(f).value='';});$('lessonDate').valueAsDate=new Date();['marketing','voucherRedeemed','acceptTerms','confirmInfo','confirmAge'].forEach(function(id){$(id).checked=false;});toggleVoucherFields();populate();clearSig();checkMinor();waiverScrolled=false;updateWaiverNotice();newId();progress();}
function clearCurrentForm(){
  if(!confirm('Clear this form and start again? Saved records will not be affected.'))return;
  reset();
  toast('Form cleared.');
  window.scrollTo({top:0,behavior:'smooth'});
}

function nav(id){['navForm','navRecords','navSettings'].forEach(function(n){$(n).classList.remove('active');});$(id).classList.add('active');}function showForm(){
$('heroBar').classList.remove('hide');
$('progressBar').classList.remove('hide');$('success').classList.remove('show');$('records').classList.remove('show');$('settings').classList.remove('show');$('printArea').classList.remove('preview');$('printArea').innerHTML='';$('formScreen').classList.remove('hide');nav('navForm');}function showSuccess(){
$('heroBar').classList.add('hide');
$('progressBar').classList.add('hide');$('formScreen').classList.add('hide');$('records').classList.remove('show');$('settings').classList.remove('show');$('success').classList.add('show');nav('navForm');window.scrollTo({top:0,behavior:'smooth'});}function ask(area){pending=area;$('passwordInput').value='';$('passwordModal').classList.add('show');}function closeModal(){$('passwordModal').classList.remove('show');pending=null;}function unlock(){if($('passwordInput').value!==localStorage.getItem('ck_password')){toast('Incorrect password.');return;}$('passwordModal').classList.remove('show');pending==='settings'?showSettings():showRecords();}function showRecords(){
$('heroBar').classList.add('hide');
$('progressBar').classList.add('hide');$('formScreen').classList.add('hide');$('success').classList.remove('show');$('settings').classList.remove('show');$('printArea').classList.remove('preview');$('records').classList.add('show');nav('navRecords');renderRecords();}function showSettings(){
$('heroBar').classList.add('hide');
$('progressBar').classList.add('hide');$('formScreen').classList.add('hide');$('success').classList.remove('show');$('records').classList.remove('show');$('printArea').classList.remove('preview');$('settings').classList.add('show');nav('navSettings');settingsFields();}

function selectedRecordIds(){
  return Array.prototype.slice.call(document.querySelectorAll('.record-check:checked')).map(function(x){return x.value;});
}
function downloadJson(filename,data){
  var a=document.createElement('a');
  var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  a.href=URL.createObjectURL(blob);
  a.download=filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
function backupPayload(records){
  return {
    app:'Constantly Kiting Indemnity App',
    backupVersion:'2.3-clean',
    exportedAt:new Date().toISOString(),
    recordCount:records.length,
    records:records
  };
}
function allRecords(){
  try{return JSON.parse(localStorage.getItem('ck_records')||'[]');}
  catch(e){return [];}
}
function saveAllRecords(records){
  localStorage.setItem('ck_records',JSON.stringify(records||[]));
}
function exportAllRecords(){
  var records=allRecords();
  downloadJson('constantly-kiting-indemnity-records-backup.json',backupPayload(records));
  toast('All records downloaded.');
}
function exportSelectedRecords(){
  var ids=selectedRecordIds();
  if(!ids.length){toast('Please tick at least one record first.');return;}
  var records=allRecords().filter(function(r){return ids.indexOf(r.formId)>-1;});
  downloadJson('constantly-kiting-selected-indemnity-records.json',backupPayload(records));
  toast('Ticked records downloaded.');
}
function mergeImportedRecords(imported){
  var existing=allRecords();
  var map={};
  existing.concat(imported).forEach(function(r){
    if(r&&r.formId)map[r.formId]=r;
  });
  var merged=Object.keys(map).map(function(k){return map[k];}).sort(function(a,b){
    return String(b.signedAt||'').localeCompare(String(a.signedAt||''));
  });
  saveAllRecords(merged);
  return {before:existing.length,imported:imported.length,after:merged.length};
}
function importRecordsFromFile(file){
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(){
    try{
      var data=JSON.parse(reader.result);
      var records=Array.isArray(data)?data:(Array.isArray(data.records)?data.records:[]);
      records=records.filter(function(r){return r&&r.formId;});
      if(!records.length){toast('No valid indemnity records found in that file.');return;}
      if(!confirm('Import '+records.length+' records? Existing records with the same Form ID will be updated, not duplicated.'))return;
      var result=mergeImportedRecords(records);
      renderRecords();
      toast('Import complete. Records now saved: '+result.after);
    }catch(e){
      toast('Could not import file. Please choose a valid JSON backup.');
    }finally{
      if($('importFile'))$('importFile').value='';
    }
  };
  reader.readAsText(file);
}
function selectAllVisibleRecords(){
  document.querySelectorAll('.record-check').forEach(function(c){c.checked=true;});
}
function clearSelectedRecords(){
  document.querySelectorAll('.record-check').forEach(function(c){c.checked=false;});
}

function renderRecords(){
  var list=$('recordList');
  if(!list)return;
  var q=($('searchInput').value||'').toLowerCase();
  var r=allRecords().filter(function(x){
    return [x.formId,x.formType,x.firstName,x.lastName,x.email,x.phone].join(' ').toLowerCase().indexOf(q)>-1;
  });
  list.innerHTML=r.length?r.map(function(x){
    return '<div class="record"><div class="record-check-wrap"><input class="record-check" type="checkbox" value="'+html(x.formId)+'"><div class="record-main"><strong>'+html(x.formId)+' · '+html(x.firstName||'')+' '+html(x.lastName||'')+(x.voucherRedeemed?' <span class="voucher-badge">Voucher redeemed</span>':'')+'</strong><br><small>'+html((x.formType||'lesson').toUpperCase())+' · '+html(x.email||'')+' · '+html(x.phone||'')+'</small></div></div><div class="record-actions"><button class="outline print-btn" data-id="'+html(x.formId)+'">Print / PDF</button><button class="primary whatsapp-btn whatsapp-btn-record" data-id="'+html(x.formId)+'">WhatsApp</button><button class="outline email-btn-record" data-id="'+html(x.formId)+'">Email</button></div></div>';
  }).join(''):'<p>No records saved yet on this iPad.</p>';
  list.querySelectorAll('.print-btn').forEach(function(b){b.onclick=function(){printRecord(b.dataset.id);};});
  list.querySelectorAll('.whatsapp-btn-record').forEach(function(b){b.onclick=function(){sendWhatsApp(b.dataset.id);};});
  list.querySelectorAll('.email-btn-record').forEach(function(b){b.onclick=function(){emailClient(b.dataset.id);};});
  if(typeof renderVoucherRecords==='function')renderVoucherRecords();
}
function showAbout(){
$('heroBar').classList.add('hide');
$('progressBar').classList.add('hide');
  $('formScreen').classList.add('hide');
  $('records').classList.remove('show');
  $('settings').classList.remove('show');
  $('success').classList.remove('show');
  $('about').style.display='block';
  nav('navAbout');
}

function bind(){ $('navForm').onclick=showForm;$('navRecords').onclick=function(){ask('records');};$('navSettings').onclick=function(){ask('settings');};
$('navAbout').onclick=showAbout;$('lessonBtn').onclick=function(){setType('lesson');};$('rentalBtn').onclick=function(){setType('rental');};$('clearSig').onclick=clearSig;$('clearForm').onclick=clearCurrentForm;$('saveForm').onclick=save;$('startNew').onclick=showForm;$('unlock').onclick=unlock;$('cancelUnlock').onclick=closeModal;$('exportBtn').onclick=exportData;
if($('importBtn'))$('importBtn').onclick=function(){$('importFile').click();};
if($('importFile'))$('importFile').onchange=function(){importRecordsFromFile(this.files[0]);};
if($('exportSelectedBtn'))$('exportSelectedBtn').onclick=exportSelectedRecords;
if($('selectAllRecordsBtn'))$('selectAllRecordsBtn').onclick=selectAllVisibleRecords;
if($('clearSelectedRecordsBtn'))$('clearSelectedRecordsBtn').onclick=clearSelectedRecords;$('changePassword').onclick=changePw;$('saveWaivers').onclick=saveWaivers;$('saveRentalOptions').onclick=saveRental;$('saveTimeout').onclick=saveTimeout;$('searchInput').oninput=renderRecords;$('exportVouchersBtn').onclick=exportVoucherData;$('voucherRedeemed').onchange=toggleVoucherFields;$('repeatClientSearch').oninput=searchRepeatClients;$('waiverText').onscroll=checkWaiverScroll;$('instructorMode').onchange=function(){toast(this.checked?'Instructor mode on: optional flow simplified.':'Instructor mode off.');};$('printLast').onclick=function(){if(lastSavedId)printRecord(lastSavedId);};$('whatsappLast').onclick=function(){sendWhatsApp(lastSavedId);};$('emailLast').onclick=function(){emailClient(lastSavedId);};$('dob').onchange=function(){checkMinor();progress();};document.querySelectorAll('input,select,textarea').forEach(function(el){el.addEventListener('input',function(){checkMinor();progress();resetTimer();});el.addEventListener('change',function(){checkMinor();progress();resetTimer();});});}
function init(){try{bind();defaults();populate();settingsFields();$('timeoutMinutes').value=localStorage.getItem('ck_timeout_minutes')||'5';$('lessonDate').valueAsDate=new Date();updateHero();updateWaiver();newId();sig();checkMinor();checkWaiverScroll();progress();renderRecords();toggleVoucherFields();resetTimer();console.log('CK app ready');}catch(e){console.error(e);alert('App init error: '+e.message);}}
document.addEventListener('DOMContentLoaded',init);
})();