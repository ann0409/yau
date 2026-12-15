
'use strict';
/* 月老事務所：純 JavaScript，無套件依賴。
 * 沿用原 Apps Script 部署；no-cors 無法證明試算表已寫入。
 * 要確認實際收單，需搭配可驗證回應的後端；本版只顯示「請求已送出」。
 */
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyIc0ZFMiPQPIz1ZAqLAWFkFtGSP7Iv6th32zG9Y9X3tlK356HcKw0BdiELL8qZqh-kPA/exec';
const STORE = { cart:'yuelao.cart.v3', wishes:'yuelao.wishes.v2', daily:'yuelao.daily.v2', receipt:'yuelao.receipt.v3', sent:'yuelao.sent.v3' };
const products = [
 {id:1,name:'緣籤筒',short:'緣籤筒',price:280,category:'ritual',art:'yuan_sticks',glyph:'籤',badge:'熱銷',desc:'收藏籤意・祈願好緣',detail:'白色緣籤筒與籤支造型文創擺件，象徵一份靜靜收藏的心願。適合放在書桌或送給重視儀式感的人。'},
 {id:2,name:'良緣簿',short:'良緣簿',price:220,category:'ritual',art:'book',glyph:'簿',badge:'',desc:'記錄心願・留住緣分',detail:'迷你簿冊造型的祈福選物，以良緣記事為主題，適合收藏或擺放在桌邊。'},
 {id:3,name:'緣心擺飾',short:'緣心擺飾',price:320,category:'decor',art:'heart_ornament',glyph:'心',badge:'熱銷',desc:'招來緣分・守護情緣',detail:'心形與花飾相結合的緣分擺飾，以溫暖陶土色傳遞祝福。可作居家擺設或送禮小物。'},
 {id:4,name:'緣線柱',short:'緣線柱',price:260,category:'decor',art:'thread_spool',glyph:'線',badge:'',desc:'牽起紅線・連結良緣',detail:'以繞線與愛心為設計意象的桌上祈福擺飾，寓意珍惜相遇與彼此的連結。'},
 {id:5,name:'月老公仔',short:'月老公仔',price:380,category:'decor',art:'moon_old',glyph:'老',badge:'',desc:'月老庇佑・姻緣順遂',detail:'以微笑月老形象設計的收藏公仔，適合擺在書桌與展示架，傳遞祝福心意。'},
 {id:6,name:'緣符瓶',short:'緣符瓶',price:180,category:'carry',art:'white_charm',glyph:'符',badge:'新品',desc:'納緣祈福・隨身守護',detail:'小巧的緣字護符造型文創飾物，將日常祝福收藏在身邊。實際配件與規格以店家確認為準。'}
];
const PRODUCT_PHOTOS = {
 'yuan_sticks':'assets/products/yuan_sticks.webp',
 'book':'assets/products/book.webp',
 'heart_ornament':'assets/products/heart_ornament.webp',
 'thread_spool':'assets/products/thread_spool.webp',
 'moon_old':'assets/products/moon_old.webp',
 'white_charm':'assets/products/white_charm.webp'
};
const fortunes = [
 {title:'從一句「最近好嗎」開始。',text:'有些距離，不需要很大的勇氣。用一句自然的問候，替今天留一個開頭。',color:'暖米色',hex:'#c9b38a',action:'傳一句真心的問候',word:'問候'},
 {title:'慢一點，也能剛剛好。',text:'不用急著替一段關係取名字。把注意力留給相處時的舒服，比猜測答案更有用。',color:'霧藍色',hex:'#728b9c',action:'聊天時，先好好聽完',word:'傾聽'},
 {title:'先把自己，照顧得很好。',text:'喜歡不只留給別人。好好吃一餐、讓自己休息，今天也值得被溫柔對待。',color:'茶綠色',hex:'#77836b',action:'留半小時給喜歡的事',word:'安放'},
 {title:'喜歡，可以說得簡單一點。',text:'一個具體的稱讚，比反覆斟酌的長篇訊息更自在。讓心意停在真誠的地方。',color:'磚紅色',hex:'#a65349',action:'說出一個真心的稱讚',word:'真誠'},
 {title:'替日常，換一條小路。',text:'去平常沒坐過的位置，看看不一樣的風景。不一定有故事，但你會多認識一點世界。',color:'蜂蜜色',hex:'#b28745',action:'試一個小小的新選擇',word:'新鮮'},
 {title:'不用猜，溫柔地問。',text:'如果有件事一直放在心裡，找個合適的時間說清楚。理解，常常從一個問題開始。',color:'藕粉色',hex:'#b78c93',action:'用「我想了解」開頭',word:'理解'},
 {title:'把謝謝，說得具體一點。',text:'有人記得你的喜好，有人剛好伸出援手。讓對方知道，這些小事你都有放在心上。',color:'陶土色',hex:'#b87e62',action:'謝謝一位照顧過你的人',word:'感謝'},
 {title:'舒服的距離，也是一種心意。',text:'不用為了靠近而勉強自己，也留一點空間給對方。讓彼此都能自在地說話。',color:'石灰色',hex:'#92938b',action:'說清楚一個自己的需要',word:'自在'},
 {title:'先見面，再慢慢聊。',text:'如果彼此都有意願，不妨約一個輕鬆的行程。散步或一杯飲料，都可以是好開場。',color:'可可色',hex:'#826453',action:'提出一個沒有壓力的邀約',word:'相聚'},
 {title:'留意，那些小小的默契。',text:'也許是相同的笑點，也許是聊不完的興趣。好好享受當下，不用急著把它變成什麼。',color:'酒紅色',hex:'#8d3037',action:'分享一首最近喜歡的歌',word:'分享'},
 {title:'不用完美，也能靠近。',text:'聊天偶爾卡住，說話偶爾害羞，都很正常。比起每句都漂亮，真實更容易讓人理解。',color:'奶茶色',hex:'#c0a083',action:'分享一件今天的小事',word:'自然'},
 {title:'把期待，放得輕一點。',text:'今天先做你能做的事，剩下的留給時間。沒有立即的回應，也不代表你不值得被喜歡。',color:'墨綠色',hex:'#53645b',action:'暫時放下手機去走走',word:'從容'}
];
const figures = [
 {name:'緣籤筒',glyph:'籤',art:'yuan_sticks',quote:'好事值得耐心等候。'},
 {name:'良緣簿',glyph:'簿',art:'book',quote:'把溫柔的日常好好記下。'},
 {name:'緣心擺飾',glyph:'心',art:'heart_ornament',quote:'把一份喜歡放在心上。'},
 {name:'緣線柱',glyph:'繫',art:'thread_spool',quote:'每一段連結都值得珍惜。'},
 {name:'月老公仔',glyph:'緣',art:'moon_old',quote:'願真心都有好好被看見。'},
 {name:'緣符瓶',glyph:'符',art:'white_charm',quote:'帶一份祝福去遇見今天。'}
];
const $ = id => document.getElementById(id);
const money = amount => 'NT$ ' + amount.toLocaleString('zh-TW');
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function readStore(key, fallback, session=false) { try { return JSON.parse((session?sessionStorage:localStorage).getItem(key)) ?? fallback; } catch { return fallback; } }
function writeStore(key, value, session=false) { try { (session?sessionStorage:localStorage).setItem(key,JSON.stringify(value));return true; } catch { return false; } }
function normalizeCart(value) {
 if (!Array.isArray(value)) return [];
 const seen = new Set();
 return value.filter(item => item && products.some(p=>p.id===item.id) && Number.isInteger(item.quantity) && item.quantity>0 && !seen.has(item.id) && seen.add(item.id)).map(item=>({id:item.id,quantity:Math.min(item.quantity,99)}));
}
let cart = normalizeCart(readStore(STORE.cart,[]));
try {const shared=new URLSearchParams(location.search).get('_cart');if(shared!==null){const parsed=JSON.parse(shared);cart=normalizeCart(parsed);writeStore(STORE.cart,cart);}}catch{}
// On an offline file:// preview, carry the non-personal cart contents in internal page URLs.
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href]');if(!link)return;
 const url=new URL(link.href,location.href);
 if(url.protocol==='file:' && /\.html$/i.test(url.pathname) && url.pathname!==location.pathname){
   url.searchParams.set('_cart',JSON.stringify(cart)); link.href=url.toString();
 }
},true);
let wishes = readStore(STORE.wishes,[]);
if (!Array.isArray(wishes)) wishes=[];
wishes=wishes.filter(item=>item && typeof item.text==='string' && typeof item.id==='string').slice(0,12).map(item=>({id:item.id,text:item.text.slice(0,80)}));
let category='all', orderSubmitting=false, selectedDetail=1;
let receipt = readStore(STORE.receipt,null,true);
if (!receipt || typeof receipt.text!=='string') receipt=null;
let sentOrders = readStore(STORE.sent,[],true);
if (!Array.isArray(sentOrders)) sentOrders=[];
sentOrders=sentOrders.filter(value=>typeof value==='string').slice(-30);
let toastTimer, dailyRecord=readStore(STORE.daily,null), currentDay='';
const memorySent = new Set(sentOrders);

