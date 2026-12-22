"""Exterior landmark production models, metres. No source photographs redistributed.

Broken Bridge: Hangzhou Municipal Archives https://www.hzarchives.org.cn/info/6791 and
UNESCO nomination figs 2a-59/61 https://whc.unesco.org/uploads/nominations/1334.pdf#page=107
Bridge masonry dimensions 8.8 × 8.6 m; one opening 6.1 m, shallow ramp. Flanking
pavilions and approach causeway are separate landmarks. Arch elevation, balusters,
blocks and snow patches are interpreted, not a survey. Snow is a separate node.

Modern Leifeng Pagoda (2002), not the fallen historic pagoda:
https://www.hzzx.gov.cn/content/2024-09/26/content_8792871_0.htm
https://news.sina.cn/sa/2002-10-25/detail-ikknscsi0270895.d.html
https://wbdl.hzwbzx.cn/house?id=85
Five octagonal visible tiers; overall height 71.6 m incl. stone preservation base
(~9.85 m) and finial (~16.1 m). Terrace footprint, parapets and details are visual
reconstruction; no original interior is modeled.
Usage: Blender -b -t 2 --python-exit-code 2 -P art/hangzhou/landmarks.py -- WEB_OUTPUT SOURCE_OUTPUT [--render]
"""
from math import cos, sin, sqrt, pi, tau
from array import array
from pathlib import Path
from mathutils import Vector
import json
import random
import sys
import bpy

args=sys.argv[sys.argv.index('--')+1:]
web,work=(Path(x).resolve() for x in args[:2])
web.mkdir(parents=True,exist_ok=True)
work.mkdir(parents=True,exist_ok=True)

