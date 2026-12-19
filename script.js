// Public website data. Supabase public key is safe to use in the browser when RLS is enabled.
const SUPABASE_URL = "https://ipfmhkoixlbbtxrialuj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0YaKjvm6_SMNFxZYaUEobA_qr3gjI0H";
const CONFIGURED = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") && !SUPABASE_ANON_KEY.includes("PASTE_");
const defaults={menu:[{name:"Ayam Gunting",price:8,description:"Original / Spicy",emoji:"🍗"},{name:"Sausage",price:3,description:"Seasoning available",emoji:"🌭"},{name:"Enoki Mushroom",price:5,description:"Crispy",emoji:"🍄"},{name:"Cheese Tofu",price:4,description:"Fried",emoji:"🧀"},{name:"Crab Sticks",price:4,description:"Fried",emoji:"🦀"}]};
const defaultStock=[{name:"Chicken",qty:12,low:5},{name:"Sausage",qty:10,low:5},{name:"Enoki",qty:7,low:4},{name:"Cheese Tofu",qty:8,low:4},{name:"Crab Sticks",qty:9,low:4}];
function load(key,fallback){try{let v=JSON.parse(localStorage.getItem(key));return v===null?structuredClone(fallback):v}catch{return structuredClone(fallback)}}
let orders=load("mahabbah_orders",[]),stock=load("mahabbah_stock",defaultStock);
const el=id=>document.getElementById(id);
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let menu=defaults.menu.map(x=>({...x}));
let promo={name:"Freshly Fried Specials",description:"Ask at the counter about today's available deals and flavours.",is_active:false,image_url:null};
let publicDb=null;
if(CONFIGURED&&window.supabase) publicDb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);

function renderMenu(){
  el("menuGrid").innerHTML=menu.map(x=>`<article class="card">${x.image_url?`<img class="menu-photo" src="${safe(x.image_url)}" alt="${safe(x.name)}">`:`<div class="emoji">${safe(x.emoji||"🍗")}</div>`}<h3>${safe(x.name)}</h3><p>${safe(x.description||"")}</p><p class="price">RM ${Number(x.price).toFixed(2)}</p></article>`).join("");
  el("productSelect").innerHTML=menu.map((x,i)=>`<option value="${i}">${safe(x.name)} - RM ${Number(x.price).toFixed(2)}</option>`).join("");
}
function renderPromo(){
  el("promoTitle").textContent=promo.name;
  el("promoDescription").textContent=promo.description||"";
  el("promoStatus").textContent=promo.is_active?"Current promotion":"Promotion details are not confirmed";
  const image=el("promoImage");
  if(promo.image_url){image.src=promo.image_url;image.alt=promo.name+" promotion";image.hidden=false;}else{image.removeAttribute("src");image.alt="";image.hidden=true;}
  const link=el("tiktokLink");link.removeAttribute("href");link.textContent="TikTok link not configured";link.style.pointerEvents="none";link.setAttribute("aria-disabled","true");
}
async function loadPublicContent(){
  if(!publicDb){renderMenu();renderPromo();return;}
  const [m,p]=await Promise.all([
    publicDb.from("menu_items").select("name,description,price,image_url").eq("is_active",true).order("sort_order").order("created_at"),
    publicDb.from("promotions").select("name,description,image_url,is_active").eq("is_active",true).order("created_at",{ascending:false}).limit(1)
  ]);
  if(!m.error&&m.data?.length) menu=m.data;
  if(!p.error&&p.data?.length) promo=p.data[0];
  renderMenu();renderPromo();
}
function save(){localStorage.setItem("mahabbah_orders",JSON.stringify(orders));localStorage.setItem("mahabbah_stock",JSON.stringify(stock))}
function renderOrders(){
  el("orderList").innerHTML=orders.length?orders.map(o=>`<div class="queueitem"><div><strong>#${o.id} · ${safe(o.customer)}</strong><p>${safe(o.qty)} × ${safe(o.product)} · RM ${o.total.toFixed(2)}</p><small>Status: ${safe(o.status)}</small></div><div><button type="button" data-next="${o.id}">${o.status==="Pending"?"Start Preparing":o.status==="Preparing"?"Mark Ready":"Complete"}</button> <button type="button" class="secondary" data-remove="${o.id}">Remove</button></div></div>`).join(""):"<p>No orders in the queue.</p>";
  document.querySelectorAll("[data-next]").forEach(b=>b.addEventListener("click",()=>{let o=orders.find(x=>x.id===Number(b.dataset.next));if(o)o.status=o.status==="Pending"?"Preparing":o.status==="Preparing"?"Ready":"Completed";save();renderOrders()}));
  document.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{orders=orders.filter(x=>x.id!==Number(b.dataset.remove));save();renderOrders()}));
}
function renderStock(){
  el("stockList").innerHTML=stock.map((s,i)=>`<div class="card"><h3>${safe(s.name)}</h3><p class="${s.qty<=s.low?"stocklow":"stockok"}">${s.qty<=s.low?"⚠ Low stock":"✓ Available"} · ${s.qty} units</p><label>Quantity <input type="number" min="0" max="9999" value="${s.qty}" data-stock="${i}"></label></div>`).join("");
  document.querySelectorAll("[data-stock]").forEach(x=>x.addEventListener("change",()=>{let n=Number(x.value);if(!Number.isInteger(n)||n<0||n>9999){alert("Enter a whole number between 0 and 9999.");renderStock();return}stock[Number(x.dataset.stock)].qty=n;save();renderStock()}));
}
el("orderForm").addEventListener("submit",e=>{e.preventDefault();let customer=el("customer").value.trim(),qty=Number(el("quantity").value),item=menu[Number(el("productSelect").value)];if(!customer||!item||!Number.isInteger(qty)||qty<1||qty>20){alert("Enter a customer name and quantity from 1 to 20.");return}orders.push({id:Date.now(),customer,qty,product:item.name,total:Math.round(item.price*qty*100)/100,status:"Pending"});save();renderOrders();e.target.reset()});
renderOrders();renderStock();loadPublicContent();