function showToast(message) {
 const openDialogs=[...document.querySelectorAll('dialog[open]')];
 const current=openDialogs.at(-1);
 const target=current?.querySelector('.dialog-toast');
 if(target) { target.textContent=message;setTimeout(()=>{if(target.textContent===message)target.textContent='';},4500);return; }
 clearTimeout(toastTimer);$('toast-region').innerHTML='<div class="toast">'+esc(message)+'</div>';
 toastTimer=setTimeout(()=>{$('toast-region').replaceChildren();},4500);
}
function openDialog(id) {
 const el=$(id);if(el.open)return;
 el.showModal();document.body.style.overflow='hidden';
}
function closeDialog(el) {
 if(el.id==='checkout-modal' && orderSubmitting)return;
 el.close();
}
function syncBodyScroll() {document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':'';}
function packHTML(pink=false) {return `<div class="pack${pink?' pink':''}"><span class="pack-en">ATELIER DU DESTIN</span><strong>月老<br>事務所</strong><span class="pack-circle">緣</span><small>一盒，一個剛好的相遇。</small></div>`;}
function productArt(type) {
 const url = PRODUCT_PHOTOS[type];
 return url ? `<img class="product-photo" src="${url}" alt="" loading="lazy" decoding="async">` : '';
}
function renderProducts() {
 const grids=[$('product-grid'),$('home-product-grid')].filter(Boolean);if(!grids.length)return;
 const keyword=($('product-search')?.value||'').trim().toLowerCase();
 let results=products.filter(p=>(category==='all'||p.category===category) && (p.name+p.desc+p.detail).toLowerCase().includes(keyword));
 if($('product-sort')?.value==='price-asc')results.sort((a,b)=>a.price-b.price);
 if($('product-sort')?.value==='price-desc')results.sort((a,b)=>b.price-a.price);
 const cards=results.map(p=>`<article class="product-card"><button class="product-image" data-detail="${p.id}" aria-label="查看${p.name}商品介紹">${productArt(p.art)}${p.badge?`<span class="product-badge">${p.badge}</span>`:''}</button><div class="product-info"><h3><button data-detail="${p.id}">${p.name}</button></h3><p>${p.desc}</p><div class="product-bottom"><strong>${money(p.price)}</strong><button class="add-button" data-add="${p.id}" aria-label="將${p.name}加入購物袋" title="加入購物袋"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.2"/><circle cx="19" cy="20" r="1.2"/><path d="M2 3h3l2.5 13H20l2-9H6"/></svg></button></div></div></article>`).join('');
 grids.forEach(grid=>grid.innerHTML=cards);
 if($('product-empty'))$('product-empty').hidden=results.length!==0;
}
function openProduct(id) {
 const p=products.find(item=>item.id===id);if(!p)return;selectedDetail=id;
 $('detail-title').textContent=p.name;$('detail-image').innerHTML=productArt(p.art);
 $('detail-copy').innerHTML=`<p>${p.detail}</p><strong>${money(p.price)}</strong><p class="checkout-info">照片為 AI 風格化商品情境示意，造型與文字細節可能與實物不同，請依實際商品為準。提供超商取貨付款及正修科技大學面交。</p>`;
 if(typeof window.onYuelaoProductDetailOpen==='function')window.onYuelaoProductDetailOpen(p);
 openDialog('detail-dialog');
}
function cartItems() {return cart.map(item=>({...products.find(p=>p.id===item.id),quantity:item.quantity}));}
function cartSubtotal(){return cartItems().reduce((sum,item)=>sum+item.price*item.quantity,0);}
function cartKey(){return cart.map(item=>`${item.id}:${item.quantity}`).sort().join('|');}
function saveCart() {writeStore(STORE.cart,cart);}
function addToCart(id) {
 if(orderSubmitting)return;
 const product=products.find(p=>p.id===id);if(!product)return;
 const item=cart.find(item=>item.id===id);
 if(item && item.quantity>=99)return showToast('單款最多可選 99 件。');
 if(item)item.quantity++;else cart.push({id,quantity:1});
 saveCart();renderCart();showToast(`已加入「${product.short}」`);
}
function updateQty(id,change) {
 if(orderSubmitting)return;
 const item=cart.find(item=>item.id===id);if(!item)return;
 if(item.quantity+change>99)return showToast('單款最多可選 99 件。');
 item.quantity+=change;cart=cart.filter(item=>item.quantity>0);saveCart();renderCart();
}
function renderCart() {
 const count=cart.reduce((sum,item)=>sum+item.quantity,0);
 $('cart-count-badge').textContent=count;$('cart-heading-count').textContent=count?'('+count+')':'';
 $('cart-total').textContent=money(cartSubtotal());$('checkout-button').disabled=!count;
 $('cart-items').innerHTML=count?cartItems().map(item=>`<article class="cart-item"><div class="cart-thumb" aria-hidden="true">${productArt(item.art)}</div><div><h3>${item.name}</h3><p>${money(item.price)} / 件</p><div class="quantity-row"><div class="stepper"><button data-qty="${item.id}" data-change="-1" aria-label="減少${item.name}數量">−</button><span aria-label="數量">${item.quantity}</span><button data-qty="${item.id}" data-change="1" aria-label="增加${item.name}數量">＋</button></div><button class="remove-button" data-remove="${item.id}" aria-label="移除${item.name}">移除</button></div></div></article>`).join(''):'<div class="empty-state"><p class="serif" style="font-size:23px;margin-bottom:15px">心意，還有空位。</p><p>先挑一份喜歡的，再回來看看。</p><button class="text-button" data-action="browse" style="margin-top:20px">去逛逛選品 ↗</button></div>';
}
function getCheckoutTotals() {
 const method=document.querySelector('input[name="payment-method"]:checked').value;
 const subtotal=cartSubtotal(),shipping=cart.length && method==='cvs'?60:0;
 return {method,subtotal,shipping,total:subtotal+shipping};
}
function updateCheckoutMethod() {
 const t=getCheckoutTotals(),meetup=t.method==='meetup';
 $('checkout-store-fields').hidden=meetup;$('checkout-store-fields').disabled=meetup;
 $('checkout-store-name').required=!meetup;$('meetup-info').hidden=!meetup;
 ['subtotal','shipping','total'].forEach(key=>$('checkout-'+key+'-display').textContent=money(t[key]));
 $('checkout-items').innerHTML=cartItems().map(item=>`<div class="summary-line"><span>${item.name} × ${item.quantity}</span><span>${money(item.price*item.quantity)}</span></div>`).join('');
 $('checkout-payment-note').textContent=meetup?'正修科技大學面交時付現。時間與校內確切地點另行確認。':'超商到店付款；取件姓名需與身分證件相符。';
}
function checkout() {
 if(!cart.length)return showToast('結緣袋還是空的，先挑選商品吧。');
 closeDialog($('cart-dialog'));updateCheckoutMethod();
 $('order-status').textContent='';$('submit-order-button').disabled=false;$('submit-order-button').textContent='確認送出訂單 ↗';
 openDialog('checkout-modal');
}
function showCheckoutError(message,id) {
 $('order-status').textContent=message;
 if(id){$(id).setAttribute('aria-invalid','true');$(id).focus();}
}
function setOrderBusy(busy) {
 orderSubmitting=busy;
 $('checkout-form').querySelectorAll('input,select,button').forEach(el=>el.disabled=busy);
 if(!busy)updateCheckoutMethod();
}
function orderSummary(includeContact=false) {
 const t=getCheckoutTotals();
 const lines=['月老事務所｜結緣明細',''];
 cartItems().forEach(item=>lines.push(`${item.name} × ${item.quantity}　${money(item.price*item.quantity)}`));
 lines.push('',`商品小計：${money(t.subtotal)}`,`運費：${money(t.shipping)}`,`應付總額：${money(t.total)}`,`取貨付款：${t.method==='meetup'?'正修科技大學面交／現金付款':'超商取貨付款'}`);
 if(t.method==='meetup')lines.push('面交時間與校內確切地點另行約定。');
 else if($('checkout-store-name').value.trim())lines.push(`門市：${$('checkout-store-brand').value} ${$('checkout-store-name').value.trim()}`);
 if(includeContact){lines.push(`姓名：${$('checkout-name').value.trim()}`,`手機：${$('checkout-phone').value.trim()}`);}
 return lines.join('\n');
}
async function sendDataToGoogleSheet(action,data) {
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(SCRIPT_URL))throw new Error('尚未設定有效的訂單接收網址');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
 try {
  const body=new URLSearchParams({action,...data});
  await fetch(SCRIPT_URL,{method:'POST',body,mode:'no-cors',credentials:'omit',signal:controller.signal});
  // Opaque 回應只能表示請求傳送完成，不能證明試算表已新增資料。
 } finally {clearTimeout(timeout);}
}
async function submitOrder(event) {
 event?.preventDefault();if(orderSubmitting)return;
 if(!cart.length)return showCheckoutError('結緣袋是空的，訂單尚未送出。');
 $('checkout-form').querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
 const name=$('checkout-name').value.trim(),phone=$('checkout-phone').value.replace(/[\s-]/g,'');
 const storeName=$('checkout-store-name').value.trim(),t=getCheckoutTotals();
 if(!name)return showCheckoutError('訂單尚未送出：請填寫聯絡人姓名。','checkout-name');
 if(!/^09\d{8}$/.test(phone))return showCheckoutError('訂單尚未送出：手機須為 09 開頭、共 10 碼。','checkout-phone');
 if(t.method==='cvs'&&!storeName)return showCheckoutError('訂單尚未送出：請填寫門市名稱或店號。','checkout-store-name');
 // 同一分頁中的相同商品、姓名、電話與取貨方式，避免重複送出。
 const fingerprint=await hashText(JSON.stringify([cartKey(),name,phone,t.method,t.method==='cvs'?[$('checkout-store-brand').value,storeName]:null]));
 if(orderSubmitting)return;
 if(memorySent.has(fingerprint))return showCheckoutError('這份訂單已送出過，請先等候店家確認。可從頁面上方查看明細。');
 const orderId='YL-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
 const data={orderId,name,phone,store:t.method==='meetup'?'正修科技大學面交（現場現金付款；時間與校內地點另約）':$('checkout-store-brand').value+' '+storeName,paymentMethod:t.method==='meetup'?'正修科技大學面交（現金付款）':'超商取貨付款',subtotal:t.subtotal,shipping:t.shipping,total:t.total,items:cartItems().map(item=>`${item.name} x${item.quantity}`).join(', ')};
 const summary=orderSummary(false);
 setOrderBusy(true);$('submit-order-button').textContent='訂單傳送中…';$('order-status').textContent='正在傳送，請稍候。';
 let sent=false;
 try {
  await sendDataToGoogleSheet('order',data);
  memorySent.add(fingerprint);writeStore(STORE.sent,[...memorySent].slice(-30),true);
  const timestamp=new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',dateStyle:'medium',timeStyle:'short'}).format(new Date());
  receipt={text:`${summary}\n\n送出時間：${timestamp}\n請求識別碼：${orderId}\n狀態：請求已送出，待店家確認。`,cartKey:cartKey()};
  // 不保存姓名、手機；保留購物車，避免未收到訂單時失去明細。
  writeStore(STORE.receipt,receipt,true);updateReceipt();sent=true;
 } catch(error) {
  showCheckoutError('暫時無法確認送出結果，資料已保留。請先向店家確認是否收到，再決定是否重試。');
 } finally {
  setOrderBusy(false);$('submit-order-button').textContent='確認送出訂單 ↗';
  if(sent){closeDialog($('checkout-modal'));showToast('訂單請求已送出，待店家確認。明細已保留在頁面上方。');}
 }
}
async function hashText(text) {
 if(globalThis.crypto?.subtle){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
 // 無 Web Crypto 時只在記憶體防重複，不把姓名、手機存入瀏覽器。
 let hash=2166136261;for(const char of text){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return 'fallback-'+(hash>>>0).toString(16);
}
function updateReceipt() { $('receipt-banner').hidden=!receipt;if(receipt)$('receipt-text').textContent=receipt.text; }
async function copyText(text) {
 try {if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');await navigator.clipboard.writeText(text);showToast('已複製，可以貼到訊息或記事本。');}
 catch {$('copy-text').value=text;openDialog('copy-dialog');$('copy-text').focus();$('copy-text').select();}
}
function taipeiDate(now=new Date()) {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-');
}
function refreshDaily() {
 if(!$('daily-content'))return;
 const day=taipeiDate();if(day===currentDay)return;currentDay=day;
 $('daily-date').textContent=day.replaceAll('-',' / ')+' · 今日一籤';
 if(!dailyRecord||dailyRecord.date!==day||!Number.isInteger(dailyRecord.index)||!fortunes[dailyRecord.index])dailyRecord=null;
 renderDaily();
}
function renderDaily() {
 if(!dailyRecord){$('daily-content').innerHTML='<span class="kicker muted">你的今日小籤，還未拆封</span><h3>給今天，一點好心情。</h3><p>把步調放慢，想著此刻的自己。<br>一張小籤，一個可以試試的日常行動。</p><button class="button" data-action="draw-daily">拆開今日小籤 <span aria-hidden="true">↗</span></button>';return;}
 const f=fortunes[dailyRecord.index];
 $('daily-content').innerHTML=`<span class="kicker muted">第 ${String(dailyRecord.index+1).padStart(2,'0')} 籤 · ${f.word}</span><h3>${f.title}</h3><p>${f.text}</p><div class="daily-details"><div><strong>今日色彩</strong><span class="fortune-color" style="background:${f.hex}"></span>${f.color}</div><div><strong>試試這個小行動</strong>${f.action}</div></div><div class="daily-bottom"><small>今天就收下這一張，明天再來。<br>以台北時間換日更新。</small><button class="text-button" data-action="copy-daily">複製小籤 ↗</button></div>`;
}
function drawDaily() {
 refreshDaily();if(dailyRecord)return;
 // 依日期固定籤序，即使儲存受限或重新整理，同一天也保持相同。
 const days=Math.floor(Date.parse(currentDay+'T00:00:00Z')/86400000);
 dailyRecord={date:currentDay,index:((days*7+3)%fortunes.length+fortunes.length)%fortunes.length};
 writeStore(STORE.daily,dailyRecord);renderDaily();$('daily-content').classList.remove('draw-anim');requestAnimationFrame(()=>$('daily-content').classList.add('draw-anim'));
}
function renderWishes() {
 if(!wishes.length){$('wish-wall').innerHTML='<article class="wish-tag"><p>願日常裡的小小心意，<br>都有人好好接住。</p><small>示範心願 · 換你寫一張</small></article><article class="wish-tag"><p>也願今天的自己，<br>比昨天更自在一點。</p><small>示範心願 · 給自己也很好</small></article>';return;}
 $('wish-wall').innerHTML=wishes.map(w=>`<article class="wish-tag"><button type="button" data-delete-wish="${esc(w.id)}" aria-label="刪除這張心願">×</button><p>${esc(w.text)}</p><small>我的心願 · 僅此瀏覽器</small></article>`).join('');
}
function postWish(event) {
 event.preventDefault();const text=$('wish-input').value.trim();if(!text)return showToast('先寫下一句心願吧。');
 if(wishes.length>=12)return showToast('最多保留 12 張心願，先移除一張，再掛上新的吧。');
 wishes.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),text:text.slice(0,80)});
 const saved=writeStore(STORE.wishes,wishes);renderWishes();$('wish-input').value='';$('wish-count').textContent='0';showToast(saved?'心願已掛好，留在這裡陪你。':'心願已掛好；目前瀏覽器無法儲存，關閉後不會保留。');
}
let isOrbiting=!matchMedia('(prefers-reduced-motion: reduce)').matches,boxOpened=false,tearProgress=0,dragStart=null,tearStart=0,openingTimer=null;
function renderOrbit() {$('destiny-box').classList.toggle('box-orbiting',isOrbiting);$('orbit-button').textContent=isOrbiting?'暫停旋轉':'旋轉看看';$('orbit-button').setAttribute('aria-pressed',String(isOrbiting));}
function toggleOrbit(){if(boxOpened)return;isOrbiting=!isOrbiting;renderOrbit();}
function updateTear(progress){tearProgress=Math.max(0,Math.min(progress,100));$('tear-peeled').style.width=tearProgress+'%';$('tear-handle').style.left=`calc(${tearProgress}% - ${23*tearProgress/100}px)`;}
function revealFigure(){
 if(boxOpened)return;boxOpened=true;isOrbiting=false;renderOrbit();$('orbit-button').disabled=true;
 const f=figures[Math.floor(Math.random()*figures.length)];$('figure-glyph').textContent=f.glyph;$('figure-name').textContent=f.name;$('figure-quote').textContent=f.quote;
 $('destiny-box').classList.add('box-opened');$('figure-reveal').setAttribute('aria-hidden','true');$('tear-track').tabIndex=-1;
 $('box-result-photo').src=PRODUCT_PHOTOS[f.art] || 'assets/products/yuan_sticks.webp';$('box-result-photo').alt=f.name+'商品圖片';$('box-result-name').textContent=f.name;$('box-result-quote').textContent=f.quote;
 $('open-box-button').textContent='這一盒，遇見了'+f.name;$('open-box-button').disabled=true;$('box-status').textContent='你拆到了「'+f.name+'」・祝福已揭曉';
 window.setTimeout(()=>openDialog('box-result-dialog'),550);
}
function autoTearOpen(){
 if(boxOpened||openingTimer)return;isOrbiting=false;renderOrbit();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){updateTear(100);revealFigure();return;}
 openingTimer=setInterval(()=>{updateTear(tearProgress+5);if(tearProgress>=100){clearInterval(openingTimer);openingTimer=null;revealFigure();}},25);
}
function resetBoxStage(){
 const resultDialog=$('box-result-dialog');if(resultDialog?.open)closeDialog(resultDialog);
 clearInterval(openingTimer);openingTimer=null;boxOpened=false;dragStart=null;updateTear(0);
 $('destiny-box').classList.remove('box-opened');$('figure-reveal').setAttribute('aria-hidden','true');$('tear-track').tabIndex=0;
 $('open-box-button').disabled=false;$('open-box-button').innerHTML='幫我拆一盒 <span aria-hidden="true">↗</span>';$('orbit-button').disabled=false;
 $('box-status').textContent='向右拖曳拉條，或點「幫我拆一盒」';isOrbiting=!matchMedia('(prefers-reduced-motion: reduce)').matches;renderOrbit();
}
function toggleMenu(){const hidden=$('mobile-menu').hidden;$('mobile-menu').hidden=!hidden;$('menu-button').setAttribute('aria-expanded',String(hidden));}

