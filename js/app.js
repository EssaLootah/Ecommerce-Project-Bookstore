// Shared utilities used by every page.
const configured = /^https:\/\/.+/.test(SUPABASE_URL) && !SUPABASE_KEY.startsWith('YOUR_');
const db = configured && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const $ = id => document.getElementById(id);
const money = n => 'AED ' + Number(n).toFixed(2);
const escapeHTML = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {programming:'</>',business:'B',database:'SQL',math:'∑',notebook:'▤',highlighters:'✎',pens:'✒',calculator:'÷',pocket:'+',drive:'↔',mouse:'◉',tote:'▣',bottle:'◈',book:'▤'};
function readCart() {
  try {
    return JSON.parse(localStorage.getItem('campus-cart') || '[]').filter(i => i && Number.isInteger(i.id) && i.id > 0 && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 99);
  } catch { return []; }
}
function writeCart(cart) {
  localStorage.setItem('campus-cart', JSON.stringify(cart));
  updateCartCount();
}
function updateCartCount() {
  if ($('cart-count')) $('cart-count').textContent = readCart().reduce((s,i) => s + i.quantity, 0);
}
function notify(message, type = 'info') {
  const el = $('status');
  if (el) { el.textContent = message; el.className = 'notice ' + type; el.hidden = false; }
}
function clearNotice() { if ($('status')) $('status').hidden = true; }
function requireDB() {
  if (!db) { notify('Connect Supabase first: follow the setup steps in README.md.', 'error'); return false; }
  return true;
}
async function currentUser() {
  if (!db) return null;
  const {data,error} = await db.auth.getUser();
  return error ? null : data.user;
}
async function requireUser() {
  if (!requireDB()) return null;
  const user = await currentUser();
  if (!user) {
    const next = location.pathname.split('/').pop() + location.search;
    location.href = 'login.html?next=' + encodeURIComponent(next);
  }
  return user;
}
function result(response) {
  if (response.error) throw new Error(response.error.message);
  return response.data;
}
function showError(error) { notify(error.message || 'Something went wrong. Please try again.', 'error'); }

