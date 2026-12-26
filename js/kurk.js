// Kürk: ekran kartında katman katman büyüyen gerçek tüy. Kürk tabanının dış yüzünden N kabuk çıkar; her kabuk
// aynı hücre ızgarasındaki tüylerin bir kesitidir. Tüyler aşağı taralı durur, harekette geriden gelir.
import * as T from 'three'; import { NOISE } from './glsl.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), N = { dusuk: 0, orta: 12, yuksek: 18, sinematik: 24, uhd: 30 };
export class Kurk {
  // sec(p, n, c, m): bu köşe kürk tabanı mı
  constructor(eng, rig, src, o = {}) {
    this.e = eng; this.rig = rig; this.src = src; const g = rig.mesh.geometry, P = g.attributes.position, Nn = g.attributes.normal, C = g.attributes.aC, M = g.attributes.aM, I = g.index.array, ok = new Uint8Array(P.count), p = V(), n = V(); let k = 0;
    for (let i = 0; i < P.count; i++) { if (Math.abs(M.getX(i)) > .02 || Math.abs(M.getW(i) * 15 - 1) > .3 || Math.abs(M.getY(i) - o.r) > .02) continue; p.fromBufferAttribute(P, i); n.fromBufferAttribute(Nn, i); if (o.sec(p, n)) ok[i] = 1; }
    const J = []; for (let i = 0; i < I.length; i += 3) if (ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) { J.push(I[i], I[i + 1], I[i + 2]); k++; } this.tri = k; if (!k) return;
    // yalnız kullanılan köşeler: küçük, kendi tamponu olan ağ
    const mp = new Map(), L = []; const R = J.map(i => { let q = mp.get(i); if (q === undefined) { q = L.length; mp.set(i, q); L.push(i); } return q; }); const q = this.g = new T.InstancedBufferGeometry(), al = (a, s, A) => { const d = new A(L.length * s); L.forEach((v, i) => { for (let c = 0; c < s; c++) d[i * s + c] = a.isInterleavedBufferAttribute ? [a.getX(v), a.getY(v), a.getZ(v)][c] : a.array[v * a.itemSize + c]; }); return d; };
    q.setAttribute('position', new T.BufferAttribute(al(P, 3, Float32Array), 3)); q.setAttribute('normal', new T.BufferAttribute(al(Nn, 3, Float32Array), 3)); q.setAttribute('skinIndex', new T.BufferAttribute(al(g.attributes.skinIndex, 4, Uint8Array), 4)); q.setAttribute('skinWeight', new T.BufferAttribute(al(g.attributes.skinWeight, 4, Uint8Array), 4, true)); q.setIndex(R);
    const S = new Float32Array(30); for (let i = 0; i < 30; i++) S[i] = i; q.setAttribute('aSh', new T.InstancedBufferAttribute(S, 1)); q.instanceCount = 0;
    const s = src.userData.u, u = this.u = { uN: { value: 16 }, uLen: { value: o.len ?? .045 }, uS: { value: 240 }, uRz: { value: V() }, uC0: { value: V(...(o.c0 || [.05, .05, .055])) }, uC1: { value: V(...(o.c1 || [.5, .5, .5])) }, uYat: { value: o.yat ?? .85 }, uFill: s.uFill, uRimC: s.uRimC, uHit: s.uHit, uYk: eng.shared.uYk, uTime: eng.shared.uTime, uAt: { value: .5 } };
    const m = this.m = new T.MeshStandardMaterial({ roughness: .66, metalness: 0, envMapIntensity: .9 }); m.alphaToCoverage = true;
    m.onBeforeCompile = t => { Object.assign(t.uniforms, u);
      t.vertexShader = 'attribute float aSh;uniform float uN,uLen,uYat,uTime;uniform vec3 uRz;varying float vH;varying vec3 vP0,vN0,vWP;\n' + t.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vH=(aSh+1.)/uN;vP0=position;vN0=normal;{vec3 nn=normalize(normal),ta=normalize(vec3(position.x*1.1,-1.,position.z*1.3+.05));ta-=nn*dot(ta,nn);float b=.78+.32*sin(position.x*61.+position.y*47.)*sin(position.z*53.+position.x*23.);transformed+=nn*uLen*b*(vH-.30*vH*vH)+(ta*uYat+uRz)*uLen*vH*vH;}`).replace('#include <fog_vertex>', '#include <fog_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      t.fragmentShader = 'varying float vH;varying vec3 vP0,vN0,vWP;uniform float uS,uN,uYk,uAt;uniform vec3 uC0,uC1,uFill,uRimC;uniform vec4 uHit;float kH;\n' + NOISE + t.fragmentShader.replace('#include <color_fragment>', `
        {float dc=length(vWP-cameraPosition);if(uYk>.5&&ign(gl_FragCoord.xy)>smoothstep(.45,1.,dc))discard;vec3 nn=normalize(vN0);float al=0.,hs=0.;
        for(int k=0;k<2;k++){vec3 q=k==0?vP0*uS:(vP0.zxy*mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*uS*.83+7.3);vec3 nk=k==0?nn:normalize(nn.zxy*mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6));vec3 i=floor(q),j=h33(i+float(k)*31.);vec3 d=fract(q)-.5-(j-.5)*.42;d-=nk*dot(d,nk);float r=length(d),Lr=.42+.58*j.x,x=vH/Lr;if(x>=1.)continue;float rd=.56*pow(1.-x,.62),w=max(fwidth(q.x)+fwidth(q.y)+fwidth(q.z),.02)*.45;float a=smoothstep(rd+w,rd-w,r)*min(1.,rd/w);if(a>al){al=a;hs=j.y;}}
        if(al<uAt)discard;kH=vH;float cl_=vn3(vP0*34.)*.6+vn3(vP0*90.)*.4;float tp=smoothstep(.15,.95,vH+(cl_-.5)*.5);vec3 al3=mix(uC0*(.55+.9*hs),uC1*(.55+.75*hs),tp);al3=mix(al3,al3*vec3(1.12,.98,.84),smoothstep(.45,.7,cl_)*.6);diffuseColor.rgb=al3;diffuseColor.a=al;}`)
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3(0.,.12,0.)+(vec3(h21(floor(vP0.xy*uS)),h21(floor(vP0.yz*uS)),h21(floor(vP0.zx*uS)))-.5)*.55);')
        .replace('#include <aomap_fragment>', `float ko=.16+.84*pow(kH,1.25);reflectedLight.indirectDiffuse*=ko;reflectedLight.indirectSpecular*=ko*ko;reflectedLight.directDiffuse*=.28+.72*ko;reflectedLight.directSpecular*=ko;float fr=pow(1.-saturate(dot(normal,geometryViewDir)),2.5);totalEmissiveRadiance+=(uRimC*fr*1.3+diffuseColor.rgb*uFill*.8)*ko;`)
        .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,uHit.rgb*3.,uHit.a*.5);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'kurk'; const me = this.mesh = new T.SkinnedMesh(q, m); me.frustumCulled = false; me.castShadow = false; me.receiveShadow = true; me.bind(rig.mesh.skeleton, rig.mesh.bindMatrix); rig.root.add(me); this.rz = V(); this._v = V(); this._q = new T.Quaternion(); this.dv = 0;
  }
  // hız: dünya uzayında gövde hızı; tüyler geriden gelir
  update(dt, vel) {
    if (!this.tri) return; const n = N[this.e.qk] ?? 18, d = this.e.cam.position.distanceTo(this.rig.mp.chest ? this._v.copy(this.rig.mp.chest).applyMatrix4(this.rig.root.matrixWorld) : this.rig.root.position), on = n > 0 && d < 13 && this.src.userData.u.uGhost.value < .25 && this.src.userData.u.uDis.value < .01;
    this.mesh.visible = on; if (!on) return; const K = d < 3.2 ? n : d < 7 ? Math.max(8, n * .62 | 0) : 6; this.g.instanceCount = K; this.u.uN.value = K; this.u.uAt.value = this.e.q.msaa ? .12 : .45; const s = this.dv; this.dv = s === 0 ? (d > 2.3 ? 1 : 0) : s === 1 ? (d < 2 ? 0 : d > 7 ? 2 : 1) : d < 6.2 ? 1 : 2; this.u.uS.value = [250, 160, 96][this.dv];
    this._q.copy(this.rig.root.quaternion).invert(); this._v.copy(vel).multiplyScalar(-.10).clampLength(0, .9).applyQuaternion(this._q); this.rz.lerp(this._v, 1 - Math.exp(-9 * dt)); this.u.uRz.value.copy(this.rz);
  }
}
