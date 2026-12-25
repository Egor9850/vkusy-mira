# Рисует картинки блюд (SVG) и иконки. Запуск: python tools/art.py
import random, math, os
from PIL import Image, ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def save(n,bg,defs,body):
    open(f'{R}/img/{n}.svg','w',encoding='utf8').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><defs>
<radialGradient id="bg" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="{bg[0]}"/><stop offset="1" stop-color="{bg[1]}"/></radialGradient>
<radialGradient id="clay" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#c9743f"/><stop offset="1" stop-color="#6d3216"/></radialGradient>
<filter id="sh"><feGaussianBlur stdDeviation="22"/></filter><filter id="s2"><feGaussianBlur stdDeviation="5"/></filter>{defs}</defs>
<rect width="1200" height="900" fill="url(#bg)"/>{body}</svg>''')
def boards():
    return ''.join(f'<path d="M0 {y}H1200" stroke="#000" stroke-opacity=".16" stroke-width="5"/>' for y in range(110,900,170))
def inside(r,rx,ry,k=.82):
    a=r.random()*6.283; d=math.sqrt(r.random())*k; return 600+rx*d*math.cos(a),450+ry*d*math.sin(a)
def leaf(x,y,s,a,c): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f}) scale({s:.2f})"><path d="M0 0C-6-20-34-16-30-40-14-42-12-58 0-66 12-58 14-42 30-40 34-16 6-20 0 0Z" fill="{c}"/><path d="M0 4V-52" stroke="#1d4a1c" stroke-width="3" stroke-opacity=".5"/></g>'
def nut(x,y,s,a): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f}) scale({s:.2f})"><path d="M0-30C22-40 44-22 38 0 48 20 24 38 4 28-18 42-44 22-36 2-46-20-20-40 0-30Z" fill="#c08a4c"/><path d="M0-26C-8-6 8 6 0 26M-24-14C-10-10-12 6-26 10M24-14C10-8 14 8 26 12" fill="none" stroke="#7b4d20" stroke-width="5" stroke-linecap="round"/></g>'
def pot(fill):  # глиняная посуда сверху
    return f'''<ellipse cx="620" cy="500" rx="405" ry="375" fill="#000" opacity=".5" filter="url(#sh)"/><path d="M190 385Q110 450 190 515L250 500V400ZM1010 385Q1090 450 1010 515L950 500V400Z" fill="#8a431f"/>
<circle cx="600" cy="450" r="372" fill="url(#clay)"/><circle cx="600" cy="450" r="330" fill="#4a1f0d"/><circle cx="600" cy="455" r="318" fill="{fill}"/><path d="M262 340A355 355 0 0 1 520 104" fill="none" stroke="#f0b587" stroke-opacity=".55" stroke-width="14" stroke-linecap="round"/>'''
wood=('#6e4a30','#2c1b11')
# чахохбили
r=random.Random(4); b=boards()+pot('#b5341a')
for i in range(46):
    x,y=inside(r,318,318,.9); b+=f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{r.randint(22,48)}" ry="{r.randint(14,28)}" transform="rotate({r.randint(0,180)} {x:.0f} {y:.0f})" fill="{r.choice(["#d9482a","#c93a1e","#e2633a","#e8a765"])}" opacity=".85"/>'
for x,y,a,s in [(470,350,-30,1.15),(730,365,35,1.1),(590,585,170,1.2),(400,545,-95,.9),(790,570,110,.95)]:
    b+=f'''<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M-14 60C-90 40-96-60-30-92 40-120 104-60 84 4 72 44 40 66 22 74L30 124Q8 142-10 124Z" fill="#000" opacity=".3" transform="translate(8 12)" filter="url(#s2)"/><path d="M-8 60L-6 126Q8 140 24 126L26 60Z" fill="#f0dcc0"/><path d="M-14 66C-90 40-96-60-30-92 40-120 104-60 84 4 72 44 40 66 22 74Z" fill="#c8702c"/><path d="M-52-30C-40-72 10-88 44-66" fill="none" stroke="#f3b870" stroke-width="16" stroke-linecap="round" opacity=".75"/><path d="M-30 30Q10 50 50 16" stroke="#8d4316" stroke-width="8" fill="none" opacity=".6"/></g>'''
for i in range(20):
    x,y=inside(r,300,300); b+=leaf(x,y,r.uniform(.45,.8),r.randint(0,360),r.choice(['#4f9b3a','#3b7f2e','#6bb44e']))
