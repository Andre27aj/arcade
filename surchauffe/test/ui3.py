import asyncio, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/surchauffe/index.html'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1366,'height':820})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.screenshot(path='t1.png')
    await pg.locator('[data-act=tNew]').click(); await pg.wait_for_timeout(400)
    await pg.evaluate("""(()=>{const S=DC.main.S;S.money=2e5;S.rp=5000;S.ev.next=1e9;S.gridLv=3;['t1','t2','t4','t9','m1','m2','m3','m8','e1'].forEach(t=>S.techs[t]=true);
      DC.doAction(S,{a:'expand',d:'x'});DC.doAction(S,{a:'expand',d:'y'});
      [[0,0,'srv',0],[0,1,'srv',0],[0,2,'srv',0],[2,0,'srv',2],[2,1,'srv',2],[2,2,'srv',2]].forEach(([x,y,id,dir])=>DC.doAction(S,{a:'place',i:DC.idx(S,x,y),id,dir}));
      [[1,0],[1,1],[1,2]].forEach(([x,y])=>DC.doAction(S,{a:'place',i:DC.idx(S,x,y),id:'extract'}));
      DC.doAction(S,{a:'place',i:DC.idx(S,4,0),id:'cont'});DC.doAction(S,{a:'place',i:DC.idx(S,4,2),id:'tower'});DC.doAction(S,{a:'place',i:DC.idx(S,3,4),id:'gpu',dir:3});
      DC.doAction(S,{a:'upgrade',i:0});DC.doAction(S,{a:'upgrade',i:0});S.cells[DC.idx(S,0,2)].b.wear=99.9;S.cells[DC.idx(S,2,2)].b.wear=80;DC.V.speed=4;})()""")
    await pg.wait_for_timeout(5000)
    box=await pg.locator('#cv').bounding_box()
    pos=await pg.evaluate("(()=>{const S=DC.main.S,r=DC.R.cellRect(S,0);return [r.x+r.s/2,r.y+r.s/2]})()")
    await pg.mouse.click(box['x']+pos[0],box['y']+pos[1])
    await pg.keyboard.press('Digit2'); 
    pos=await pg.evaluate("(()=>{const S=DC.main.S,r=DC.R.cellRect(S,DC.idx(S,3,3));return [r.x+r.s/2,r.y+r.s/2]})()")
    await pg.mouse.move(box['x']+pos[0],box['y']+pos[1]); await pg.keyboard.press('r')
    await pg.wait_for_timeout(500)
    await pg.screenshot(path='t2.png')
    await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='t3.png')
    await pg.locator('[data-act=toTitle]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-act=tCampaign]').click(); await pg.wait_for_timeout(300)
    await pg.screenshot(path='t4.png')
    await pg.locator('[data-act=mission][data-arg=m1]').click(); await pg.wait_for_timeout(300)
    await pg.screenshot(path='t5.png')
    await pg.locator('[data-act=close]').click()
    await pg.evaluate("(()=>{const S=DC.main.S;S.stats.earned=5000;})()")
    await pg.wait_for_timeout(1800)
    await pg.screenshot(path='t6.png')
    await pg.locator('[data-act=toTitle]').first.click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-act=tWeekly]').click(); await pg.wait_for_timeout(300)
    await pg.screenshot(path='t7.png')
    await pg.locator('[data-act=weekly]').click(); await pg.wait_for_timeout(500)
    await pg.evaluate("DC.main.S.t=899.5")
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path='t8.png')
    await pg.locator('[data-act=toTitle]').first.click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-act=tMulti]').click(); await pg.wait_for_timeout(300)
    await pg.screenshot(path='t9.png')
    print('ERRORS',errs)
    await b.close()
asyncio.run(main())
