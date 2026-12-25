# Рисует иконки приложения. Запуск: python tools/art.py
import os
from PIL import Image, ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# иконка: тарелка-глобус
S=1024; i=Image.new('RGB',(S,S),'#e2592f'); d=ImageDraw.Draw(i); w='#fff6ea'
d.ellipse((232,232,792,792),fill=w); d.ellipse((290,290,734,734),outline='#e2592f',width=22)
d.ellipse((418,290,606,734),outline='#e2592f',width=20); d.line((290,512,734,512),fill='#e2592f',width=20)
for x in (90,130,170): d.rounded_rectangle((x-13,250,x+13,430),13,fill=w)
d.rounded_rectangle((77,400,183,460),30,fill=w); d.rounded_rectangle((112,430,148,780),18,fill=w)
d.pieslice((840,245,950,620),180,360,fill=w); d.rectangle((840,430,950,520),fill=w); d.rounded_rectangle((877,430,913,780),18,fill=w)
for s in (180,192,512): i.resize((s,s),Image.LANCZOS).save(f'{R}/icons/{s}.png')