save('chakh',wood,'',b)
# лобио
r=random.Random(7); b=boards()+pot('#6b2b1c')
for i in range(190):
    x,y=inside(r,318,318,.93); c=r.choice(['#8d2f22','#7a241b','#a33d2b','#5f1b16'])
    b+=f'<g transform="translate({x:.0f} {y:.0f}) rotate({r.randint(0,360)})"><path d="M-34 0C-34-24 34-24 34 0 34 22 16 16 0 10-16 16-34 22-34 0Z" fill="{c}" stroke="#3c100c" stroke-width="3"/><path d="M-20-8Q0-16 18-9" stroke="#e08a72" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/></g>'
for i in range(7):
    x,y=inside(r,240,240); b+=nut(x,y,r.uniform(.7,.95),r.randint(0,360))
for i in range(16):
    x,y=inside(r,290,290); b+=leaf(x,y,r.uniform(.45,.75),r.randint(0,360),r.choice(['#4f9b3a','#3b7f2e','#6bb44e']))
save('lobio',wood,'',b)
# пеламуши
r=random.Random(2)
b=boards()+'''<ellipse cx="620" cy="505" rx="400" ry="365" fill="#000" opacity=".5" filter="url(#sh)"/><circle cx="600" cy="450" r="365" fill="#efe6d8"/><circle cx="600" cy="450" r="330" fill="#d8cbb8"/><circle cx="600" cy="456" r="315" fill="url(#gr)"/><path d="M360 340Q470 200 660 205" stroke="#fff" stroke-opacity=".28" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M600 640C430 640 400 470 540 420 660 380 740 500 640 550 570 575 530 510 590 485" fill="none" stroke="#8c4a86" stroke-width="20" stroke-linecap="round" opacity=".55"/>'''
for x,y,s,a in [(600,430,1.7,10),(505,480,1.3,80),(690,490,1.35,-40),(615,540,1.2,140),(540,370,1.1,200),(690,380,1.15,30)]: b+=nut(x,y,s,a)
for x,y in [(1010,650),(1070,690),(1020,730),(1080,765),(960,705),(970,775),(1030,800),(1120,730)]: b+=f'<circle cx="{x}" cy="{y}" r="42" fill="#4b1d4d"/><circle cx="{x-13}" cy="{y-14}" r="10" fill="#c79bcb" opacity=".7"/>'
save('pela',('#8a6a50','#34231a'),'<radialGradient id="gr" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#7a3272"/><stop offset="1" stop-color="#3b1138"/></radialGradient>',b)
# соусы: миска сверху
def sauce(n,bg,c1,c2,rim,extra,over):
    d=f'<radialGradient id="gr" cx=".42" cy=".35" r=".75"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></radialGradient>'
    save(n,bg,d,boards()+extra+f'''<ellipse cx="620" cy="500" rx="330" ry="300" fill="#000" opacity=".5" filter="url(#sh)"/><circle cx="600" cy="450" r="300" fill="{rim}"/><circle cx="600" cy="450" r="268" fill="#000" opacity=".28"/><circle cx="600" cy="456" r="256" fill="url(#gr)"/><path d="M405 365Q480 255 630 250" stroke="#fff" stroke-opacity=".4" stroke-width="22" fill="none" stroke-linecap="round"/>{over}''')
r=random.Random(5)
def plum(x,y,s): return f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="10" cy="16" rx="92" ry="84" fill="#000" opacity=".35" filter="url(#s2)"/><ellipse rx="90" ry="82" fill="#5c2350"/><path d="M-10-80Q40 0 0 80" stroke="#36102f" stroke-width="7" fill="none"/><ellipse cx="-38" cy="-30" rx="22" ry="14" fill="#c08ab5" opacity=".6" transform="rotate(-30 -38 -30)"/></g>'
ov=''
for i in range(46):
    x,y=inside(r,256,256,.85); ov+=f'<path d="M{x:.0f} {y:.0f}q{r.randint(-14,14)} {r.randint(-14,14)} {r.randint(-22,22)} {r.randint(-22,22)}" stroke="{r.choice(["#4f8f35","#76ad4a","#2f6a28"])}" stroke-width="8" stroke-linecap="round" fill="none"/>'
