import asyncio, json
from playwright.async_api import async_playwright
URL='http://localhost:8765/index.html'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':1280,'height':780})
    await ctx.add_init_script(path='/home/claude/surchauffe/test/mock-claude.js')
    A=await ctx.new_page(); Bp=await ctx.new_page()
    errs=[]
    for n,pg in (('A',A),('B',Bp)):
      pg.on('pageerror',lambda e,n=n: errs.append(n+': '+str(e)))
      pg.on('console',lambda m,n=n: errs.append(n+' console: '+m.text) if m.type=='error' else None)
    await A.goto(URL); await Bp.goto(URL); await A.wait_for_timeout(800)
    print('status', await A.evaluate("DC.net.status"), await Bp.evaluate("DC.net.status"))
    # A crée une coop
    await A.locator('[data-act=tMulti]').click(); await A.wait_for_timeout(200)
    await A.locator('[data-act=mCoopNew]').click(); await A.wait_for_timeout(800)
    code=await A.evaluate("DC.net.G.code"); print('code',code)
    await Bp.wait_for_timeout(500)
    print('B sees games', await Bp.evaluate("JSON.stringify(DC.net.openGames())"))
    await Bp.locator('[data-act=tMulti]').click(); await Bp.wait_for_timeout(300)
    await Bp.locator(f'[data-act=mJoin][data-arg="{code}:coop"]').click(); await Bp.wait_for_timeout(2500)
    # A pose un serveur, B un ventilo
    await A.evaluate("DC.net.send({a:'place',i:1,id:'pc',dir:0})")
    await Bp.evaluate("DC.net.send({a:'place',i:2,id:'fan'})")
    await A.wait_for_timeout(2500)
    sa=await A.evaluate("JSON.stringify([DC.main.S.cells.slice(0,4).map(c=>c.b&&c.b.id),Math.round(DC.main.S.money)])")
    sb=await Bp.evaluate("JSON.stringify([DC.main.S.cells.slice(0,4).map(c=>c.b&&c.b.id),Math.round(DC.main.S.money),DC.net.G.synced,DC.net.G.role])")
    print('A',sa,'B',sb)
    # curseur
    await Bp.evaluate("DC.net.cursor(5)"); await A.wait_for_timeout(300)
    print('A cursors', await A.evaluate("JSON.stringify(DC.net.cursors())"))
    await A.screenshot(path='m1.png'); await Bp.screenshot(path='m2.png')
    # l'hôte part : B reprend
    await A.evaluate("DC.net.leave()"); await Bp.wait_for_timeout(7000)
    print('B role after host left', await Bp.evaluate("DC.net.G&&DC.net.G.role"), await Bp.evaluate("DC.main.S._client"))
    await Bp.evaluate("DC.net.leave()")
    # ---- versus ----
    await A.evaluate("(async()=>{await DC.net.create('versus');DC.main.replace(DC.newGame(),{nosave:true});})()"); await A.wait_for_timeout(600)
    code=await A.evaluate("DC.net.G.code")
    await Bp.evaluate(f"(async()=>{{await DC.net.join('{code}','versus');DC.main.replace(DC.newGame(),{{nosave:true}});}})()"); await Bp.wait_for_timeout(800)
    await A.evaluate("document.getElementById('title').hidden=true;DC.V.menu=false"); await Bp.evaluate("document.getElementById('title').hidden=true;DC.V.menu=false")
    await A.evaluate("DC.net.startVersus(120,'garage')"); await A.wait_for_timeout(500)
    print('B vs', await Bp.evaluate("JSON.stringify({mode:DC.main.S.mode,vs:DC.main.S.vs,site:DC.main.S.siteId,seed:DC.main.S.seed})"), 'A seed', await A.evaluate("DC.main.S.seed"))
    await A.wait_for_timeout(4000)
    for pg in (A,Bp): await pg.evaluate("(()=>{const S=DC.main.S;S.money=20000;for(let i=0;i<6;i++)DC.net.send({a:'place',i:i*2,id:'srv',dir:0});for(let i=0;i<6;i++)DC.net.send({a:'place',i:i*2+1,id:'ac'});})()")
    await A.wait_for_timeout(9000)
    mk=await Bp.evaluate("JSON.stringify(DC.net.G.market.map(o=>[o.id,o.type,o.amount,o.by]))"); print('B market',mk)
    oid=await Bp.evaluate("DC.net.G.market[0]&&DC.net.G.market[0].id")
    if oid:
      await Bp.evaluate(f"DC.net.claim('{oid}')"); await A.evaluate(f"DC.net.claim('{oid}')"); await A.wait_for_timeout(1500)
      print('claimed by B?', await Bp.evaluate("DC.main.S.active.length"), 'A active', await A.evaluate("DC.main.S.active.length"))
    peerB=await Bp.evaluate("DC.net.myPeer()")
    await A.evaluate(f"(()=>{{DC.main.S.money=1e5;DC.net.attack('{peerB}','ddos')}})()"); await Bp.wait_for_timeout(600)
    print('B ddos', await Bp.evaluate("DC.main.S.atk.ddos"))
    print('scoreboard A', await A.evaluate("JSON.stringify(DC.net.opponents().map(o=>[o.name,o.val,o.me]))"))
    await A.screenshot(path='m3.png'); await Bp.screenshot(path='m4.png')
    # fin de partie accélérée
    await A.evaluate("DC.main.S.t=DC.main.S.vs.dur-1"); await Bp.evaluate("DC.main.S.t=DC.main.S.vs.dur-1")
    await A.wait_for_timeout(6000)
    print('A results', await A.evaluate("JSON.stringify(DC.net.G&&DC.net.G.results&&DC.net.G.results.map(r=>[r.name,r.val]))"))
    await A.screenshot(path='m5.png')
    print('lb', await A.evaluate("(async()=>{await DC.net.loadBoard();return JSON.stringify(DC.net.board('versus'))})()"))
    print('ERRORS',errs[:10])
    await b.close()
asyncio.run(main())
