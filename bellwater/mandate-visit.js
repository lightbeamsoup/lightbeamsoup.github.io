import {currentAge} from './campaign-age.js?v=32';
import {mandateScene,watchesOn,responsibility} from './mandates.js?v=54';
import {enabledPosts} from './operations.js?v=54';

// District details are a view of the chapter's last actual work. They never
// enter the almanac's pool of stories, sketch stops or weekly credit.
const postings={mill:'home',exchange:'crossing',station:'high'};
const labels={bridge:'Bridge crew',school:'School boat',workshop:'Workshop porter',shelter:'Road shelter'};
export function schoolPennant(s,district){
  return district==='exchange'&&watchesOn(s)&&enabledPosts(s).includes('crossing')&&
    responsibility(s,'crossing')==='school'&&!mandateScene(s,'crossing')?.letter;
}
export function visitMandate(s,district){
  if(currentAge(s)<3||!Object.hasOwn(postings,district))return null;
  const scene=mandateScene(s,postings[district]);
  if(!scene)return null;
  const letter=district==='exchange'&&scene.letter;
  const label=letter?'A pupil’s letter':labels[scene.service];
  const text=letter?
    'A pupil’s letter · “We tie one knot for every child on the boat. Today I tied an extra one. Who counts the pilot?”'+(scene.stop==='steps'?' The pilot waves from the market steps.':scene.stop==='boatyard'?' The apprentices wave from the boatyard.':''):
    [scene.title,scene.detail].filter(Boolean).join(' · ');
  return {...scene,label,text};
}