ov+=leaf(620,470,1.5,20,'#4f9b3a')+leaf(600,480,1.3,-45,'#6bb44e')
sauce('tkem',wood,'#c25a3a','#7c2420','#e9dcc6',plum(180,650,1.2)+plum(330,790,1)+plum(1040,190,1.15)+leaf(160,240,2,-30,'#3b7f2e')+leaf(230,260,1.7,40,'#4f9b3a'),ov)
ov=''.join((lambda p:f'<ellipse cx="{p[0]:.0f}" cy="{p[1]:.0f}" rx="9" ry="5" transform="rotate({r.randint(0,180)} {p[0]:.0f} {p[1]:.0f})" fill="#f3dfae"/>')(inside(r,230,230)) for i in range(34))
ex='<g fill="#d9a441" stroke="#a86f1f" stroke-width="7"><rect x="60" y="600" width="230" height="150" rx="70" transform="rotate(-14 170 670)"/><rect x="190" y="730" width="220" height="140" rx="66" transform="rotate(9 300 800)"/><rect x="920" y="110" width="220" height="150" rx="68" transform="rotate(20 1030 180)"/></g>'
sauce('szech',('#7a2620','#2a0c0c'),'#a4521f','#4a1a0b','#1d1a1a',ex,ov)
# тархун: стакан сбоку
r=random.Random(9)
b='<rect y="690" width="1200" height="210" fill="#2a4634"/><ellipse cx="620" cy="800" rx="260" ry="34" fill="#000" opacity=".4" filter="url(#sh)"/><path d="M410 150H790L745 800Q600 825 455 800Z" fill="#dff5e4" opacity=".22"/><path d="M424 270H776L738 782Q600 805 462 782Z" fill="url(#gr)"/><ellipse cx="600" cy="270" rx="176" ry="20" fill="#a9ec9c"/>'
for x,y,a in [(500,330,12),(640,350,-16),(560,460,30),(680,480,8)]: b+=f'<rect x="{x-52}" y="{y-48}" width="104" height="96" rx="16" transform="rotate({a} {x} {y})" fill="#fff" opacity=".3" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>'
for i in range(60): b+=f'<circle cx="{r.randint(485,715)}" cy="{r.randint(300,770)}" r="{r.randint(3,9)}" fill="#fff" opacity=".45"/>'
b+='<path d="M430 170L478 770" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".4"/><g transform="translate(790 215)"><circle r="96" fill="#f3d43b"/><circle r="80" fill="#fbf0ae"/>'+''.join(f'<path d="M0 0L{70*math.cos(a*.785-.3):.0f} {70*math.sin(a*.785-.3):.0f}L{70*math.cos(a*.785+.3):.0f} {70*math.sin(a*.785+.3):.0f}Z" fill="#f6dc57"/>' for a in range(8))+'</g>'
for sx,sy,a0 in [(520,290,-14),(470,300,-30),(230,760,60)]:
    b+=f'<g transform="translate({sx} {sy}) rotate({a0})"><path d="M0 0V-250" stroke="#3c7a35" stroke-width="8"/>'+''.join(f'<path d="M0 {-i*24-10}q{40*s} -14 {84*s} -58q{-60*s} 4 {-84*s} 58Z" fill="{["#5fae4a","#478f3a"][i%2]}"/>' for i in range(10) for s in (1,-1))+'</g>'
save('tarkh',('#7fb98a','#2c5a44'),'<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe07f"/><stop offset="1" stop-color="#2f9a55"/></linearGradient>',b)
# иконка: тарелка-глобус
S=1024; i=Image.new('RGB',(S,S),'#e2592f'); d=ImageDraw.Draw(i); w='#fff6ea'
d.ellipse((232,232,792,792),fill=w); d.ellipse((290,290,734,734),outline='#e2592f',width=22)
d.ellipse((418,290,606,734),outline='#e2592f',width=20); d.line((290,512,734,512),fill='#e2592f',width=20)
for x in (90,130,170): d.rounded_rectangle((x-13,250,x+13,430),13,fill=w)
d.rounded_rectangle((77,400,183,460),30,fill=w); d.rounded_rectangle((112,430,148,780),18,fill=w)
d.pieslice((840,245,950,620),180,360,fill=w); d.rectangle((840,430,950,520),fill=w); d.rounded_rectangle((877,430,913,780),18,fill=w)
for s in (180,192,512): i.resize((s,s),Image.LANCZOS).save(f'{R}/icons/{s}.png')
