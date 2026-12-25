// Standalone art study. Analytic split sphere, procedurally sampled matter,
// projected luminous particles and an HDR bloom pass. No source images.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
constexpr float pi=3.14159265f, tau=pi*2;
struct V {
    float x=0,y=0,z=0;
    V operator+(V p)const{return {x+p.x,y+p.y,z+p.z};}
    V operator-(V p)const{return {x-p.x,y-p.y,z-p.z};}
    V operator*(float s)const{return {x*s,y*s,z*s};}
    V operator*(V p)const{return {x*p.x,y*p.y,z*p.z};}
    V& operator+=(V p){return *this=*this+p;}
};
float dot(V p,V q){return p.x*q.x+p.y*q.y+p.z*q.z;}
float mag(V p){return sqrtf(dot(p,p));}
float sq(float a){return a*a;}
float g(float x){return expf(-x*x);}
float sat(float a){return clamp(a,0.f,1.f);}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
template<typename T>T mix(T a,T b,float t){return a+(b-a)*t;}
uint32_t hash3(int x,int y,int z){
    uint32_t h=x*15823u+y*32452843u+z*179424673u;
    h=(h^(h>>16))*0x7feb352du; h=(h^(h>>15))*0x846ca68bu;
    return h^(h>>16);
}
float u01(uint32_t h){return float(h&0xffffff)/16777216.f;}
float noise(V p){
    int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);
    float a=smooth(p.x-x),b=smooth(p.y-y),c=smooth(p.z-z);
    auto row=[&](int j,int k){return mix(u01(hash3(x,j,k)),u01(hash3(x+1,j,k)),a);};
    return mix(mix(row(y,z),row(y+1,z),b),mix(row(y,z+1),row(y+1,z+1),b),c)*2-1;
}
float fb(V p,int count=6,float gain=.54f){
    float a=1,s=0;
    for(int i=0;i<count;i++){
        s+=a*noise(p); a*=gain;
        p=V{.8f*p.y-.6f*p.z,.6f*p.y+.8f*p.z,p.x}*2.07f+V{5,13,9};
    }
    return s;
}
// Nearest four feature points of a jittered 3D cell. Ridges at the
// intersection of multiple walls are the strands of the cosmic web.
V cell(V p){
    int a=floorf(p.x),b=floorf(p.y),c=floorf(p.z);
    float d0=10,d1=10,d2=10,d3=10;
    for(int z=c-1;z<=c+1;z++)for(int y=b-1;y<=b+1;y++)for(int x=a-1;x<=a+1;x++){
        uint32_t h=hash3(x,y,z);
        V q=V{x+.08f+(h&1023)*.00082f,y+.08f+((h>>10)&1023)*.00082f,z+.08f+((h>>20)&1023)*.00082f}-p;
        float d=dot(q,q);
        if(d<d0){d3=d2;d2=d1;d1=d0;d0=d;}
        else if(d<d1){d3=d2;d2=d1;d1=d;}
        else if(d<d2){d3=d2;d2=d;}
        else if(d<d3)d3=d;
    }
    float m=sqrtf(d0);
    return {sqrtf(d1)-m,sqrtf(d2)-m,sqrtf(d3)-m};
}
using Field=vector<V>;
int W,mode;
float R,open,off,gap,sn,cs,phase;
const V T{.8f,-.6f,0}, N{.6f,.8f,0}, Z{0,0,1};
const V ice{.19f,.61f,1.5f},gold{1.6f,.64f,.16f},pink{1.2f,.14f,.19f},lilac{.47f,.19f,1.32f};
Field light;
struct Ray{
    V plane,front,normal;
    float t,q,side,halfDepth,edge,cutDist;
    bool hit,face;
    Ray(V p){
        t=dot(T,p);
        float rel=dot(N,p)-off;
        side=rel<0?-1:1;
        q=fabsf(rel)-gap;
        float n=q+side*off*cs;
        float outer=t*t+n*n;
        halfDepth=sqrtf(max(0.f,1-off*off-t*t));
        hit=outer<=1 && (q>=0 || q>=-sn*halfDepth);
        face=hit && sn>0 && q<sn*halfDepth;
        cutDist=q-sn*halfDepth;
        float d=sqrtf(max(0.f,1-outer));
        normal=T*t+N*(n*side)+Z*d;
        float h=face?q/sn:d+side*off*sn;
        front=T*t+N*(face?off:off+side*(q*cs-h*sn))+Z*(face?h:h*cs+q*sn);
        plane=T*t+N*(off+side*q);
        edge=1-sqrtf(outer);
    }
};
// Position a luminous particle inside the original volume and clip it
// against the two turning faces before projection.
V project(V p){
    float t=dot(p,T),d=dot(p,N)-off,side=d<0?-1:1;
    float q=fabsf(d)*cs+p.z*sn;
    return T*t+N*(off+side*(gap+q));
}
V web(V p){
    p.z*=.13f;
    V s=p*2.45f+V{12,15,6};
    float w=fb(s,6,.44f),v=fb(s+V{32,71,8},6,.44f);
    V uv=p*3.2f+V{w,v,.45f*w}*.35f+V{16.1f,7.2f,22.4f};
    V a=cell(uv);
    float hot=g(a.y*3.8f);
    float halo=.17f*g(a.x*5)+.25f*g(a.x*11);
    float ridge=.9f*g(a.x*41)+2.25f*g(a.x*117);
    V tint=mix(ice,lilac,smooth(.62f+.77f*w));
    V core=mix(V{.55f,.97f,1.8f},gold,smooth((v+.075f)*2.f));
    return tint*(halo+ridge)*(.14f+.81f*hot)
            +core*(2.45f*g(a.y*17)+.55f*g(a.y*7.5f)+.37f*hot*ridge);
}
V cosmos(V p){
    float r=mag(p);
    if(r>1.34f)return {};
    float warp=fb(p*3.6f+V{7,33,27},6);
    float ribbon=.32f*p.x+.9f*p.y+.22f*p.z+.26f*warp;
    float f=fb(p*12.f,7,.62f),a=fb(p*27+V{7,12,17},5,.58f);
    float hot=.25f+.75f*g(ribbon*3.3f);
    float mist=expf(1.55f*f+.52f*a);
    float dust=.14f+.86f*smooth(.48f+1.4f*fb(p*6.2f+V{3,0,2},7,.58f));
    if(mode==0){
        V c=web(p)+web(p*2.86f+V{3,16,21})*.095f;
        V dustCloud=mix(V{.021f,.7f,1.8f},V{1.59f,.38f,.058f},smooth(.2f+.88f*warp+.4f*f));
        return c*((.24f+.47f*hot)*(.25f+.48f*mist)*(.39f+.61f*dust))
            +dustCloud*((.023f+.099f*hot*hot)*mist*sq(dust));
    }
    if(mode==1){
        float h=ribbon+.37f*sin(3.4f*p.x+1.6f*p.z);
        float band=g(h*7.2f)+.48f*g(h*3.8f);
        V hue=mix(V{1,.28f,.07f},V{1.6f,.96f,.39f},sat(.45f+.66f*a));
        return hue*((.005f+band*.11f)*mist*dust)
            +ice*(.03f*mist*g((h-.32f)*4)*dust);
    }
    // A layered cloud with an ionisation front, scattered embers and
    // an intervening dust lane. Its edge evaporates into loose particles.
    float fold=ribbon+.24f*sin(4.3f*p.x+1.9f*p.z)-.04f;
    float rim=g((fold+.12f*f+.04f*a)*9.f);
    float b=smooth(.37f+f*.8f+warp*.6f);
    V hue=mix(V{.024f,1.06f,1.21f},V{.04f,.2f,.87f},smooth(.27f-.7f*warp+fold));
    V cloud=hue*((.036f+.24f*g((fold+.23f)*3.f))*mist*(.18f+.82f*b));
    cloud+=mix(V{1.55f,.16f,.055f},gold,sat(.48f+.55f*a))*(.19f*mist*g((fold-.12f)*5)+.44f*rim*hot);
    return cloud*sq(dust)*(.3f+.8f*smooth(.47f+f));
}
V crossSection(Ray a){
    float h=a.front.z;
    float rim=1-mag(a.front);
    V p=V{a.t*3.2f,h*1.7f,42.7f};
    float f=fb(p,6), v=fb(p*4,5), grain=fb(p*16,3);
    float radiance=expf(.9f*v+.63f*grain);
    V heat=mode==0 ? V{.28f,.63f,1.45f} : mode==1 ? V{1.55f,.65f,.13f}:V{1.24f,.32f,.14f};
    V base=cosmos(a.front)*.47f;
    if(mode==0){
        V d=cell(p+V{f,v,0}*.2f);
        base+=mix(lilac,ice,sat(f+.5f))*((.065f+.85f*g(d.x*17))*radiance);
        base+=gold*(.5f*g(d.y*11));
    }else if(mode==1){
        float seam=g((h+.08f*f-.23f)*18)+g((h+.12f*v+.43f)*30);
        base+=heat*((.113f+.61f*seam+.08f*f)*radiance);
    }else{
        base+=mix(pink,gold,sat(f+.34f))*((.15f+.47f*g((h+.15f*v)*5))*radiance);
    }
    if(mode==0)return base*(.31f+radiance*.14f)+ice*(.47f*g(rim*30));
    if(mode==2)return base*(.31f+radiance*.16f)+heat*(.42f*g(rim*31)*radiance);
    return base+heat*(.076f+1.25f*g(rim*33)+.24f*g(rim*7));
}
V surface(V p,Ray a,float grit){
    if(a.face)return crossSection(a);
    V k=a.front,m=a.normal;
    float fade=smooth(a.edge*14);
    V col{};
    // Sample several strata with the same projection as the points.
    int layers=mode==1?4:mode==0?1:2;
    for(int j=0;j<layers;j++){
        float z=m.z*(.17f+j*.29f);
        V sample=k-Z*(cs*z)+N*(sn*a.side*z);
        if(mode==0)sample=k-Z*(cs*m.z*.84f)+N*(sn*a.side*m.z*.84f);
        col+=cosmos(sample)*((mode==0?1.12f:.72f)/(1+j*.42f));
    }
    float fresnel=1-m.z;
    float up=sat(.5f-.45f*(m.x+m.y));
    float edge=g(a.edge*46);
    float cut=g(a.cutDist*133)*open;
    if(mode==0){
        V tint=mix(V{.086f,.018f,.28f},V{.036f,.14f,.38f},up);
        col=col*(.6f+.65f*grit)+tint*(.028f+fresnel*fresnel*.55f+edge*.92f);
        col+=ice*(.47f*cut+.15f*edge*grit);
    }else if(mode==1){
        // Curved interface with internal reflections of two strip lights.
        float ang=atan2f(m.y,m.x);
        V cool{.09f,.66f,1.2f};
        float rim=sq(fresnel)+.6f*edge;
        V reflection=mix(gold,cool,smooth(.74f*cos(ang*2-1.7f)+.26f));
        float stria=g((a.edge-.044f)*220)*(.57f+.47f*sin(ang*5)) + .65f*g((a.edge-.064f)*280);
        float spec=g((a.edge-.14f-.06f*cos(ang*3))*22)*g((ang+2.25f)*2.1f);
        col=col*(.9f+.55f*grit)+V{.014f,.006f,.018f};
        col+=reflection*(.5f*rim*rim+stria*.3f+.21f*rim*(1+cos(ang*5)));
        col+=V{1.32f,1.29f,.98f}*(.38f*spec+1.33f*cut+2.7f*g((a.edge-.01f)*280)*g(sin(ang*2+1)*2));
    }else{
        float b=fb(k*9.f,6);
        col=col*(.67f+.84f*grit);
        col+=V{.01f,.39f,.64f}*(.13f+.19f*b)*sq(fresnel);
        col=col*(.37f+.63f*smooth(fade+.21f*b)) + gold*(cut*(.3f+.4f*grit));
    }
    return col;
}
// Soft point spread functions, luminous grains and diffraction flares.
struct Random{
    mt19937 gen;
    explicit Random(unsigned seed):gen(seed){}
    float u(){return u01(gen());}
    float s(){return 2*u()-1;}
    float n(){return (s()+s()+s())*.97f;}
};
void point(V p,V col,float size=0,float flare=0){
    float x=W*.5f+p.x*R-.5f, y=W*.5f+p.y*R-.5f;
    int cx=floor(x),cy=floor(y);
    if(cx<1||cy<1||cx>=W-2||cy>=W-2)return;
    if(size*R<.52f){
        float a=x-cx,b=y-cy;
        light[cy*W+cx]+=col*((1-a)*(1-b));
        light[cy*W+cx+1]+=col*(a*(1-b));
        light[cy*W+cx+W]+=col*((1-a)*b);
        light[cy*W+cx+1+W]+=col*(a*b);
        return;
    }
    float r=size*R, radius=max(r*3.25f,flare*R);
    for(int j=max(0,int(y-radius));j<=min(W-1,int(y+radius));j++)
    for(int i=max(0,int(x-radius));i<=min(W-1,int(x+radius));i++){
        float u=i-x,v=j-y,d=sqrtf(u*u+v*v);
        float val=g(d/r);
        if(flare>0){
            float a=fabsf(u+.075f*v),b=fabsf(v-.075f*u);
            val+=.35f/(1+sq(.5f*d/r))*g(d*1.8f/radius);
            val+=.62f*(g(a/(.27f*r+.19f))+g(b/(.24f*r+.14f)))*sq(sat(1-d/radius));
        }
        light[j*W+i]+=col*val;
    }
}
V tone(float h){
    return h<.17f?gold:h<.6f?ice:V{1,1,1};
}
void particles(){
    Random rnd(17263);
    float px=sq(R/420.f);
    // Deep field outside the playable silhouette.
    for(int i=0;i<3600;i++){
        V p{1.43f*rnd.s(),1.43f*rnd.s(),0};
        float k=powf(rnd.u(),12),u=rnd.u();
        if(Ray(p).hit)continue;
        point(p,tone(u)*(.03f+.28f*k),.00085f+.00175f*k);
    }
    // Gilded arcs inside the glass, in model space.
    if(mode==1){
        for(int arc=0;arc<5;arc++){
            float phi=arc<3 ? -.62f : .79f;
            float axis=.78f+.034f*arc;
            float tilt=arc<3 ? (.18f+.056f*arc) : .51f+.08f*(arc-3);
            V dir{cosf(phi),sinf(phi),0},ort{-dir.y,dir.x,0};
            for(int i=0;i<16000;i++){
                float t=tau*i/16000;
                V p=dir*(axis*cosf(t))+ort*(axis*sinf(t)*tilt)+Z*(axis*sinf(t)*sqrtf(1-tilt*tilt));
                float alpha=.022f+.65f*powf(.5f+.5f*sinf(t*3+arc*.5f),3);
                V q=project(p);
                V scatter=V{rnd.n(),rnd.n(),0}*(.01f+.04f*rnd.u());
                float lum=rnd.u();
                if(Ray(q).face)continue;
                V tint=arc<3?V{1.3f,.73f,.23f}:V{.4f,.69f,.93f};
                point(q,tint*(alpha*.55f*px));
                if(i%800==0)point(q,tint*2.6f,.005f,.012f);
                point(q+scatter,tint*(lum*.36f*alpha*px));
            }
        }
    }
    if(mode==2){
        for(int i=0;i<95000;i++){
            float angle=tau*rnd.u(),distance=.965f+.105f*rnd.n();
            V p{distance*cosf(angle),distance*sinf(angle),.14f*rnd.s()};
            float w=fb(p*5+V{17,13,29},5,.58f);
            float dust=g((1-distance+w*.128f)*13);
            V c=mix(V{.01f,.68f,1.35f},gold,smooth(.07f+p.y+.34f*w));
            point(project(p),c*(dust*px*.72f*sq(rnd.u())),.0006f+.0016f*powf(rnd.u(),6));
        }
    }
    // Galaxies trace the underlying density rather than a uniform star map.
    for(int i=0;i<170000;i++){
        V p{rnd.s(),rnd.s(),rnd.s()};
        if(dot(p,p)>1)continue;
        V screen=project(p);
        Ray r(screen);
        float u=rnd.u(),v=rnd.u(),w=rnd.u();
        if(!r.hit || r.face)continue;
        V local=light[int(W*.5f+screen.y*R)*W+int(W*.5f+screen.x*R)];
        float strength=min(1.7f,mag(local));
        float amp=.018f+strength*.52f;
        if(mode==1)amp+=.074f;
        V c=mix(tone(v),local*(1/(.07f+strength)),.3f);
        if(u<.968f)point(screen,c*((.02f+.48f*w)*amp*px));
        else point(screen,c*((.08f+powf(w,3)*3.2f)*(.38f+amp)),.0012f+.0023f*w);
    }
    // Bright knots with faint starburst spikes.
    for(int i=0;i<50;i++){
        V best; float record=-1;
        for(int j=0;j<18;j++){
            V p{rnd.s(),rnd.s(),rnd.s()};
            if(dot(p,p)>.97f)continue;
            V q=project(p);
            float f=mag(cosmos({p.x,p.y,p.z*.17f}));
            if(f>record){record=f;best=q;}
        }
        if(record<0)continue;
        float sparkle=powf(rnd.u(),3);
        V tint=mode==1 ? mix(gold,V{1,1,.8f},.48f) : tone(rnd.u());
        if(!Ray(best).face)point(best,tint*(1.9f+sparkle*3.3f),.0025f+sparkle*.0058f,.019f+sparkle*.076f);
        for(int j=0;j<140;j++){
            float d=.008f+.044f*rnd.u();
            V b=best+V{rnd.n()*d,rnd.n()*d,0};
            float l=rnd.u();
            if(!Ray(best).face)point(b,tint*(l*px*.43f));
        }
    }
    if(mode==0 && open>0){
        for(int i=-970;i<=970;i++){
            float t=i*.001f;
            V q=T*t+N*off;
            float k=mag(web(q));
            if(k<.34f)continue;
            for(float sign:{-1.f,1.f}){
                V start=q+N*(sign*gap);
                float length=.023f+.067f*sat(k*.35f)+.08f*g(phase*3.6f);
                for(int j=0;j<16;j++){
                    float d=rnd.u();
                    float slide=.009f*sinf(79*t+7*d)*d;
                    V tip=start-N*(sign*length*d)+T*(slide+.008f*rnd.n()*d);
                    point(tip,mix(ice,gold,smooth(.47f+sinf(t*15)))*(px*(1-d)*k*.45f*open));
                }
            }
        }
    }
    if(open>0)for(int i=0;i<6600;i++){
        float side=rnd.s()>0?1:-1,t=rnd.s(),h=sqrtf(max(0.f,1-t*t-off*off));
        float z=rnd.s()*h;
        float spill=rnd.u()<(mode==2?.52f:.17f)?rnd.n()*(mode==2?.065f:.039f)*open:0;
        V p=T*t+N*(off+side*(gap+z*sn+spill));
        V c=mode==0?mix(ice,gold,rnd.u()):gold;
        float w=rnd.u();
        point(p,c*(open*(.07f+1.8f*powf(w,6))),.0008f+.0021f*sq(w));
    }
}
Field blur(Field a,int rad){
    Field tmp(a.size());
    for(int pass=0;pass<6;pass++){
        #pragma omp parallel for
        for(int y=0;y<W;y++){
            V sum{};
            for(int x=-rad;x<W;x++){
                if(x+rad<W)sum+=a[y*W+x+rad];
                if(x-rad-1>=0)sum=sum-a[y*W+x-rad-1];
                if(x>=0)tmp[x*W+y]=sum*(1.f/(rad*2+1));
            }
        }
        a.swap(tmp);
    }
    return a;
}
// Time is relative to release. The comparison reel uses the same blade
// and opening angle, with different material responses at the two faces.
void motion(){
    if(phase<-.46f || phase>=1.7f)return;
    Random rnd(286);
    float px=sq(R/420.f);
    V key=mode==0?ice:mode==1?gold:V{1.29f,.42f,.18f};
    if(phase<0){
        float s=smooth(1+phase/.46f);
        float tip=-1.09f+2.18f*s;
        for(int i=0;i<2600;i++){
            float t=-1.09f+i*2.18f/2600;
            if(t>tip)break;
            V c=mix(V{.97f,.95f,.77f},key,.23f);
            point(T*t+N*off,c*.23f,.0037f);
        }
        if(s>.02f)point(T*(-1.09f)+N*off,V{2,1.7f,1.2f},.013f);
        point(T*tip+N*off,V{4.2f,3.8f,3},.017f,.059f);
        return;
    }
    if(phase<.76f){
        int count=mode==2?16000:mode==1?1250:3700;
        for(int i=0;i<count;i++){
            float t=rnd.s()*.997f,side=rnd.s()>0?1:-1;
            float u=sat((phase-.03f*(1+t))/.66f);
            float speed=mode==2?.58f:mode==1?.36f:.31f;
            V start=T*t+N*off;
            V drift=N*(side*speed*(.12f+.87f*rnd.u()))+T*(rnd.n()*.122f)+Z*rnd.n()*.15f;
            float time=1-sq(1-u);
            V pos=start+drift*time+N*(side*.02f*u*u);
            float strength=powf(rnd.u(),2);
            V c=mix(key,V{1.37f,1.14f,.86f},rnd.u())*(strength*sq(1-u));
            if(mode==0){
                float knot=mag(web(start));
                point(pos,c*(.55f+min(5.f,knot*2))*1.5f,.0024f+.0024f*strength);
            }else if(mode==1){
                for(int j=0;j<6;j++)point(pos-drift*(.004f*j*(1-u)),c*(.95f-.15f*j),.0018f+.0026f*strength);
            }else point(pos,c*(.45f*px),.0014f+.0021f*strength);
        }
        for(int i=-1200;i<1200;i++){
            float t=i/1200.f;
            float pulse=1.5f*g((phase-.056f*(1+t))/.095f);
            float halfHeight=sn*sqrtf(max(0.f,1-off*off-t*t));
            for(int j:{-1,1})point(T*t+N*(off+j*(gap+halfHeight)),key*pulse,.008f);
        }
    }
    // A tiny two-arm preview in one piece. No automatic zoom.
    float cue=sq(g((phase-1.14f)/.39f));
    if(cue>.001f){
        V p=project({.36f,.32f,.21f});
        float theta=phase*1.4f;
        for(int i=0;i<8000;i++){
            float r=rnd.u(), phi=theta+5*r+.2f*rnd.n()+(i%2)*pi;
            V d{cosf(phi)*r,.67f*r*sinf(phi),0};
            point(p+(T*d.x+N*d.y)*(.055f+.056f*cue),
                mix(gold,ice,r)*(cue*(.014f+.22f*sq(1-r))*px));
        }
        point(p,V{3.8f,2.5f,1.6f}*cue,.013f,.097f);
    }
}
// The repeated-cut study uses the actual game poses. Compress depth for
// smaller fragments so the tilted walls stay in their allotted gaps.
struct Plane { V inward; float offset; };
struct Shard { V move, slope; float scale; vector<Plane> planes; };
bool fragments(){
    int count;
    if(scanf("%d",&count)!=1 || count<1 || count>200)return false;
    vector<Shard> shards(count);
    for(Shard& s:shards){
        int n;
        if(scanf("%f %f %f %f %f %d",&s.move.x,&s.move.y,&s.scale,&s.slope.x,&s.slope.y,&n)!=6
            || n<2 || n>100 || s.scale<=0)return false;
        s.slope=s.slope*(.34f/s.scale);
        s.planes.resize(n);
        for(auto& p:s.planes)
            if(scanf("%f %f %f",&p.inward.x,&p.inward.y,&p.offset)!=3)return false;
    }
    Field scene(W*W);
    V rim=mode==0?ice:mode==1?gold:V{1.4f,.38f,.2f};
    #pragma omp parallel for schedule(dynamic)
    for(int j=0;j<W;j++)for(int i=0;i<W;i++){
        int k=j*W+i;
        V p{(i+.5f-.5f*W)/R,(j+.5f-.5f*W)/R,0};
        float grain=u01(hash3(i,j,611));
        for(auto& s:shards){
            V q=(p-s.move)*(1/s.scale);
            // Ray q - slope*z through the original sphere. Intersect its
            // depth interval with every half-space left by a stroke.
            float a=1+dot(s.slope,s.slope),b=dot(q,s.slope);
            float disc=b*b-a*(dot(q,q)-1);
            if(disc<0 && (mode!=2 || disc<-.36f))continue;
            float h=sqrtf(max(0.f,disc));
            float lo=(b-h)/a,hi=(b+h)/a,edge=10;
            V wall{};
            for(const auto& plane:s.planes){
                float u=dot(q,plane.inward)-plane.offset,v=dot(s.slope,plane.inward);
                edge=min(edge,u-v*(b+h)/a);
                if(v>1e-6f && u<hi*v){hi=u/v;wall=plane.inward;}
                else if(v< -1e-6f)lo=max(lo,u/v);
                else if(fabsf(v)<=1e-6f && u<0){lo=hi+1;break;}
            }
            if(lo>hi)continue;
            V pos=q-s.slope*hi;
            if(hi<(b+h)/a){
                Ray hit(pos);
                hit.front=pos+Z*hi;
                hit.t=dot(pos,V{wall.y,-wall.x,0});
                scene[k]=crossSection(hit)*.65f;
            }else{
                // Reuse the unbloomed emission field so knots, arcs and
                // clouds stay attached to their original coordinates.
                int x=clamp(int(pos.x*R+W*.5f),0,W-1);
                int y=clamp(int(pos.y*R+W*.5f),0,W-1);
                float power=(mode==1?.72f:.42f)*(.62f+grain)*g(edge*205);
                scene[k]=light[y*W+x]+rim*(power*smooth(1+disc*11));
            }
            break;
        }
    }
    light.swap(scene);
    return true;
}
#ifndef GALAXY_TEXTURE
int main(int argc,char**argv){
    if(argc!=6 && argc!=7)return 1;
    bool many=argc==7 && string(argv[6])=="many";
    phase=argc==7 && !many?atof(argv[6]):2.f;
    mode=atoi(argv[1]);W=atoi(argv[2]);open=atof(argv[3]);off=atof(argv[4]);
    R=W*.365f;gap=.211f*open;sn=sinf(open*.127f);cs=cosf(open*.127f);
    light.resize(W*W);
    #pragma omp parallel for schedule(dynamic)
    for(int j=0;j<W;j++)for(int i=0;i<W;i++){
        V p{(i+.5f-.5f*W)/R,(j+.5f-.5f*W)/R,0};
        Ray a(p);
        float h=u01(hash3(i,j,901));
        if(a.hit) light[j*W+i]=surface(p,a,h);
        if(mode==2 && !a.face){
            float side=a.side;
            V q=T*a.t+N*(a.q*side+off*cs);
            float r=mag(q);
            if(r<1.29f && a.q>=0) {
                float w=fb(q*5+V{17,13,29},7,.58f);
                float v=fb(q*15+V{9,33,27},6,.6f);
                float density=1.0f-r+w*.128f+v*.047f;
                float mask=smooth((density+.022f)*14.f);
                V cloud=cosmos(q+Z*.16f)*.62f;
                V rim=mix(V{.01f,.65f,1.25f},gold,smooth(.08f+q.y+v*.36f));
                V col=mix(light[j*W+i],cloud,smooth((r-.63f)*3.5f));
                light[j*W+i]=col*mask+rim*(.145f*g((density-.046f)*21)*(.7f+v*.37f)*(.3f+1.5f*h));
            }
        }
    }
    particles();
    motion();
    if(many && !fragments())return 3;
    Field near=blur(light,max(1,int(R*.009f)));
    Field mid=blur(light,max(1,int(R*.039f)));
    Field far=blur(light,max(1,int(R*.122f)));
    vector<unsigned char> rgb(W*W*3);
    #pragma omp parallel for
    for(int j=0;j<W;j++)for(int i=0;i<W;i++){
        int k=j*W+i;
        V p{(i+.5f-.5f*W)/R,(j+.5f-.5f*W)/R,0};
        V col=light[k]+near[k]*.37f+mid[k]*.29f+far[k]*.17f;
        float t=sat(1.f-mag(p)*.53f),d=u01(hash3(i,j,120));
        V bg=V{.0017f,.0032f,.0105f}+V{.002f,.003f,.009f}*t;
        col+=bg;
        auto channel=[&](float x){return (unsigned char)(255.f*sat(sqrtf(max(0.f,1-expf(-x)))+(d-.5f)*.009f));};
        rgb[k*3]=channel(col.x); rgb[k*3+1]=channel(col.y); rgb[k*3+2]=channel(col.z);
    }
    FILE* f=fopen(argv[5],"wb");
    if(!f)return 2;
    fprintf(f,"P6\n%d %d\n255\n",W,W);
    fwrite(rgb.data(),1,rgb.size(),f);
    fclose(f);
}
#endif
