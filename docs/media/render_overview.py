"""Render the silent RSGeo project film. Requires Python, Pillow, fontTools with brotli and FFmpeg with libx264.
Usage: python render_overview.py /path/to/docs /path/to/output [ffmpeg] [--samples]
Only inputs are the published web images and DM Sans. All crops use relative source coordinates.
"""
import sys, subprocess, math, io, functools
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
from fontTools.ttLib import TTFont
docs,out=map(Path,sys.argv[1:3])
out.mkdir(exist_ok=True,parents=True)
ff=sys.argv[3] if len(sys.argv)>3 else 'ffmpeg'
W,H,FPS=1920,1080,24
ink='#132436'; grey='#40566c'; blue='#1258b1'; yellow='#ffe170'; cyan='#2fd7ff'
f=TTFont(docs/'fonts/dm-sans.woff2');f.flavor=None
buffer=io.BytesIO();f.save(buffer)
@functools.lru_cache(None)
def font(size,weight):
    f=ImageFont.truetype(io.BytesIO(buffer.getvalue()),size)
    f.set_variation_by_axes([min(size,34),weight])
    return f
@functools.lru_cache(None)
def asset(name):return Image.open(docs/'media'/(name+'.webp')).convert('RGB')
def ease(x):
    x=min(1,max(x,0))
    return x*x*(3-2*x)
def drawtext(x,y,text,size=46,weight=530,color=ink,anchor='lm'):
    ft=font(size,weight)
    bb=d.textbbox((x,y),text,font=ft,anchor=anchor)
    assert bb[0]>=0 and bb[2]<=W and bb[3]<=H,(text,bb)
    d.text((x,y),text,font=ft,anchor=anchor,fill=color)
def center(x,y,text,*args):drawtext(x,y,text,*args,anchor='mm')
def header(title,source):
    drawtext(70,90,title,68,670)
    drawtext(1850,90,source,36,540,grey,'rm')
    d.line((70,158,1850,158),fill='#d4dee8',width=2)
def caption(text):center(960,947,text,48,510,ink)
def picture(name,x,y,w,h,z=1,focus=(.5,.5)):
    src=asset(name)
    a,b=src.size
    assert abs(w/h-a/b)<.001
    u=focus[0]*a*(1-1/z);v=focus[1]*b*(1-1/z)
    im.paste(resampled(name,w,h,z,u,v),(x,y))
@functools.lru_cache(18)
def resampled(name,w,h,z,u,v):
    src=asset(name)
    return src.resize((w,h),Image.Resampling.LANCZOS,box=(u,v,u+src.width/z,v+src.height/z))
def path(points,p,color,width=6):
    if p<=0:return
    lengths=[math.dist(a,b) for a,b in zip(points,points[1:])]
    left=min(p,1)*sum(lengths);seq=[points[0]]
    for a,b,l in zip(points,points[1:],lengths):
        if l>left:
            seq.append(tuple(v+(u-v)*left/l for v,u in zip(a,b)));break
        left-=l;seq.append(b)
    d.line(seq,fill='#192b3e',width=width+3,joint='curve')
    d.line(seq,fill=color,width=width,joint='curve')
def box(x,y,w,h,p,c=yellow):path([(x,y),(x+w,y),(x+w,y+h),(x,y+h),(x,y)],p,c)
def line(x,y,tox,toy,p,c=blue):
    if p<=0:return
    ax=x+p*(tox-x);ay=y+p*(toy-y)
    d.line((x,y,ax,ay),fill=c,width=5)
    d.ellipse((ax-8,ay-8,ax+8,ay+8),fill=c,outline='white',width=2)
def tag(x,y,t):
    w=d.textlength(t,font=font(34,600))+40
    d.rounded_rectangle((x,y,x+w,y+58),radius=7,fill='white')
    drawtext(x+20,y+28,t,34,600)
def arrow(x,y,w,p):
    if p<=0:return
    a=x+w*p
    d.line((x,y,a,y),fill=blue,width=6)
    d.line((a-16,y-13,a,y,a-16,y+13),fill=blue,width=6)
