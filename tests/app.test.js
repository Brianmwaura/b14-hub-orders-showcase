/* B14 Hub Orders: automated tests. Run: node tests/app.test.js (Node 18+) */
var fs=require('fs'),path=require('path'),vm=require('vm');
var ROOT=path.join(__dirname,'..'),PUB=path.join(ROOT,'public');
function read(p){return fs.readFileSync(p,'utf8')}
var pass=0,fail=0;function t(n,c){if(c)pass++;else{fail++;console.log('FAIL',n)}}
function scriptOf(html){var o=[];html.replace(/<script>\n([\s\S]*?)<\/script>/g,function(m,a){o.push(a)});return o[0]}
// ---- shared logic (taken from the farmer page, which carries all of it)
var farmerHtml=read(path.join(PUB,'farmer.html'));
eval(scriptOf(farmerHtml).match(/\/\*LOGIC\*\/([\s\S]*?)\/\*END\*\//)[1]);
function base(o){var f={name:'Ann',phone:'0712345678',mode:'collect',area:'',date:'2026-12-02',time:'12:00',note:'',amounts:{spinach:'50'}};for(var k in o)f[k]=o[k];return f}
function it(id){return ITEMS.filter(function(i){return i.id===id})[0]}
(async function(){
// ===== data
t('12 default items',DEFAULTS.length===12);
t('categories',it('spinach').category==='vegetables'&&it('eggs').category==='eggs'&&it('turkey').category==='poultry'&&it('chicken-broiler').category==='poultry'&&it('kondoo').category==='sheep');
t('sellers',it('spinach').seller==='AK'&&['eggs','turkey','kondoo','chicken-kienyeji'].every(function(i){return it(i).seller==='EM'}));
t('AK minimums',['spinach','sukuma','matumbo','kunde','managu','sagaa'].every(function(i){return it(i).min===50})&&it('sagaa-boiled').min===100);
t('EM limited and priced as told',['eggs','chicken-broiler','chicken-kienyeji','turkey','kondoo'].every(function(i){return it(i).status==='low'})&&it('eggs').price===600&&it('kondoo').price===3000&&it('kondoo').approx&&it('turkey').price===null);
t('no photos or descriptions invented',DEFAULTS.every(function(d){return d.images.length===0&&d.description===''}));
t('groups in order',groupByCat(ITEMS).map(function(x){return x.key}).join()==='vegetables,poultry,eggs,sheep'&&groupByCat([{id:'x',category:'honey'}]).pop().label==='Other');
t('ampm',ampm('09:30')==='9:30 am'&&ampm('18:30')==='6:30 pm'&&ampm('12:00')==='12:00 pm'&&ampm('00:05')==='12:05 am');
t('priceText',priceText(it('eggs'))==='KES 600 per tray'&&priceText(it('kondoo'))==='About KES 3000 per sheep'&&priceText(it('turkey'))==='Price on request'&&priceText(it('spinach'))==='Minimum KES 50');
t('stock labels',stockLbl(it('eggs'))==='Limited, may run out'&&stockLbl({qty:5,status:'low'})==='5 left'&&stockLbl({qty:0,status:'in'})==='Out of stock'&&isOut({status:'out'})&&!isOut({status:'low'}));
// ===== order rules
var v=validate(base());t('amount order ok, line has id and group',v.ok&&v.lines[0].id==='spinach'&&v.lines[0].cat==='vegetables');
t('below minimum',validate(base({amounts:{spinach:'30'}})).err==='Spinach: minimum is KES 50.');
t('boiled sagaa needs 100',!validate(base({amounts:{'sagaa-boiled':'50'}})).ok&&validate(base({amounts:{'sagaa-boiled':'100'}})).ok);
v=validate(base({amounts:{eggs:'2'}}));t('2 trays = 1200',v.ok&&v.total===1200);
v=validate(base({amounts:{eggs:'1','chicken-kienyeji':'2'}}));t('unpriced item counted',v.ok&&v.total===600&&v.unpriced===1);
t('whole numbers only',!validate(base({amounts:{eggs:'1.5'}})).ok&&!validate(base({amounts:{eggs:'abc'}})).ok);
it('eggs').status='out';t('out of stock refused',validate(base({amounts:{eggs:'1'}})).err==='Eggs is out of stock.');it('eggs').status='low';
it('eggs').qty=3;t('quantity cap',validate(base({amounts:{eggs:'4'}})).err==='Only 3 Eggs left.'&&validate(base({amounts:{eggs:'3'}})).ok);it('eggs').qty=null;
t('missing name or bad phone',!validate(base({name:' '})).ok&&!validate(base({phone:'abc'})).ok&&!validate(base({amounts:{}})).ok);
t('collect needs no area, delivery does',validate(base()).ok&&!validate(base({mode:'delivery'})).ok&&validate(base({mode:'delivery',area:'Roysambu'})).ok);
t('order hours',validate(base({time:'09:29'})).late===true&&validate(base({time:'09:30'})).late===false&&validate(base({time:'18:30'})).late===false&&validate(base({time:'18:31'})).late===true);
var f1=base({amounts:{spinach:'50',eggs:'2','chicken-kienyeji':'1'},time:'08:00',note:'Please call first'}),v1=validate(f1),m1=buildMessage(f1,v1);
t('message lines and total',m1.indexOf('- Spinach: KES 50')>-1&&m1.indexOf('- Eggs: 2 tray (KES 1200)')>-1&&m1.indexOf('- Chicken, kienyeji: 1 bird (price to confirm)')>-1&&m1.indexOf('Items total: KES 1250')>-1&&m1.indexOf('Plus 1 item(s) to be priced')>-1);
t('message collection point, hours flag, comment',m1.indexOf('Collect at: Demo Pickup Point')>-1&&m1.indexOf('(outside 09:30-18:30, please confirm)')>-1&&m1.indexOf('Comment: Please call first')>-1);
var row=orderRow(f1,v1);
t('order record is new, has no fee or cost',row.status==='new'&&row.place===CFG.collectAt&&row.outside_hours===true&&row.items.length===3&&row.total===1250&&!('fee' in row)&&!('cost' in row));
t('quickTotal',quickTotal({spinach:'50',eggs:'2',turkey:'1'}).total===1250&&quickTotal({spinach:'50',eggs:'2',turkey:'1'}).unpriced===1);
t('phone and whatsapp url',normPhone('0712 345 678')==='254712345678'&&normPhone('+254 712 345 678')==='254712345678'&&waUrl('0712345678','Hi there').indexOf('https://wa.me/254712345678?text=Hi%20there')===0&&waUrl('','x')==='');
// ===== item forms
var r=parseItemForm({name:' Bantam ',qty:'',price:'',unit:'bird',min:'',status:'low',approx:true,description:'  Free range  ',category:'poultry',seller:'em'},'unit');
t('form unit item',r.ok&&r.item.qty===null&&r.item.price===null&&r.item.approx===false&&r.item.description==='Free range'&&r.item.seller==='EM');
t('form values',parseItemForm({name:'Eggs',qty:'12',price:'650',unit:'tray',status:'out',approx:true,category:'eggs'},'unit').item.qty===12);
t('amount item default min 50',parseItemForm({name:'M',status:'in',category:'vegetables'},'amount').item.min===50);
t('description capped at 600',parseItemForm({name:'M',status:'in',category:'eggs',description:new Array(900).join('a')},'unit').item.description.length===600);
t('form rejects bad input',!parseItemForm({name:'',status:'in'},'unit').ok&&!parseItemForm({name:'A',qty:'-1',status:'in'},'unit').ok&&!parseItemForm({name:'A',qty:'2.5',status:'in'},'unit').ok&&!parseItemForm({name:'A',price:'x',status:'in'},'unit').ok&&!parseItemForm({name:'A',status:'zzz'},'unit').ok&&!parseItemForm({name:'A',status:'in',category:'honey'},'unit').ok);
t('slug',slug('Chicken, Kienyeji!',[])==='chicken-kienyeji'&&slug('Eggs',['eggs'])==='eggs-2'&&slug('!!!',[])==='item');
t('shrinkDims',JSON.stringify(shrinkDims(4000,3000,900))==='{"w":900,"h":675}'&&JSON.stringify(shrinkDims(500,400,900))==='{"w":500,"h":400}');
var rw=toRow(Object.assign({},it('kondoo'),{sort:9,images:['u1']})),bk=fromRow(rw);
t('database row round trip',bk.id==='kondoo'&&bk.category==='sheep'&&bk.price===3000&&bk.approx&&bk.min===null&&bk.sort===9&&bk.images[0]==='u1'&&rw.min_amount===null&&/^\d{4}-\d\d-\d\dT/.test(rw.updated_at));
// ===== sample images and descriptions
var pi=decodeURIComponent(placeholderImg({id:'x',category:'poultry',name:'Hens & "Cocks"'}).split(',').slice(1).join(','));
t('sample image is an inline svg, no external file',placeholderImg(it('eggs')).indexOf('data:image/svg+xml')===0&&/href|xlink|%3Cimage/i.test(placeholderImg(it('eggs')))===false);
t('sample image labelled, name escaped',pi.indexOf('SAMPLE IMAGE')>-1&&pi.indexOf('Hens &amp; &quot;Cocks&quot;')>-1&&pi.indexOf('🐔')>-1);
t('emoji per product type',decodeURIComponent(placeholderImg(it('turkey'))).indexOf('🦃')>-1&&decodeURIComponent(placeholderImg(it('kondoo'))).indexOf('🐑')>-1&&decodeURIComponent(placeholderImg(it('eggs'))).indexOf('🥚')>-1);
t('sample svg well formed',(function(){var x=decodeURIComponent(placeholderImg(it('spinach')).split(',').slice(1).join(','));return x.indexOf('<svg')===0&&x.lastIndexOf('</svg>')===x.length-6})());
t('sample descriptions are generic',sampleDesc(it('spinach'))==='Spinach, fresh from our partner farm. The farmer will add full details soon.'&&sampleDesc(it('kondoo')).indexOf('partner farmer')>-1&&sampleDesc({name:'X',category:'zzz'}).indexOf('partner farm')>-1);
t('photoNote',photoNote({images:[]})==='No photo yet'&&photoNote({})==='No photo yet'&&photoNote({images:['a','b']})==='Photos: 2');
// ===== insights, comments, csv
var orders=[
{status:'completed',total:700,created_at:'2026-12-01T09:00:00Z',note:'Great, more eggs please',items:[{id:'spinach',name:'Spinach',cat:'vegetables',qty:0,amount:100},{id:'eggs',name:'Eggs',cat:'eggs',qty:1,amount:600}]},
{status:'completed',total:50,created_at:'2026-12-01T10:00:00Z',note:'',items:[{id:'spinach',name:'Spinach',cat:'vegetables',qty:0,amount:50}]},
{status:'new',total:3000,items:[{id:'kondoo',name:'Kondoo (sheep)',cat:'sheep',qty:1,amount:3000}]},
{status:'cancelled',total:50,items:[{id:'sukuma',name:'Sukuma wiki',cat:'vegetables',qty:0,amount:50}]}];
var ins=insights(orders,ITEMS);
t('insights count only completed orders',ins.n===2&&ins.total===750&&ins.byItem.length===2);
t('insights ranking and totals',ins.byItem[0].id==='spinach'&&ins.byItem[0].orders===2&&ins.byItem[0].amount===150&&ins.byItem[0].seller==='AK'&&ins.byItem[1].qty===1&&ins.byCat[0].key==='vegetables'&&ins.bySeller.filter(function(x){return x.key==='EM'})[0].amount===600);
t('insights empty',insights([],ITEMS).n===0&&insights([{status:'new',items:[]}],ITEMS).n===0);
t('comments leave out names, phones and prices',commentsText(orders)==='[2026-12-01] Spinach; Eggs x1 | Great, more eggs please');
t('csv cell safety',csvCell('a,b')==='"a,b"'&&csvCell('say "hi"')==='"say ""hi"""'&&csvCell('=1+1')==="'=1+1"&&csvCell('@x')==="'@x"&&csvCell('+254712345678')==='+254712345678');
t('kept estimate',kept({total:150,fee:'30',cost:'100'})===80&&kept({total:150})===150);
var csv=toCSV([Object.assign({created_at:'2026-12-01T09:00:00Z',order_date:'2026-12-02',order_time:'12:00',outside_hours:false,name:'=cmd',phone:'0712345678',mode:'collect',place:'Demo Pickup Point',fee:30,cost:100},orders[0])]),ln=csv.split('\r\n');
t('csv export',csv.charCodeAt(0)===0xFEFF&&ln[0].replace('\ufeff','').split(',').length===15&&ln[1].indexOf("'=cmd")>-1&&ln[1].indexOf(',630,')>-1&&ln[1].indexOf('Spinach KES 100; Eggs x1 KES 600')>-1);
// ===== network helpers (stand-in server)
CFG.supaUrl='https://x.supabase.co';CFG.supaKey='ANON';TOKEN='USERTOK';
t('userEmail',userEmail('admin')==='admin@b14hub.app'&&userEmail(' farmer.a ')==='farmer.a@b14hub.app'&&userEmail('a@b.com')==='a@b.com');
t('headers: publishable key only in apikey; signed-in token in Authorization; legacy JWT key still works',sbH().apikey==='ANON'&&sbH().Authorization===undefined&&sbH('T').Authorization==='Bearer T'&&(function(){var o=CFG.supaKey;CFG.supaKey='eyJhbGciOiJIUzI1NiJ9.x.y';var h=sbH();CFG.supaKey=o;return h.Authorization==='Bearer eyJhbGciOiJIUzI1NiJ9.x.y'})());
var calls=[];
global.fetch=async function(u,o){calls.push({u:u,o:o});return {ok:true,status:200,text:async function(){return '[{"id":"a"}]'}}};
var d=await api('GET','/rest/v1/items?select=*',undefined,{anon:true});
t('public read sends the publishable key in apikey only',calls[0].o.headers.apikey==='ANON'&&calls[0].o.headers.Authorization===undefined&&d[0].id==='a'&&!calls[0].o.headers['Content-Type']);
await api('PATCH','/rest/v1/items?id=eq.eggs',{a:1},{prefer:'return=minimal'});
t('write uses the signed-in token',calls[1].o.method==='PATCH'&&calls[1].o.headers.Authorization==='Bearer USERTOK'&&calls[1].o.headers['Content-Type']==='application/json'&&calls[1].o.body==='{"a":1}');
await api('POST','/storage/v1/object/product-images/AK/1.jpg','BLOB',{raw:true,ctype:'image/jpeg'});
t('photo upload is raw with its type',calls[2].o.body==='BLOB'&&calls[2].o.headers['Content-Type']==='image/jpeg');
for(var st of [401,403]){global.fetch=async function(){return {ok:false,status:st}};var e1='';try{await api('GET','/x')}catch(e){e1=e.message}t(st+' means sign in again',e1==='auth')}
global.fetch=async function(){return {ok:false,status:500}};var e2='';try{await api('GET','/x')}catch(e){e2=e.message}t('server error message',e2==='Request failed (500)');
var seq=[];global.fetch=async function(u){seq.push(u);if(u.indexOf('/auth/v1/token')>-1)return {ok:true,status:200,json:async function(){return {access_token:'NEWTOK',user:{id:'uid1'}}}};return {ok:true,status:200,text:async function(){return '[{"user_id":"uid1","role":"farmer","seller":"AK","display_name":"Farmer AK"}]'}}};
TOKEN='';var me=await signIn('farmer.a','pw');
t('sign in loads the role',me.role==='farmer'&&me.seller==='AK'&&TOKEN==='NEWTOK'&&seq[1].indexOf('user_id=eq.uid1')>-1);
var bodySent;global.fetch=async function(u,o){if(u.indexOf('/auth/v1/token')>-1){bodySent=o.body;return {ok:false,status:400,json:async function(){return {error:'x'}}}}return {ok:true,status:200,text:async function(){return '[]'}}};
TOKEN='';var e3='';try{await signIn('admin','bad')}catch(e){e3=e.message}
t('wrong password refused',e3==='Wrong username or password.'&&TOKEN===''&&JSON.parse(bodySent).email==='admin@b14hub.app');
global.fetch=async function(u){if(u.indexOf('/auth/v1/token')>-1)return {ok:true,status:200,json:async function(){return {access_token:'T2',user:{id:'u2'}}}};return {ok:true,status:200,text:async function(){return '[]'}}};
var e4='';try{await signIn('x','y')}catch(e){e4=e.message}t('account without a role is refused',/no role/.test(e4)&&TOKEN==='');
// password change
var pc=[];global.fetch=async function(u,o){pc.push({u:u,o:o});return {ok:true,status:200}};TOKEN='USERTOK';
var e5='';try{await changePassword('short')}catch(e){e5=e.message}t('short password refused, no request',e5==='Use at least 8 characters.'&&pc.length===0);
await changePassword('a-long-password');
t('password change request',pc[0].u==='https://x.supabase.co/auth/v1/user'&&pc[0].o.method==='PUT'&&pc[0].o.headers.Authorization==='Bearer USERTOK'&&JSON.parse(pc[0].o.body).password==='a-long-password');
global.fetch=async function(){return {ok:false,status:401}};e5='';try{await changePassword('a-long-password')}catch(e){e5=e.message}t('expired session on password change',e5==='auth');
global.fetch=async function(){return {ok:false,status:422,json:async function(){return {msg:'Password is too weak'}}}};e5='';try{await changePassword('a-long-password')}catch(e){e5=e.message}t('server reason shown',e5==='Password is too weak');
// ===== pages in sandboxes
function boot(page,pre,qa){var els={},sb;qa=qa||{};
function mk(id){return els[id]=els[id]||{id:id,style:{},value:'',hidden:false,readOnly:false,textContent:'',innerHTML:'',checked:false,className:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},getAttribute(){return null},hasAttribute(){return false},appendChild(){},remove(){},select(){}}}
var html0=read(path.join(PUB,page+'.html')),staticIds={};(html0.slice(0,html0.indexOf('<script')).match(/id="([^"]+)"/g)||[]).forEach(function(m){staticIds[m.slice(4,-1)]=1});
function known(id){if(staticIds[id])return true;return Object.keys(els).some(function(k){return typeof els[k].innerHTML==='string'&&els[k].innerHTML.indexOf('id="'+id+'"')>-1})}
mk('mode').value='collect';var store={};
sb={document:{getElementById:function(id){return known(id)?mk(id):null},querySelectorAll(s){return qa[s]||[]},querySelector(){return mk('tg')},addEventListener(type,fn){(sb.__h=sb.__h||{});(sb.__h[type]=sb.__h[type]||[]).push(fn)},createElement(tag){if(tag==='canvas')return {width:0,height:0,getContext(){return {drawImage(){}}},toDataURL(){return 'data:image/jpeg;base64,AAAA'},toBlob(cb){cb({size:1,type:'image/jpeg'})}};return mk('x')},body:{className:'',appendChild(){}},documentElement:{setAttribute(){}}},
window:{addEventListener(){},open(u){sb.__opened=u}},location:{hash:''},localStorage:{getItem(k){return store[k]||null},setItem(k,v){store[k]=v}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
confirm(){return true},alert(){},setInterval(f,ms){(sb.__timers=sb.__timers||[]).push(ms);return 1},clearInterval(){},fetch:async function(){return {ok:false,status:500}},URL:{},Blob:function(){},console:console,__store:store};
if(pre)Object.assign(sb,pre);vm.createContext(sb);
var html=read(path.join(PUB,page+'.html')),ok=true,err='';try{vm.runInContext(scriptOf(html),sb)}catch(e){ok=false;err=e.message}
return {sb:sb,els:els,html:html,ok:ok,err:err}}
// ----- customer page
var P=boot('index',{B14_CONFIG:{phone:'0712345678'}},{'.amt':[{getAttribute(){return 'spinach'},value:'50'}]});
t('index runs',P.ok);if(!P.ok)console.log(P.err);
t('customer page has no staff links, sign-in or password code',['Farmer sign-in','Team sign-in','farmer.html','admin.html','guide.html','#farmer','#admin','id="login"','signIn(','changePassword','Change password'].every(function(k){return P.html.indexOf(k)===-1}));
t('customer page loads config.js and shows a privacy line',P.html.indexOf('<script src="config.js"></script>')>-1&&P.html.indexOf('used only to handle this order')>-1);
t('settings come from config.js',P.sb.CFG.phone==='0712345678'&&P.sb.CFG.collectAt==='Demo Pickup Point');
var c=P.els.cats.innerHTML;
t('expandable groups with counts',c.indexOf('<summary><span>Vegetables</span><span>7</span>')>-1&&c.indexOf('<summary><span>Poultry</span><span>3</span>')>-1&&c.indexOf('>Eggs</span><span>1<')>-1&&c.indexOf('>Sheep</span><span>1<')>-1);
t('flip cards; WhatsApp phrase appears once, not on cards',c.indexOf('class="fb"')>-1&&c.indexOf('Need more information')===-1&&P.els.exl.innerHTML.split('Need more information').length===2);
t('instructions explain tap-to-flip and the icon, and the minute refresh',P.els.exl.innerHTML.indexOf('Tap a product card, or the ↻ icon on it, to turn it over')>-1&&P.els.exl.innerHTML.indexOf('refreshes by itself every minute')>-1);
t('instructions: six points, "we" voice, hours',P.els.exl.innerHTML.split('<li>').length===7&&P.els.exl.innerHTML.indexOf('We serve between 9:30 am and 6:30 pm.')>-1&&P.els.exl.innerHTML.indexOf(' I ')===-1);
t('collection point is locked in the area box',P.els.area.value==='Demo Pickup Point'&&P.els.area.readOnly===true);
t('whatsapp icon link',P.els.fab.href.indexOf('https://wa.me/254712345678')===0);
var cb=P.els.cats.innerHTML,backs=(cb.match(/class="fb"/g)||[]).length,imgs=(cb.match(/class="fb"><b>[^<]*<\/b><p class="meta">[^<]*<\/p><img src="data:image\/svg\+xml/g)||[]).length;
t('all 12 card backs show a sample image and description',backs===12&&imgs===12);
t('slideshow: one sample slide per group until real photos exist',(P.els.car.innerHTML.match(/class="slide/g)||[]).length===4&&P.els.car.innerHTML.indexOf('class="dots"')>-1);
P.els.name.value='Ann';P.els.phone.value='0712345678';P.els.time.value='12:00';P.els.date.value='2026-12-02';P.els.note.value='Please call';
P.sb.document.getElementById('send').onclick();
t('send opens WhatsApp with the order',/^https:\/\/wa\.me\/254712345678\?text=/.test(P.sb.__opened||'')&&decodeURIComponent(P.sb.__opened).indexOf('- Spinach: KES 50')>-1);
var saved=JSON.parse(P.sb.__store.b14orders||'[]');
t('order saved for admin in demo mode',saved.length===1&&saved[0].status==='new'&&saved[0].note==='Please call'&&saved[0].items[0].id==='spinach');
P.sb.ITEMS[0].images=['https://x.supabase.co/storage/v1/object/public/product-images/AK/1.jpg'];P.sb.ITEMS[0].description='Picked this morning.';P.sb.renderItems();P.sb.renderCar();
var cc=P.els.cats.innerHTML;
t('a real photo and the farmer text replace the sample on that card only',cc.indexOf('Picked this morning.')>-1&&cc.indexOf('AK/1.jpg')>-1&&(cc.match(/data:image\/svg\+xml/g)||[]).length===11);
t('slideshow uses only real photos once any exist',P.els.car.innerHTML.indexOf('AK/1.jpg')>-1&&P.els.car.innerHTML.indexOf('data:image')===-1&&(P.els.car.innerHTML.match(/class="slide/g)||[]).length===1);
var P2=boot('index',{});P2.els.name.value='A';P2.sb.document.getElementById('send').onclick();
t('demo mode with an empty order: asks for items, nothing opens',P2.els.err.hidden===false&&!P2.sb.__opened&&P2.els.demo.hidden===true);
var P2b=boot('index',{},{'.amt':[{getAttribute(){return 'spinach'},value:'50'}]});P2b.els.name.value='Ann';P2b.els.phone.value='0712345678';P2b.els.time.value='12:00';P2b.els.date.value='2026-12-02';P2b.sb.document.getElementById('send').onclick();
t('demo mode: shows the message a customer would send, opens nothing, saves the order in the browser',P2b.els.demo.hidden===false&&P2b.els.demotxt.textContent.indexOf('- Spinach: KES 50')>-1&&!P2b.sb.__opened&&JSON.parse(P2b.sb.__store.b14orders).length===1);
var P2c=boot('index',{B14_CONFIG:{supaUrl:'https://x.supabase.co',supaKey:'ANON'}},{'.amt':[{getAttribute(){return 'spinach'},value:'50'}]});P2c.els.name.value='Ann';P2c.els.phone.value='0712345678';P2c.els.time.value='12:00';P2c.els.date.value='2026-12-02';P2c.sb.document.getElementById('send').onclick();
t('live site with no phone number set: refuses, never shows the demo message',P2c.els.err.hidden===false&&/not set up/.test(P2c.els.err.textContent)&&P2c.els.demo.hidden===true&&!P2c.sb.__opened);
var posted=[];var P3=boot('index',{B14_CONFIG:{phone:'0712345678',supaUrl:'https://x.supabase.co',supaKey:'ANON'},fetch:async function(u,o){posted.push({u:u,o:o});return {ok:true,status:200,text:async function(){return '[]'}}}},{'.amt':[{getAttribute(){return 'eggs'},value:'2'}]});
P3.els.name.value='Bo';P3.els.phone.value='0712345678';P3.els.time.value='12:00';P3.els.date.value='2026-12-02';P3.sb.document.getElementById('send').onclick();
var po=posted.filter(function(p){return p.u.indexOf('/rest/v1/orders')>-1&&p.o.method==='POST'})[0];
t('connected: order posted with the publishable key only, status new',!!po&&po.o.headers.apikey==='ANON'&&po.o.headers.Authorization===undefined&&JSON.parse(po.o.body).status==='new'&&JSON.parse(po.o.body).total===1200);

// ----- automatic refresh of the customer page
var rowsA=DEFAULTS.map(function(d){return toRow(d)}),cur=rowsA,getCalls=0;
function mkRows(price){return rowsA.map(function(r){return Object.assign({},r,r.id==='eggs'?{price:price}:{})})}
var AUTO=boot('index',{B14_CONFIG:{phone:'0712345678',supaUrl:'https://x.supabase.co',supaKey:'ANON'},fetch:async function(u,o){if(u.indexOf('/rest/v1/items')>-1&&o.method==='GET'){getCalls++;return {ok:true,status:200,text:async function(){return JSON.stringify(cur)}}}return {ok:true,status:200,text:async function(){return '[]'}}}},{'.fl.flipped':[{getAttribute(){return 'eggs'}}]});
await new Promise(function(r){setTimeout(r,20)});
t('connected page checks for new stock every 60 seconds; demo page does not',AUTO.sb.__timers.indexOf(60000)>-1&&(P.sb.__timers||[]).indexOf(60000)===-1);
t('first load shows the price from the database',AUTO.els.cats.innerHTML.indexOf('KES 600 per tray')>-1);
cur=mkRows(650);await AUTO.sb.refreshItems();
t('a farmer price change appears without a reload',AUTO.els.cats.innerHTML.indexOf('KES 650 per tray')>-1&&AUTO.els.cats.innerHTML.indexOf('KES 600 per tray')===-1);
t('a card the customer turned over stays turned',/class="fl flipped" data-fid="eggs"/.test(AUTO.els.cats.innerHTML));
AUTO.els.cats.innerHTML='SENTINEL';await AUTO.sb.refreshItems();
t('no redraw when nothing changed',AUTO.els.cats.innerHTML==='SENTINEL');
cur=mkRows(700);AUTO.sb.document.activeElement={classList:{contains(c){return c==='amt'}}};await AUTO.sb.refreshItems();
t('waits while the customer is typing an amount',AUTO.els.cats.innerHTML==='SENTINEL');
AUTO.sb.document.activeElement=null;await AUTO.sb.refreshItems();
t('then updates',AUTO.els.cats.innerHTML.indexOf('KES 700 per tray')>-1);
var before=getCalls;AUTO.sb.document.hidden=true;cur=mkRows(710);await AUTO.sb.refreshItems();
t('does nothing while the tab is hidden',getCalls===before&&AUTO.els.cats.innerHTML.indexOf('KES 710')===-1);
AUTO.sb.document.hidden=false;AUTO.sb.fetch=async function(){return {ok:false,status:500}};AUTO.els.cats.innerHTML='KEEP';await AUTO.sb.refreshItems();
t('a failed check changes nothing',AUTO.els.cats.innerHTML==='KEEP'&&AUTO.sb.ITEMS.length===12);
t('turn icon is a labelled button on both faces',(P.els.cats.innerHTML.match(/class="rot" role="button" aria-label="Turn the card over"/g)||[]).length===24);
// ----- farmer page
var F=boot('farmer',{});
t('farmer page (demo) shows own products only',F.ok&&F.els.fbody.innerHTML.indexOf('Spinach')>-1&&F.els.fbody.innerHTML.indexOf('Eggs')===-1&&F.sb.document.body.className==='fm');
t('farmer page has no admin or shop and is noindex',F.html.indexOf('id="admin"')===-1&&F.html.indexOf('id="cats"')===-1&&F.html.indexOf('noindex')>-1);
t('farmer page shows who needs a photo',F.els.fbody.innerHTML.indexOf('No photo yet')>-1);
F.sb.EDIT='spinach';F.sb.renderFarmer();var fb=F.els.fbody.innerHTML;
t('farmer form is friendly',fb.indexOf('data-st="in"')>-1&&fb.indexOf('Few left')>-1&&fb.indexOf('Finished')>-1&&fb.indexOf('id="e_file"')>-1&&fb.indexOf('multiple')>-1&&fb.indexOf('About this product')>-1&&fb.indexOf('Customers see a sample picture until you add one.')>-1&&fb.indexOf('e_seller')===-1);
t('change-password controls exist',F.html.indexOf('id="chpw"')>-1&&F.html.indexOf('id="pwsave"')>-1);
var RC={B14_CONFIG:{supaUrl:'https://x.supabase.co',supaKey:'ANON'}};
var FR=boot('farmer',RC);
t('connected and signed out: sign-in only',FR.els.login.hidden===false&&FR.els.ltitle.textContent==='Farmer sign-in'&&FR.els.fbody.innerHTML==='');
FR.sb.ME={role:'admin',display_name:'B14 Hub'};FR.sb.chk();
t('admin account blocked on farmer page',FR.els.login.hidden===false&&/B14 Hub team panel/.test(FR.els.lerr.textContent)&&FR.els.fbody.innerHTML==='');
FR.sb.ME={role:'farmer',seller:'EM',display_name:'Farmer EM'};FR.sb.chk();
t('farmer EM sees only EM products',FR.els.login.hidden===true&&FR.els.fbody.innerHTML.indexOf('Eggs')>-1&&FR.els.fbody.innerHTML.indexOf('Spinach')===-1);
var gd=FR.sb.document.getElementById;gd('pw1').value='abcdefgh1';gd('pw2').value='different1';gd('pwsave').onclick();
t('mismatched new passwords are caught before any request',/not the same/.test(gd('pwmsg').textContent));
// ----- admin page
var A=boot('admin',{});
t('admin page (demo) shows dashboard tabs and groups',A.ok&&A.els.abody.innerHTML.indexOf('data-tab="insights"')>-1&&A.els.atab.innerHTML.indexOf('Vegetables (7)')>-1&&A.els.atab.innerHTML.indexOf('Farmer EM')>-1);
t('admin page has no farmer or shop and is noindex',A.html.indexOf('id="farmer"')===-1&&A.html.indexOf('id="cats"')===-1&&A.html.indexOf('noindex')>-1);
t('admin list shows photo status',A.sb.aItems().indexOf('No photo yet')>-1);
A.sb.EDIT='eggs';var ai=A.sb.aItems();A.sb.EDIT=null;
t('admin form has farmer code, minimum and full status list',ai.indexOf('id="e_seller"')>-1&&ai.indexOf('id="e_min"')>-1&&ai.indexOf('Pre-order only')>-1);
A.sb.ORDERS=orders.map(function(o){return Object.assign({name:'N',phone:'0700000000',mode:'collect',place:'Demo Pickup Point',order_date:'d',order_time:'t'},o)});
t('orders, insights and comments tabs',A.sb.aOrders().indexOf('Download for Excel')>-1&&A.sb.aInsights().indexOf('What is moving')>-1&&A.sb.aInsights().indexOf('By farmer')>-1&&A.sb.aComments().indexOf('Great, more eggs please')>-1&&A.sb.aComments().indexOf('0700')===-1);
A.sb.ORDERS=[];t('insights empty message',A.sb.aInsights().indexOf('No completed orders yet')>-1);
var AR=boot('admin',RC);
t('connected and signed out: sign-in only',AR.els.login.hidden===false&&AR.els.ltitle.textContent==='B14 Hub team sign-in'&&AR.els.abody.innerHTML==='');
AR.sb.ME={role:'farmer',seller:'AK',display_name:'Farmer AK'};AR.sb.chk();
t('farmer blocked on admin page',AR.els.login.hidden===false&&/farmer panel/.test(AR.els.lerr.textContent)&&AR.els.abody.innerHTML==='');

// ----- crop maths, photo messages, price rules
var cr=clampCrop(4000,3000,320,180,1,0,0);
t('crop: 16:9 window over the whole photo',Math.abs(cr.sw-4000)<1e-6&&Math.abs(cr.sh-2250)<1e-6&&Math.abs(cr.sw/cr.sh-16/9)<1e-9&&cr.sx===0&&cr.sy===0);
var c2=clampCrop(4000,3000,320,180,1,-500,-500);t('crop: the photo cannot be dragged off the box',c2.x===0&&c2.y===-60&&c2.sy===750&&clampCrop(4000,3000,320,180,1,50,50).x===0);
var z2=zoomCrop(4000,3000,320,180,1,0,-30,2);t('crop: zoom keeps the centre',Math.abs(z2.x+160)<1e-6&&Math.abs(z2.y+150)<1e-6&&Math.abs(z2.sw-2000)<1e-6);
var seed=7,rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647},inside=true;
for(var i=0;i<300;i++){var iw=200+rnd()*5000,ih=200+rnd()*5000,z=1+rnd()*3,rr=clampCrop(iw,ih,320,180,z,-rnd()*9000,-rnd()*9000);if(rr.sx<-1e-6||rr.sy<-1e-6||rr.sx+rr.sw>iw+1e-6||rr.sy+rr.sh>ih+1e-6)inside=false}
t('crop: the cut-out is always inside the photo (300 random cases)',inside);
t('photo error messages are plain',photoError(new Error('auth'))==='Please sign in again.'&&/HEIC/.test(photoError(new Error('decode')))&&/not set up/.test(photoError(new Error('Bucket not found')))&&/not allowed/.test(photoError(new Error('new row violates row-level security policy')))&&/JPG or PNG/.test(photoError(new Error('mime type image/gif is not supported')))&&/too big/.test(photoError(new Error('The object exceeded the maximum allowed size')))&&/Could not add the photo/.test(photoError(new Error('boom'))));
t('smallest order must be 1 or more',!parseItemForm({name:'M',status:'in',category:'vegetables',min:'0'},'amount').ok&&parseItemForm({name:'M',status:'in',category:'vegetables',min:'60'},'amount').item.min===60);
global.fetch=async function(){return {ok:false,status:400,text:async function(){return JSON.stringify({message:'new row violates row-level security policy'})}}};
var e6='';try{await api('POST','/storage/v1/object/product-images/AK/1.jpg','B',{raw:true,ctype:'image/jpeg'})}catch(e){e6=e.message}
t('storage refusal shows the reason, not "sign in again"',e6!=='auth'&&/policy/.test(e6)&&/not allowed/.test(photoError(new Error(e6))));
global.fetch=async function(){return {ok:false,status:403,text:async function(){return JSON.stringify({message:'new row violates row-level security policy'})}}};e6='';try{await api('POST','/x','B')}catch(e){e6=e.message}t('403 with a policy message is not a sign-in problem',e6!=='auth');
global.fetch=async function(){return {ok:false,status:401,text:async function(){return JSON.stringify({message:'JWT expired'})}}};e6='';try{await api('GET','/x')}catch(e){e6=e.message}t('401 still means sign in again',e6==='auth');
// ----- customer popup viewer and slide-shaped pictures
var clk=P.sb.__h.click[0],lbEl=P.sb.document.getElementById('lb'),lbImg=P.sb.document.getElementById('lbimg');
t('customer page has the popup',P.html.indexOf('id="lb"')>-1&&P.html.indexOf('.slide img,.fb img{cursor:zoom-in}')>-1&&P.els.exl.innerHTML.indexOf('Tap the photo to see it bigger')>-1);
clk({target:{tagName:'IMG',src:'data:image/svg+xml;x',getAttribute(){return 'Eggs'},closest(s){return s==='.fb'?{}:null}}});
t('tapping a card photo opens it bigger with the product name',lbEl.hidden===false&&lbImg.src==='data:image/svg+xml;x'&&P.sb.document.getElementById('lbcap').textContent==='Eggs');
clk({target:{id:'lbclose',tagName:'BUTTON',closest(){return null}}});t('Close hides it',lbEl.hidden===true&&lbImg.src==='');
clk({target:{tagName:'IMG',src:'https://x/slide.jpg',getAttribute(){return 'Spinach'},closest(s){return s==='#car'?{}:null}}});t('tapping a slideshow photo opens it too',lbEl.hidden===false&&lbImg.src==='https://x/slide.jpg');
clk({target:{id:'lb',tagName:'DIV',closest(){return null}}});t('tapping outside the picture closes it',lbEl.hidden===true);
clk({target:{tagName:'IMG',src:'s',getAttribute(){return ''},closest(s){return s==='.fb'?{}:null}}});P.sb.__h.keydown[0]({key:'Escape'});t('Escape closes it',lbEl.hidden===true);
var toggled=0;clk({target:{tagName:'DIV',id:'',closest(s){return s==='.fl'?{classList:{toggle(){toggled++}}}:(s==='input'?null:null)}}});t('tapping elsewhere on a card still turns it',toggled===1);
t('sample pictures are slide shaped (16:9)',decodeURIComponent(placeholderImg(it('eggs'))).indexOf('viewBox="0 0 400 225"')>-1&&P.html.indexOf('.car{position:relative;aspect-ratio:16/9;')>-1&&P.html.indexOf('aspect-ratio:16/9;object-fit:cover;margin-top:6px')>-1);
// ----- farmer form: price / smallest order, how it is sold, photos
F.sb.EDIT='spinach';F.sb.renderFarmer();var fs1=F.els.fbody.innerHTML;
t('AK can set the smallest order for spinach',fs1.indexOf('Smallest order in KES (minimum)')>-1&&fs1.indexOf('id="e_min"')>-1&&fs1.indexOf('value="50"')>-1&&fs1.indexOf('id="grp_amount">')>-1&&fs1.indexOf('id="grp_unit" hidden')>-1&&fs1.indexOf('id="e_kind"')>-1&&fs1.indexOf('e_seller')===-1);
F.sb.ITEMS.forEach(function(x){if(x.id==='eggs')x.seller='AK'});F.sb.EDIT='eggs';F.sb.renderFarmer();var fs2=F.els.fbody.innerHTML;F.sb.EDIT=null;
t('an items sold by number shows its price and unit',fs2.indexOf('id="grp_unit">')>-1&&fs2.indexOf('id="grp_amount" hidden')>-1&&fs2.indexOf('value="600"')>-1&&fs2.indexOf('value="tray"')>-1);
t('two photo buttons: camera and gallery',fs1.indexOf('Take a photo')>-1&&fs1.indexOf('capture="environment"')>-1&&fs1.indexOf('Choose a photo')>-1&&fs1.indexOf('id="e_file" accept="image/*" multiple hidden')>-1);
t('crop window is part of the staff pages only',farmerHtml.indexOf('id="czoom"')>-1&&read(path.join(PUB,'admin.html')).indexOf('id="czoom"')>-1&&read(path.join(PUB,'index.html')).indexOf('id="czoom"')===-1&&farmerHtml.indexOf('Use this photo')>-1);
var saves=[],puts=[];
var FS=boot('farmer',{B14_CONFIG:{supaUrl:'https://x.supabase.co',supaKey:'ANON'},
 fetch:async function(u,o){if(u.indexOf('/rest/v1/items')>-1&&o.method==='GET')return {ok:true,status:200,text:async function(){return JSON.stringify(rowsA)}};
  if(u.indexOf('/storage/v1/object/')>-1){puts.push({u:u,o:o});return {ok:true,status:200,text:async function(){return '{"Key":"x"}'}}}
  if(o.method==='PATCH'||o.method==='POST')saves.push({u:u,o:o});return {ok:true,status:200,text:async function(){return ''}}},
 FileReader:function(){var self=this;self.readAsDataURL=function(){Promise.resolve().then(function(){self.result='data:image/jpeg;base64,AAAA';self.onload()})}},
 Image:function(){var self=this;Object.defineProperty(self,'src',{set:function(){Promise.resolve().then(function(){self.width=4000;self.height=3000;if(self.onload)self.onload()})}})}});
await new Promise(function(r){setTimeout(r,20)});
FS.sb.TOKEN='TOK';FS.sb.ME={role:'farmer',seller:'AK',display_name:'Farmer AK'};FS.sb.EDIT='spinach';FS.sb.chk();
var gf=FS.sb.document.getElementById;
gf('e_name').value='Spinach';gf('e_min').value='60';gf('e_desc').value='Fresh daily';FS.sb.doSave('spinach');await new Promise(function(r){setTimeout(r,20)});
var sv=saves[0]&&JSON.parse(saves[0].o.body);
t('AK saves a new smallest order (admin not needed)',!!sv&&saves[0].o.method==='PATCH'&&saves[0].u.indexOf('id=eq.spinach')>-1&&sv.min_amount===60&&sv.kind==='amount'&&sv.seller==='AK'&&sv.description==='Fresh daily'&&saves[0].o.headers.Authorization==='Bearer TOK');
FS.sb.EDIT='spinach';FS.sb.chk();gf=FS.sb.document.getElementById;gf('e_name').value='Spinach';gf('e_kind').value='unit';gf('e_price').value='20';gf('e_unit').value='bunch';FS.sb.doSave('spinach');await new Promise(function(r){setTimeout(r,20)});
sv=saves[1]&&JSON.parse(saves[1].o.body);
t('AK can switch an item to "sold by number" with her own price',!!sv&&sv.kind==='unit'&&sv.price===20&&sv.unit==='bunch'&&sv.min_amount===null);
FS.sb.EDIT='spinach';FS.sb.chk();gf=FS.sb.document.getElementById;
FS.sb.__h.change[0]({target:{id:'e_kind',value:'unit'}});
t('choosing "by number" shows price fields and hides the minimum',gf('grp_amount').hidden===true&&gf('grp_unit').hidden===false);
FS.sb.__h.change[0]({target:{id:'e_kind',value:'amount'}});t('and back',gf('grp_amount').hidden===false&&gf('grp_unit').hidden===true);
var inp={id:'e_file',files:[{name:'a.jpg'}],value:'C:\\a.jpg'};FS.sb.__h.change[0]({target:inp});
await new Promise(function(r){setTimeout(r,20)});
t('choosing a photo opens the crop window and clears the file box',FS.sb.document.getElementById('crop').hidden===false&&inp.value==='');
gf('cok').onclick();await new Promise(function(r){setTimeout(r,30)});
t('"Use this photo" uploads a JPEG into the farmer\'s own folder',puts.length===1&&/\/storage\/v1\/object\/product-images\/AK\/\d+\.jpg$/.test(puts[0].u)&&puts[0].o.headers['Content-Type']==='image/jpeg'&&puts[0].o.headers.Authorization==='Bearer TOK'&&FS.sb.document.getElementById('crop').hidden===true);
t('the new photo shows as a thumbnail with a message',gf('thumbs').innerHTML.indexOf('https://x.supabase.co/storage/v1/object/public/product-images/AK/')>-1&&/Photo added/.test(gf('umsg').textContent));
FS.sb.__h.change[0]({target:{id:'e_cam',files:[{name:'b.jpg'}],value:'x'}});await new Promise(function(r){setTimeout(r,20)});gf('ccancel').onclick();await new Promise(function(r){setTimeout(r,20)});
t('Cancel in the crop window skips the photo',/Photo skipped/.test(gf('umsg').textContent)&&puts.length===1);
var FH=boot('farmer',{B14_CONFIG:{supaUrl:'https://x.supabase.co',supaKey:'ANON'},FileReader:function(){var self=this;self.readAsDataURL=function(){Promise.resolve().then(function(){self.onerror()})}}});
FH.sb.TOKEN='TOK';FH.sb.ME={role:'farmer',seller:'AK',display_name:'Farmer AK'};FH.sb.EDIT='spinach';FH.sb.chk();
FH.sb.__h.change[0]({target:{id:'e_file',files:[{name:'x.heic'}],value:'x'}});await new Promise(function(r){setTimeout(r,20)});
t('a photo the browser cannot read gives a plain explanation',/HEIC/.test(FH.sb.document.getElementById('umsg').textContent));
var hdr0=JSON.stringify(JSON.parse(read(path.join(ROOT,'vercel.json'))).headers);
t('security headers still allow the photos and nothing more',hdr0.indexOf("img-src 'self' data: https://*.supabase.co")>-1&&hdr0.indexOf('blob:')===-1);
// ----- farmer guide
var G=read(path.join(PUB,'guide.html'));
t('guide: large print, key steps, no staff links, no secrets',G.indexOf('font:22px')>-1&&G.indexOf('Change password')>-1&&G.indexOf('SAMPLE IMAGE')>-1&&G.indexOf('Use this photo')>-1&&G.indexOf('smallest order')>-1&&G.indexOf('Our promise to you')>-1&&G.indexOf('admin')===-1&&G.indexOf('noindex')>-1);
// ===== repository checks
function walk(d,o){fs.readdirSync(d).forEach(function(n){if(n==='.git'||n==='node_modules')return;var p=path.join(d,n);fs.statSync(p).isDirectory()?walk(p,o):o.push(p)});return o}
var files=walk(ROOT,[]),secrets=['Ak'+'@14','Em'+'!14','b'+'#14hub'],keyLike=/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|sb_secret_[A-Za-z0-9_-]{8,}/;
t('no passwords or key-like strings in any file (config.js is checked separately)',files.every(function(f){var s=read(f);return !secrets.some(function(x){return s.indexOf(x)>-1})&&(path.basename(f)==='config.js'||!keyLike.test(s))}));
var cfg=read(path.join(PUB,'config.js'));
function cfgVal(k){var m=cfg.match(new RegExp(k+':\\s*"([^"]*)"'));return m?m[1]:null}
var ckey=cfgVal('supaKey'),curl=cfgVal('supaUrl');
function jwtRole(k){try{return JSON.parse(Buffer.from(k.split('.')[1],'base64').toString()).role}catch(e){return null}}
t('config.js has its three settings; the key is blank (demo) or a PUBLIC key, never a secret one',cfgVal('phone')!==null&&curl!==null&&ckey!==null&&(ckey===''||/^sb_publishable_[A-Za-z0-9_-]+$/.test(ckey)||jwtRole(ckey)==='anon'));
t('config.js project address looks right when set',curl===''||/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(curl));
var vj=JSON.parse(read(path.join(ROOT,'vercel.json')));
var allHdr=JSON.stringify(vj.headers);
t('only public/ is published, with security headers',vj.outputDirectory==='public'&&allHdr.indexOf('Content-Security-Policy')>-1&&allHdr.indexOf("frame-ancestors 'none'")>-1&&allHdr.indexOf('X-Frame-Options')>-1&&allHdr.indexOf('nosniff')>-1&&['/farmer.html','/admin.html','/guide.html'].every(function(p){return allHdr.indexOf(p)>-1&&allHdr.indexOf('noindex')>-1}));
t('public folder holds only site files',fs.readdirSync(PUB).sort().join()==='admin.html,config.js,farmer.html,guide.html,index.html');
t('.gitignore protects secrets',/\.env/.test(read(path.join(ROOT,'.gitignore')))&&/service_role/.test(read(path.join(ROOT,'.gitignore'))));
var sql=read(path.join(ROOT,'supabase','setup.sql'));
t('sql: row level security on all three tables',['items','profiles','orders'].every(function(x){return sql.indexOf('alter table public.'+x+' enable row level security')>-1}));
t('sql: policies re-runnable and visitors cannot write',(sql.match(/create policy/g)||[]).length===(sql.match(/drop policy if exists/g)||[]).length&&sql.indexOf("status = 'new' and fee is null and cost is null")>-1&&sql.indexOf('to anon, authenticated using (true)')>-1);
t('sql: farmers limited to own seller code, only admin deletes and reads orders',sql.indexOf("seller = public.my_seller()")>-1&&sql.indexOf('"admin removes items"')>-1&&sql.indexOf('"admin reads orders"')>-1&&sql.indexOf('3145728')>-1&&sql.indexOf('allowed_mime_types')>-1);
t('sql: users cannot edit profiles',!/create policy "[^"]*" on public\.profiles for (insert|update|delete)/.test(sql));
// ===== documents
var readme=read(path.join(ROOT,'README.md')),docs=fs.readdirSync(path.join(ROOT,'docs'));
t('9 numbered documents plus the staff guide',docs.length===9&&['01-problem-and-scope','02-requirements','03-architecture','04-threat-model','05-ai-policy-and-limits','06-testing-and-release','07-operations-runbook','08-local-github-vercel-guide','09-farmer-meeting-plan'].every(function(n){return docs.indexOf(n+'.md')>-1}));
var badLinks=[];[['README.md',ROOT]].concat(docs.map(function(d){return ['docs/'+d,path.join(ROOT,'docs')]})).forEach(function(x){var s=read(path.join(ROOT,x[0]));(s.match(/\]\((?!http|#|mailto)[^)\s]+\)/g)||[]).forEach(function(l){var rel=l.slice(2,-1).split('#')[0];if(rel&&!fs.existsSync(path.join(x[1],rel)))badLinks.push(x[0]+' -> '+rel)})});
t('all relative links in the documents resolve',badLinks.length===0);if(badLinks.length)console.log(badLinks);
var mm=0,mmBad=[];['README.md'].concat(docs.map(function(d){return 'docs/'+d})).forEach(function(f){(read(path.join(ROOT,f)).match(/```mermaid\n[\s\S]*?```/g)||[]).forEach(function(b){mm++;var s=b.replace(/```mermaid\n|```/g,''),first=s.trim().split('\n')[0].trim();
var okType=/^(flowchart|sequenceDiagram|erDiagram|graph)/.test(first),bal=(/^erDiagram/.test(first)?['[]','()']:['[]','()','{}']).every(function(p){return s.split(p[0]).length===s.split(p[1]).length}),sg=(s.match(/^\s*subgraph /gm)||[]).length===(s.match(/^\s*end\s*$/gm)||[]).length;
if(!(okType&&bal&&sg))mmBad.push(f+': '+first)})});
t('diagrams: '+mm+' mermaid blocks look well formed (render them on GitHub to be sure)',mm>=8&&mmBad.length===0);if(mmBad.length)console.log(mmBad);
t('threat register has 32 numbered threats and the security tests',(read(path.join(ROOT,'docs','04-threat-model.md')).match(/^\| T\d\d /gm)||[]).length===32&&read(path.join(ROOT,'docs','04-threat-model.md')).indexOf('S5')>-1);
t('AI policy has rules, checklist and limits',/## 2\. Rules/.test(read(path.join(ROOT,'docs','05-ai-policy-and-limits.md')))&&/Review checklist/.test(read(path.join(ROOT,'docs','05-ai-policy-and-limits.md')))&&/Known limits/.test(read(path.join(ROOT,'docs','05-ai-policy-and-limits.md'))));
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
})();
