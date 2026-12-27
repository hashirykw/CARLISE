"""Draws the page backgrounds: gloss film pulled into soft folds, black and white versions."""
import numpy as np,cv2
W,H=2000,1400;y,x=np.mgrid[0:H,0:W].astype(np.float32);u=x/W*1.43;v=y/H;r=np.random.default_rng(8)
def n(s,seed):
    g=np.random.default_rng(seed).normal(size=(s,int(s*1.43)+1)).astype(np.float32);return cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)
w=n(3,1)*.16+n(5,2)*.06;d=u*.62+v*.95+w
h=np.sin(d*9)*.5+np.sin(d*17+n(4,3)*1.1)*.22+np.sin(d*31+n(5,4)*1.6)*.07
h=cv2.GaussianBlur(h,(0,0),5);gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=5)/128*W*.068;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=5)/128*W*.068
l=np.sqrt(gx*gx+gy*gy+1);N=np.stack([-gx/l,-gy/l,1/l])
def sp(a,p): a=np.array(a,np.float32);a/=np.linalg.norm(a);return np.clip(N[0]*a[0]+N[1]*a[1]+N[2]*a[2],0,1)**p
s1=sp([-.55,-.62,.5],26);s2=sp([.7,.5,.42],20);df=sp([-.3,-.5,.8],1.5);g=r.normal(size=(H,W)).astype(np.float32)
def out(f,c): cv2.imwrite(f,np.clip(np.stack(c[::-1],-1)+g[...,None]*1.1,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,78])
b=6+df*9+s1*44;out('img/w-film-dark.webp',[b+s2*58,b+s2*2,b+1.5+s2*8])
b=226+df*17+s1*14-s2*10;out('img/w-film-light.webp',[b+1,b+1.5,b+3])
