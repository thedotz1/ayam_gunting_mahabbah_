/* Add your Supabase project URL and publishable (anon) key below.
   Never put a service-role/secret key in this file. */
const SUPABASE_URL = "https://ipfmhkoixlbbtxrialuj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0YaKjvm6_SMNFxZYaUEobA_qr3gjI0H";
const CONFIGURED = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("PASTE_") && !SUPABASE_ANON_KEY.includes("PASTE_");

const $ = (id) => document.getElementById(id);
const setupNotice = $("setupNotice");
const authPanel = $("authPanel");
const dashboard = $("dashboard");
const dialog = $("editorDialog");
let db = null;
let currentUser = null;
let editingImageUrl = "";
let menuItems = [];
let promotions = [];

if (!CONFIGURED || !window.supabase) {
  setupNotice.hidden = false;
  $("authMessage").textContent = "Supabase is not configured yet.";
} else {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  db.auth.getSession().then(({data}) => {
    if (data.session) { currentUser = data.session.user; showDashboard(); }
  });
  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    if (currentUser) showDashboard();
    else { dashboard.hidden = true; authPanel.hidden = false; }
  });
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) return;
  $("authMessage").textContent = "Signing in…";
  const {error} = await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  $("authMessage").textContent = error ? error.message : "";
});
$("logoutBtn").addEventListener("click", async () => { if(db) await db.auth.signOut(); });
$("addMenuBtn").addEventListener("click", () => openEditor("menu"));
$("addPromoBtn").addEventListener("click", () => openEditor("promotion"));
$("closeDialog").addEventListener("click", () => dialog.close());
$("cancelDialog").addEventListener("click", () => dialog.close());
$("recordImage").addEventListener("change", () => {
  const file = $("recordImage").files[0];
  if (file) $("imagePreview").src = URL.createObjectURL(file), $("imagePreview").hidden = false;
});