syn=['shift-%d-synthetic'%i for i in range(1,4)]
sat=['shift-%d-retrieval'%i for i in range(1,4)]
def render(k,t):
    global im,d
    im=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(im)
    if k==0:
        header('One junction, two versions of the roof','Figure 1a')
        for x,name,w,label in zip([40,960,1432],['shift-1-ground',syn[0],sat[0]],[896,448,448],['Ground panorama','Synthetic view','Real satellite view']):
            picture(name,x,266,w,448)
            center(x+w//2,776,label,45,610)
        for i,x in enumerate([960,1432]):box(x+252,271,189,153,ease((t-.32-.23*i)/.78))
        caption('The junction keeps its shape, but the synthesized roof changes.')
    if k==1:
        header('Shifting the panorama changes the roof','Figure 1a · Enlarged')
        p=ease((t-.45)/1.65);z=1+p*1.5
        for x,name,s in zip([84,676,1268],[sat[0],syn[0],syn[1]],['Real satellite','Synthetic · Original','Synthetic · Shift 1']):
            picture(name,x,209,568,568,z,(1,0))
            center(x+284,834,s,44,590)
            if p<.01:box(x+341,210,224,226,1)
        tag(103,228,'%.1f× detail'%z if p else 'Full tile')
        caption('The synthetic views disagree on the shape of the same roof.')
    if k==2:
        header('SRG learns from aligned views','Figure 1a')
        for i,(x,coords) in enumerate(zip([216,736,1256],[(.04881,.3257,.79129,.20839),(.03282,.2974,.79129,.23464),(.01682,.31217,.79129,.22931)])):
            picture(syn[i],x,258,448,448)
            center(x+224,774,['Original','Shift 1','Shift 2'][i],44,610)
            a,b,w,h=[v*448 for v in coords];theta=math.radians(21)
            poly=[(x+a+w/2+u*math.cos(theta)-v*math.sin(theta),258+b+h/2+u*math.sin(theta)+v*math.cos(theta)) for u,v in [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2),(-w/2,-h/2)]]
            path(poly,ease((t-.25-i*.28)/.9),cyan,5)
            box(x+262,262,181,[134,113,134][i],ease((t-1.75-i*.18)/.65),yellow)
        caption('The least similar pair of features sets each patch’s reliability target.')
    if k==3:
        header('SRG estimates reliability from one view','Figure 5')
        for i,x in enumerate([276,1004]):
            picture('map-%d-srg'%(i+1),x,198,640,640)
            tag(x+16,214,'2× view')
        caption('Warm colors mark higher predicted reliability along the roads.')
        for i,(x,y) in enumerate([(575,547),(1335,548)]):
            q=ease((t-.4-i*.65)/.72)
            if q:
                r=104-36*q
                d.ellipse((x-r,y-r,x+r,y+r),outline='white',width=5)
    if k==4:
        header('Roads can look alike across locations','Figure 1a · Illustration')
        p=ease((t-1.35)/1.65)
        for i,(x,focus) in enumerate([(264,(.36,.42)),(1016,(.42,.41))]):
            picture(sat[i*2],x,200,640,640,1+1.5*p,focus)
            tag(x+15,217,('Site A' if not i else 'Site B')+('   %.1f× detail'%(1+1.5*p) if p else ''))
            if not p:box(x+640*.6*focus[0],200+640*.6*focus[1],256,256,ease((t-.2)/.58),cyan)
        caption('Two satellite tiles share similar junctions. Road shape alone can mislead.')
    if k==5:
        header('CVAI compares local matches','Conceptual illustration')
        picture('shift-1-ground',64,282,900,450)
        box(247,478,132,99,ease(t/.6),yellow)
        center(514,792,'Panorama patch',45,600)
        for i,(s,y) in enumerate([('Best match in the paired view',351),('Best match at another location',647)]):
            p=ease((t-.4-i*.8)/.65)
            arrow(976,y,90,p)
            if p>.05:
                drawtext(1100,y-34,['Paired synthesis','Similar reference'][i],48,650,blue)
                drawtext(1100,y+35,s,38,500,grey)
        if t>2.1:
            d.line((1100,496,1818,496),fill='#b7c7d6',width=2)
            d.ellipse((1418,455,1500,537),fill='#ecf3fd')
            center(1459,495,'−',68,630,blue)
        caption('A patch gets more weight when its paired match is stronger.')
    if k==6:
        header('CVAI responds to the tree line','Figure 5')
        picture('map-1-cvai',280,184,1360,680)
        line(117,400,691,450,ease((t-.3)/.92),'#8a3e1c')
        if t>.4:drawtext(66,351,'Trees',42,650)
        line(1790,639,1010,524,ease((t-1.75)/.95),blue)
        if t>1.8:drawtext(1852,704,'Distance',41,650,blue,'rm')
        caption('The trees stand out. Distant regions receive less weight.')
    return im
duration=[3.5,5,5,4,4.5,5,5]
def stills():
    for k,ts in enumerate([[1.8],[.2,2.7],[3.2],[2.7],[1,3.6],[3.2],[3.7]]):
        for j,t in enumerate(ts):
            render(k,t).save(out/f'frame-{k}-{j}.png')
    render(0,2).save(out/'overview-poster.webp',quality=96,method=6)
if __name__=='__main__':
    stills()
    if '--samples' in sys.argv:sys.exit()
    cmd=[ff,'-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r',str(FPS),'-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-threads','4','-preset','medium','-crf','18','-g','144','-movflags','+faststart',str(out/'overview.mp4')]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for k,length in enumerate(duration):
        for i in range(int(length*FPS)):
            frame=render(k,i/FPS)
            if k and i<8:frame=Image.blend(prev,frame,ease((i+1)/8))
            proc.stdin.write(frame.tobytes())
        prev=frame
        print('Rendered',k+1,flush=True)
    proc.stdin.close()
    sys.exit(proc.wait())
