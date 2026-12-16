// TEST FIXTURE ONLY. This file is not loaded by any website page.
// Browser test intercepts CDN and config. Never use for live submission.
(() => {
  const categories=[{id:1,name:'Textbooks'},{id:2,name:'Stationery'}];
  const products=[
    {id:1,category_id:1,name:'Introduction to Programming',description:'A beginner programming textbook.',price:120,stock:24,image:'programming',category:categories[0]},
    {id:2,category_id:1,name:'Database Fundamentals',description:'Learn relational database design.',price:110,stock:13,image:'database',category:categories[0]},
    {id:3,category_id:2,name:'A5 Study Notebook',description:'A study notebook.',price:22,stock:5,image:'notebook',category:categories[1]},
    {id:4,category_id:2,name:'Highlighter Set',description:'Six pastel highlighters.',price:18,stock:0,image:'highlighters',category:categories[1]}
  ];
  const state=()=>JSON.parse(sessionStorage.getItem('fixture')||'{"user":null,"favorites":[],"orders":[],"name":"Test Student","stock":{}}');
  function save(s){sessionStorage.setItem('fixture',JSON.stringify(s));}
  const ok=data=>({data,error:null}), error=message=>({data:null,error:{message}});
  function stockRows(s){return products.map(p=>({...p,stock:s.stock[p.id]??p.stock}));}
  class Query {
    constructor(table){this.table=table;this.filters=[];this.action='select';}
    select(){this.action='select';return this;}
    eq(k,v){this.filters.push(r=>r[k]===v);return this;}
    gt(k,v){this.filters.push(r=>r[k]>v);return this;}
    gte(k,v){this.filters.push(r=>r[k]>=v);return this;}
    lte(k,v){this.filters.push(r=>r[k]<=v);return this;}
    ilike(k,v){const val=v.slice(1,-1).replace(/\\(.)/g,'$1').toLowerCase();this.filters.push(r=>String(r[k]).toLowerCase().includes(val));return this;}
    in(k,v){this.filters.push(r=>v.includes(r[k]));return this;}
    order(k,{ascending=true}={}){this.sort=[k,ascending];return this;}
    limit(n){this.max=n;return this;}
    single(){this.one='single';return this;}
    maybeSingle(){this.one='maybe';return this;}
    insert(v){this.action='insert';this.v=v;return this;}
    update(v){this.action='update';this.v=v;return this;}
    delete(){this.action='delete';return this;}
    async then(resolve,reject){try{resolve(this.run());}catch(e){reject(e);}}
    run(){
      const s=state();let rows=[];
      if(this.table==='product') rows=stockRows(s);
      if(this.table==='category') rows=categories;
      if(this.table==='customers') rows=s.user?[{id:s.user.id,full_name:s.name}]:[];
      if(this.table==='orders') rows=s.orders.filter(o=>o.customer_id===s.user?.id);
      if(this.table==='favorites') rows=s.favorites.filter(f=>f.customer_id===s.user?.id).map(f=>({...f,product:stockRows(s).find(p=>p.id===f.product_id)}));
      if(this.action==='insert'){if(!s.user||this.v.customer_id!==s.user.id)return error('Access denied');s.favorites.push(this.v);save(s);return ok(null);}
      if(this.action==='delete'){s.favorites=s.favorites.filter(f=>!(f.customer_id===s.user?.id&&this.filters.every(fn=>fn(f))));save(s);return ok(null);}
      if(this.action==='update'){if(!s.user)return error('Access denied');s.name=this.v.full_name;save(s);return ok(null);}
      rows=rows.filter(r=>this.filters.every(f=>f(r)));
      if(this.sort){const [k,a]=this.sort;rows.sort((x,y)=>(typeof x[k]==='string'?x[k].localeCompare(y[k]):x[k]-y[k])*(a?1:-1));}
      if(this.max)rows=rows.slice(0,this.max);
      if(this.one)return rows.length===1?ok(rows[0]):this.one==='maybe'&&rows.length===0?ok(null):error('Not found');
      return ok(rows);
    }
  }
  window.supabase={createClient(){return{
    from:table=>new Query(table),
    auth:{
      async getUser(){return ok({user:state().user});},
      async signUp({email,options}){const s=state();s.user={id:'test-user',email};s.name=options.data.full_name;save(s);return ok({session:{},user:s.user});},
      async signInWithPassword({email}){const s=state();s.user={id:'test-user',email};save(s);return ok({session:{},user:s.user});},
      async signOut(){const s=state();s.user=null;save(s);return ok(null);}
    },
    async rpc(name,args){
      const s=state();if(!s.user)return error('Login required');
      if(name==='place_order'){
        const items=args.p_items.map(i=>({quantity:i.quantity,p:stockRows(s).find(p=>p.id===i.product_id)}));
        if(items.some(i=>!i.p||i.p.stock<i.quantity))return error('Not enough stock');
        const total=items.reduce((n,i)=>n+i.p.price*i.quantity,0),id=s.orders.length+1;
        items.forEach(i=>{s.stock[i.p.id]=i.p.stock-i.quantity;});
        s.orders.push({id,customer_id:s.user.id,total,status:'Placed',created_at:new Date().toISOString(),order_items:items.map(i=>({quantity:i.quantity,unit_price:i.p.price,product:{name:i.p.name}}))});save(s);return ok(id);
      }
      if(name==='store_analytics'){
        const units={};for(const o of s.orders)for(const item of o.order_items)units[item.product.name]=(units[item.product.name]||0)+item.quantity;
        return ok({products:products.length,orders:s.orders.length,sales:s.orders.reduce((n,o)=>n+o.total,0),popular:Object.entries(units).map(([name,units])=>({name,units})),low_stock:stockRows(s).filter(p=>p.stock<=5).map(({name,stock})=>({name,stock}))});
      }
      return error('Unknown RPC');
    }
  };}};
})();