def mat(name,rgb,rough=.78,metal=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    # Procedural weathering tile generated here (not a source photo). Own local UVs
    # project coordinates by dominant face direction so GLB carries actual texture.
    if any(word in name.lower() for word in ('granite','masonry','limestone','stone','roof tiles','parapet','pavement','shade meadow')):
        dim=96
        ii=bpy.data.images.new(name+' • mineral grain',width=dim,height=dim,alpha=False)
        ii.colorspace_settings.name='sRGB'
        pix=array('f')
        rng=random.Random(name)
        for j in range(dim):
            y=j*tau/dim
            for k in range(dim):
                x=k*tau/dim
                coarse=.10*sin(x*2+y*3+.45*cos(y*4))+ .07*cos(y*4-x*3)+.055*cos(x*5+y*2)
                speck=.071*(rng.random()*2-1)
                v=1+coarse+speck
                for base in rgb:
                    c=max(.002,min(.98,base*v))
                    # Generated buffer represents sRGB channels; GLB decodes back to linear.
                    pix.append(12.92*c if c<.0031308 else (1.055*c**(1/2.4)-.055))
                pix.append(1)
        ii.pixels.foreach_set(pix)
        ii.pack()
        tex=m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=ii
        m.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
    return m

class Geo:
    def __init__(self, name):
        self.name=name
        self.v,self.f,self.mi,self.mats=[],[],[],[]
    def add(self,vs,fs,m):
        k=len(self.v)
        self.v.extend(vs)
        self.f.extend(tuple(k+j for j in f) for f in fs)
        if m not in self.mats:self.mats.append(m)
        self.mi.extend([self.mats.index(m)]*len(fs))
    def rings(self,rings,m,cap=True):
        n=len(rings[0]); vs=sum((list(x) for x in rings),[])
        fs=[]
        if cap:fs.append(tuple(reversed(range(n))))
        for j in range(len(rings)-1):
            for i in range(n):
                a,b=j*n+i,j*n+(i+1)%n
                fs.append((a,b,b+n,a+n))
        if cap:fs.append(tuple(range(len(vs)-n,len(vs))))
        self.add(vs,fs,m)
    def box(self,x,y,z,a,b,c,m,t=0):
        C,S=cos(t),sin(t)
        def ring(zz):
            return [(x+C*i-S*j,y+S*i+C*j,zz) for i,j in [(-a/2,-b/2),(a/2,-b/2),(a/2,b/2),(-a/2,b/2)]]
        self.rings([ring(z-c/2),ring(z+c/2)],m)
    def solid(self,profile,m,n=8,phase=pi/8,xy=(0,0)):
        self.rings([[(xy[0]+r*cos(phase+a*tau/n),xy[1]+r*sin(phase+a*tau/n),z) for a in range(n)] for z,r in profile],m)
    def tube(self,a,b,r,m,n=8):
        a,b=Vector(a),Vector(b)
        d=(b-a).normalized()
        x=d.cross(Vector((0,0,1)))
        if x.length<.01:x=d.cross(Vector((0,1,0)))
        x.normalize()
        y=d.cross(x)
        self.rings([[tuple(c+r*(cos(i*tau/n)*x+sin(i*tau/n)*y)) for i in range(n)] for c in (a,b)],m)
    def finish(self):
        mesh=bpy.data.meshes.new(self.name+' geometry')
        mesh.from_pydata(self.v,[],self.f)
        mesh.update()
        for m in self.mats:mesh.materials.append(m)
        mi=iter(self.mi)
        uv=mesh.uv_layers.new(name='Projected original materials')
        textured=any(any(n.type=='TEX_IMAGE' for n in m.node_tree.nodes) for m in self.mats)
        smooth=self.name in ('Hill winter evergreen foliage','Sparse winter willow foliage','Xizhao Hill and planted foreground','West Lake distant layered ridges')
        for p in mesh.polygons:
            p.material_index=next(mi);p.use_smooth=smooth
            if textured:
                main=max(range(3),key=lambda i:abs(p.normal[i]))
                u,v=[a for a in range(3) if a!=main]
                for li in p.loop_indices:
                    point=mesh.vertices[mesh.loops[li].vertex_index].co
                    uv.data[li].uv=(point[u]*.73,point[v]*.73)
        ob=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(ob)
        return ob

def bridge():
    stone=[mat('Weathered grey granite '+str(i),rgb) for i,rgb in enumerate([(.27,.28,.26),(.32,.325,.30),(.40,.405,.37),(.36,.355,.328),(.30,.315,.291),(.43,.428,.39)])]
    wet=mat('Darker stone below splash line',(.15,.19,.167),.83)
    mortar=mat('Weathered masonry joints',(.215,.222,.208),.93)
    snow=mat('Thin winter snow traces',(.74,.79,.79),.75)
    g,cl,sn=Geo('Bridge stone structure'),Geo('Bridge deck and parapets'),Geo('Winter-only snow patches')
    rng=random.Random(724)
    arch=lambda x: .54+1.14*sqrt(max(0,1-(x/3.05)**2)) if abs(x)<=3.05 else -.40
    top=lambda x: 2.24-.70*(abs(x)/4.4)**1.69
    # Raised masonry: top, broad passage under shallow curved barrel, abutments.
    xs=sorted(set([-4.4,4.4]+[round(k*3.05/22,6) for k in range(-22,23)]+[-3.05025,3.05025]))
    for a,b in zip(xs,xs[1:]):
        rings=[]
        for x in (a,b):
            zz=arch(x)
            rings.append([(x,-4.29,zz),(x,-4.29,top(x)-.06),(x,4.29,top(x)-.06),(x,4.29,zz)])
        g.rings([list(reversed(v)) for v in rings],mortar,False)
    for side in [-1,1]:
        x=side*4.398
        g.box(x,0,.56,.012,8.57,1.90,mortar)
    g.box(-3.73,0,.04,1.34,8.57,.88,wet)
    g.box(3.73,0,.04,1.34,8.57,.88,wet)
    # Narrow individual arch voussoirs, aligned to the stone-ring profile.
    for side in [-1,1]:
        y=side*4.302
        y1=side*4.275
        for n in range(24):
            t1=(n+.045)*pi/24;t2=(n+.955)*pi/24
            def r(k,y):
                return [(3.05*cos(k),y,.54+1.14*sin(k)),(3.31*cos(k),y,.54+1.39*sin(k))]
            a0,a1=r(t1,y);b0,b1=r(t2,y)
            c0,c1=r(t1,y1);d0,d1=r(t2,y1)
            g.rings([[a0,b0,b1,a1],[c0,d0,d1,c1]][::side],stone[rng.randrange(len(stone))])
        for layer,z in enumerate([.23,.59,.95,1.31,1.67,2.03]):
            for i in range(16):
                x=-4.365+i*.55
                if layer%2:x+=.265
                a=max(-4.395,x+.013);b=min(4.395,x+.52)
                if b<=a:continue
                mid=(a+b)/2
                t=min(top(a),top(b),z+.31)-.055
                inner=[.54+1.39*sqrt(max(0,1-(xx/3.31)**2)) for xx in [a,mid,b] if abs(xx)<3.31]
                base=max([z]+[p+.045 for p in inner])
                if t<=base+.08:continue
                g.box(mid,y,(t+base)/2,b-a,.043,t-base,stone[rng.randrange(len(stone))])
    # Smooth practical ramp, individual scribed blocks and low grey parapets.
    xs=[-4.4+i*8.8/22 for i in range(23)]
    for a,b in zip(xs,xs[1:]):
        for j in range(10):
            y0=-4.3+j*.86+.007;y1=y0+.845
            a0=a+.004;b0=b-.004
            cl.rings([[(a0,y0,top(a0)-.075),(b0,y0,top(b0)-.075),(b0,y1,top(b0)-.075),(a0,y1,top(a0)-.075)],
                      [(a0,y0,top(a0)),(b0,y0,top(b0)),(b0,y1,top(b0)),(a0,y1,top(a0))]],stone[rng.randrange(1,len(stone))])
    for side in [-1,1]:
        y=side*4.09
        posts=[-4.2,-3.25,-2.28,-1.31,-.34,.64,1.61,2.58,3.55,4.19]
        for x in posts:
            z=top(x)
            cl.box(x,y,z+.31,.23,.27,.62,stone[3])
            cl.box(x,y,z+.64,.29,.32,.075,stone[2])
        for x,x2 in zip(posts,posts[1:]):
            a,b=x+.11,x2-.11
            for lo,hi,wd,ma in (.04,.15,.19,stone[2]),(.17,.40,.105,stone[3]),(.41,.49,.21,stone[2]):
                def slab(xx):
                    z=top(xx)
                    return [(xx,y-wd/2,z+lo),(xx,y-wd/2,z+hi),(xx,y+wd/2,z+hi),(xx,y+wd/2,z+lo)]
                cl.rings([list(reversed(slab(a))),list(reversed(slab(b)))],ma)
    for i in range(30):
        x=rng.uniform(-4.26,4.26);y=rng.choice([-1,1])*rng.uniform(2.94,3.92)
        r1=rng.uniform(.12,.42);r2=min(rng.uniform(.10,.27),4.05-abs(y))
        vs=[(x,y,top(x)+.009)]
        for j in range(9):
            xx=max(-4.39,min(4.39,x+cos(j*tau/9)*r1*rng.uniform(.73,1.09)))
            yy=y+sin(j*tau/9)*r2*rng.uniform(.65,1.07)
            vs.append((xx,yy,top(xx)+.006))
        sn.add(vs,[(0,j+1,(j+1)%9+1) for j in range(9)],snow)
    return [q.finish() for q in [g,cl,sn]]

def tower():
    g=Geo('Leifeng octagonal exterior and finial')
    details=Geo('Leifeng exterior windows, tiles and balustrades')
    stone=mat('Sumi stone podium',(.47,.455,.407),.83)
    border=mat('Pale cut-stone balustrade',(.59,.577,.505),.71)
    brick=mat('Warm ochre masonry',(.53,.342,.165),.72)
    verm=mat('Vermilion pillars and lintels',(.295,.069,.037),.64)
    shadow=mat('Dark window recess',(.075,.045,.027),.88)
    lit=mat('Fine wooden grille',(.42,.224,.088),.58)
    roof=mat('Dark weathered roof tiles',(.092,.116,.102),.64,.17)
    cap=mat('Ridge and rolled eaves',(.135,.157,.126),.60,.16)
    gold=mat('Bronze finial and rail details',(.63,.363,.083),.35,.62)
    roof_underside=mat('Dark timber brackets',(.18,.092,.056),.66)
    g.solid([(0,30.4),(.85,30.4),(1.02,31.0),(1.28,31.0),(1.49,29.6),(6.0,28.15),(6.52,28.7),(7.01,28.7),(7.12,25.5),(9.57,25.5),(9.85,26.2)],stone)
    # Recessed base panels; generalized exterior only.
    for f in range(8):
        th=(f+1)*tau/8;c,s=cos(th),sin(th);t=th+pi/2
        for u in [-10.5,-5.25,0,5.25,10.5]:
            r=27.3*cos(pi/8)
            details.box(r*c-u*s,r*s+u*c,4.09,3.57,.27,3.28,shadow,t)
            details.box((r+.07)*c-u*s,(r+.07)*s+u*c,5.92,3.93,.46,.37,border,t)
        for u in [-8,-4,0,4,8]:
            r=25.8*cos(pi/8)
            details.box(r*c-u*s,r*s+u*c,10.27,.41,.41,.88,border,t)
        r=25.82*cos(pi/8)
        details.box(r*c,r*s,10.73,19.65,.36,.21,border,t)
    z0=9.85
    # Floor proportions point to the five visible eave lines. Taper varies gently.
    for floor,(body_r,eave_r,dz) in enumerate(zip([16.2,14.95,13.8,12.55,11.32],[21.2,19.5,18.04,16.55,14.84],[9.35,9.35,9.18,9.04,8.73])):
        y=z0+dz
        g.solid([(z0,body_r+1.08),(z0+.35,body_r+1.23),(z0+.74,body_r+1.19)],stone)
        g.solid([(z0+.74,body_r),(y-2.64,body_r-.29)],brick)
        g.solid([(y-2.70,body_r+.13),(y-2.10,eave_r-1.22),(y-1.91,eave_r-.39),(y-1.56,eave_r-.25)],roof_underside)
        profiles=[(y-1.61,eave_r-.24),(y-1.78,eave_r*.88),(y-1.49,eave_r*.70),(y-.91,eave_r*.58),(y-.15,eave_r*.51)]
        rings=[]
        for k,(zz,rr) in enumerate(profiles):
            v=[]
            for f in range(8):
                t1=pi/8+f*tau/8;t2=t1+tau/8
                for j in range(8):
                    t=j/8
                    v.append(((cos(t1)*(1-t)+cos(t2)*t)*rr,(sin(t1)*(1-t)+sin(t2)*t)*rr,
                        zz+(.55 if k<2 else .15)*(abs(t-.5)*2)**3))
            rings.append(v)
        g.rings(rings,roof,True)
        for f in range(8):
            j=f*8
            details.tube(rings[0][j],rings[0][(j+8)%64],.14,cap,8)
            for q in range(4):
                details.tube(rings[q][j],rings[q+1][j],.19 if q<2 else .14,cap,8)
            a,b=rings[0][j],rings[0][(j+8)%64]
            for l in range(1,9):
                dx=l/9
                vec=lambda rs: tuple((1-dx)*rs[j][w]+dx*rs[(j+8)%64][w] for w in range(3))
                for idx in range(4):
                    m,n=vec(rings[idx]),vec(rings[idx+1])
                    details.tube((m[0],m[1],m[2]+.025),(n[0],n[1],n[2]+.025),.039,cap,4)
            # Pillars and window patterns are repeated symmetrically on the visible octagonal sides.
            th=(f+1)*tau/8;c,s=cos(th),sin(th);t=th+pi/2
            r=body_r*cos(pi/8)
            span=body_r*sin(pi/8)
            def face(u,rr=r):return rr*c-u*s,rr*s+u*c
            for u in [-.84*span,-.29*span,.29*span,.84*span]:
                a,b=face(u,r+.15)
                details.box(a,b,z0+(dz-2.1)*.53,.35+(.12/floor if floor else .18),.44,dz-3.70,verm,t)
            for u in [-.56*span,0,.56*span]:
                a,b=face(u,r+.055)
                w=1.64 if u else 2.14
                details.box(a,b,z0+3.25,w,.18,3.18,shadow,t)
                for off in [-.36,-.12,.12,.36]:
                    a,b=face(u+off*w,r+.16)
                    details.box(a,b,z0+3.25,.085,.096,3.12,lit,t)
                a,b=face(u,r+.195)
                for zz in (1.68,2.36,3.14,4.83):
                    details.box(a,b,z0+zz,w+.19,.14,.11,lit,t)
            for u in [-.89*span,-.60*span,-.31*span,0,.31*span,.60*span,.89*span]:
                a,b=face(u,r+1.0)
                details.box(a,b,z0+1.16,.25,.26,.88,verm,t)
            a,b=face(0,r+1.0)
            details.box(a,b,z0+1.55,span*2.0,.19,.16,lit,t)
            details.box(a,b,z0+.99,span*2.0,.17,.13,verm,t)
        z0=y
    # Crown/finial. Body ends just below a 16 m finial silhouette.
    g.solid([(55.10,5.48),(55.60,5.18),(56.10,3.90),(57.8,2.04),(59.15,1.80)],roof,16)
    g.solid([(57.9,1.39),(58.6,1.71),(59.2,1.48),(59.85,.89),(62.5,.55),(64.45,.38),(67.2,.29),(70.88,.17),(71.6,.025)],gold,20)
    for z,r in [(59.8,1.30),(60.85,1.27),(61.80,1.17),(62.75,1.09),(63.69,.96),(64.74,.80),(65.62,.64),(66.50,.50)]:
        g.solid([(z-.12,r*.63),(z,r),(z+.14,r*.94),(z+.23,r*.50)],gold,24)
    g.solid([(67.71,.24),(67.91,.52),(68.22,.66),(68.55,.55),(68.78,.24)],gold,24)
    return [g.finish(),details.finish()]

def ground_grid(g,xs,ys,height,materials,rng):
    vs=[(x,y,height(x,y)) for y in ys for x in xs]; n=len(xs)
    faces=[(i+j*n,i+1+j*n,i+1+(j+1)*n,i+(j+1)*n)
           for j in range(len(ys)-1) for i in range(n-1)]
    g.add(vs,faces,materials[0])
    for j in range(len(faces)):
        m=rng.choices(materials,[.65,.20,.15][:len(materials)])[0]
        if m not in g.mats:g.mats.append(m)
        g.mi[-len(faces)+j]=g.mats.index(m)

def ribbon(g,sections,material):
    g.add([p for l,r in sections for p in (l,r)],
          [(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(sections)-1)],material)

def cluster(g,xyz,radii,material,rng,n=9):
    x,y,z=xyz;rx,ry,rz=radii
    rings=[]
    for zz,rf in [(-.82,.36),(-.48,.82),(.08,1),(.59,.74),(.91,.21)]:
        rings.append([(x+rx*rf*cos(i*tau/n)*rng.uniform(.85,1.13),
                       y+ry*rf*sin(i*tau/n)*rng.uniform(.85,1.13),
                       z+rz*(zz+rng.uniform(-.07,.07))) for i in range(n)])
    g.rings(rings,material)

def tree(trunk,leaf,xyz,h,kind,mats,rng):
    bark,leafcolors=mats; x,y,z=xyz
    bend=(rng.uniform(-.32,.32)*h,rng.uniform(-.25,.25)*h)
    base=Vector((x,y,z))
    knee=base+Vector((bend[0]*.33,bend[1]*.33,h*.41))
    stem=base+Vector((bend[0]*.63,bend[1]*.63,h*.67))
    trunk.tube(base,knee,h*.038,bark,8)
    trunk.tube(knee,stem,h*.028,bark,7)
    end=base+Vector((bend[0],bend[1],h*.93))
    trunk.tube(stem,end,h*.017,bark,6)
    phase=rng.uniform(0,tau)
    for i in range(7):
        t=phase+i*2.399963
        dx,dy=cos(t),sin(t)
        span=h*rng.uniform(.21,.40)
        a=knee.lerp(stem,rng.uniform(.15,.85))
        b=stem+Vector((dx*span*.70,dy*span*.70,h*rng.uniform(.05,.21)))
        c=b+Vector((dx*span*.40,dy*span*.40,h*rng.uniform(.08,.22)))
        trunk.tube(a,b,h*.013,bark,6);trunk.tube(b,c,h*.007,bark,5)
        if kind=='winter-peach':
            for k in [-1,1]:
                twig=b.lerp(c,.62)+Vector((-dy*k*.13*h,dx*k*.13*h,h*rng.uniform(.06,.16)))
                trunk.tube(b,twig,h*.0045,bark,4)
            continue
        if kind=='winter-willow':
            # Sparse hanging branchlets rather than spring-green cylinders or peach blossoms.
            for k in range(4):
                off=(k-1.5)*h*.055
                at=Vector(c)+Vector((-dy*off,dx*off,0))
                end2=at+Vector((dx*.035*h,dy*.035*h,-h*rng.uniform(.13,.32)))
                trunk.tube(at,end2,h*.0046,bark,4)
            if i%3:continue
            cluster(leaf,tuple(c),(.12*h,.085*h,.075*h),rng.choice(leafcolors),rng,7)
        else:
            cluster(leaf,tuple(c),(.215*h,.20*h,.14*h),rng.choice(leafcolors),rng,8)
    if kind=='evergreen':
        cluster(leaf,tuple(end),(.24*h,.21*h,.16*h),rng.choice(leafcolors),rng,8)

def bai_causeway():
    """One White Causeway approach plus east shore connection.
    The 33 m mature causeway, two waterfronts, alternating winter peach/willow
    are documented; the transition and tree placements are an approximation.
    https://z.hangzhou.com.cn/011xhsy/content/2011-06/21/content_3772913.htm
    """
    g,paths,edge,trunk,leaves=(Geo(s) for s in ('Bai Causeway and east shore', 'Continuous walkable approaches', 'Stone shore protection and footways', 'Winter trunks', 'Sparse winter willow foliage'))
    dirt=[mat('White Causeway shade meadow '+str(i),c) for i,c in enumerate([(.103,.145,.081),(.143,.163,.092),(.124,.161,.092)])]
    road=mat('Weathered grey promenade pavement',(.267,.270,.244),.89)
    pale=mat('Cut limestone walkway edges',(.39,.397,.360),.84)
    wet=mat('Lakeside retaining stone',(.17,.205,.18),.82)
    bark=mat('Winter willow and peach bark',(.15,.115,.073),.90)
    lf=[mat('Muted winter willow leaves '+str(i),m) for i,m in enumerate([(.15,.20,.076),(.13,.198,.088),(.183,.212,.096)])]
    rng=random.Random(338)
    for side,extent in [(-1,63),(1,39)]:
        def width(d):
            return 4.31 + (16.5-4.31)*(1-(max(0,1-d/(19 if side==-1 else 23)))**2)
        def center(d):
            return -.32*sin(d*.082) if side==-1 else .54*sin(d*.092)
        def z(d):
            return 1.54-.24*(1-min(1,d/17))
        def elevation(d):return 1.54-.24*min(1,d/14)
        Ds=[i*extent/31 for i in range(32)]
        rings=[]
        for ds in Ds:
            xx=side*(4.397+ds)
            yy=center(ds); wh=width(ds); zz=elevation(ds)
            rings.append([(xx,yy-wh-.39,-.30),(xx,yy-wh+.03,zz-.26),
                          (xx,yy-wh+.35,zz-.095),(xx,yy-4.17,zz-.035),
                          (xx,yy+4.17,zz-.035),(xx,yy+wh-.35,zz-.095),
                          (xx,yy+wh-.03,zz-.26),(xx,yy+wh+.39,-.30)])
        if side<0:rings.reverse()
        n=len(rings[0]); vs=[p for section in rings for p in section]
        face=[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(len(rings)-1) for j in range(n-1)]
        g.add(vs,face,dirt[0])
        for i in range(0,len(face),n-1):
            for j in range(n-1):
                mat_=wet if j in (0,n-2) else rng.choices(dirt,[.82,.10,.08])[0]
                if mat_ not in g.mats:g.mats.append(mat_)
                g.mi[len(g.mi)-len(face)+i+j]=g.mats.index(mat_)
        def strip(off,r):
            sections=[]
            for ds in Ds:
                xx=side*(4.397+ds); yy=center(ds)+off; zz=elevation(ds)+.006
                sections.append(((xx,yy-r,zz),(xx,yy+r,zz)))
            if side<0:sections.reverse()
            return sections
        ribbon(paths,strip(0,4.09),road)
        ribbon(edge,strip(-4.12,.13),pale);ribbon(edge,strip(4.12,.13),pale)
        for ds in Ds[6:28:3]:
            for sign in (-1,1):
                y=center(ds)+sign*min(width(ds)-1.30,10.25)+rng.uniform(-.19,.19)
                tree(trunk,leaves,(side*(4.397+ds),y,elevation(ds)-.075),rng.uniform(5.4,7.7),
                     'winter-willow' if round(ds*31/extent)%2 else 'winter-peach',(bark,lf),rng)
    # A low atmospheric skyline for the view along the lake; the stylized
    # supporting hills preserve depth, not a claim about a named summit.
    distant=Geo('West Lake distant layered ridges')
    for cx,depth,span,amp,seed,color in [
        (-70,111,94,17,1,(.096,.159,.142)),(81,152,98,21,3,(.122,.184,.174)),
        (-105,201,142,28,6,(.144,.214,.218)),(22,250,184,26,9,(.194,.265,.288))]:
        hill=mat('Lake haze hill '+str(seed),color,.95)
        def relief(x,y):
            u=(x-cx)/span;v=(y-depth-28)/36
            crest=max(0,1-u*u-v*v)
            return amp*crest**1.42*(1+.18*sin(14*u+seed)+.11*cos(25*u+2.2*v)+.06*sin(u*46+v*6))-.33
        ground_grid(distant,[cx+(i/48*2-1)*span for i in range(49)],
                    [depth+28+(i/25*2-1)*36 for i in range(26)],relief,[hill],rng)
    # A gentle splash line and stone seams break up the promenade foreground.
    for side,extent in [(-1,63),(1,39)]:
        for j in range(3,55 if side<0 else 34):
            x=side*(4.397+j)
            for bank in (-1,1):
                w=4.31+(16.5-4.31)*(1-(max(0,1-j/(19 if side==-1 else 23)))**2)
                edge.box(x,bank*(w+.07),.35+rng.uniform(-.06,.11),rng.uniform(.48,.95),rng.uniform(.31,.53),rng.uniform(.20,.34),wet,rng.uniform(-.16,.16))
    return [q.finish() for q in [g,paths,edge,trunk,leaves,distant]]

def leifeng_setting():
    """Interpreted Xizhao Hill topography, exterior steps and view terrace.
    Ground heights, walking path and viewpoints are not surveyed.
    West Lake location/heritage basis: https://z.hangzhou.com.cn/2021/syjy/content/content_8149418.html
    """
    ground,path,steps,rails,trunks,crowns=(Geo(n) for n in ('Xizhao Hill and planted foreground','Exterior approach and footpath','Stone stairs and viewpoint landings','View terrace balustrade','Hill trees', 'Hill winter evergreen foliage'))
    soil=[mat('Xizhao Hill winter soil and leaves '+str(i),v) for i,v in enumerate([(.101,.138,.084),(.117,.147,.091),(.102,.135,.093)])]
    cut=mat('Warm grey exterior steps',(.39,.373,.317),.81)
    field=mat('Flamed grey mountain path',(.294,.287,.248),.83)
    darker=mat('Path curb and joints',(.183,.192,.165),.88)
    bark=mat('Xizhao Hill bark',(.116,.086,.051),.87)
    plants=[mat('Lake hill broadleaf evergreen '+str(i),m) for i,m in enumerate([(.061,.143,.080),(.089,.167,.085),(.108,.182,.096),(.076,.149,.091)])]
    rng=random.Random(512)
    def height(x,y):
        dist=sqrt((x*.81)**2+(y*.92)**2)
        q=min(1,max(0,(dist-24)/87))
        u=(3-2*q)*q*q
        return -.28 - 13.5*u + (sin(x*.083)+cos(y*.12)+.5*sin((x-y)*.13))*.42*u
    H=lambda y: height(0,y)
    xs=[-104+i*4 for i in range(53)]
    ys=[-120+i*4 for i in range(55)]
    ground_grid(ground,xs,ys,height,soil,rng)
    # The approach from the lake-facing slope uses modeled flights and landings;
    # walkable collision follows this explicit station with no interior access.
    profile=[]
    for i in range(32):
        y=-92+i*17/31
        profile.append((y,H(y)+.12))
    y0=-75.;z0=H(y0)+.12
    flights=[(-62,H(-62)+.28),(-46,H(-46)+.28),(-31,.05)]
    for yy,zz in flights:
        if zz<=z0:raise ValueError((yy,zz,z0))
        rise=zz-z0;d=yy-y0
        n=max(7,round(rise/.19))
        for i in range(n):
            a=y0+i*d/n;b=y0+(i+1)*d/n
            top=max(z0+rise*(i+1)/n,H(b)+.078)
            steps.box(0,(a+b)/2,top-.38,5.8,b-a+.012,.76,cut)
            for sign in (-1,1):
                steps.box(sign*2.94,(a+b)/2,top-.28,.14,b-a+.018,.64,darker)
        profile.append((yy,zz))
        # short landings are represented by one paving surface.
        steps.box(0,yy+.85,zz-.26,6.1,1.7,.52,cut)
        y0=yy+1.7;z0=zz
    # Viewpoint exterior immediately below the tall protection podium.
    yp=-30;zp=.05
    steps.box(0,-33.2,zp-.27,15.1,5.9,.54,cut)
    steps.box(0,-30.1,-.43,6.42,3.07,.94,cut)
    for sign in (-1,1):
        for bx in (3.38,4.44,5.5,6.56,7.42):
            rails.box(sign*bx,-36.13,zp+.57,.17,.18,1.14,cut)
        rails.box(sign*5.41,-36.13,zp+1.08,4.24,.16,.17,cut)
        for by in [-35.05,-34.01,-32.98,-31.94,-30.81]:
            rails.box(sign*7.43,by,zp+.57,.18,.17,1.14,cut)
        rails.box(sign*7.43,-33.53,zp+1.08,.16,5.29,.17,cut)
    # Low stone paving follows toe of the hill out towards the camera.
    ribbon(path,[((3.1,y,z),(-3.1,y,z)) for y,z in profile[:32]],field)
    for j in range(66):
        x=rng.uniform(-89,89);y=rng.uniform(-109,73)
        if sqrt(x*x+y*y)<30:continue
        if abs(x)<(12.5 if y>-48 else 7.9) and y<0:continue
        if x>30 and y<-48 and j%3==0:continue
        z=height(x,y)
        tree(trunks,crowns,(x,y,z-.04),rng.uniform(4.5,10.2),
             'evergreen' if j%5 else 'winter-peach',(bark,plants),rng)
    return [q.finish() for q in [ground,path,steps,rails,trunks,crowns]]

def shot(tag,target,camera,focal,light,meshes):
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=18
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1200
    scene.render.resolution_y=760
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX'
    scene.world=bpy.data.worlds.new('Cloudy winter diffuse')
    scene.world.color=(.23,.27,.33)
    d=bpy.data.lights.new('Low winter sun','SUN')
    d.energy=light
    d.angle=.18
    d.color=(1,.83,.68)
    l=bpy.data.objects.new(d.name,d)
    bpy.context.collection.objects.link(l)
    l.rotation_euler=(Vector((-.55,-.28,-.36))).to_track_quat('-Z','Y').to_euler()
    a=bpy.data.cameras.new('Inspection camera')
    a.lens=focal
    c=bpy.data.objects.new(a.name,a)
    bpy.context.collection.objects.link(c)
    c.location=camera
    c.rotation_euler=(Vector(target)-c.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=c
    ground=mat('Preview-only setting',(.163,.235,.196) if tag.startswith('leifeng') else (.053,.108,.105),.54)
    gr=Geo('Preview ground — not in exported asset')
    zz=-.21 if tag.startswith('broken') else -14.4
    gr.add([(-350,-350,zz),(350,-350,zz),(350,350,zz),(-350,350,zz)],[(0,1,2,3)],ground)
    gr.finish()

def build(tag,func,setting,cam):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    objs=func()
    corners=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
    dims=[[round(min(v[i] for v in corners),4) for i in range(3)],[round(max(v[i] for v in corners),4) for i in range(3)]]
    objs+=setting()
    n=sum(len(o.data.polygons) for o in objs)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    out=web/(tag+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_yup=True)
    shot(tag,*cam,objs)
    bpy.ops.wm.save_as_mainfile(filepath=str(work/(tag+'.blend')))
    if '--render' in args:
        bpy.context.scene.render.filepath=str(work/(tag+'.png'))
        bpy.ops.render.render(write_still=True)
    verts=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
    return {'landmarkOnlyMetersBlenderZUp':dims,'fullSceneMetersBlenderZUp':[[round(min(v[i] for v in verts),4) for i in range(3)],[round(max(v[i] for v in verts),4) for i in range(3)]],'gltfUp':'Y','origin':'Bridge center or tower foundation center','meshFaces':n,'bytes':out.stat().st_size}

info={}
if '--leifeng-only' not in args: info['broken-bridge']=build('broken-bridge',bridge,bai_causeway,((0,0,1.50),(11,-14,5),47,2.85))
if '--bridge-only' not in args: info['leifeng-pagoda']=build('leifeng-pagoda',tower,leifeng_setting,((0,0,27),(69,-104,25),30,2.3))
info_file=work/'landmarks-metadata.json'
prior=json.loads(info_file.read_text()) if info_file.exists() else {}
info_file.write_text(json.dumps({**prior,**info},ensure_ascii=False,indent=2)+'\n')
print(info)
