const $=id=>document.getElementById(id);
const cfg=window.ASSURE;
const rpc=new ethers.JsonRpcProvider(cfg.rpc);
const abi=[
 'function owner() view returns(address)','function state() view returns(uint8)','function premium() view returns(uint256)',
 'function payout() view returns(uint256)','function threshold() view returns(uint256)','function measurement() view returns(uint256)',
 'function reserved() view returns(uint256)','function policies(address) view returns(uint8)','function subscriberCount() view returns(uint256)',
 'function subscribers(uint256) view returns(address)','function subscribe() payable','function claim()','function fund() payable',
 'function resolve(uint256)','function withdrawSurplus(uint256)',
 'event Funded(address indexed actor,uint256 amount)','event Subscribed(address indexed actor,uint256 amount)',
 'event Resolved(address indexed actor,uint256 measurement,bool triggered)','event Paid(address indexed actor,uint256 amount)',
 'event SurplusWithdrawn(address indexed actor,uint256 amount)'
];
let wallet, account, generation=0, cursor=null;
const money=x=>ethers.formatEther(x)+' ETH de test';
const feedback=x=>{$('feedback').textContent=x;};
async function registry(p){
 if(!ethers.isAddress(cfg.address)||cfg.address===ethers.ZeroAddress)throw Error('Renseignez address dans web/config.js.');
 if((await p.getNetwork()).chainId!==11155111n)throw Error('Sélectionnez Sepolia.');
 if(await p.getCode(cfg.address)==='0x')throw Error('Aucun contrat à cette adresse sur Sepolia.');
 return new ethers.Contract(cfg.address,abi,p);
}
async function refresh(){
 const run=generation, a=account, c=await registry(rpc);
 const [owner,state,prime,payout,limit,value,reserve,balance,count]=await Promise.all([
 c.owner(),c.state(),c.premium(),c.payout(),c.threshold(),c.measurement(),c.reserved(),rpc.getBalance(cfg.address),c.subscriberCount()]);
 const policy=a?await c.policies(a):0n;
 if(run!==generation)return;
 $('summary').textContent=['Souscriptions ouvertes','Seuil atteint : indemnités disponibles','Clôturé sans indemnité'][Number(state)]+'\nPrime : '+money(prime)+' · Indemnité : '+money(payout)+'\nSeuil : '+limit+' min · Mesure : '+(state===0n?'non déclarée':value+' min')+'\nFonds : '+money(balance)+' · Réserve engagée : '+money(reserve)+' · Assurés inscrits : '+count;
 $('client').hidden=!a; $('admin').hidden=!a||a.toLowerCase()!==owner.toLowerCase();
 $('policy').textContent=['Non assuré','Assuré','Indemnité retirée'][Number(policy)];
 $('subscribe').disabled=state!==0n||policy!==0n;
 $('claim').disabled=state!==1n||policy!==1n;
}
function reset(){
 ++generation; wallet=account=null;
 $('wallet').textContent='Lecture publique sans wallet'; $('client').hidden=$('admin').hidden=true;
 $('subscribers').replaceChildren(); $('tx').hidden=true;
}
function bind(id, fn){
 const el=$(id), button=el.tagName==='FORM'?el.querySelector('button'):el;
 el[el.tagName==='FORM'?'onsubmit':'onclick']=async e=>{
  e.preventDefault(); button.disabled=true;
  try {await fn(el.tagName==='FORM'?new FormData(el):null);}
  catch(e){feedback(e.shortMessage||e.message);}
  finally{if(!['subscribe','claim'].includes(id))button.disabled=false;else await refresh().catch(()=>{button.disabled=false;});}
 };
}
bind('connect',async()=>{
 reset();
 if(!window.ethereum)throw Error('MetaMask non détecté.');
 const p=new ethers.BrowserProvider(window.ethereum);
 await p.send('eth_requestAccounts',[]);
 const run=generation;
 await registry(p); const address=await (await p.getSigner()).getAddress();
 if(run!==generation)return;
 wallet=p;account=address; $('wallet').textContent=address; await refresh();
});
bind('disconnect',reset);
for(const event of ['accountsChanged','chainChanged'])window.ethereum?.on?.(event,reset);
bind('refresh',refresh);
bind('theme',()=>document.body.classList.toggle('dark'));
let busy=false;
async function write(label,send){
 if(busy)throw Error('Une transaction est déjà en cours.');
 if(!wallet)throw Error('Connectez MetaMask.');
 if(!window.confirm(label+' sur Sepolia ?'))return;
 const p=wallet,a=account,run=generation;
 busy=true; $('tx').hidden=true;
 try{
  const c=await registry(p), s=await p.getSigner();
  if(run!==generation||await s.getAddress()!==a)throw Error('Compte modifié : reconnectez MetaMask.');
  const tx=await send(c.connect(s));
  feedback('En attente : '+tx.hash);
  const r=await tx.wait();
  $('tx').href='https://sepolia.etherscan.io/tx/'+r.hash; $('tx').hidden=false;
  feedback('Transaction confirmée : '+r.hash);
  try{await refresh();}catch(_){feedback('Transaction confirmée ; actualisez pour relire le registre.');}
 }finally{busy=false;}
}
bind('subscribe',()=>write('Souscrire',async c=>c.subscribe({value:await c.premium()})));
bind('claim',()=>write('Retirer l’indemnité',c=>c.claim()));
bind('fund',f=>write('Approvisionner la réserve',c=>c.fund({value:ethers.parseEther(f.get('amount').trim().replace(',','.'))})));
bind('resolve',f=>{
 const raw=f.get('minutes').trim();
 if(!/^\d{1,15}$/.test(raw))throw Error('Saisissez un nombre entier de minutes.');
 return write('Clôturer définitivement la campagne',c=>c.resolve(BigInt(raw)));
});
bind('surplus',f=>write('Retirer le surplus',c=>c.withdrawSurplus(ethers.parseEther(f.get('amount').trim().replace(',','.')))));
bind('list',async()=>{
 const run=generation, c=await registry(rpc), n=await c.subscriberCount();
 const start=n>20n?n-20n:0n;
 const rows=await Promise.all(Array.from({length:Number(n-start)},(_,i)=>c.subscribers(start+BigInt(i))));
 if(run!==generation)return;
 $('subscribers').replaceChildren(...rows.reverse().map(a=>{const li=document.createElement('li');li.textContent=a;return li;}));
});
let reading=false;
async function history(resetList){
 if(reading)return;
 reading=true;
 try{
 const c=await registry(rpc), head=await rpc.getBlockNumber();
 const floor=Number.isSafeInteger(cfg.deploymentBlock)&&cfg.deploymentBlock>=0?cfg.deploymentBlock:Math.max(0,head-499);
 const end=resetList?head:cursor;
 if(end===null||end<floor){$('older').hidden=true;return;}
 const start=Math.max(floor,end-499);
 const names={Funded:'Réserve approvisionnée',Subscribed:'Souscription',Resolved:'Clôture',Paid:'Indemnité retirée',SurplusWithdrawn:'Surplus retiré'};
 const logs=await c.queryFilter('*',start,end);
 if(resetList)$('events').replaceChildren();
 for(const event of logs.reverse()){
  if(!names[event.eventName])continue;
  const li=document.createElement('li'), a=document.createElement('a');
  a.href='https://sepolia.etherscan.io/tx/'+event.transactionHash;a.textContent='Etherscan';a.target='_blank';a.rel='noopener noreferrer';
  const detail=event.eventName==='Resolved'?event.args.measurement+' min · '+(event.args.triggered?'seuil atteint':'seuil non atteint'):money(event.args.amount);
  li.append(names[event.eventName]+' · '+detail+' · '+event.args.actor+' · ',a);$('events').append(li);
 }
 cursor=start-1;$('older').hidden=cursor<floor;
 $('range').textContent='Blocs '+start+' à '+end+' · '+logs.length+' événement(s).';
 }finally{reading=false;}
}
bind('history',()=>history(true));bind('older',()=>history(false));
refresh().catch(e=>{$('summary').textContent=e.shortMessage||e.message;});
