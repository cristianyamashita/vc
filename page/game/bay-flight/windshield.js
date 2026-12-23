import * as T from 'three';

// Wet glass stays attached to the window as the pilot looks around. Cells
// represent droplets sticking for a moment, then streaking in the slipstream.
const glass = `
  varying vec2 positionOnGlass;
  uniform float clock, strength, sweepRate, airspeed, darkness;
  vec3 random3(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.xxy+q.yzz)*q.zyx);
  }
  vec2 drop(vec2 mm, float spacing, float speed) {
    vec2 cell=floor(mm/spacing);
    vec3 r=random3(cell);
    float age=fract(r.z+clock*speed*(.55+r.x));
    vec2 p=fract(mm/spacing)-.2-.6*r.xy;
    float flow=smoothstep(.48,1.,age);
    p.y-=flow*(airspeed*.23-.061);
    p.x-=flow*(r.x-.5)*.065;
    p.y/=1.+flow*(.8+airspeed*1.7);
    float radius=.046+.058*r.z;
    p/=radius;
    float d=length(p);
    float edge=max(fwidth(d)*.52,.12);
    float opacity=(1.-smoothstep(1.-edge,1.+edge,d))*
      smoothstep(.0,.13,age)*(1.-smoothstep(.73,.99,age));
    float glint=smoothstep(.13,.71,p.y-.32*p.x)+.65*(1.-smoothstep(.03,.4,length(p-vec2(.23,-.52))));
    return vec2(opacity,min(1.,glint+.14));
  }
  void main(){
    vec2 mm=positionOnGlass;
    vec2 a=drop(mm,58.,.65);
    vec2 b=drop(mm+42.,29.,1.04);
    vec2 bead=a.x>b.x?a:b;
    // The time since the blade crossed this spot is the smaller of the
    // outward and return passes of the same cosine used by the linkage.
    float wet=strength;
    if(sweepRate>0.){
      vec2 p=mm-vec2(304.,-44.);
      float phase=clock*sweepRate;
      float angle=atan(p.y,-p.x)-.097;
      float t=acos(clamp(1.-angle/.84,-1.,1.));
      float age=min(mod(phase-t,6.283185),mod(phase+t,6.283185))/sweepRate;
      float inArc=smoothstep(210.,222.,length(p))*(1.-smoothstep(611.,623.,length(p)))*
         smoothstep(-.03,.01,angle)*(1.-smoothstep(1.65,1.69,angle));
      wet*=1.-inArc*(1.-smoothstep(.05,1.08,age));
    }
    vec3 shade=mix(vec3(.03,.065,.095),vec3(.97,.99,1.),bead.y);
    gl_FragColor=vec4(shade,bead.x*wet*mix(.56,.28,darkness));
  }
`;

export function rainOnGlass(k, animate, wiper) {
  const uniforms = {
    clock: { value: 0 },
    strength: { value: 0 },
    sweepRate: { value: 0 },
    airspeed: { value: 0 },
    darkness: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 positionOnGlass;
      void main() {
        positionOnGlass=(modelMatrix*vec4(position,1.)).xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: glass,
  });
  const drops = k.mesh(new T.PlaneGeometry(7780, 1670), material, 0, -331, -253, k.moving);
  animate.push((d, axes) => {
    const storm = d.s.weather.kind === 'storm';
    const wet = axes.wet && (storm || d.s.weather.kind === 'rain');
    const rate = storm ? 5.4 : 3.7;
    if (wiper) wiper.rotation.z = wet ? -0.84 * (1 - Math.cos(d.s.time * rate)) : 0;
    drops.visible = wet;
    if (!wet) return;
    uniforms.clock.value = d.s.time;
    uniforms.strength.value = storm ? 1 : 0.78;
    uniforms.sweepRate.value = wiper ? rate : 0;
    uniforms.airspeed.value = Math.min(1, d.s.speed / 100);
    uniforms.darkness.value = axes.night ? 1 : 0;
  });
}

// The upper arc of the propeller is visible from the front seats of the
// two piston singles. Integrate across a short exposure to avoid aliasing
// high propeller speeds against the frame rate.
export function cowling(k, deck, animate) {
  const trainer = deck.family === 'cessna';
  const centre = trainer ? 57 : 84;
  const radius = trainer ? 491 : 507;
  const base = trainer ? 0x4d5358 : 0xe6ecf0;
  const shell = k.mesh(new T.SphereGeometry(1, 44, 18), base, centre, 144, -536);
  shell.scale.set(trainer ? 407 : 466, 125, 417);
  const cover = k.mesh(new T.SphereGeometry(1, 44, 18), trainer ? 0x272c2e : 0x292f38, centre, 138, -510);
  cover.scale.set(trainer ? 354 : 369, 130, 388);
  for (const sign of [-1, 1]) {
    k.tube(
      [
        [centre + sign * 107, 21, -636],
        [centre + sign * 143, 19, -516],
        [centre + sign * 139, 30, -352],
        [centre + sign * 76, 52, -229],
      ],
      1.9,
      0x191e22,
    );
  }
  const uniforms = {
    angle: { value: 0 },
    blur: { value: 0 },
    blades: { value: trainer ? 2 : 3 },
    night: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float angle,blur,blades,night;
      void main(){
        float r=length(p);
        float span=3.141593/blades;
        float theta=atan(p.y,p.x)+angle+.12*r;
        float phase=abs(mod(theta+span,2.*span)-span);
        float width=.047/max(.3,r);
        float smear=width+blur*span;
        float opacity=width/smear*(1.-smoothstep(smear*.6,smear+.02,phase));
        opacity=mix(opacity,width/span,blur*blur);
        float tip=smoothstep(.942,.96,r);
        vec3 color=mix(vec3(.05,.07,.08),vec3(1.,.86,.48),tip)*(1.-night*.73);
        float alpha=opacity*(1.-smoothstep(.96,1.,r))*mix(.87,.37,blur);
        gl_FragColor=vec4(color,alpha);
      }`,
  });
  k.mesh(new T.CircleGeometry(radius, 72), material, centre, 199, -938, k.moving);
  let last,
    phase = 1;
  animate.push((d, axes) => {
    const dt = Math.max(0, d.s.time - (last ?? d.s.time));
    last = d.s.time;
    const rpm = d.engines[0].rpm;
    phase = (phase + (dt * rpm * Math.PI) / 30) % (2 * Math.PI);
    uniforms.angle.value = phase;
    uniforms.blur.value = Math.min(1, rpm / 930);
    uniforms.night.value = axes.night ? 1 : 0;
  });
}
