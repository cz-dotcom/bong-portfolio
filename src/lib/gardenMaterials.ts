import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

const vertex = /* glsl */`
varying vec3 p, n;
varying vec2 st;
#ifdef LEAF
 attribute vec3 sunlight, twilight;
 varying vec3 tint;
 uniform float night;
#endif
void main(){
  vec4 v=vec4(position,1.);
  vec3 N=normal;
  #ifdef USE_INSTANCING
    v=instanceMatrix*v;
    N=mat3(instanceMatrix)*N;
  #endif
  #ifdef LEAF
    tint=mix(sunlight,twilight,night);
  #endif
  st=uv;
  p=(modelMatrix*v).xyz;
  n=mat3(modelMatrix)*N;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`

const noise = /* glsl */`
float hash(vec2 a){
  vec3 p3=fract(a.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 a){
  vec2 i=floor(a), f=fract(a);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`

// The light maps have already passed through the original Blender AgX view transform.
// Work in display RGB for the art-directed surfaces and linear RGB for the water reflection.
const fragment = /* glsl */`
uniform sampler2D dayMap, duskMap;
uniform float night;
uniform vec3 base;
varying vec3 p,n;
varying vec2 st;
#ifdef LEAF
 varying vec3 tint;
#endif
${noise}
vec3 baked(vec2 uv){
  return mix(texture2D(dayMap,uv).rgb, texture2D(duskMap,uv).rgb, night);
}
float pool(vec3 pos,vec3 anchor){
  vec3 q=pos-anchor;
  return 1./(1.+dot(q,q)*4.6);
}
float lamps(vec3 a){
  return pool(a,vec3(-6.06,.69,-3.98))+pool(a,vec3(6.05,.69,-3.98))+
    pool(a,vec3(4.70,.47,-.95))+pool(a,vec3(4.78,.47,2.18))+
    pool(a,vec3(-6.17,.69,3.39));
}
void main(){
  vec3 c=base;
  vec3 V=normalize(cameraPosition-p);
  vec3 N=normalize(n);
  #ifdef ISLAND
    c=baked(st)*mix(1.08,.93,night);
  #elif defined(LEAF)
    c=tint*(.93+.10*dot(N,V));
  #elif defined(WALL)
    c=baked(vec2(.5+p.x/21.,(p.y+1.)/10.5));
    c*=.77+.23*abs(N.z);
  #elif defined(STEP)
    c=baked(vec2(.5+p.x/20.,.5+(4.5-p.z)/20.));
    float g=lamps(p);
    vec3 side=vec3(.17,.15,.14)*mix(1.,.4,night)+vec3(.34,.18,.07)*g;
    c=mix(side,c,smoothstep(.22,.93,N.y));
    float sheen=0.;
    vec3 L=reflect(-V,N);
    vec3 h=p+L*max(.0,.465-p.y)/max(.025,L.y);
    sheen+=exp(-5.*length((h.xz-vec2(4.78,2.18))*vec2(2.4,.57)));
    sheen+=exp(-5.*length((h.xz-vec2(4.70,-.95))*vec2(2.4,.57)));
    sheen+=exp(-4.*length((h.xz-vec2(sign(p.x)*6.06,-3.98))*vec2(2.,.55)));
    c+=vec3(1.,.57,.23)*(.10*g+.36*sheen)*max(0.,N.y);
  #elif defined(RIDGE)
    float mist=1.-smoothstep(.15,18.,p.y);
    vec3 sun=mix(vec3(.45,.57,.68),vec3(.77,.82,.86),mist);
    vec3 moon=mix(vec3(.038,.10,.18),vec3(.16,.32,.49),mist);
    float depth=smoothstep(10.,130.,-p.z);
    c=mix(sun,moon,night)-vec3(.135,.12,.102)*(1.-depth)*(.88-.15*N.y);
    c+=vec3(.018)*N.y;
    c=mix(c,mix(vec3(.744,.799,.855),vec3(.153,.289,.449),night),.46*depth+.07);
  #elif defined(CEDAR) || defined(BENCH)
    vec2 q=vec2(p.x+p.z*.81,p.y);
    #ifdef BENCH
      q=vec2(p.y+p.x,p.z);
    #endif
    float warp=grain(q*vec2(6.,1.65));
    q.x+=.026*warp;
    float wood=.42+.37*grain(q*vec2(27.,1.8))+.23*grain(q*vec2(124.,6.));
    float localSun=smoothstep(2.4,6.25,p.y+.62*p.z)+.56*smoothstep(-2.,2.,p.z);
    float side=.49+.38*abs(N.z)+.29*N.y+.7*max(0.,-N.x);
    float g=lamps(p);
    c=vec3(.51,.268,.132)*wood*side*(.65+.43*localSun)*mix(1.,.32,night);
    c+=vec3(.81,.42,.16)*wood*g;
    c+=vec3(.21,.115,.057)*wood*max(-N.x,0.)*step(.1,p.x)*mix(1.,.13,night);
    #ifdef CEDAR
      c*=.68+.22*smoothstep(.35,2.9,p.y);
      c*=1.-.45*smoothstep(5.5,8.1,p.y);
      c*=.78+.22*smoothstep(-4.,.2,p.z);
    #endif
  #elif defined(PAPER)
    float weave=grain(vec2(p.x+p.z,p.y*2.2)*126.);
    c=vec3(1.,.89,.76)+vec3(.03,.08,.11)*(weave-.4);
    c*=.89+.14*clamp(lamps(p),0.,1.);
  #elif defined(STRIP)
    c=vec3(1.,.83,.61);
  #elif defined(BRONZE)
    float rim=pow(1.-abs(dot(N,V)),2.);
    float f=pow(max(dot(reflect(-V,N),normalize(vec3(-.81,.5,.35))),0.),10.);
    c=vec3(.36,.24,.145)*(.65+N.y*.26+rim+.62*lamps(p))*mix(1.,.48,night);
    c+=vec3(.8,.62,.34)*f;
  #elif defined(GRASS)
    float g=grain(p.xz*9.)*.37+.26+.22*abs(N.y);
    c=base*g*mix(1.,.36,night)*smoothstep(.02,.5,p.y);
  #elif defined(TWIG)
    c=base*vec3(.5,.49,.53)*(.7+.23*N.y)*mix(1.,.65,night);
  #elif defined(FALLEN)
    c=base*vec3(.76,.57,.49)*mix(1.,.48,night);
  #else
    c=base*(.55+.23*N.y+.33*lamps(p))*mix(1.,.57,night);
  #endif
  gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
  #include <colorspace_fragment>
}`

