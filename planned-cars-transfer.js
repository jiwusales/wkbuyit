(function(root){
'use strict';
const HOSTS=new Set(['chiikawamarket.jp','nagano-market.jp','chiikawamogumogu.shop','chiikawa-pocket-goods-store.com','shop.talking.design','wbtiger-toraebistore.jp','lilalamode-store.jp','pokemoncenter-online.com']);
const PRELAUNCH_HOSTS=new Set(['chiikawamarket.jp','nagano-market.jp','chiikawa-pocket-goods-store.com']);
const states=new WeakMap();
const mixedAvailable=()=>root.document?.documentElement?.getAttribute('data-jiwu-mixed-cars')==='1';
function normalizeItem(item,carNumber){
 const fail=()=>{throw Error(`第 ${carNumber} 車有缺少或不支援的商品網址，請先修正後再傳送。`);};
 if(!item||typeof item.url!=='string'||item.url.length>4000)fail();
 let url;try{url=new URL(item.url);}catch{fail();}
 const host=url.hostname.toLowerCase().replace(/^www\./,''),match=url.pathname.match(/\/products\/([^/]+)\/?$/);
 if(url.protocol!=='https:'||url.port||url.username||url.password||!HOSTS.has(host))fail();
 if(host==='pokemoncenter-online.com'){
  if(url.hostname!=='www.pokemoncenter-online.com'||!/^\/[0-9]{10,18}(?:-[A-Za-z0-9_-]{1,32})?\.html$/.test(url.pathname))fail();
  return {host,url:url.origin+url.pathname,title:String(item.name||item.title||'').slice(0,1000),image:typeof item.img==='string'&&/^https?:\/\//.test(item.img)?item.img.slice(0,4000):''};
 }
 if(!match)fail();
 const selected=String(item.variantId??'');
 if(selected&&!/^\d+$/.test(selected))throw Error(`第 ${carNumber} 車的商品尺寸無法確認，請重新選擇。`);
 const variant=selected||url.searchParams.get('variant');url.hostname=host;url.pathname='/products/'+match[1];url.search='';url.hash='';if(variant)url.searchParams.set('variant',variant);
 return {host,url:url.href,title:String(item.name||item.title||'').slice(0,1000),image:typeof item.img==='string'&&/^https?:\/\//.test(item.img)?item.img.slice(0,4000):''};
}
async function digest(value){
 const bytes=new TextEncoder().encode(value);
 if(root.crypto?.subtle){const hash=await root.crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');}
 // Local HTTP has no SubtleCrypto; this non-secret plan identity must match HTTPS SHA-256.
 const constants=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 const hash=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19],size=Math.ceil((bytes.length+9)/64)*64,data=new Uint8Array(size),view=new DataView(data.buffer),words=new Uint32Array(64),rotate=(x,n)=>(x>>>n)|(x<<(32-n));
 data.set(bytes);data[bytes.length]=128;view.setUint32(size-8,Math.floor(bytes.length/0x20000000));view.setUint32(size-4,(bytes.length*8)>>>0);
 for(let offset=0;offset<size;offset+=64){
  for(let i=0;i<16;i++)words[i]=view.getUint32(offset+i*4);
  for(let i=16;i<64;i++){const a=words[i-15],b=words[i-2];words[i]=(words[i-16]+(rotate(a,7)^rotate(a,18)^(a>>>3))+words[i-7]+(rotate(b,17)^rotate(b,19)^(b>>>10)))>>>0;}
  let [a,b,c,d,e,f,g,h]=hash;
  for(let i=0;i<64;i++){const one=(h+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+constants[i]+words[i])>>>0,two=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+one)>>>0;d=c;c=b;b=a;a=(one+two)>>>0;}
  [a,b,c,d,e,f,g,h].forEach((x,i)=>hash[i]=(hash[i]+x)>>>0);
 }
 return hash.map(x=>x.toString(16).padStart(8,'0')).join('');
}
function visibleCarItems(car,number,isHidden=()=>false){
 if(!Array.isArray(car?.items)||car.items.length>5000)throw Error(`第 ${number} 車資料無法確認。`);
 return car.items.filter(item=>!isHidden(item));
}
function sourceHost(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.port&&!url.username&&!url.password?url.hostname.toLowerCase().replace(/^www\./,''):'';}catch{return '';}
}
function announcementShop(value){
 const source=sourceHost(value);
 if(source==='nagano-info.jp')return 'nagano-market.jp';
 if(source==='chiikawa-info.jp')return 'chiikawamarket.jp';
 return '';
}
function prelaunchItem(item,number,optionFor){
 const title=String(item.japaneseName||'').trim();
 if(!title||title.length>1000||/[\u0000-\u001f\u007f]/.test(title))throw Error(`第 ${number} 車的「${item.name||'商品'}」缺日文名，未傳送。`);
 const candidate=String(item.variantLabel||item.orderOption||optionFor?.(item)||'').normalize('NFKC').trim().toUpperCase().replace(/^(XXS|XS|S|M|L|LL|[2-5]?XL|XXL|XXXL|F|FREE)サイズ$/,'$1');
 if(candidate.length>100||/[\u0000-\u001f\u007f]/.test(candidate))throw Error(`第 ${number} 車的「${item.name||title}」缺可確認的款式網址，未傳送。`);
 return {title,size:candidate,quantity:1,...(typeof item.img==='string'&&/^https?:\/\//.test(item.img)?{image:item.img.slice(0,4000)}:{})};
}
function prepareCar(visible,index,optionFor,mixedSupported){
 if(!visible.length)return [];
 const known=new Set(visible.map(i=>announcementShop(i.url)||sourceHost(i.url||i._siteOrigin)).filter(Boolean));
 if(known.size>1)throw Error(`第 ${index+1} 車包含不同官網的商品，請分車後再傳送。`);
 if(known.size!==1)throw Error(`第 ${index+1} 車無法確認同一官網，請核對商品來源後再傳送。`);
 const [host]=known,aggregated=new Map(),optionsByURL=new Map(),byName=new Map(),ordered=[];
 for(const item of visible){
  if(!String(item.url||'').trim()||announcementShop(item.url)){
   if(!(mixedSupported?HOSTS:PRELAUNCH_HOSTS).has(host))throw Error(`第 ${index+1} 車目前無法按日文名預登，請更新外掛並重新整理網頁。`);
   const named=prelaunchItem(item,index+1,optionFor);
   let titleKey=named.title.normalize('NFKC').trim();
   if(host==='chiikawamarket.jp')titleKey=titleKey.replace(/^ちいかわ\s+/,'');
   if(host==='nagano-market.jp')titleKey=titleKey.replace(/^ナガノキャラクターズ\s*/,'');
   if(host==='chiikawa-pocket-goods-store.com')titleKey=titleKey.replace(/^ちいかわぽけっと\s*/,'');
   titleKey=titleKey.replace(/[\s()]/g,'').toLowerCase();
   const key=JSON.stringify([titleKey,named.size]);
   const existing=byName.get(key);
   if(existing){if(++existing.quantity>999)throw Error(`第 ${index+1} 車同款商品超過 999 件，未傳送。`);}
   else{byName.set(key,named);ordered.push(named);}
   continue;
  }
  const normalized=normalizeItem(item,index+1);
  if(host!==normalized.host)throw Error(`第 ${index+1} 車包含不同官網的商品，請分車後再傳送。`);
  const existing=aggregated.get(normalized.url),option=String(item.orderOption||'');
  if(existing&&optionsByURL.get(normalized.url)!==option)throw Error(`第 ${index+1} 車的「${normalized.title}」共用網址，但款式編號尚未載入，請重新整理清單再傳送。`);
  optionsByURL.set(normalized.url,option);
  if(existing){if(++existing.quantity>999)throw Error(`第 ${index+1} 車同款商品超過 999 件，未傳送。`);}
  else{
   const row={url:normalized.url,title:normalized.title,image:normalized.image,quantity:1};
   aggregated.set(normalized.url,row);ordered.push(row);
  }
 }
 const result=[],name=`第${index+1}車`;
 if(host==='pokemoncenter-online.com'||mixedSupported&&aggregated.size&&byName.size)return [{host,name,kind:'prelaunch',items:ordered,index}];
 if(aggregated.size)result.push({host,name,items:[...aggregated.values()],index});
 if(byName.size)result.push({host,name:name+'・日文預登',kind:'prelaunch',items:[...byName.values()],index});
 return result;
}
async function buildPayload(cars,{category='',tab='',isHidden,carIndexOffset=0,optionFor,mixedSupported=mixedAvailable()}={}){
 if(!Number.isInteger(carIndexOffset)||carIndexOffset<0||carIndexOffset>999)throw Error('車次無法確認，請重新整理後再試。');
 if(!Array.isArray(cars)||cars.length>1000||cars.length+carIndexOffset>1000)throw Error('排車資料無法確認，請重新整理後再試。');
 const prepared=cars.flatMap((car,relativeIndex)=>{
  const index=relativeIndex+carIndexOffset;
  return prepareCar(visibleCarItems(car,index+1,isHidden),index,optionFor,mixedSupported);
 });
 if(!prepared.length)throw Error('目前沒有可傳送的排車商品。');
 if(prepared.length>1000)throw Error('排車清單過多，請分開傳送。');
 const batches=await Promise.all(prepared.map(async({index,...batch})=>{
  // Preserve both per-car identities so resending from an older tab is idempotent.
  const base=[String(tab),String(category),index,batch.host];
  const urls=batch.items.filter(item=>item.url),names=batch.items.filter(item=>!item.url);
  const identities=[];
  if(urls.length)identities.push([...base,urls.map(item=>[item.url,item.quantity])]);
  if(names.length)identities.push([...base,'prelaunch',names.map(item=>[item.title,item.size,item.quantity])]);
  const keys=await Promise.all(identities.map(async value=>'helper-plan:'+await digest(JSON.stringify(value))));
  return {...batch,sourceKey:keys.length===1?keys[0]:'helper-mixed:'+JSON.stringify(keys)};
 }));
 return {format:'jiwu-quick-batches',version:1,batches};
}
function sendPayload(payload,{window:win=root,timeoutMs=15000}={}){
 return new Promise((resolve,reject)=>{
  // Plain HTTP on the LAN still provides getRandomValues.
  const id=root.crypto.randomUUID?.()||Array.from(root.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const origin=win.location.protocol==='file:'?'null':win.location.origin;
  let timer;
  const done=()=>{win.clearTimeout(timer);win.removeEventListener('message',receive);};
  const receive=event=>{
   if(event.source!==win||event.origin!==origin||event.data?.type!=='jiwuImportPlannedCarsResult'||event.data.id!==id)return;
   done();if(event.data.ok===true)resolve(event.data);else reject(Error(event.data.error||'傳送失敗，請更新外掛並重新整理網頁後重試。'));
  };
  win.addEventListener('message',receive);
  timer=win.setTimeout(()=>{done();reject(Error('尚未確認匯入結果，請確認外掛已更新並重新整理網頁後重試。重送會略過重複清單。'));},timeoutMs);
  try{win.postMessage({type:'jiwuImportPlannedCars',id,payload},origin==='null'?'*':origin);}catch(error){done();reject(error);}
 });
}
function style(document){
 if(document.getElementById('jiwu-plan-transfer-style'))return;
 const node=document.createElement('style');node.id='jiwu-plan-transfer-style';
 node.textContent='.plan-extension-transfer{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:12px 0;padding:12px;border:1px solid #e8deef;border-radius:9px;background:#fff;text-align:left}.plan-extension-transfer button{flex:0 0 auto;min-height:38px;padding:9px 14px;border:1px solid #d6c7e8;border-radius:7px;background:#f5f0fa;color:#333;font:700 13px/1.4 sans-serif;cursor:pointer}.plan-extension-transfer p{flex:1 1 220px;margin:0;font:12px/1.6 sans-serif;color:#666}.plan-extension-transfer [role=status]{flex-basis:100%;font:12px/1.6 sans-serif;overflow-wrap:anywhere}.plan-extension-transfer [role=status]:empty{display:none}.plan-car-transfer{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:8px;max-width:56px;white-space:normal}.plan-car-transfer button{width:56px;min-height:34px;box-sizing:border-box;padding:5px 3px;border:0;border-radius:6px;background:var(--theme,#D9C0FA);color:#333;font:700 10px/1.4 sans-serif;white-space:normal;cursor:pointer}.plan-car-transfer button:disabled{opacity:.55;cursor:wait}.plan-car-transfer [role=status]{display:block;max-width:56px;font:10px/1.4 sans-serif;color:#666;overflow-wrap:anywhere}.plan-car-transfer [role=status]:empty{display:none}';
 document.head.appendChild(node);
}
function mount(target,getCars,options={}){
 const document=target.ownerDocument;style(document);
 let state=states.get(target);
 if(!state){
  const panel=document.createElement('div');panel.className='plan-extension-transfer';
  const repack=document.createElement('button');repack.type='button';repack.textContent='依品項重排';repack.className='plan-repack';
  const note=document.createElement('p');note.textContent=mixedAvailable()?'同車商品匯入一份清單。有網址直接查詢，其餘依日文名和尺寸比對。':'有網址照常匯入，缺網址的商品另存日文預登清單。更新外掛後可合併為一份。';
  const status=document.createElement('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(repack,note,status);
  state={panel,repack,status,getCars,options};states.set(target,state);
  repack.onclick=()=>{if(typeof state.options.repack!=='function')return;state.options.repack();status.textContent='已依品項重排，不以金額拆車；每款限購數量維持原設定。';};
 }else{state.getCars=getCars;state.options=options;}
 if(typeof options.repack==='function')target.appendChild(state.panel);
 return state.panel;
}
function mountCar(numberColumn,getCar,options={}){
 const document=numberColumn.ownerDocument;style(document);
 let state=states.get(numberColumn);
 if(!state){
  const panel=document.createElement('div');panel.className='plan-car-transfer';
  const button=document.createElement('button');button.type='button';button.textContent='傳送';
  const status=document.createElement('span');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(button,status);
  state={panel,button,status,getCar,options,busy:false};states.set(numberColumn,state);
  button.onclick=async()=>{
   if(state.busy)return;state.busy=true;button.disabled=true;status.textContent='傳送中…';
   status.removeAttribute('title');
   let named=false;
   try{
    const options={...state.options,carIndexOffset:state.options.carIndex};
    const payload=await buildPayload([state.getCar()],options);
    named=payload.batches.some(batch=>batch.kind==='prelaunch');
    const result=await sendPayload(payload);
    if(named&&!result.prelaunchSupported)throw Error('請重新載入新版 Chrome 外掛，再整理頁面傳送。');
    const mixed=named&&payload.batches.length===1&&payload.batches[0].items.some(item=>item.url);
    status.textContent=Number(result.added)>0?(mixed?'已匯入一車':named?'含日文預登':'已匯入'):'已在清單';
    status.title=`第 ${options.carIndexOffset+1} 車：已匯入 ${Number(result.added)||0} 車，略過 ${Number(result.skipped)||0} 車重複清單。`;
   }catch(error){status.textContent=named&&/資料不正確，未匯入任何清單/.test(error.message||'')?'請重新載入新版 Chrome 外掛再傳送。':error.message||'傳送失敗，請重試。';status.title=status.textContent;}
   finally{state.busy=false;button.disabled=false;}
  };
 }else{state.getCar=getCar;state.options=options;}
 const carNumber=Number(options.carIndex)+1;
 let transferable=false,reason='',hasNames=false;
 try{
  const prepared=prepareCar(visibleCarItems(getCar(),carNumber,options.isHidden),carNumber-1,options.optionFor,options.mixedSupported??mixedAvailable());
  transferable=prepared.length>0;hasNames=prepared.some(batch=>batch.kind==='prelaunch');
 }catch(error){reason=error.message;}
 state.button.disabled=state.busy||!transferable;
 state.button.title=transferable?(hasNames?(mixedAvailable()?'同車匯入，依商品網址或日文名比對，不會自動加購':'缺網址商品將依日文名預登，不會自動加入購物車'):`只傳送第 ${carNumber} 車到目前 Chrome 設定檔，不會加購或啟動`):reason||'沒有可傳送商品';
 state.button.textContent=transferable?'傳送':'不支援傳送';
 numberColumn.appendChild(state.panel);return state.panel;
}
const api={buildPayload,sendPayload,mount,mountCar};
if(typeof module==='object'&&module.exports)module.exports=api;else root.JiwuPlannedCarsTransfer=api;
})(globalThis);
