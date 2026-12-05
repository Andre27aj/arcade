import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1366,'height':820})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/pump/index.html'); await pg.wait_for_timeout(1000)
    await pg.screenshot(path='test/p1.png')
    await pg.locator('[data-act=tNew]').click(); await pg.wait_for_timeout(300)
    await pg.screenshot(path='test/p2.png')
    await pg.evaluate("""(()=>{const S=PE.main.S;S.money=60000;PE.V.speed=4;
      const P=(id,x,y)=>PE.doAction(S,{a:'place',id,x,y});
      P('desk',1,4);P('locker',0,0);P('shower',2,0);P('fount',3,0);P('bar',4,0);P('dumb',6,0);P('dumb',7,0);P('tread',8,0);P('tread',9,0);P('bench',10,0);
      P('bench',4,2);P('bike',7,2);P('plant',11,7);P('speak',11,0);P('bag',8,3);P('calf',9,3);P('mirror',11,3);
      PE.doAction(S,{a:'hire',id:'clean'});PE.doAction(S,{a:'hire',id:'tech'});PE.doAction(S,{a:'hire',id:'coach'});PE.doAction(S,{a:'price',p:12});})()""")
    await pg.wait_for_timeout(12000)
    await pg.screenshot(path='test/p3.png')
    cl=await pg.evaluate("(()=>{const S=PE.main.S;return S.clients.length?S.clients[0].id:0})()")
    await pg.evaluate(f"PE.V.selC={cl}")
    await pg.locator('.tabs button[data-tab=clients]').click(); await pg.wait_for_timeout(400)
    await pg.screenshot(path='test/p4.png')
    await pg.keyboard.press('d'); await pg.wait_for_timeout(300); await pg.screenshot(path='test/p5.png'); await pg.keyboard.press('d')
    await pg.locator('#bMenu').click(); await pg.locator('[data-act=toTitle]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-act=tCampaign]').click(); await pg.wait_for_timeout(300); await pg.screenshot(path='test/p6.png')
    await pg.locator('[data-act=mission][data-arg=g1]').click(); await pg.wait_for_timeout(300); await pg.locator('[data-act=close]').click()
    await pg.evaluate("PE.main.S.stats.served=30"); await pg.wait_for_timeout(1600); await pg.screenshot(path='test/p7.png')
    await pg.locator('[data-act=toTitle]').first.click(); await pg.locator('[data-act=tWeekly]').click(); await pg.wait_for_timeout(200); await pg.locator('[data-act=weekly]').click(); await pg.wait_for_timeout(300)
    await pg.evaluate("PE.main.S.t=899.5"); await pg.wait_for_timeout(1500); await pg.screenshot(path='test/p8.png')
    print('ERRORS',errs)
    await b.close()
asyncio.run(main())
