async function initCheckout(){
  const user=await requireUser();if(!user)return;
  try {
    const items=await cartProducts();
    if(!items.length||items.some(x=>!x.product||x.cart.quantity>x.product.stock)){notify('Your cart must contain available products. Return to the cart.','error');return;}
    $('checkout-area').hidden=false;
    $('checkout-name').value=result(await db.from('customers').select('full_name').eq('id',user.id).single()).full_name;
    $('checkout-summary').innerHTML=items.map(x=>'<div class="summary-line"><span>'+escapeHTML(x.product.name)+' × '+x.cart.quantity+'</span><strong>'+money(x.product.price*x.cart.quantity)+'</strong></div>').join('');
    $('checkout-total').textContent=money(items.reduce((s,x)=>s+x.product.price*x.cart.quantity,0));
    $('checkout-form').addEventListener('submit',async e=>{
      e.preventDefault();
      const button=$('place-order'); button.disabled=true;
      try {
        // POST /rest/v1/rpc/place_order: server checks stock, total, and user.
        const id=result(await db.rpc('place_order',{p_items:readCart().map(i=>({product_id:i.id,quantity:i.quantity})),p_name:$('checkout-name').value.trim(),p_address:$('address').value.trim()}));
        writeCart([]);location.href='confirmation.html?id='+id;
      }catch(error){showError(error);button.disabled=false;}
    });
  }catch(e){showError(e);}
}
async function initConfirmation(){
  const user=await requireUser();if(!user)return;
  const id=Number(new URLSearchParams(location.search).get('id'));
  if(!Number.isInteger(id)||id<1){notify('Invalid order number.','error');return;}
  try {
    const order=result(await db.from('orders').select('id,total,status,created_at,order_items(quantity,unit_price,product(name))').eq('id',id).eq('customer_id',user.id).single());
    $('confirmation').hidden=false;
    $('order-number').textContent='Order #'+order.id;
    $('order-status').textContent=order.status+' · '+new Date(order.created_at).toLocaleDateString();
    $('confirmed-items').innerHTML=order.order_items.map(i=>'<div class="summary-line"><span>'+escapeHTML(i.product?.name||'Product')+' × '+i.quantity+'</span><strong>'+money(i.quantity*i.unit_price)+'</strong></div>').join('');
    $('order-total').textContent=money(order.total);
  }catch(e){notify('Order not found or access denied.','error');}
}
