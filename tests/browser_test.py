"""Local UI smoke test with a mock REST client; NOT a live Supabase test."""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
import json
import os

root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
errors=[]
results=[]
def passed(name):
    results.append(name);print('PASS',name)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://cdn.jsdelivr.net/**',lambda route:route.fulfill(status=200,content_type='text/javascript',body=(root/'tests/mock-supabase.js').read_text()))
    page.route('**/js/config.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body="const SUPABASE_URL='https://test.invalid'; const SUPABASE_KEY='test-public-key';"))
    def go(path):page.goto(base+path,wait_until='domcontentloaded')
    go('index.html')
    page.locator('#featured .product-card').first.wait_for()
    assert page.locator('#featured .product-card').count()==3
    passed('Home page and dynamic product cards (mock)')
    page.get_by_role('link',name='Shop',exact=True).first.click()
    page.locator('#products .product-card').first.wait_for()
    page.locator('#search').fill('study notebook')
    page.locator('#min-price').fill('20')
    page.locator('#max-price').fill('30')
    page.locator('#in-stock').check()
    page.get_by_role('button',name='Search',exact=True).click()
    page.wait_for_function("document.getElementById('results-count').textContent === '1 product'")
    assert page.locator('#products h3').inner_text()=='A5 Study Notebook'
    passed('Combined keyword, price and availability smart search (mock)')
    page.get_by_role('button',name='Reset',exact=True).click()
    page.wait_for_function("document.getElementById('results-count').textContent === '4 products'")
    page.locator('#sort').select_option('high')
    page.wait_for_function("document.querySelector('#products h3').textContent === 'Introduction to Programming'")
    page.locator('#category').select_option('2')
    page.get_by_role('button',name='Search',exact=True).click()
    page.wait_for_function("document.getElementById('results-count').textContent === '2 products'")
    passed('Category filtering and price sorting (mock)')
    go('product-detail.html?id=3')
    page.locator('#detail-add').wait_for()
    page.locator('#detail-add').click()
    assert page.locator('#cart-count').inner_text()=='1'
    go('cart.html')
    page.locator('.quantity').wait_for()
    page.locator('.quantity').fill('2')
    page.locator('.quantity').press('Tab')
    page.wait_for_function("document.getElementById('cart-total').textContent === 'AED 44.00'")
    passed('Product detail, cart storage, quantity and total (mock)')
    page.get_by_role('link',name='Proceed to checkout').click()
    page.wait_for_url('**/login.html?next=checkout.html')
    passed('Checkout requires login')
    go('register.html')
    page.locator('#full-name').fill('Test Student')
    page.locator('#email').fill('fixture@example.test')
    page.locator('#password').fill('FixturePassword123')
    page.get_by_role('button',name='Register').click()
    page.wait_for_url('**/account.html')
    page.locator('#profile-name').wait_for()
    page.wait_for_function("document.getElementById('profile-name').value === 'Test Student'")
    page.locator('#profile-name').fill('Updated Student')
    page.get_by_role('button',name='Update profile').click()
    page.wait_for_function("document.getElementById('status').textContent === 'Profile updated.'")
    passed('Register and update profile (mock)')
    go('product-detail.html?id=3')
    page.locator('#favorite').wait_for()
    page.locator('#favorite').click()
    page.wait_for_function("document.getElementById('favorite').textContent === 'Remove saved product'")
    page.locator('#favorite').click()
    page.wait_for_function("document.getElementById('favorite').textContent === 'Save product'")
    passed('Favorite INSERT and DELETE (mock)')
    go('checkout.html')
    page.locator('#checkout-name').wait_for()
    page.locator('#address').fill('Fictional campus address')
    page.get_by_role('button',name='Place order').click()
    page.wait_for_url('**/confirmation.html?id=1')
    page.locator('#confirmation').wait_for()
    assert page.locator('#order-total').inner_text()=='AED 44.00'
    assert page.locator('#cart-count').inner_text()=='0'
    passed('Order checkout and confirmation (mock)')
    go('account.html')
    page.locator('#order-list .order-row').wait_for()
    assert 'Order #1' in page.locator('#order-list').inner_text()
    go('dashboard.html')
    page.locator('#dashboard-content').wait_for()
    assert page.locator('#metric-orders').inner_text()=='1'
    assert page.locator('#metric-sales').inner_text()=='AED 44.00'
    passed('Order history and analytics (mock)')
    go('about.html')
    assert 'About CampusBookstore' in page.locator('h1').inner_text()
    go('account.html');page.locator('#account-area').wait_for()
    page.locator('#sign-out').click()
    page.wait_for_url('**/index.html')
    go('login.html')
    page.locator('#email').fill('fixture@example.test')
    page.locator('#password').fill('FixturePassword123')
    page.get_by_role('button',name='Sign in').click()
    page.wait_for_url('**/account.html')
    passed('Sign out and login (mock)')
    for width in (390,768,1440):
        page.set_viewport_size({'width':width,'height':900})
        for path in ['index.html','products.html','cart.html','account.html','checkout.html','dashboard.html','product-detail.html?id=3','register.html','login.html','about.html','confirmation.html?id=1']:
            go(path);page.wait_for_timeout(80)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'),f'Overflow on {path} at {width}'
        if width==390:
            page.locator('#menu-toggle').click()
            assert page.locator('#nav-links').is_visible()
    passed('All pages responsive at 390, 768 and 1440px; mobile navigation works')
    assert not errors,errors
    passed('No uncaught browser JavaScript errors during mock tests')
    browser.close()
server.shutdown()
print(json.dumps({'passed':results,'live_supabase_verified':False},indent=2))
