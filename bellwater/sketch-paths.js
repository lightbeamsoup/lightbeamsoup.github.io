// A return needs both a collected subject and the event that changed Nia's
// point of view. Page order is permanent. Neither event needs to happen first.
const paths={
  0:['cJunction','One place to change','On the first train I followed the shaft back to the paddles. Mum could take her hand away and the mill kept turning.'],
  1:['cRide','The other boat','I watched the towers slide past the carriage window. The arch stayed put. It gave me something to measure them against.'],
  2:['cCount','The seventh voice','Orin met the first train. From the platform I could see the little whirlpool he leaves with every pull.'],
  3:['cSignature','The name below the line','Our first whistle came back from the far bank just like the bell. I counted the gap and drew it in.'],
  9:['cStation','Two coats on the hook'],
  11:['cBrassReturn','When the children ring']
};
export const flightStudies=[
  ['lift4','After the first shift by cable'],
  ['route5','After the first charted lane'],
  ['return5','After the first round trip']
];
export const pageNo=id=>String(id+1).padStart(2,'0');
export function versions(town,id){
  const owned=town.almanac.album.includes(id),path=paths[id];
  const ages=owned?[id>=9&&id<=13?2:1]:[];
  if(!owned||!path)return {ages,tip:''};
  const [key,report,train]=path;
  if(train&&town.car)ages.push(2);
  if(town.age?.results?.[key])ages.push(3);
  const flight=flightStudies[id],a=town.ascent;
  if(a&&flight&&a.done.includes(flight[0]))ages.push(4);
  const tip=a&&flight&&!ages.includes(4)?'Age IV redraw · '+flight[1]+'.':
    train&&!town.car?'Nia will revisit this page after the first train.':
    !ages.includes(3)?'Age III redraw · Sign “'+report+'”.':'';
  return {ages,tip,train,report,flight:flight?.[1]};
}
export function returnPage(town,key){
  const page=Object.keys(paths).find(id=>paths[id][0]===key&&versions(town,Number(id)).ages.includes(3));
  return page===undefined?'':' + new version of page '+pageNo(Number(page));
}
