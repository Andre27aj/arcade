import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':1280,'height':800})
    errs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/surchauffe/index.html')
    await pg.wait_for_timeout(500)
    await pg.evaluate("""(()=>{const S=DC.main.S;S.money=5e4;S.ev.next=1e9;S.gridLv=3;for(const t of ['m1','m2','e1','e2','e3','t1','t2','t3']){S.techs[t]=true}
      const L=[[0,0,'srv'],[1,0,'srv'],[0,1,'srv'],[1,1,'srv'],[2,0,'srv'],[4,1,'gpu'],[5,1,'water'],[4,2,'ac'],[3,1,'ac'],[5,3,'solar'],[4,3,'batt'],[0,3,'lab'],[1,3,'nas'],[5,0,'gen']];
      for(const [x,y,id] of L)DC.place(S,DC.idx(S,x,y),id); DC.V.speed=4;})()""")
    await pg.wait_for_timeout(9000)
    await pg.screenshot(path='f1.png')
    await pg.evaluate("DC.main.S.money=3e6")
    await pg.locator('.tabs button[data-tab=site]').click()
    await pg.wait_for_timeout(400)
    await pg.screenshot(path='f2.png')
    await pg.locator('[data-act=sites]').click()
    await pg.wait_for_timeout(300)
    await pg.screenshot(path='f3.png')
    await pg.locator('[data-act=prestige][data-arg=depot]').click()
    await pg.wait_for_timeout(800)
    await pg.screenshot(path='f4.png')
    await pg.locator('#bMenu').click()
    await pg.locator('[data-act=export]').click()
    v=await pg.locator('#saveTxt').input_value()
    await pg.locator('[data-act=import]').click()
    await pg.wait_for_timeout(300)
    # offline sim
    await pg.evaluate("(()=>{const S=DC.main.S;S.hist=[50,60];S.lastSeen=Date.now()-3600e3;const r=DC.offline(S,Date.now());DC.ui.offlineModal(r)})()")
    await pg.wait_for_timeout(300)
    await pg.screenshot(path='f5.png')
    print('save len',len(v),'ERRORS',errs)
    await b.close()
asyncio.run(main())