function attachShell() {
  const path = location.pathname.split('/').pop() || 'index.html';
  const links = [['index.html','Home'],['products.html','Shop'],['dashboard.html','Analytics'],['about.html','About']];
  $('header').innerHTML = '<div class="nav-wrap"><a class="brand" href="index.html"><span class="brand-mark">CB</span><span>Campus<span class="brand-accent">Bookstore</span></span></a><button class="mobile-menu" id="menu-toggle" aria-label="Toggle menu" aria-expanded="false">☰</button><nav id="nav-links" aria-label="Main navigation">'+links.map(([href,label])=>'<a href="'+href+'" '+(path===href?'aria-current="page" class="active"':'')+'>'+label+'</a>').join('')+'</nav><div class="nav-actions"><a id="account-link" href="login.html">Sign in</a><a class="cart-link" href="cart.html">Cart <span id="cart-count">0</span></a></div></div>';
  $('footer').innerHTML = '<div class="footer-wrap"><div><strong>CampusBookstore</strong><p>A university essentials store · INT424 project</p></div><div><a href="products.html">Shop</a><a href="about.html">About</a><a href="account.html">My account</a></div></div><div class="footer-bottom">Academic demonstration · Prices in AED · No online payment collected</div>';
  $('menu-toggle').addEventListener('click',()=>{const nav=$('nav-links'); const open=nav.classList.toggle('open'); $('menu-toggle').setAttribute('aria-expanded',open);});
  updateCartCount();
  if (db) {
    currentUser().then(user=>{if(user){$('account-link').textContent='My account'; $('account-link').href='account.html';}});
  }
}
function productCard(p) {
  const category = p.category?.name || 'Campus essentials';
  const style = Object.hasOwn(icons,p.image) ? p.image : 'book';
  return '<article class="product-card"><a class="product-art '+style+'" href="product-detail.html?id='+p.id+'" aria-label="View '+escapeHTML(p.name)+'"><span class="art-symbol">'+escapeHTML(icons[style])+'</span><span class="art-caption">'+escapeHTML(category)+'</span></a><div class="product-body"><p class="eyebrow">'+escapeHTML(category)+'</p><h3><a href="product-detail.html?id='+p.id+'">'+escapeHTML(p.name)+'</a></h3><div class="product-bottom"><strong>'+money(p.price)+'</strong><span class="stock '+(p.stock?'':'out')+'">'+(p.stock?'In stock':'Sold out')+'</span></div><button class="button small secondary add-cart" data-id="'+p.id+'" data-stock="'+p.stock+'" '+(p.stock?'':'disabled')+'>Add to cart</button></div></article>';
}
function addToCart(id, stock, quantity=1) {
  const cart = readCart(), entry = cart.find(i => i.id === id);
  const total = (entry?.quantity || 0)+quantity;
  if (!Number.isInteger(quantity) || quantity < 1 || total > stock || total > 99) { notify('Requested quantity exceeds available stock.', 'error'); return false; }
  if(entry) entry.quantity=total; else cart.push({id,quantity});
  writeCart(cart); notify('Product added to your cart.', 'success'); return true;
}
function wireProductButtons(container) {
  container.addEventListener('click',e=>{
    const b=e.target.closest('.add-cart');
    if(b) addToCart(Number(b.dataset.id),Number(b.dataset.stock));
  });
}
async function getProducts(query) {
  return result(await query);
}
async function loadHome() {
  if(!requireDB()) return;
  try {
    const products=await getProducts(db.from('product').select('*, category(name)').gt('stock',0).order('id').limit(4));
    $('featured').innerHTML=products.map(productCard).join('') || '<p>No products available.</p>';
    wireProductButtons($('featured'));
  } catch(e){showError(e);}
}
async function loadCatalog() {
  if(!requireDB()) return;
  wireProductButtons($('products'));
  try {
    const categories=result(await db.from('category').select('id,name').order('name'));
    $('category').insertAdjacentHTML('beforeend',categories.map(c=>'<option value="'+c.id+'">'+escapeHTML(c.name)+'</option>').join(''));
    const url=new URLSearchParams(location.search);
    if(url.get('category')) $('category').value=url.get('category');
    if(url.get('q')) $('search').value=url.get('q');
  } catch(e){showError(e);}
  let request=0;
  async function searchProducts() {
    const n=++request;
    clearNotice();
    const search=$('search').value.trim(), cat=$('category').value, min=$('min-price').value, max=$('max-price').value;
    if(min!=='' && max!=='' && Number(min)>Number(max)){notify('Minimum price cannot be greater than maximum price.','error');return;}
    $('results-count').textContent='Searching…';
    // Smart search: each filter is passed to the Supabase REST API.
    // All keywords must appear in the product name, not an in-memory array.
    let q=db.from('product').select('*, category(name)');
    for(const word of search.split(/\s+/).filter(Boolean)) {
      const safe=word.replace(/[\\%_]/g,'\\$&');
      q=q.ilike('name','%'+safe+'%');
    }
    if(cat) q=q.eq('category_id',Number(cat));
    if(min!=='') q=q.gte('price',Number(min));
    if(max!=='') q=q.lte('price',Number(max));
    if($('in-stock').checked) q=q.gt('stock',0);
    const sort=$('sort').value;
    q=q.order(sort==='name'?'name':'price',{ascending:sort!=='high'});
    try {
      const rows=await getProducts(q);
      if(n!==request) return;
      $('results-count').textContent=rows.length+' product'+(rows.length===1?'':'s');
      $('products').innerHTML=rows.length?rows.map(productCard).join(''):'<div class="empty-state"><h3>No products found</h3><p>Try different search terms or filters.</p></div>';
    } catch(e){if(n===request){$('results-count').textContent='Search failed';showError(e);}}
  }
  $('filters').addEventListener('submit',e=>{e.preventDefault();searchProducts();});
  $('reset').addEventListener('click',()=>{$('filters').reset();searchProducts();});
  $('sort').addEventListener('change',searchProducts);
  searchProducts();
}
async function loadDetail() {
  if(!requireDB())return;
  const id=Number(new URLSearchParams(location.search).get('id'));
  if(!Number.isInteger(id)||id<1){notify('Invalid product.','error');return;}
  try {
    const p=result(await db.from('product').select('*, category(name)').eq('id',id).single());
    const style=Object.hasOwn(icons,p.image)?p.image:'book';
    $('detail').innerHTML='<div class="product-art detail-art '+style+'"><span class="art-symbol">'+escapeHTML(icons[style])+'</span><span class="art-caption">'+escapeHTML(p.category?.name)+'</span></div><section class="detail-copy"><p class="eyebrow">'+escapeHTML(p.category?.name)+'</p><h1>'+escapeHTML(p.name)+'</h1><div class="detail-price">'+money(p.price)+'</div><p>'+escapeHTML(p.description)+'</p><p class="stock '+(p.stock?'':'out')+'">'+(p.stock?p.stock+' available':'Sold out')+'</p><label for="quantity">Quantity</label><input id="quantity" type="number" value="1" min="1" max="'+Math.min(p.stock,99)+'" '+(!p.stock?'disabled':'')+'><button class="button" id="detail-add" '+(!p.stock?'disabled':'')+'>Add to cart</button><button class="button secondary" id="favorite">Save product</button></section>';
    $('detail-add').addEventListener('click',()=>addToCart(p.id,p.stock,Number($('quantity').value)));
    const user=await currentUser();
    let saved=false;
    if(user){
      const found=result(await db.from('favorites').select('product_id').eq('customer_id',user.id).eq('product_id',id).maybeSingle());
      saved=!!found;
      $('favorite').textContent=saved?'Remove saved product':'Save product';
    }
    $('favorite').addEventListener('click',async()=>{
      if(!user){await requireUser();return;}
      $('favorite').disabled=true;
      try {
        // REST API INSERT and DELETE (RLS limits access to the user's saved items).
        if(saved) result(await db.from('favorites').delete().eq('customer_id',user.id).eq('product_id',id));
        else result(await db.from('favorites').insert({customer_id:user.id,product_id:id}));
        saved=!saved;$('favorite').textContent=saved?'Remove saved product':'Save product';
        notify(saved?'Product saved to your account.':'Saved product removed.','success');
      }catch(e){showError(e);}finally{$('favorite').disabled=false;}
    });
  }catch(e){showError(e);}
}
attachShell();
