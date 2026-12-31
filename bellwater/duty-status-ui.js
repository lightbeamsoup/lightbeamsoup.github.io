// Keep the same mark and spoken status on paper, in a roster and in the report.
const symbols={working:'●',available:'○',waiting:'◷',decision:'◆',done:'✓',routine:'↻'};
const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function dutyBadge({state,label}){
  const key=Object.hasOwn(symbols,state)?state:'available';
  return '<span class="dutyBadge" data-duty="'+key+'"><span aria-hidden="true">'+symbols[key]+'</span>'+text(label)+'</span>';
}
export function dutyLink(id,caption,status){
  return '<button class="sheetAction dutyLink" data-do="'+text(id).replaceAll('"','&quot;')+'">'+
    '<span class="dutyTitle"><b>'+text(caption)+' →</b>'+dutyBadge(status)+'</span>'+
    (status.detail?'<small>'+text(status.detail)+'</small>':'')+'</button>';
}