// 月老好運籤桶：姻緣與演唱會雙主題，Web Audio 音效不需外部音檔。
const fortunePools = {
 love:[
  ['第01籤','上上籤','春風有信，花開有時','桃花不必急著追，真誠的交流會替緣分打開一扇窗。','主動參與喜歡的活動，讓新相遇自然發生。','把握自然相識的機會'],
  ['第02籤','中上籤','紅線微動，宜慢慢行','有好感的人值得認識，但別急著替對方下定義。舒服的相處比猜心更重要。','試著從共同興趣開始聊天，也記得尊重彼此步調。','先從一次輕鬆聊天開始'],
  ['第03籤','上籤','良緣相逢，心意漸明','若心中已有在意的人，近期適合用溫和而清楚的方式表達欣賞。','一句真誠的稱讚，勝過反覆揣測對方心意。','把欣賞說出口'],
  ['第04籤','平籤','雲開月明，先照自身','感情暫時沒有答案也沒關係。照顧好自己的生活，就是迎接好緣分的準備。','把時間留給喜歡的事，讓自己保持自在與自信。','先好好照顧自己'],
  ['第05籤','上上籤','雙心相映，順其自然','相處中的小默契正在累積。珍惜彼此願意付出的時間，不必急著催促結果。','安排一場沒有壓力的小約會，聽聽彼此最近的生活。','創造舒服的相處時光'],
  ['第06籤','中籤','舊事放下，新緣可期','過去的經驗可以成為提醒，不必成為新的束縛。給自己重新認識人的空間。','整理自己的期待與界線，選擇讓你感到安心的關係。','想清楚自己真正重視的事']
 ],
 concert:[
  ['第01籤','上上籤','好消息近，手速要穩','追星運勢明亮！搶票前先確認會員資格、付款方式與開賣時間，準備越充分越安心。','提前登入售票平台，確認網路與付款資料；仍以官方售票結果為準。','先把購票資料準備齊全'],
  ['第02籤','上籤','千里赴約，終有回音','演唱會緣分正在靠近。若首選場次不順，不妨留意官方加場或釋票公告。','只透過主辦與官方售票平台查詢，不要向陌生人匯款。','追蹤官方公告與釋票資訊'],
  ['第03籤','中上籤','座位隨緣，心意最真','座位不一定在最前方，但喜歡的歌在現場響起，就是值得珍藏的時刻。','先確認場館座位圖、視線遮蔽資訊與票價區間，再決定可接受的位置。','先研究場館座位圖'],
  ['第04籤','平籤','耐心守候，勿信偏門','購票過程可能需要多一點耐心。越是熱門場次，越要小心非官方交易與假票。','不要提供驗證碼或帳密，也不要使用來路不明的代購連結。','認明官方售票管道'],
  ['第05籤','上上籤','燈海如星，歡喜同行','與朋友一起期待的日子值得期待。事前把交通、入場規定與集合時間安排好。','確認演出日期、入場時間、交通方式及主辦單位公告。','把演唱會行程先安排好'],
  ['第06籤','中籤','好歌相伴，期待成真','不論最後坐在哪一區，帶著喜歡的心情赴約，就是這趟旅程最好的收穫。','準備行動電源、交通備案，並遵守現場拍攝與應援規範。','準備好當天的隨身用品']
 ]
};
let currentFortuneMode='love';
let fortuneAudioContext=null;
function fortuneTone(freq,duration,type='sine',volume=.045,delay=0){
 try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;fortuneAudioContext=fortuneAudioContext||new Ctx();if(fortuneAudioContext.state==='suspended')fortuneAudioContext.resume();const t=fortuneAudioContext.currentTime+delay;const osc=fortuneAudioContext.createOscillator(),gain=fortuneAudioContext.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,t);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain);gain.connect(fortuneAudioContext.destination);osc.start(t);osc.stop(t+duration+.03);}catch(e){}
}
function playShakeSound(){[520,430,570,390,510,450].forEach((n,i)=>fortuneTone(n,.09,'triangle',.035,i*.105));}
function playDrawSound(){fortuneTone(660,.22,'sine',.055,0);fortuneTone(880,.35,'sine',.05,.16);fortuneTone(1175,.5,'sine',.045,.32);}
function setFortuneMode(mode){currentFortuneMode=mode;document.querySelectorAll('[data-fortune-mode]').forEach(b=>{const active=b.dataset.fortuneMode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});const concert=mode==='concert';$('fortune-type-label').textContent=concert?'CONCERT LUCK':'LOVE FORTUNE';$('bucket-title').textContent=concert?'演唱會籤':'姻緣籤';$('stick-bucket').setAttribute('aria-label',concert?'演唱會好運籤桶':'月老姻緣籤桶');$('bucket-hint').textContent=concert?'想著最期待的演出，默念想去的那一場。':'雙手合十，想著心中的那個願望。';$('machine-status').textContent='籤桶已準備好';$('fortune-result').hidden=true;}
function drawFortune(){const bucket=$('stick-bucket'),button=$('draw-fortune-button'),result=$('fortune-result');if(!bucket||button.disabled)return;result.hidden=true;button.disabled=true;$('machine-status').textContent='月老正在搖籤…';$('bucket-hint').textContent='籤枝搖動中，請稍候…';bucket.classList.remove('picking');bucket.classList.add('shaking');playShakeSound();setTimeout(()=>{bucket.classList.remove('shaking');bucket.classList.add('picking');playDrawSound();$('machine-status').textContent='抽出一支好運籤！';setTimeout(()=>{const pool=fortunePools[currentFortuneMode],item=pool[Math.floor(Math.random()*pool.length)];$('result-number').textContent=item[0];$('result-grade').textContent=item[1];$('result-title').textContent=item[2];$('result-poem').textContent=item[3];$('result-message').textContent=item[4];$('result-advice').textContent=item[5];result.hidden=false;result.scrollIntoView({behavior:'smooth',block:'nearest'});$('bucket-hint').textContent='籤詩已抽出，願你今天收穫好心情。';button.disabled=false;button.innerHTML='再抽一支 <span aria-hidden="true">↗</span>';bucket.classList.remove('picking');},850);},1050);}