const waterShader = {
  uniforms: {
    tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null },
    night: { value: 0 }, seconds: { value: 0 }, impacts: { value: [] },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 mirrored;
    varying vec3 world;
    void main(){
      mirrored=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float night, seconds;
    uniform vec3 impacts[5];
    varying vec4 mirrored;
    varying vec3 world;
    ${noise}
    // The leading ripple advances faster than the trailing capillary waves.
    vec2 ripple(vec2 q, vec3 drop){
      if(drop.z<0.) return vec2(0.);
      vec2 d=q-drop.xy;
      float r=length(d);
      float t=drop.z;
      float front=.61*t;
      float crest=r-front;
      float width=.085+.085*t;
      float fade=smoothstep(0.,.09,t)*(1.-smoothstep(1.35,3.65,t));
      float packet=exp(-pow(abs(crest+.046)/width,2.));
      return d/max(.025,r)*cos(crest*45.-2.4*t)*packet*fade*.062/(1.+.72*t);
    }
    void main(){
      vec2 q=world.xz;
      vec2 a=vec2(q.x+q.y*.47,q.y-q.x*.12);
      float t=seconds;
      vec2 wind=vec2(.62*t,-.82*t);
      vec2 wave=vec2(grain(a*vec2(7.,25.)+wind),grain(a*vec2(3.,17.)-wind.yx))-.5;
      wave*=.011;
      wave+=(vec2(grain(a*vec2(1.7,5.)+wind*.58),grain(a*vec2(3.,8.)-wind*.53))-.5)*.009;
      wave+=vec2(sin(a.x*4.3+2.6*a.y-t*1.3),sin(a.y*5.8-a.x*2.3+t*1.7))*.0026;
      vec2 ripples=vec2(0.);
      for(int i=0;i<5;i++) ripples+=ripple(q,impacts[i]);
      wave+=ripples;
      vec3 V=normalize(cameraPosition-world);
      vec2 uv=mirrored.xy/mirrored.w+wave*vec2(.37,.67);
      vec3 refl=texture2D(tDiffuse,uv).rgb*.6;
      vec2 blur=vec2(.00038,.0014);
      refl+=.2*(texture2D(tDiffuse,uv+blur).rgb+texture2D(tDiffuse,uv-blur).rgb);
      float f=.073+.92*pow(1.-clamp(V.y+wave.y,.0,1.),4.);
      float edge=smoothstep(1.1,2.15,length((q-vec2(-.68,-1.08))*vec2(.75,1.)));
      vec3 pond=mix(vec3(.064,.127,.108),vec3(.002,.011,.016),night);
      pond*=edge*(.8+.31*grain(q*.84));
      vec3 c=mix(pond,refl*vec3(.92,.964,1.),f);
      c+=max(refl-vec3(.5),vec3(0.))*.29;
      float glint=max(0.,dot(ripples,vec2(.55,.84)));
      c+=mix(vec3(.94,1.,1.),vec3(.63,.49,.32),night)*glint*1.7;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
}

export function waterSurface(night: THREE.IUniform<number>, impacts: THREE.Vector3[]) {
  const water = new Reflector(new THREE.PlaneGeometry(32, 54), {
    textureWidth: 1536, textureHeight: 1024, multisample: 2, clipBias: .0001, shader: waterShader,
  })
  water.rotation.x = -Math.PI / 2
  water.position.z = -12
  const shader = water.material as THREE.ShaderMaterial
  shader.uniforms.night = night
  shader.uniforms.impacts.value = impacts
  return { water, seconds: shader.uniforms.seconds }
}

const categories: [string, string][] = [
  ['Baked island','ISLAND'], ['Vein-cut','WALL'], ['Honed basalt','STEP'],
  ['Hills','RIDGE'], ['Cryptomeria','RIDGE'], ['Mulberry','PAPER'], ['Concealed','STRIP'],
  ['Smoked cedar','CEDAR'], ['Long grain','BENCH'], ['Satin bronze','BRONZE'],
  ['Sedge','GRASS'], ['Maple','TWIG'], ['Acer','FALLEN'],
]

export function shadeGarden(model: THREE.Object3D, maps: THREE.Texture[], night: THREE.IUniform<number>) {
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const m = obj.material as THREE.MeshStandardMaterial
    const geo = obj.geometry
    let kind = categories.find(([prefix]) => m.name.startsWith(prefix))?.[1] ?? 'TRIM'
    if (geo.hasAttribute('_DAY')) {
      kind = 'LEAF'
      for (const [source, key] of [['_DAY', 'sunlight'], ['_DUSK', 'twilight']]) {
        const attr = geo.getAttribute(source)
        geo.setAttribute(key, new THREE.InstancedBufferAttribute(attr.array, 3, true))
        geo.deleteAttribute(source)
      }
    }
    const i = kind === 'ISLAND' ? 0 : kind === 'STEP' ? 2 : 1
    obj.material = new THREE.ShaderMaterial({
      defines: { [kind]: 1 },
      uniforms: {
        night, base: { value: m.color.clone().convertLinearToSRGB() },
        dayMap: { value: maps[i] }, duskMap: { value: maps[i+3] },
      },
      side: THREE.DoubleSide,
      vertexShader: vertex, fragmentShader: fragment,
    })
    m.dispose()
  })
}

export function lanterns(night: THREE.IUniform<number>) {
  const group = new THREE.Group()
  const plane = new THREE.PlaneGeometry(1, 1)
  const halo = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    uniforms: { night },
    vertexShader: `
      varying vec2 offset;
      void main(){
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        float width=length(modelMatrix[0].xyz);
        center.z+=.19*width;
        center.xy+=position.xy*width;
        offset=position.xy*vec2(2.,1.78);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `
      uniform float night;
      varying vec2 offset;
      void main(){
        float r=length(offset);
        float gain=exp(-4.4*r*r)*(1.-smoothstep(.65,.88,r));
        gl_FragColor=vec4(1.,.54,.22,gain*mix(.16,.24,night));
      }`,
  })
  for (const [x,y,z,k] of [[-6.06,.70,-3.98,1.22],[6.05,.70,-3.98,1.22],
    [4.70,.47,-.95,.78],[4.78,.47,2.18,.78],[-6.17,.70,3.39,1.22]]) {
    const glow = new THREE.Mesh(plane, halo)
    glow.position.set(x, y, z)
    glow.scale.setScalar(k * 1.48)
    group.add(glow)
  }
  return group
}
