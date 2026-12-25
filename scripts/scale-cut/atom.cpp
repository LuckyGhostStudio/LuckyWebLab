// Illustrative density, not a wavefunction solver. The warm central light
// is exaggerated. Dots sample the cloud, never individual electron paths.
#define GALAXY_TEXTURE
#include "../../docs/design/scale-cut/universe/sky.cpp"

int main(){
    W=1280; R=.365f*W;
    light.resize(W*W);
    const V cyan{.032f,.82f,1.87f}, violet{.51f,.12f,1.9f}, coral{2,.23f,.54f};
    Random rnd(8876);
    for(int k=0;k<395000;k++){
        float a=tau*rnd.u(),z=rnd.s(), m=sqrtf(1-z*z);
        float x=cosf(a)*m,y=sinf(a)*m;
        float r,weight=1;
        V color;
        if(k<267000){
            r=.63f+.108f*rnd.n();
            if(rnd.u()<.955f && rnd.u()>sq(x*x)+.58f*sq(y*y))continue;
            color=mix(cyan,violet,smooth(1.88f*(fabsf(y)-.18f)));
            color=mix(color,coral,.29f*sat(z+.07f));
        }else if(k<351000){
            r=.273f+.019f*rnd.n();
            color=mix(cyan,coral,smooth(.52f-.75f*y));
            weight=.63f;
        }else{
            r=.118f+.012f*rnd.n();
            color={1.97f,.79f,.19f};
            weight=.18f;
        }
        V p{r*(.87f*x+.49f*y),r*(.87f*y-.49f*x),r*z};
        float spark=powf(rnd.u(),19);
        point(p,color*(weight*(.054f+1.85f*spark)),.00125f+.00163f*spark);
    }
    point({},V{3,.46f,.18f},.048f);
    point({},V{14,6,2},.022f,.19f);
    Field near=blur(light,4),haze=blur(light,21),far=blur(light,63);
    printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",W,W);
    for(int i=0;i<W*W;i++){
        float r=hypotf(i%W+.5f-W*.5f,i/W+.5f-W*.5f)/R;
        V c=light[i]+near[i]*.34f+haze[i]*.25f+far[i]*.18f;
        float alpha=sqrtf(sat(1-expf(-max({c.x,c.y,c.z}))));
        for(float v:{c.x,c.y,c.z})putchar(int(255*sat(sqrtf(sat(1-expf(-v)))/max(.01f,alpha))));
        putchar(int(255*alpha*smooth((1-r)*(5+10*alpha))));
    }
}