const actions={
 'open-cart':()=>{renderCart();openDialog('cart-dialog');},
 'draw-fortune':drawFortune,'draw-again':drawFortune,
 menu:toggleMenu,checkout,
 browse:()=>{closeDialog($('cart-dialog'));$('shop').scrollIntoView();},
 'copy-cart':()=>{if(!cart.length)return showToast('結緣袋還是空的。');copyText(['月老事務所｜商品明細',...cartItems().map(i=>`${i.name} × ${i.quantity}　${money(i.price*i.quantity)}`),`商品小計：${money(cartSubtotal())}`,'運費：超商 NT$ 60／正修科技大學面交免運'].join('\n'));},
 'copy-checkout':()=>copyText(orderSummary(true)),
 receipt:()=>{if(receipt){updateReceipt();openDialog('receipt-dialog');}},
 'copy-receipt':()=>{if(receipt)copyText(receipt.text);},
 'draw-daily':drawDaily,
 'copy-daily':()=>{refreshDaily();if(dailyRecord){const f=fortunes[dailyRecord.index];copyText(`月老事務所｜今日良緣 ${currentDay}\n${f.title}\n${f.text}\n今日色彩：${f.color}\n小行動：${f.action}`);}},
 'open-box':autoTearOpen,'reset-box':resetBoxStage,orbit:toggleOrbit,
 divination:()=>{$('divination-iframe').src||($('divination-iframe').src='https://yuelaoqiuqian.vercel.app');openDialog('divination-modal');}
};
document.addEventListener('click',event=>{
 const modeButton=event.target.closest('[data-fortune-mode]');if(modeButton){setFortuneMode(modeButton.dataset.fortuneMode);return;}
 const el=event.target.closest('button');if(!el)return;
 if(el.hasAttribute('data-close')){event.preventDefault();return closeDialog(el.closest('dialog'));}
 if(el.dataset.action){event.preventDefault();return actions[el.dataset.action]?.();}
 if(el.dataset.add)return addToCart(Number(el.dataset.add));
 if(el.dataset.detail)return openProduct(Number(el.dataset.detail));
 if(el.dataset.category){category=el.dataset.category;document.querySelectorAll('[data-category]').forEach(button=>button.setAttribute('aria-pressed',String(button===el)));renderProducts();return;}
 if(el.dataset.qty)return updateQty(Number(el.dataset.qty),Number(el.dataset.change));
 if(el.dataset.remove){cart=cart.filter(item=>item.id!==Number(el.dataset.remove));saveCart();renderCart();return;}
 if(el.dataset.deleteWish){wishes=wishes.filter(item=>item.id!==el.dataset.deleteWish);writeStore(STORE.wishes,wishes);renderWishes();}
});
$('product-search')?.addEventListener('input',renderProducts);$('product-sort')?.addEventListener('change',renderProducts);
$('detail-add').addEventListener('click',()=>addToCart(selectedDetail));
$('checkout-form').addEventListener('submit',submitOrder);
document.querySelectorAll('[name="payment-method"]').forEach(el=>el.addEventListener('change',()=>{updateCheckoutMethod();$('order-status').textContent='';}));
$('checkout-form').addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');});
$('wish-form')?.addEventListener('submit',postWish);$('wish-input')?.addEventListener('input',()=>$('wish-count').textContent=$('wish-input').value.length);
$('mobile-menu').addEventListener('click',event=>{if(event.target.closest('a')){$('mobile-menu').hidden=true;$('menu-button').setAttribute('aria-expanded','false');}});
document.querySelectorAll('dialog').forEach(dialog=>{
 dialog.addEventListener('close',syncBodyScroll);
 dialog.addEventListener('cancel',event=>{if(dialog.id==='checkout-modal'&&orderSubmitting)event.preventDefault();});
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog(dialog);}});
});
const track=$('tear-track');
track?.addEventListener('pointerdown',event=>{if(boxOpened||openingTimer)return;isOrbiting=false;renderOrbit();dragStart=event.clientX;tearStart=tearProgress;track.setPointerCapture(event.pointerId);});
track?.addEventListener('pointermove',event=>{if(dragStart===null||boxOpened)return;updateTear(tearStart+(event.clientX-dragStart)/track.clientWidth*100);if(tearProgress>=98){dragStart=null;updateTear(100);revealFigure();}});
track?.addEventListener('pointerup',()=>dragStart=null);track?.addEventListener('pointercancel',()=>dragStart=null);
track?.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();autoTearOpen();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDaily();});
setInterval(refreshDaily,60000);
renderProducts();renderCart();if($('wish-wall'))renderWishes();if($('daily-content'))refreshDaily();if($('destiny-box'))renderOrbit();updateReceipt();

