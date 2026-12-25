// Caixinha de música sintetizada: "Noite Feliz" (domínio público), com reverberação.
const F={C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46};
const A='G4 1.5 A4 .5 G4 1 E4 3 ',B='A4 2 A4 1 C5 1.5 B4 .5 A4 1 '+A;
const song=(A+A+'D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 '+B+B+'D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 6').trim().split(/\s+/);
const chords='CCCCGGCCFFCCFFCCGGCCCGCC',CH={C:[261.63,392,659.26],G:[196,392,587.33],F:[174.61,349.23,523.25]},BEAT=.56;
export function criaMusica(botao){
 let ac,out,timer,on=false;
 const nota=(f,t,v,d=2.2)=>{for(const[m,g,k]of[[1,1,1],[2.01,.12,.5],[5.4,.09,.18]]){const o=ac.createOscillator(),n=ac.createGain();o.frequency.value=f*m;n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v*g,t+.006);n.gain.exponentialRampToValueAtTime(.0001,t+d*k);o.connect(n).connect(out);o.start(t);o.stop(t+d*k+.05)}};
 const volta=()=>{const s=ac.currentTime+.2;let t=s;for(let i=0;i<song.length;i+=2){nota(F[song[i]]*2,t+Math.random()*.012,.13);t+=song[i+1]*BEAT}[...chords].forEach((c,b)=>CH[c].forEach((f,j)=>nota(f,s+(b*3+j)*BEAT+Math.random()*.015,.045,1.8)));timer=setTimeout(volta,(t-ac.currentTime+1)*1000)};
 const liga=v=>{if(v===on)return;try{if(v){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.7;const r=ac.createConvolver(),w=ac.createGain(),n=ac.sampleRate*2.2,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}r.buffer=b;w.gain.value=.35;out.connect(ac.destination);out.connect(r).connect(w).connect(ac.destination);ac.resume();volta()}else{clearTimeout(timer);ac.close()}on=v;botao.setAttribute('aria-pressed',v)}catch(e){}};
 botao.onclick=()=>liga(!on);
 document.addEventListener('visibilitychange',()=>{if(on)document.hidden?ac.suspend():ac.resume()});
 return{liga,toque:n=>{if(on)[0,4,7,12].forEach((s,i)=>nota(784*2**(([0,2,4,5,7,9,11][n%7]+s)/12),ac.currentTime+i*.07,.06,1.3))}};
}
