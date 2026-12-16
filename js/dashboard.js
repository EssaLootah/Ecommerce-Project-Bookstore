async function initDashboard() {
  if(!await requireUser()) return;
  try{
    const data=result(await db.rpc('store_analytics'));
    $('dashboard-content').hidden=false;
    $('metric-products').textContent=data.products;
    $('metric-orders').textContent=data.orders;
    $('metric-sales').textContent=money(data.sales);
    const max=Math.max(1,...data.popular.map(p=>Number(p.units)));
    $('popular-list').innerHTML=data.popular.length?data.popular.map(p=>'<div class="chart-row"><div><span>'+escapeHTML(p.name)+'</span><strong>'+p.units+' units</strong></div><div class="bar-track"><div class="bar" style="width:'+100*Number(p.units)/max+'%"></div></div></div>').join(''):'<p class="muted">No orders yet. Place a test order to update this chart.</p>';
    $('low-stock').innerHTML=data.low_stock.length?data.low_stock.map(p=>'<div class="stock-row"><span>'+escapeHTML(p.name)+'</span><span class="stock '+(p.stock===0?'out':'')+'">'+p.stock+' remaining</span></div>').join(''):'<p>No low-stock items.</p>';
  }catch(e){showError(e);}
}
