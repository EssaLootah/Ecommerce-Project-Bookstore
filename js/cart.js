// Only IDs and quantities are saved locally. Prices and stock come from Supabase.
async function cartProducts() {
  const cart=readCart();
  if(!cart.length)return [];
  const rows=result(await db.from('product').select('id,name,price,stock,image').in('id',cart.map(i=>i.id)));
  return cart.map(i=>({cart:i,product:rows.find(p=>p.id===i.id)}));
}
async function initCart() {
  if(!requireDB())return;
  let products=[];
  async function renderCart() {
    try{
      products=await cartProducts();
      const total=products.reduce((s,x)=>s+(x.product?Number(x.product.price)*x.cart.quantity:0),0);
      $('cart-total').textContent=money(total);
      $('cart-items').innerHTML=products.length?products.map(({cart,product:p})=>'<div class="cart-row"><div class="cart-info"><strong>'+escapeHTML(p?.name||'Unavailable product')+'</strong><p>'+(p?money(p.price)+' per item · '+p.stock+' in stock':'Remove this product')+'</p></div><label class="qty-label">Qty<input type="number" class="quantity" data-id="'+cart.id+'" value="'+cart.quantity+'" min="1" max="'+Math.min(p?.stock||0,99)+'" '+(!p||p.stock===0?'disabled':'')+'></label><strong>'+(p?money(Number(p.price)*cart.quantity):'—')+'</strong><button class="button small secondary remove" data-id="'+cart.id+'">Remove</button></div>').join(''):'<div class="empty-state"><h3>Your cart is empty</h3><a href="products.html">Browse products</a></div>';
      const valid=products.length>0&&products.every(x=>x.product&&x.cart.quantity<=x.product.stock);
      $('checkout-link').hidden=!valid;
      if(products.length&&!valid)notify('Adjust or remove unavailable products before checkout.','error');
    }catch(e){showError(e);}
  }
  $('cart-items').addEventListener('click',e=>{
    const b=e.target.closest('.remove');if(!b)return;
    clearNotice();writeCart(readCart().filter(i=>i.id!==Number(b.dataset.id)));renderCart();
  });
  $('cart-items').addEventListener('change',e=>{
    if(!e.target.matches('.quantity'))return;
    const id=Number(e.target.dataset.id),qty=Number(e.target.value),p=products.find(x=>x.cart.id===id)?.product;
    if(!Number.isInteger(qty)||qty<1||qty>Math.min(p?.stock||0,99)){notify('Choose a valid quantity within stock.','error');renderCart();return;}
    clearNotice();const cart=readCart();cart.find(i=>i.id===id).quantity=qty;writeCart(cart);renderCart();
  });
  renderCart();
}
