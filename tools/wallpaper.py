"""Page backgrounds: crumpled paper in black, white, graphite, grey and Carlise red. Every fold is a real crease in a height map, lit from the top left."""
import numpy as np,cv2
W,H=1800,1250
def paper(seed,folds,fine=.5):
    r=np.random.default_rng(seed);y,x=np.mgrid[0:H,0:W].astype(np.float32);x/=H;y/=H
    def n(s,k): return cv2.resize(np.random.default_rng(seed*97+k).normal(size=(s,int(s*1.44)+1)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
    X=x+n(5,1)*.022+n(14,2)*.006;Y=y+n(5,3)*.022+n(14,4)*.006;h=np.zeros((H,W),np.float32)
    for i in range(folds):
        a=r.uniform(0,np.pi);cx,cy=r.uniform(0,W/H),r.uniform(0,1);d=(X-cx)*np.cos(a)+(Y-cy)*np.sin(a);t=-(X-cx)*np.sin(a)+(Y-cy)*np.cos(a)
        L=r.uniform(.12,.6);fall=np.exp(-(t/L)**4)*np.exp(-np.abs(d)/r.uniform(.06,.3));h+=fall*np.abs(d)*r.choice([-1,1])*r.uniform(.3,1)
    h=cv2.GaussianBlur(h,(0,0),1.3);g=np.random.default_rng(seed+5).normal(size=(H,W)).astype(np.float32);fib=cv2.GaussianBlur(g,(0,0),1.1)*3+cv2.GaussianBlur(g,(0,0),3)*4
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*H;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*H
    s=-(gx*.62+gy*.78);s=np.tanh(s*1.25);return s+fib*.028*fine*2,g
def save(f,s,g,base,amp,q=62):
    lit=np.where(s>0,s*amp[0],s*amp[1]);o=np.stack([base[2]+lit*base[5],base[1]+lit*base[4],base[0]+lit*base[3]],-1)+g[...,None]*.8
    cv2.imwrite(f,np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
s,g=paper(3,150);save('img/w-paper-dark.webp',s,g,(15,15,17,1,1,1.05),(27,13));save('img/w-paper-light.webp',s,g,(240,240,242,1,1,1),(13,21))
s,g=paper(11,120);save('img/w-paper-graphite.webp',s,g,(30,30,33,1,1,1.05),(32,20));save('img/w-paper-grey.webp',s,g,(226,227,230,1,1,1),(18,24))
s,g=paper(21,130);save('img/w-paper-red.webp',s,g,(196,12,36,1,.32,.4),(44,62))
