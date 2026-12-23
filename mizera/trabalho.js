// Trabalho pesado fora da tela: ouvir a música e esculpir personagens, sem travar o jogo
"use strict";
let M=null,progresso=null;
const motor=async()=>M??=(await WebAssembly.instantiate(await(await fetch(new URL("motor.wasm"+self.location.search,self.location.href))).arrayBuffer(),{e:{prog:v=>progresso?.(v),sin:Math.sin}})).instance.exports;
let topo=0;
const zera=()=>{topo=M.__heap_base.value+15&~15};
const reserva=n=>{const p=topo;topo=topo+n+15&~15;const f=topo-M.memory.buffer.byteLength;if(f>0)M.memory.grow(Math.ceil(f/65536));return p};
const poe=a=>{const p=reserva(a.byteLength);new Uint8Array(M.memory.buffer,p,a.byteLength).set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));return p};
let pesos=null;
function rede(){if(pesos)return pesos;const b=atob(OUVIDO.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const q=new Int8Array(u.buffer),w={};let o=0;for(const[k,n,m]of OUVIDO.t){if(n){const s=new Float32Array(u.buffer.slice(o,o+4*n));o+=4*n;const a=new Float32Array(n*m);for(let i=0;i<n;i++)for(let j=0;j<m;j++)a[i*m+j]=q[o+i*m+j]*s[i];o+=n*m;w[k]=a}else{w[k]=new Float32Array(u.buffer.slice(o,o+4*m));o+=4*m}}return pesos=w}
const SR=22050,faixas=(N,cs)=>{const W=[],d=SR/N;for(let i=1;i<cs.length-1;i++){const c=cs[i],a=Math.min(cs[i-1],c-d),b=Math.max(cs[i+1],c+d),k0=Math.max(0,Math.ceil(a/d)),w=[];let s=0;for(let k=k0;k*d<=b&&k<=N/2;k++){const v=Math.max(0,Math.min((k*d-a)/(c-a),(b-k*d)/(b-c)));w.push(v);s+=v}W.push([k0,w.map(v=>v/s)])}return W};
async function ouve(m,s,url){if(typeof OUVIDO==="undefined")importScripts(url);await motor();zera();const w=rede(),C=OUVIDO.C,F=Math.floor(m.length/256),I=234;let e=0;for(let i=0;i<m.length;i++)e+=m[i]*m[i]+(s?s[i]*s[i]:0);const g=.1/(Math.sqrt(e/m.length)+1e-6),pm=poe(m),ps=s?poe(s):0,X=reserva(F*I*4),ini=topo;
 for(const[N,cs,o,gn,st,p0,p1]of[[1024,Array.from({length:46},(_,i)=>60*180**(i/45)),0,4,1,0,.2],[4096,Array.from({length:75},(_,i)=>440*2**((27+i-69)/12)),44,1.5,2,.2,.5]]){const B=faixas(N,cs),k0=poe(Int32Array.from(B,b=>b[0])),nl=poe(Int32Array.from(B,b=>b[1].length)),W=poe(Float32Array.from(B.flatMap(b=>b[1])));M.espectro(pm,ps,m.length,F,N,k0,nl,W,B.length,o,gn,st,g,X,p0,p1)}
 topo=ini;const im=poe(w.im),ib=poe(w.ib);M.norma(X,F,im,ib);let A=reserva(F*C*4),Z=reserva(F*C*4);const q=topo;M.conv3(X,F,I,C,poe(w.iw),poe(w.ibb),1,A,.5,.62);const D=OUVIDO.dil;
 for(let l=0;l<D.length;l++){topo=q;const d=w["d"+l],t=new Float32Array(7*C);for(let c=0;c<C;c++)for(let k=0;k<7;k++)t[k*C+c]=d[c*7+k];M.bloco(A,F,C,D[l],poe(t),poe(w["db"+l]),poe(w["p"+l]),poe(w["pb"+l]),Z,.62+.35*l/D.length,.62+.35*(l+1)/D.length);[A,Z]=[Z,A]}
 topo=q;const x=new Float32Array(M.memory.buffer,A,F*C);for(let i=0;i<x.length;i++)if(x[i]<0)x[i]=0;const O=reserva(F*32);M.conv3(A,F,C,8,poe(w.ow),poe(w.ob),0,O,.97,1);const o=new Float32Array(M.memory.buffer,O,F*8),p=[];for(let c=0;c<8;c++){const y=new Float32Array(F);for(let t=0;t<F;t++)y[t]=1/(1+Math.exp(-o[t*8+c]));p.push(y)}return{F,p,x:new Float32Array(M.memory.buffer,A,F*C).slice()}}
onmessage=async e=>{const d=e.data;try{let u=0;progresso=v=>{const n=performance.now();if(n-u>80){u=n;postMessage({id:d.id,prog:v})}};
 if(d.k==="ouve"){const r=await ouve(d.M,d.S,d.url);postMessage({id:d.id,r},[r.x.buffer,...r.p.map(a=>a.buffer)])}
 else if(d.k==="corpo"){await motor();const r=esculpe(d);postMessage({id:d.id,r},r.t)}}catch(x){postMessage({id:d.id,erro:String(x?.message||x)})}};
function esculpe(d){zera();const e=M.entrada()>>2,q=new Float32Array(M.memory.buffer);let i=e;for(const[k,cor]of d.ordem){const v=d.v[k];if(cor){const n=parseInt(v,16);for(const s of[16,8,0])q[i++]=((n>>s&255)/255)**2.2}else q[i++]=+v}
 M.esculpe(topo,d.rb,d.rh,(d.v.especie|0)===1?3:6);const o=new Int32Array(M.memory.buffer,M.saida(),6),[nV,nT,vt,tr,si,sw]=o,V=new Float32Array(M.memory.buffer,vt,nV*14),usa=new Int32Array(nV).fill(-1),T=new Uint32Array(M.memory.buffer,tr,nT*3);let n=0;for(let t=0;t<T.length;t++)if(usa[T[t]]<0)usa[T[t]]=n++;
 const pos=new Float32Array(n*3),nor=new Int8Array(n*4),col=new Uint8Array(n*4),rm=new Uint8Array(n*2),SI=new Uint8Array(n*4),SW=new Uint8Array(n*4),idx=n<65536?new Uint16Array(nT*3):new Uint32Array(nT*3),S=new Uint8Array(M.memory.buffer,si,nV*4),W=new Float32Array(M.memory.buffer,sw,nV*4);
 for(let a=0;a<nV;a++){const b=usa[a];if(b<0)continue;const p=a*14;for(let k=0;k<3;k++){pos[b*3+k]=V[p+k];nor[b*4+k]=Math.round(V[p+3+k]*127);col[b*4+k]=Math.round(Math.pow(V[p+6+k],1/2.2)*255)}rm[b*2]=V[p+9]*255;rm[b*2+1]=V[p+10]*255;let r=255;for(let k=3;k>=0;k--){SI[b*4+k]=S[a*4+k];const w=k?Math.round(W[a*4+k]*255):r;SW[b*4+k]=w;r-=w}}
 for(let t=0;t<T.length;t++)idx[t]=usa[T[t]];const L=[pos,nor,col,rm,SI,SW,idx];return{n,i:idx.length,L,t:L.map(x=>x.buffer)}}
