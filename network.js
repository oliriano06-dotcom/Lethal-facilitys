const PHOTON_PUN_APP_ID='5e9d5c8c-8f4f-449d-9387-a5ac3a3684c8';
const PHOTON_VOICE_APP_ID='5e9d5c8c-8f4f-449d-9387-a5ac3a3684c8';
export function createNetwork(on){
  let client=null,joined=false;
  const peers={};let voice=null,mic=null;
  const me=()=>joined?client.myActor().actorNr:0;
  const signal=m=>voice.raiseEvent(10,{...m,from:me()});
  function peer(id){
    if(peers[id])return peers[id];
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
    mic?.getTracks().forEach(t=>pc.addTrack(t,mic));
    pc.onicecandidate=e=>e.candidate&&signal({to:id,ice:e.candidate.toJSON()});
    pc.ontrack=e=>on.voice(id,e.streams[0]||new MediaStream([e.track]));
    return peers[id]={pc,queue:Promise.resolve()};
  }
  function onSignal(m){
    if(m.to!==undefined&&m.to!==me())return;
    const p=peer(m.from),pc=p.pc;
    p.queue=p.queue.then(async()=>{
      if(m.hello){if(!mic)pc.addTransceiver('audio',{direction:'recvonly'});await pc.setLocalDescription(await pc.createOffer());signal({to:m.from,sdp:pc.localDescription.toJSON()});}
      if(m.sdp){await pc.setRemoteDescription(m.sdp);if(m.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());signal({to:m.from,sdp:pc.localDescription.toJSON()});}}
      if(m.ice)await pc.addIceCandidate(m.ice);
    }).catch(e=>console.warn('voice',e));
  }
  async function startVoice(room){
    try{mic??=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});on.voice('me',mic,true);}catch(e){console.warn('No mic',e);}
    if(!joined)return;
    const LB=Photon.LoadBalancing.LoadBalancingClient;
    voice=new LB(Photon.ConnectionProtocol.Wss,PHOTON_VOICE_APP_ID,'1.0');
    voice.onStateChange=s=>{if(s===LB.State.JoinedLobby)voice.joinRoom(room+'-voice',{createIfNotExists:true},{maxPlayers:10});};
    voice.onJoinRoom=()=>signal({hello:true});
    voice.onEvent=(code,m)=>{if(code===10)onSignal(m);};
    voice.connectToRegionMaster('us');
  }
  const api={
    me,
    mute(){const t=mic?.getAudioTracks()[0];if(t)t.enabled=!t.enabled;return !t?.enabled;},
    leave(){
      for(const k in peers){peers[k].pc.close();delete peers[k];}
      for(const c of [client,voice])if(c){c.onStateChange=c.onJoinRoom=c.onEvent=c.onActorLeave=c.onError=c.onMyRoomPropertiesChange=()=>{};c.disconnect();}
      client=voice=null;joined=false;
    },
    join(room){
      if(!window.Photon){on.status('Photon did not load. Playing solo.');return;}
      const LB=Photon.LoadBalancing.LoadBalancingClient;
      client=new LB(Photon.ConnectionProtocol.Wss,PHOTON_PUN_APP_ID,'1.0');
      client.onStateChange=s=>{if(s===LB.State.JoinedLobby)client.joinRoom(room,{createIfNotExists:true},{maxPlayers:10});};
      client.onJoinRoom=()=>{joined=true;on.status(room);startVoice(room);const s=api.getState();if(s)on.state(s);else on.first();};
      client.onMyRoomPropertiesChange=()=>{const s=api.getState();if(s)on.state(s);};
      client.onEvent=(code,data,actor)=>on.event(code,data,actor);
      client.onActorLeave=a=>{peers[a.actorNr]?.pc.close();delete peers[a.actorNr];on.leave(a.actorNr);};
      client.onError=(c,m)=>on.status('Network error: '+m);
      on.status('Connecting');client.connectToRegionMaster('us');
    },
    send(code,data){if(joined)client.raiseEvent(code,data);},
    isMaster:()=>!joined||client.myRoomMasterActorNr()===client.myActor().actorNr,
    getState:()=>joined?client.myRoom().getCustomProperty('s'):null,
    setState(s){if(joined)client.myRoom().setCustomProperty('s',s);}
  };
  return api;
}
