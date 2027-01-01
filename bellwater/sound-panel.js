// The same controls sit next to Cloud on the quay and both battle pages.
import {helpButton} from './screen-help.js?v=55';
export function mountSound(player){
  const button=document.createElement('button');
  button.type='button';
  button.id='soundButton';
  button.setAttribute('aria-controls','soundPanel');
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label','Music settings');
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9h4l5-4v14l-5-4H3z"/>
    <path class="soundWaves" d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>
    <path class="soundCross" d="m16 9 6 6m0-6-6 6"/>
  </svg>`;
  const panel=document.createElement('dialog');
  panel.id='soundPanel';
  panel.setAttribute('aria-labelledby','musicHeading');
  panel.innerHTML=`<div class="soundInset">
    <div class="soundTop">
      <h2 id="musicHeading">Music</h2>
      <button id="soundClose" type="button" aria-label="Close music settings" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
    </div>
    <div class="soundTrack">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path fill="#bb7340" d="M5 5h2V4h4V3h4V2h2v13h-1v1h-4v-1h-1v-3h1v-1h3V7h-4v1H7v9H6v1H2v-1H1v-3h1v-1h3z"/>
        <path fill="#ffce67" d="M5 4h2V3h4V2h4V1h2v13h-1v1h-4v-1h-1v-3h1v-1h3V6h-4v1H7v9H6v1H2v-1H1v-3h1v-1h3z"/>
        <path fill="#fff3aa" d="M3 13h2v1H3zm10-2h2v1h-2zM7 3h4v1H7zm4-1h4v1h-4z"/>
      </svg>
      <div role="status"><div class="eyebrow" id="musicStatus"></div><strong id="musicTitle"></strong></div>
      <div class="soundBars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    </div>
    <label class="soundSwitch">
      Soundtrack
      <span aria-hidden="true"></span>
      <input type="checkbox" role="switch" id="musicEnabled">
    </label>
    <label class="soundLevel" for="musicVolume">Volume <span id="musicPercent" aria-hidden="true"></span></label>
    <input id="musicVolume" type="range" min="0" max="100" step="1">
  </div>`;
  document.querySelector('header .bw-cloud').before(button);
  panel.querySelector('#soundClose').before(helpButton());
  document.body.append(panel);
  const enabled=panel.querySelector('#musicEnabled'),volume=panel.querySelector('#musicVolume');
  const title=panel.querySelector('#musicTitle'),status=panel.querySelector('#musicStatus');
  function update(){
    const state=player.state();
    const silent=!state.enabled||state.volume===0;
    button.classList.toggle('soundMuted',silent);
    button.title='Music settings · '+(silent?'Off':state.volume+'%');
    enabled.checked=state.enabled;
    enabled.previousElementSibling.textContent=state.enabled?'On':'Off';
    volume.value=state.volume;
    volume.setAttribute('aria-valuetext',state.volume+'%');
    panel.querySelector('#musicPercent').textContent=state.volume+'%';
    const track=state.title||'Bellwater',mode=silent?'Muted':state.playing?'Now playing':'Paused';
    if(title.textContent!==track)title.textContent=track;
    if(status.textContent!==mode)status.textContent=mode;
    panel.classList.toggle('soundPlaying',!silent&&state.playing);
  }
  button.onclick=()=>{
    if(document.querySelector('dialog[open]'))return;
    window.dispatchEvent(new Event('bellwater:pause'));
    player.resume();
    update();
    panel.showModal();
  };
  panel.querySelector('#soundClose').onclick=()=>panel.close();
  // Keep combat shortcuts out of the dialog while retaining native
  // controls for the slider, the switch and Escape.
  panel.onkeydown=e=>e.stopPropagation();
  enabled.onchange=()=>{
    player.setEnabled(enabled.checked);
    if(enabled.checked)player.resume();
  };
  volume.oninput=()=>player.setVolume(volume.valueAsNumber);
  player.subscribe(update);
  update();
}
