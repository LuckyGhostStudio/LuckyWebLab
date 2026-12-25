// Original spiral galaxy, ready to sample on the playable disc.
// Share the art study's seeded noise, HDR point sources and bloom.
#define GALAXY_TEXTURE
#include "../../docs/design/scale-cut/universe/sky.cpp"

constexpr int steps=360;
float edge[steps];

V projectDisc(V p) {
    float x=p.x*139, y=p.y*112;
    return {(x*cosf(.4f)+y*sinf(.4f))/146,(y*cosf(.4f)-x*sinf(.4f))/146,0};
}

float radius(float d,float angle){
    float n=(angle/tau+1)*steps;
    int i=int(n);
    return d/mix(edge[i%steps],edge[(i+1)%steps],n-i);
}

V emission(V p, float scatter) {
    float d=mag(p);
    float angle=atan2f(p.y,p.x);
    float r=radius(d,angle);
    if(r>1.14f)return {};
    float warp=fb(p*4.2f+V{4,5,19},6,.57f);
    float streak=angle-3.65f*logf((d+.15f)/1.2f)+.12f+warp*.165f;
    V q{d*12,cosf(streak)*5,sinf(streak)*5};
    float clumps=fb(q+V{0,11,23},7,.65f);
    float lanes=fb(q*2.1f+V{84,39,9},7,.61f);
    float gas=fb(p*17,7,.63f);
    float branch=streak+clumps*.047f;
    float k=sinf(branch);
    float arm=g(3.8f*k)+.34f*g(9*sinf(branch+.43f+warp*.21f))
            +.28f*g(7*sinf(branch-.69f+warp*.31f))*smooth((d-.22f)*5);
    float veil=g((sinf(branch-.255f+.067f*lanes))*11);
    float lane=g(5*sinf(branch-.22f))*.91f;
    float absorb=expf(-(.55f*lane+1.37f*veil+.08f)*expf(.85f*clumps+.78f*lanes));
    float dust=smooth((d-.056f)*5);
    float thin=mix(1.f,absorb,dust);
    // The last arm breaks into knots and sparse stars, with no painted rim.
    float fade=smooth((1.01f-r+.083f*gas+.058f*warp)*3.7f);
    float granules=.47f+1.18f*scatter;
    float rich=expf(.58f*lanes+.92f*clumps+.46f*gas);
    V blue{.18f,.63f,1.62f}, amber{1.47f,.65f,.21f}, pearl{1.2f,.93f,.67f};
    V hue=mix(blue,V{.54f,.33f,1.2f},smooth(.5f+.56f*gas));
    V stars=hue*((.013f+.64f*arm)*rich*granules);
    stars+=V{1.8f,.054f,.23f}*(1.36f*arm*rich*smooth((gas+.65f*lanes-1.14f)*2));
    stars+=amber*(.026f*expf(.64f*warp+.35f*gas));
    V body=stars*(thin*fade*(.41f+.66f*dust));
    body+=amber*((1-thin)*(.031f+.046f*scatter)*fade*(1-.62f*r));
    body+=pearl*(.115f*fade*expf(-2*d)*granules*thin);
    body+=V{1.9f,.94f,.36f}*((.71f*g(d*5.15f)+.14f*g(d*3.65f))*thin*granules);
    float nucleus=mag(V{p.x,.84f*p.y,0});
    body+=V{1.3f,1.f,.74f}*(1.1f*g(nucleus*8)+2.9f*g(nucleus*24)+9.f*g(nucleus*60));
    return body;
}

int main(){
    W=1440; R=W*.365f;
    for(int i=0;i<steps;i++){
        float x,y;
        if(scanf("%f %f",&x,&y)!=2)return 1;
        edge[i]=hypotf((x*cosf(.4f)-y*sinf(.4f))/139,(x*sinf(.4f)+y*cosf(.4f))/112);
    }
    light.resize(W*W);
    #pragma omp parallel for schedule(dynamic)
    for(int j=0;j<W;j++)for(int i=0;i<W;i++){
        float x=(i+.5f-W*.5f)*400/W,y=(j+.5f-W*.5f)*400/W;
        V p{(x*cosf(.4f)-y*sinf(.4f))/139,(x*sinf(.4f)+y*cosf(.4f))/112,0};
        light[j*W+i]=emission(p,u01(hash3(i,j,716)));
    }
    Random rnd(4733);
    for(int i=0;i<295000;i++){
        float r=1.23f*sqrtf(rnd.u()),a=rnd.u()*tau;
        V p=projectDisc({r*cosf(a),r*sinf(a),0});
        V local=light[int(W*.5f+p.y*R)*W+int(W*.5f+p.x*R)];
        float b=sat(mag(local)*.93f);
        V col=mix(tone(rnd.u()),local*(1/(.01f+mag(local))),.42f);
        float strength=powf(rnd.u(),14);
        point(p,col*((.05f+1.36f*strength)*b),.00065f+.0016f*strength);
    }
    for(int i=0;i<470;i++){
        float r=.15f+.89f*sqrtf(rnd.u()),a=rnd.u()*tau;
        V p=projectDisc({r*cosf(a),r*sinf(a),0});
        V local=light[int(W*.5f+p.y*R)*W+int(W*.5f+p.x*R)];
        float s=powf(rnd.u(),7), b=sat(mag(local)*1.15f);
        V col=rnd.u()>.86f?V{1.94f,.19f,.45f}:tone(rnd.u());
        point(p,col*(b*(1.2f+4.5f*s)),.0017f+.0038f*s,.012f+.069f*s);
        for(int j=0;j<45;j++)point(p+V{rnd.n(),rnd.n(),0}*.01f,col*(.25f*b));
    }
    Field near=blur(light,4),mid=blur(light,16),far=blur(light,49);
    // Convert emitted light into straight RGBA. Background stars can show
    // through faint clouds. Preserve small bright points longer than the haze.
    printf("P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",W,W);
    for(int i=0;i<W*W;i++){
        float x=(i%W+.5f-W*.5f)*400/W,y=(i/W+.5f-W*.5f)*400/W;
        float u=(x*cosf(.4f)-y*sinf(.4f))/139, w=(x*sinf(.4f)+y*cosf(.4f))/112;
        float r=radius(hypotf(u,w),atan2f(w,u));
        V v=light[i]+near[i]*.29f+mid[i]*.2f+far[i]*.13f;
        float peak=sqrtf(sat(1-expf(-max({v.x,v.y,v.z}))));
        float opacity=max(smooth((.88f-r)*2.7f),peak);
        float taper=smooth((1-r)*(5.4f+19*peak*peak));
        for(float channel:{v.x,v.y,v.z})
            putchar(int(255*sat(sqrtf(sat(1-expf(-channel)))/max(.01f,opacity))));
        putchar(int(255*opacity*taper));
    }
}