async function showDashboard() {
  if (!db || !currentUser) return;

  // Verify the signed-in account is explicitly allowlisted as a store admin.
  const userId = currentUser.id;
  const {data: adminRecord, error: adminError} = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  // Ignore a stale authorization response if the account changed meanwhile.
  if (!currentUser || currentUser.id !== userId) return;

  if (adminError || !adminRecord) {
    dashboard.hidden = true;
    authPanel.hidden = false;
    $("authMessage").textContent = adminError
      ? "Could not verify administrator access: " + adminError.message
      : "This account is not authorized to access the admin dashboard.";
    await db.auth.signOut();
    return;
  }

  $("authMessage").textContent = "";
  authPanel.hidden = true;
  dashboard.hidden = false;
  await loadRecords();
}
async function loadRecords() {
  $("menuList").innerHTML = '<p class="muted">Loading…</p>';
  $("promoList").innerHTML = '<p class="muted">Loading…</p>';
  const [m,p] = await Promise.all([
    db.from("menu_items").select("*").order("sort_order").order("created_at"),
    db.from("promotions").select("*").order("created_at",{ascending:false})
  ]);
  if (m.error || p.error) {
    const error = m.error || p.error;
    $("dashboardMessage").textContent = error.message + " — check the database setup and admin access.";
    $("menuList").innerHTML = '<p class="empty">Unable to load menu items.</p>';
    $("promoList").innerHTML = '<p class="empty">Unable to load promotions.</p>';
    return;
  }
  menuItems = m.data || []; promotions = p.data || [];
  $("menuCount").textContent = menuItems.length;
  $("promoCount").textContent = promotions.filter(x=>x.is_active).length;
  renderList("menu",menuItems); renderList("promotion",promotions);
}
function renderList(type, rows) {
  const target = type === "menu" ? $("menuList") : $("promoList");
  if (!rows.length) { target.innerHTML = '<p class="empty">Nothing here yet. Use the button above to add your first item.</p>'; return; }
  target.replaceChildren();
  rows.forEach(row => {
    const wrap=document.createElement("article"); wrap.className="item-row";
    const info=document.createElement("div"); info.className="item-info";
    if(row.image_url){const img=document.createElement("img");img.className="thumb";img.src=row.image_url;img.alt="";info.append(img);}
    const details=document.createElement("div");
    const title=document.createElement("strong");title.textContent=row.name;
    const sub=document.createElement("small");sub.textContent=type==="menu" ? "RM "+Number(row.price||0).toFixed(2) : (row.description||"Promotion");
    const status=document.createElement("span");status.className="status"+(row.is_active?"":" off");status.textContent=row.is_active?"Active":"Hidden";
    details.append(title,sub,status);info.append(details);
    const actions=document.createElement("div");actions.className="item-actions";
    const edit=document.createElement("button");edit.className="secondary";edit.textContent="Edit";edit.addEventListener("click",()=>openEditor(type,row));
    const del=document.createElement("button");del.className="danger";del.textContent="Delete";del.addEventListener("click",()=>deleteRecord(type,row));
    actions.append(edit,del);wrap.append(info,actions);target.append(wrap);
  });
}
function openEditor(type,row=null) {
  $("editorForm").reset(); $("recordId").value=row?.id||""; $("recordType").value=type;
  $("editorTitle").textContent=(row?"Edit ":"Add ")+(type==="menu"?"menu item":"promotion");
  $("editorEyebrow").textContent=type==="menu"?"PRODUCT CATALOGUE":"MARKETING";
  $("priceWrap").hidden=type!=="menu"; $("activeWrap").hidden=false;
  $("recordName").value=row?.name||""; $("recordPrice").value=row?.price??"";
  $("recordDescription").value=row?.description||""; $("recordActive").checked=row?.is_active??true;
  editingImageUrl=row?.image_url||""; $("recordImage").value="";
  $("imagePreview").hidden=!editingImageUrl; if(editingImageUrl)$("imagePreview").src=editingImageUrl;
  $("editorMessage").textContent=""; dialog.showModal();
}
async function uploadImage(file) {
  if (!file) return editingImageUrl;
  if (file.size>5*1024*1024) throw new Error("Image must be 5 MB or smaller.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
  const path=currentUser.id+"/"+crypto.randomUUID()+"."+ext;
  const {error}=await db.storage.from("site-assets").upload(path,file,{upsert:false,contentType:file.type});
  if(error) throw error;
  const {data}=db.storage.from("site-assets").getPublicUrl(path);
  return data.publicUrl;
}
$("editorForm").addEventListener("submit",async(event)=>{
  event.preventDefault(); const type=$("recordType").value; const id=$("recordId").value;
  const saveButton=$("editorForm").querySelector('button[type="submit"]');
  saveButton.disabled=true; $("editorMessage").textContent="Saving…";
  try {
    const image_url=await uploadImage($("recordImage").files[0]);
    const payload={name:$("recordName").value.trim(),description:$("recordDescription").value.trim(),image_url,is_active:$("recordActive").checked};
    if(type==="menu"){payload.price=Number($("recordPrice").value);if(!Number.isFinite(payload.price)||payload.price<0)throw new Error("Enter a valid non-negative price.");}
    const table=type==="menu"?"menu_items":"promotions";
    const query=id?db.from(table).update(payload).eq("id",id):db.from(table).insert(payload);
    const {error}=await query; if(error)throw error;
    dialog.close(); $("dashboardMessage").textContent="Changes saved successfully."; await loadRecords();
  } catch(error) { $("editorMessage").textContent=error.message||"Could not save changes."; }
  finally { saveButton.disabled=false; }
});
async function deleteRecord(type,row) {
  if(!confirm('Delete "'+row.name+'"? This cannot be undone.'))return;
  const {error}=await db.from(type==="menu"?"menu_items":"promotions").delete().eq("id",row.id);
  $("dashboardMessage").textContent=error?error.message:"Item deleted.";
  if(!error)await loadRecords();
}