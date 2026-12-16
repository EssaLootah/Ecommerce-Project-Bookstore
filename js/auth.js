// Supabase Auth sends and verifies authentication requests.
function afterLogin() {
  const next = new URLSearchParams(location.search).get('next') || '';
  const allowed = /^(?:checkout|account|dashboard|product-detail|confirmation)\.html(?:\?id=\d+)?$/.test(next);
  location.href = allowed ? next : 'account.html';
}
function initAuth() {
  const form = $('auth-form');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if(!requireDB()) return;
    const submit = form.querySelector('button[type=submit]');
    submit.disabled=true; clearNotice();
    try {
      const email=$('email').value.trim(),password=$('password').value;
      if($('full-name')) {
        const name=$('full-name').value.trim();
        if(!name) throw new Error('Please enter your name.');
        const data=result(await db.auth.signUp({email,password,options:{data:{full_name:name}, emailRedirectTo: new URL('login.html',location.href).href}}));
        if(data.session) afterLogin();
        else {notify('Check your email to confirm the account, then sign in.','success');form.reset();}
      } else {
        result(await db.auth.signInWithPassword({email,password}));
        afterLogin();
      }
    }catch(error){showError(error);}finally{submit.disabled=false;}
  });
}
async function initAccount() {
  const user=await requireUser(); if(!user)return;
  $('account-area').hidden=false;
  $('sign-out').hidden=false;
  $('user-email').textContent=user.email;
  try {
    const profile=result(await db.from('customers').select('full_name').eq('id',user.id).single());
    $('profile-name').value=profile.full_name;
    $('profile-form').addEventListener('submit',async e=>{
      e.preventDefault();
      try {
        const full_name=$('profile-name').value.trim();
        if(!full_name) throw new Error('Enter a name.');
        result(await db.from('customers').update({full_name}).eq('id',user.id));
        notify('Profile updated.','success');
      }catch(e){showError(e);}
    });
    const orders=result(await db.from('orders').select('id,total,status,created_at').eq('customer_id',user.id).order('created_at',{ascending:false}));
    $('order-list').innerHTML=orders.length?orders.map(o=>'<div class="order-row"><div><strong>Order #'+o.id+'</strong><p>'+new Date(o.created_at).toLocaleDateString()+'</p></div><span>'+escapeHTML(o.status)+'</span><strong>'+money(o.total)+'</strong><a href="confirmation.html?id='+o.id+'">View</a></div>').join(''):'<p class="muted">No orders yet.</p>';
    const saved=result(await db.from('favorites').select('product_id, product(*,category(name))').eq('customer_id',user.id));
    $('saved-list').innerHTML=saved.length?saved.map(s=>s.product?'<div class="order-row"><a href="product-detail.html?id='+s.product.id+'">'+escapeHTML(s.product.name)+'</a><strong>'+money(s.product.price)+'</strong><button class="button small secondary remove-saved" data-id="'+s.product.id+'">Remove</button></div>':'').join(''):'<p class="muted">No saved products yet.</p>';
    $('saved-list').addEventListener('click',async e=>{
      const b=e.target.closest('.remove-saved'); if(!b)return;
      b.disabled=true;
      try{result(await db.from('favorites').delete().eq('customer_id',user.id).eq('product_id',Number(b.dataset.id)));b.closest('.order-row').remove();if(!$('saved-list').children.length)$('saved-list').innerHTML='<p class="muted">No saved products yet.</p>';notify('Saved product removed.','success');}catch(err){showError(err);b.disabled=false;}
    });
  }catch(e){showError(e);}
  $('sign-out').addEventListener('click',async()=>{try{result(await db.auth.signOut());location.href='index.html';}catch(e){showError(e);}});
}
