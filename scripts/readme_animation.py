from PIL import Image,ImageDraw,ImageFont
import pathlib,math
pathlib.Path("docs").mkdir(exist_ok=True)
fontpath="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
boldpath="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def font(size,bold=False):
    try:return ImageFont.truetype(boldpath if bold else fontpath,size)
    except:return ImageFont.load_default()
frames=[]
labels=["Understand","Predict","Explain","Respect"]
details=["Financial context","861 trained trees","Exact TreeSHAP","Human-led decisions"]
for frame in range(60):
    im=Image.new("RGB",(1200,340),"#0d182a")
    d=ImageDraw.Draw(im)
    for r in [145,200,255]:d.ellipse((1030-r,0-r,1030+r,0+r),outline="#24394e",width=1)
    d.text((45,28),"RECOVERY, REIMAGINED.",font=font(12,True),fill="#67d3c0")
    d.text((45,57),"Intelligence with a human side.",font=font(31),fill="#e7eefc")
    for i,(title,detail) in enumerate(zip(labels,details)):
        x=45+i*285;y=130
        active=int(frame/15)%4==i
        d.rounded_rectangle((x,y,x+255,y+140),radius=13,fill="#1b3a48" if active else "#142137",outline="#43ddba" if active else "#314563",width=2 if active else 1)
        d.text((x+19,y+17),"0"+str(i+1),font=font(12),fill="#66cbbb")
        d.text((x+19,y+47),title,font=font(23,True),fill="#dfeaff")
        d.text((x+19,y+89),detail,font=font(13),fill="#8da9c8")
        if i<3:d.line((x+256,y+70,x+284,y+70),fill="#607c9d",width=2)
    d.line((45,299,1155,299),fill="#2e435f",width=1)
    x=45+(frame/59)*1110
    d.ellipse((x-4,295,x+4,303),fill="#43ddba")
    d.text((45,315),"EQUICOLLECT  /  TEAM COSMOS",font=font(9,True),fill="#6e89a9")
    d.text((825,315),"Better outcomes begin with understanding.",font=font(9),fill="#6e89a9")
    frames.append(im)
frames[0].save("docs/recovery-flow.gif",save_all=True,append_images=frames[1:],duration=80,loop=0,optimize=True)
