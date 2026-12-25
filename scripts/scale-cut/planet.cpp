// A fictional ocean world under a low sun. All noise is sampled on a sphere,
// including the cloud shadow on the ocean a few kilometres beneath it.
#define GALAXY_TEXTURE
#include "../../docs/design/scale-cut/universe/sky.cpp"

const V sun{-.703f,-.484f,.52f};
V unit(V p){return p*(1/max(mag(p),1e-7f));}
float latitude(V p){return fabsf(p.y*.935f-p.x*.307f+p.z*.183f);}
float land(V p){
    V q=p*3.1f+V{14.2f,20.4f,3.74f};
    float w=fb(q,6,.52f);
    V continental=q+V{w,fb(q+V{7,1,8},5),fb(q+V{3,15,0},5)}*.34f;
    return .62f*fb(continental,9,.54f)+.14f*fb(p*26,6,.58f)-.187f;
}
float cloud(V p){
    // Counter-rotating pressure systems and a narrow turbulent front.
    for(V c:{V{.24f,-.43f,.87f},V{-.53f,.35f,.77f},V{.64f,.36f,.68f}}){
        float r=mag(p-c),a=(c.x<0?-1:1)*(c.x>0&&c.y<0?3.25f:1.91f)*g(r*(c.x>0&&c.y<0?4.09f:5.09f));
        V tangent{c.y*p.z-c.z*p.y,c.z*p.x-c.x*p.z,c.x*p.y-c.y*p.x};
        p=p*cosf(a)+tangent*sinf(a)+c*(dot(c,p)*(1-cosf(a)));
    }
    V f=p*5.6f+V{34,79,15};
    float e=fb(f,6,.48f);
    f=f+V{e,.77f*e+.36f*fb(f+V{3,5,9},4),.39f*e}*.65f;
    float strands=fb(V{f.x*.86f,f.y*2,f.z},7,.61f);
    float m=.52f*e+.51f*strands+.23f*fb(f*5,5,.65f);
    return smooth((m-.02f)*1.55f);
}
V planet(V p,float grain){
    float d=dot(p,sun),lat=latitude(p);
    float h=land(p),coast=smooth((h+.006f)*82);
    float cap=smooth((lat-.892f+.052f*fb(p*13,6))*27);
    float shelf=smooth((h+.21f)*4.91f);
    V water=mix(V{.007f,.043f,.154f},V{.013f,.195f,.37f},smooth(.4f+.5f*fb(p*4,6)));
    water=mix(water,V{.022f,.75f,.695f},shelf*shelf*.82f);
    water+=V{.16f,.33f,.42f}*(g(h*67)*.86f);
    float ridges=fb(p*51.f,5,.58f);
    float elevation=h+.145f*ridges;
    float arid=smooth(1.3f*fb(p*3.2f+V{31,21,4},6)+.2f);
    V ground=mix(V{.048f,.237f,.095f},V{.56f,.346f,.145f},arid);
    ground=mix(ground,V{.48f,.63f,.24f},g((h-.052f)*10)*.58f);
    ground=mix(ground,V{.33f,.223f,.168f},smooth((elevation-.16f)*2.45f));
    ground=mix(ground,V{.84f,.858f,.865f},smooth((elevation+.38f*lat-.66f)*7.f));
    float cliff=(ridges-fb((p+sun*.003f)*51.f,5,.58f));
    ground=ground*clamp(.95f-1.13f*cliff+.27f*grain,.32f,1.91f);
    V albedo=mix(mix(water,ground,coast),V{.62f,.86f,1},cap);
    float sky=cloud(p),shade=cloud(p+sun*.014f);
    float day=smooth((d+.15f)*3.3f);
    float direct=(.13f+.93f*powf(sat(d),.63f))*day;
    float reflect=dot(p,unit(sun+V{0,0,1}));
    V spec=V{1.62f,1.16f,.66f}*((2.8f*g((1-reflect)*360)+.18f*g((1-reflect)*29))*(1-coast)*(1-cap)*(.36f+grain));
    V tint=mix(V{1.31f,.71f,.47f},V{1.06f,1.05f,1},smooth(d*3.2f));
    V surface=albedo*(V{.015f,.037f,.097f}+tint*direct);
    surface=(surface+spec)*(.99f-.69f*shade);
    float settle=fb(p*28,5,.62f);
    float urban=smooth((settle-.29f)*3)*g((h-.033f)*10)*sat((.16f-d)*4)*coast;
    surface+=V{1.63f,.64f,.14f}*(urban*(.06f+2.8f*powf(grain,9)));
    V litCloud=V{.934f,.962f,1.02f}*(V{.029f,.058f,.146f}+tint*(.17f+direct*1.21f)*day);
    surface=mix(surface,litCloud,sat(sky*.89f+.07f*grain*sky));
    float rim=1-p.z, horizon=sq(rim);
    V scatter=mix(V{.04f,.21f,.93f},V{.18f,.76f,1.6f},day);
    surface+=scatter*((.025f+horizon*.87f+1.8f*g(p.z*9))*(.19f+.91f*day));
    surface+=V{1.85f,.42f,.09f}*(g((d+.018f)*14)*(.012f+.126f*horizon));
    return surface;
}
// Broken cumulus for the descent. Sample in the direction of the sun at
// several distances, so each tower casts a soft shadow on the clouds below.
void cloudBank(){
    const int w=1024,h=512;
    vector<float> bank(w*h);
    #pragma omp parallel for schedule(dynamic)
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
        float u=2.f*x/w-1,v=2.f*y/h-1;
        V p{6*u,3*v,38.5f};
        float front=v+.24f*fb(p*.74f,5)+.12f*sinf(u*6);
        float base=.65f-sq(u)*.83f-sq(front)*1.75f;
        float r=fb(p,8,.61f),tuft=fabsf(fb(p*3,6,.55f));
        bank[y*w+x]=max(0.f,base+.55f*r-.22f*tuft)*smooth((1-max(fabsf(u),fabsf(v)))*8);
    }
    printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",w,h);
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
        float top=bank[y*w+x],shade=0;
        for(int d:{2,5,12,24,46}){
            float over=bank[max(0,y-d/2)*w+max(0,x-d)]-top;
            shade+=smooth((over+.07f)/(d*.023f+.14f));
        }
        float light=sat(.9f+.18f*top-.185f*shade);
        V c=mix(V{.31f,.52f,.70f},V{1,.99f,.95f},light);
        for(float v:{c.x,c.y,c.z,1-expf(-top*4)})putchar(int(255*sat(v)));
    }
}
int main(int argc,char** argv){
    if(argc>1 && string(argv[1])=="clouds"){cloudBank();return 0;}
    W=1440; R=W*.365f;
    light.resize(W*W);
    #pragma omp parallel for schedule(dynamic)
    for(int j=0;j<W;j++)for(int i=0;i<W;i++){
        V p{(i+.5f-W*.5f)/R,(j+.5f-W*.5f)/R,0};
        float r=mag(p);
        if(r>1.009f)continue;
        p=p*(1/max(1.f,r));
        p.z=sqrtf(max(0.f,1-dot(p,p)));
        light[j*W+i]=planet(p,u01(hash3(i,j,902)));
    }
    Field close=blur(light,4), far=blur(light,14);
    printf("P6\n%d %d\n255\n",W,W);
    for(int i=0;i<W*W;i++){
        V c=light[i]+close[i]*.095f+far[i]*.052f;
        for(float v:{c.x,c.y,c.z})putchar(int(255*sat(sqrtf(1-expf(-1.29f*v)))));
    }
}
