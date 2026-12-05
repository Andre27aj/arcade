import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8766/index.html'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':1280,'height':780})
    await ctx.add_init_script(path='/home/claude/pump/test/mock-claude.js')
    A=await ctx.new_page(); B=await ctx.new_page(); errs=[]
    for n,pg in (('A',A),('B',B)):
      pg.on('pageerror',lambda e,n=n: errs.append(n+': '+str(e)))
      pg.on('console',lambda m,n=n: errs.append(n+': '+m.text) if m.type=='error' and '404' not in m.text else None)
    await A.goto(URL); await B.goto(URL); await A.wait_for_timeout(800)
    await A.locator('[data-act=tMulti]').click(); await A.wait_for_timeout(200); await A.locator('[data-act=mCoopNew]').click(); await A.wait_for_timeout(800)
    code=await A.evaluate("PE.net.G.code")
    await B.locator('[data-act=tMulti]').click(); await B.wait_for_timeout(300); await B.locator(f'[data-act=mJoin][data-arg="{code}:coop"]').click(); await B.wait_for_timeout(1500)
    await A.evaluate("(()=>{const P=(id,x,y)=>PE.net.send({a:'place',id,x,y});P('desk',1,4);P('dumb',5,0);P('tread',7,0);P('bench',9,1);PE.main.S.price=6})()")
    await B.evaluate("PE.net.send({a:'place',id:'locker',x:0,y:0})")
    await A.wait_for_timeout(12000)
    print('A', await A.evaluate("JSON.stringify([PE.main.S.items.map(i=>i.id),PE.main.S.clients.length,Math.round(PE.main.S.money)])"))
    print('B', await B.evaluate("JSON.stringify([PE.main.S.items.map(i=>i.id),PE.main.S.clients.length,Math.round(PE.main.S.money),PE.net.G.synced])"))
    await B.mouse.move(500,300); await A.wait_for_timeout(400)
    print('A cursors', await A.evaluate("JSON.stringify(PE.net.cursors())"))
    await B.screenshot(path='test/m1.png')
    await A.evaluate("PE.net.leave()"); await B.wait_for_timeout(7000)
    print('B role', await B.evaluate("PE.net.G&&PE.net.G.role"), await B.evaluate("PE.main.S._client"), 'clients still', await B.evaluate("PE.main.S.clients.length"))
    await B.evaluate("PE.net.leave()")
    # versus
    await A.evaluate("(async()=>{await PE.net.create('versus');PE.main.replace(PE.newGame(),{nosave:true});document.getElementById('title').hidden=true;PE.V.menu=false;})()"); await A.wait_for_timeout(500)
    code=await A.evaluate("PE.net.G.code")
    await B.evaluate(f"(async()=>{{await PE.net.join('{code}','versus');PE.main.replace(PE.newGame(),{{nosave:true}});document.getElementById('title').hidden=true;PE.V.menu=false;}})()"); await B.wait_for_timeout(700)
    await A.evaluate("PE.net.startVersus(120,'cave')"); await A.wait_for_timeout(4500)
    for pg in (A,B): await pg.evaluate("(()=>{const P=(id,x,y)=>PE.net.send({a:'place',id,x,y});P('desk',1,4);P('dumb',5,0);P('tread',7,0);P('bench',9,1);P('locker',0,0)})()")
    await A.wait_for_timeout(22000)
    print('B market', await B.evaluate("JSON.stringify(PE.net.G.market)"))
    oid=await B.evaluate("PE.net.G.market[0]&&PE.net.G.market[0].id")
    if oid:
      await B.evaluate(f"PE.net.claim('{oid}')"); await B.wait_for_timeout(1500); print('B vip', await B.evaluate("JSON.stringify([PE.main.S.vipT,PE.main.S.clients.map(c=>c.a)])"))
    pb=await B.evaluate("PE.net.myPeer()")
    await A.evaluate(f"(()=>{{PE.main.S.money=1e5;PE.net.attack('{pb}','break')}})()"); await B.wait_for_timeout(700)
    print('B broken', await B.evaluate("PE.main.S.items.filter(i=>i.broken).length"))
    await B.screenshot(path='test/m2.png')
    await A.evaluate("PE.main.S.t=PE.main.S.vs.dur-1"); await B.evaluate("PE.main.S.t=PE.main.S.vs.dur-1"); await A.wait_for_timeout(6000)
    print('results', await A.evaluate("JSON.stringify(PE.net.G&&PE.net.G.results&&PE.net.G.results.map(r=>[r.name,r.val]))"))
    await A.screenshot(path='test/m3.png')
    print('ERRORS',errs[:8])
    await b.close()
asyncio.run(main())
