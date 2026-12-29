/* dust.js - a person in a photo made of grains of light. WebGL, no library, nothing in it knows the page.
   YK.dust({ fixed, held, keep, here, fail })   one canvas for one photo at a time; null when there is no WebGL or no graphics card
     .load(plate, him)               the addresses of the two pictures of a photo: the same place without him, him alone (colours + outline in the alpha). A promise; beforehand for the next theme
     .ready(photo)                   everything heavy: pictures in strips, seeds in slices, the canvas in its place, one invisible picture with every shader, measured. A promise; after it nothing is left that could make a picture late
                                     photo = { host: element with the photo, canvas goes behind its [data-over] child or at the end,
                                               size: [w, h] of the host in px, view: [x, y, w, h] the part of it the canvas covers,
                                               box: [x, y, w, h] where the two pictures lie, plate, him: as above, rows: his left and right edge in 16 slices, top, bottom: his hair and his lowest point,
                                               reach: [slow, fast] how far a mouse is felt, wave: how wide a wave is,
                                               lights: [x, y, ...] where grains come from, land: how many grains land on him, grain: [least, most] px, fill: how much of the box he fills, glow: 0 day, 1 night }
     .to(photo)                      the same photo at another place or size
     .gather({ from, quick, at })    he gathers; from = the photo he comes from; at = seconds, a frozen picture
     .here()                         he is there (only the breath moves)
     .release(0..1)                  he loosens from the hair down, the wind takes the grains; at 1 he has gone: only the place without him is drawn, once, and no hand wakes a grain
     .point(x, y) / .point()         a mouse or a finger over him / gone
     .wave(x, y)                     one wave through the whole figure; true when it runs (not while he gathers)
     .fly(i, curve, delay, back)     ten grains that become names; curve = [x0, y0, x1, y1, x2, y2]
     .edge(y, side)                  where his outline is at this height, seen from the left (-1) or the right (1); undefined before his picture is there
     .sign(i, curve, size, places)   grains are drawn out of him where the curve begins (its seventh number: -1 = the left edge of him, 1 = the right; the eighth: how much of him may be missing in the end, in square px). One soft patch as if sprayed:
                                     dense in the middle, thinning out in clouds and single grains, without any line round it. As long as the name is held it grows, a sixteenth of it at once, half after three seconds, all of it after seven;
                                     the grains run along the curve in one stream, richer with the patch, that gathers at its end into a sign (places: x, y, ... 0..65535 in a square of that size);
                                     .sign() sends all of them home: the stream turns round, the patch closes within a second
     .veil(colour, amount)           how far the photo has stepped back into the page
     .still(), .destroy()
   All places are px of the host. A grain is one seed inside his outline: the vertex shader places it, the fragment shader shows the piece of the photo that lies there. So landed grains are the photo itself, at its own sharpness,
   and the change to the photo cannot be seen: first the plate behind them goes, then they go.
   The clock of the gathering counts drawn pictures, 24 ms at most for each: a pause of the computer holds him for a moment, he never jumps.
   How loose a place of him is comes from one function, loose(), for the plate and for the grains, so that nothing shows between them.
   Soft edges: Safari multiplies the colours of a decoded picture by its alpha once more when a strip is cut out of it (a dark line all round him was the result). It is tried out once with a small half clear picture; there a picture goes to the graphics card in one piece. */
(function () {
  "use strict";
  var LAND = 1.98, QUICK = .88, MELT = .78, SLOTS = 8, STEP = 24, SIGN = 700, STREAM = [900, 4600], TILE = 112, HOLD = [.4, 7, 1 / 30, 1.1], EDGE = .72;      // HOLD: a patch begins within .4 s with a thirtieth of itself and has all of it after 7 s, slower towards the end. EDGE: so far from the middle of a patch (1 = where its last speck is) the eye sees something missing

  var LOOSE = [
    "uniform vec4 P[8];uniform vec4 W;uniform vec4 F;uniform vec4 K;uniform vec4 C;uniform vec4 Y;uniform vec4 D[3];uniform vec4 D2[3];",       // pointer samples, wave, front of the wind, timing of the gathering, clock, his top and height, patches that streams come from (x, y, how wide, the size of its clouds), where they go and a number of their own
    "float ha(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",      // without a sine: the same clouds on every graphics card, and in cloudy() below
    "float cloud(vec2 p){p=mat2(.8,.6,-.6,.8)*p;vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+1.),f.x),f.y)-.5;}",
    "vec3 drawn(vec2 p){vec3 r=vec3(0.);for(int i=0;i<3;i++){vec4 k=D[i];if(k.z<=0.)continue;vec2 q=p-k.xy;q.y*=.82;float l=length(q)/k.z;if(l>1.5)continue;",       // how much is missing at a place (0..1) and where it goes: the distance from the middle, bent by large and by small clouds, so that no line can be seen
    "l+=cloud(p/(k.w*.36)+D2[i].z)*.7+cloud(p/3.7)*.4;float f=1.-smoothstep(.08,1.,l);if(f>r.x)r=vec3(f,D2[i].xy);}return r;}",
    "float gone(vec2 p,float f){return f<=0.?0.:smoothstep(.04,.96,f*1.3+(cloud(p/1.3)+.7*cloud(p/2.8+9.))*.55*smoothstep(0.,.2,f));}",      // what a spray can leaves: half clear, in fine specks
    "float melt(float y,float d){return smoothstep(0.,.3,C.y-K.w-d-.1*(1.-y));}",
    "float bare(float y){return 1.-smoothstep(0.,.25,C.y-K.x-K.y*(1.-y)-K.z);}",                          // the place without him goes as soon as most of a row has landed: no hole is left in him when he stands
    "float front(vec2 p){return clamp((F.x-p.y+(sin(p.x*.07+1.3)+sin(p.x*.031+p.y*.05))*F.y*.16)/F.y,0.,1.6);}",
    "vec3 push(vec2 p){float R=C.z,c=0.,w=0.;vec2 s=vec2(0.);",
    "for(int i=0;i<8;i++){vec4 k=P[i];if(k.w<=0.)continue;vec2 d=p-k.xy;float l=length(d)+.01,f=1.-smoothstep(R*.25,R,l);c=max(c,smoothstep(0.,.5,f)*k.w);s+=d/l*f*k.z*smoothstep(0.,R*.3,l);w+=f*abs(k.z);}",
    "s*=R*.56/max(1.,w);",
    "if(W.w>0.){vec2 d=p-W.xy;float l=length(d)+.01,q=(l-W.z)/(C.w*.62),f=exp(-q*q)*W.w;c=max(c,smoothstep(.06,.6,f));s+=d/l*f*C.w*.26;}",
    "return vec3(c,s);}",
    "vec3 loose(vec2 p){vec3 r=push(p);r.x=max(r.x,smoothstep(0.,.4,front(p)));return r;}"].join("");

  var GRAIN_V = ["precision highp float;attribute vec4 a;attribute vec2 b;attribute vec2 o;",
    "uniform vec4 V;uniform vec4 B;uniform vec4 B0;uniform vec2 Y0;uniform vec4 R[16];uniform vec2 H;uniform vec4 Q;uniform vec4 A0;uniform vec4 A1;uniform vec4 N;", LOOSE,       // view, box, box, top and height he comes from, his edges here and there, host size, (mode, dpr, size, from), curve, the patch this stream comes from: middle, width, where on the way it has become one stream
    "varying vec4 v;varying vec4 c;varying vec4 g;",
    "vec2 flow(vec2 p,float t){p*=.012;return vec2(sin(p.y*1.7+t*.8+sin(p.x*1.1+t*.5)*1.3),sin(p.x*1.5-t*.6+cos(p.y*1.3+t*.4)*1.4));}",
    "vec2 way(vec2 p,vec2 q,vec2 r,float e){return mix(mix(p,q,e),mix(q,r,e),e);}",
    "vec2 old(vec2 h,float y){float k=clamp(y*16.-.5,0.,15.),f=floor(k);vec4 r=mix(R[int(f)],R[int(min(f+1.,15.))],k-f);return vec2(mix(r.z,r.w,clamp((h.x-r.x)/max(r.y-r.x,1.),0.,1.)),Y0.x+y*Y0.y);}",
    "void main(){float al,lit=0.,rim=0.,sz=Q.z*(.76+.48*a.z),e=1.,t=C.x;vec2 h=B.xy+a.xy*B.zw,p=h,uv=a.xy,s=h;",
    /* 0: he himself, on the way or landed */
    "if(Q.x<.5){float y=clamp((h.y-Y.x)/Y.y,0.,1.),d=K.x+K.y*(1.-y)+b.x*K.y*.3,dur=K.z*(.8+.4*b.y),u=clamp((C.y-d)/dur,0.,1.),m=melt(y,.34);vec3 L=loose(h);",
    "e=u*u*(3.-2.*u);",
    "if(u<1.){s=mix(o*H,old(h,y),Q.w);vec2 g=h-s;float k=sin(o.x*41.+o.y*23.),n=sin(3.1416*e);p=way(s,s+g*.5+vec2(-g.y,g.x)*(.34*k+.12*sin(o.y*70.))*(1.-.6*Q.w),h,e);",
    "p+=flow(p,t)*n*24.+(vec2(a.w,b.y)-.5)*n*mix(46.,20.,Q.w);}",
    "float land=smoothstep(.86,1.,u),since=C.y-d-dur;lit=1.-smoothstep(-.34,0.,since);if(Q.w>0.)lit=min(lit,.75*sin(3.1416*e));",
    "al=(1.-m)*mix(smoothstep(0.,.14,u)*(.35+.5*a.w),1.,max(land,Q.w));rim=land*(1.-m)*(1.-smoothstep(0.,.16,since));sz*=mix(.62,1.,max(land,Q.w))*(1.+.5*max(smoothstep(0.,.3,since),Q.w*(1.-smoothstep(0.,.25,u))));",
    "if(u>=1.){float g=front(h),w=pow(g,1.5),x=smoothstep(0.,.34,L.x);p+=L.yz*(.06+1.3*a.w*a.w);p+=flow(p,t)*(1.5*x+w*26.);p+=F.zw*w*(.35+1.3*b.x);",
    "al=max(al,x*(1.-smoothstep(.62,1.25,g+(b.y-.5)*.5)));lit=max(lit,max(smoothstep(.12,.7,g)*.85,min(1.,length(L.yz)/C.z)*.5*(.3+a.z)));sz*=mix(1.,mix(.38,.6,smoothstep(0.,.3,g)),x);",
    "vec3 f=drawn(h);if(f.x>0.){float k=smoothstep(.02,.2,f.x)*(1.-smoothstep(.45,.95,f.x))*step(.66,a.z);al=max(al*(1.-gone(h,f.x)),k*(.45+.55*b.y));p+=(f.yz*(1.+11.*a.w*a.w)*(.7+.3*sin(t*1.3+b.x*44.))+flow(p,t)*1.8)*k;sz*=1.-.45*k;}}}",      // round the patch single grains have lifted and hang there for a moment
    /* 1: the breath of his outline: it rises into the air beside him, over him it is never drawn (his dark clothes would look dusty) */
    "else if(Q.x<1.5){float k=fract(t/(4.5+5.*b.x)+b.y),y=(h.y-Y.x)/Y.y;p+=vec2((a.x-.5)*1.1+.25,-.8)*k*(26.+34.*a.z)+flow(p,t)*k*9.;",
    "al=smoothstep(0.,.14,k)*pow(1.-k,1.3)*.62*melt(clamp(y,0.,1.),.34)*(1.-loose(h).x)*(1.-Q.w);lit=.25+.75*k;rim=1.;sz=Q.z*(.6+.3*a.z);}",
    /* 2: more and finer grains where a mouse is, in tiles that lie still. The wind takes them with the rest: without it he came back in flashes under a cursor when he had long left */
    "else if(Q.x<2.5){h=A0.xy+a.xy*A0.z;uv=(h-B.xy)/B.zw;p=h;vec3 L=push(h);float g=front(h),x=smoothstep(.05,.5,L.x)*(1.-smoothstep(.1,.7,g+(b.y-.5)*.3));al=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.?x*(.45+.55*b.y):0.;",
    "p+=L.yz*(.02+1.45*a.w*a.w)+flow(p,t)*2.5*x+F.zw*pow(g,1.5)*(.35+1.3*b.x);lit=min(1.,length(L.yz)/C.z)*.6*(.3+a.z);sz*=.56;}",
    /* 3: a grain that becomes a name */
    "else if(Q.x<3.5){float s=A1.z-a.x*A1.w,n=sin(3.1416*clamp(s,0.,1.));p=way(A0.xy,A0.zw,A1.xy,clamp(s,0.,1.));p+=(vec2(a.w,b.y)-.5)*(2.+n*9.)+flow(p,t)*n*3.;al=step(0.,s)*step(s,1.)*pow(1.-a.x,1.4);lit=1.;sz=1.3+1.3*a.z+1.6*step(a.x,.06);}",
    /* 4: the grains of a sign, each one has its place in it. 5: the stream: a grain from anywhere in the patch, the further from its middle the rarer, slow at first; together they are one stream that opens into the sign; Q.z = how far it has run */
    "else{float k=Q.x<4.5?clamp((A1.w-.46*a.w)/.54,0.,1.):fract(b.y+Q.z*(.8+.4*b.x));e=Q.x<4.5?k*k*(3.-2.*k):k*(.6+.4*k);float n=sin(3.1416*e),r=fract(b.x*61.)*6.2832,m=1.-min(1.,e/N.w);vec2 q=(o-.5)*A1.z,w=N.xy-A0.xy+vec2(cos(r),sin(r)*1.2)*pow(a.w,.62)*N.z*.8;",
    "s=A0.xy+w;p=way(A0.xy,A0.zw+q*.25,A1.xy+q*(Q.x<4.5?1.:.8),e)+flow(A0.xy*.3+q*.6+vec2(k*160.),t)*n*3.*(1.-m)+w*m*m*(1.+.6*(1.-m))+(vec2(a.x,a.y)-.5)*(a.z*a.z*10.*n*(1.-m)+.35);lit=1.;",
    "if(Q.x<4.5){al=smoothstep(0.,.1,k)*mix(.55+.45*a.z,1.,smoothstep(.8,1.,k));sz=mix(1.+1.1*a.z,Q.z,smoothstep(.7,1.,k));}",
    "else{uv=(s-B.xy)/B.zw;float f=A1.w*1.25;al=smoothstep(0.,.02,k)*(1.-smoothstep(.8,1.,k))*(1.-smoothstep(f-.16,f,k))*(.55+.45*a.z);lit=smoothstep(0.,.045,k);sz=.95+1.15*a.z*a.z+.35*m;}}",
    "v=vec4(uv,lit,al);sz*=Q.y;c=vec4(rim,Q.w>0.&&e<1.?e:1.,clamp(1.2/sz,.12,.5),.55+.9*b.x);",
    "sz=max(sz,1.5);g=vec4(sz/(Q.y*B.zw),Q.x>.5&&Q.x<1.5?(p-B.xy)/B.zw:(s-B0.xy)/B0.zw);",
    "gl_PointSize=al>.004?sz:0.;vec2 q=al>.004?(p-V.xy)/V.zw*2.-1.:vec2(9.);gl_Position=vec4(q.x,-q.y,0.,1.);}"].join("");

  var GRAIN_F = ["precision highp float;uniform sampler2D T;uniform sampler2D T0;uniform vec4 Q;uniform vec4 I;uniform vec2 E;varying vec4 v;varying vec4 c;varying vec4 g;",       // I = colour of the light, glow
    "void main(){vec2 at=gl_PointCoord-.5;float s=1.-smoothstep(.5-c.z,.5,length(at)),lit=v.z,al=v.w*s;vec3 k=I.rgb;",
    "if(Q.x<2.5){vec2 q=v.xy+at*g.xy;vec4 t=texture2D(T,q);float ok=smoothstep(.2,.5,t.a);k=t.rgb/max(t.a,.01);",
    "if(c.x>.01){float r=1.-step(.5,min(min(texture2D(T,v.xy+vec2(E.x,0.)).a,texture2D(T,v.xy-vec2(E.x,0.)).a),texture2D(T,v.xy-vec2(0.,E.y)).a));if(Q.x>.5){vec2 w=g.zw+at*g.xy,z=step(vec2(0.),w)*step(w,vec2(1.));ok*=r*(1.-z.x*z.y*smoothstep(.04,.3,texture2D(T,w).a));}else lit=max(lit,r*c.x*I.a*.4);}",
    "if(c.y<1.){vec4 f=texture2D(T0,g.zw+at*g.xy);float m=smoothstep(.25,.75,c.y);k=mix(f.rgb/max(f.a,.01),k,m);ok=mix(smoothstep(.2,.5,f.a),ok,m);}",
    "al*=ok;}else if(Q.x>4.5){vec4 t=texture2D(T,clamp(v.xy,0.,1.));float o=smoothstep(.2,.5,t.a);k=mix(I.rgb,t.rgb/max(t.a,.01),o);al*=max(o,v.z);}if(al<.004)discard;",
    "k=mix(k,I.rgb*mix(c.w,1.,I.a),lit);gl_FragColor=vec4(k*al,al*(1.-I.a*lit));}"].join("");

  var PLATE_V = "precision highp float;attribute vec4 a;uniform vec4 V;uniform vec4 B;varying vec2 v;varying vec2 h;void main(){v=a.xy;h=B.xy+a.xy*B.zw;vec2 q=(h-V.xy)/V.zw*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}";
  var PLATE_F = ["precision highp float;uniform sampler2D T;uniform vec4 G;varying vec2 v;varying vec2 h;", LOOSE,
    "void main(){vec4 t=texture2D(T,v);if(t.a<.004)discard;float k=max(max(bare(clamp((h.y-Y.x)/Y.y,0.,1.)),loose(h).x),gone(h,drawn(h).x));t.rgb=mix(t.rgb,G.rgb*t.a,G.a);gl_FragColor=t*k;}"].join("");

  /* no graphics card: the processor would draw every grain and the page would wait for it. The flag failIfMajorPerformanceCaveat does not tell in Chrome 151, the name does */
  function software(gl) {
    var name = gl.getParameter(gl.RENDERER), x = /^WebKit WebGL/.test(name) && gl.getExtension("WEBGL_debug_renderer_info");
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : name);
  }

  YK.dust = function (opt) {
    var canvas = document.createElement("canvas"), how = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
    var gl = window.createImageBitmap && (canvas.getContext("webgl2", how) || canvas.getContext("webgl", how)), two = !!(gl && gl.fenceSync);
    if (!gl || software(gl) && !opt.fixed && !opt.keep) return null;
    canvas.className = "dust"; canvas.setAttribute("aria-hidden", "true");
    var ph = null, from = null, grain, plate, corners, cloud, lights, lit = 0, share = 1, raf = 0, last = 0, seen = true, dead = false, warmed = false;
    var clock = 0, hold = 0, begun = 0, stopped = null, on = false, gathering = false, told = true, quick = false, rel = 0, relTo = 0, pts = [], cur = null, wave = null, R = 0, speed = 0, flights = [], signs = [], veil = [0, 0, 0, 0], veilTo = 0, slow = 0, n = 0, bad = 0, late = 0;

    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
      ["a", "b", "o"].forEach(function (name, i) { gl.bindAttribLocation(p, i, name); });
      gl.linkProgram(p); return { p: p, u: {} };
    }
    function names(x) {                                                   // asked once, after the linking: this is what makes a page wait
      if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) return false;
      for (var i = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i--;) { var q = gl.getActiveUniform(x.p, i).name; x.u[q.replace("[0]", "")] = gl.getUniformLocation(x.p, q); }
      return true;
    }
    function buffer(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }

    /* ---------- heavy work in small pieces: 5 ms in one picture of the screen, then the page has its turn ---------- */
    var jobs = [], working = false;
    function work() { var t = performance.now(); if (dead) return; do jobs.shift()(); while (jobs.length && performance.now() - t < 5); working = jobs.length > 0; if (working) requestAnimationFrame(work); }
    function job(fn) { return new Promise(function (ok, no) { jobs.push(function () { try { ok(fn()); } catch (e) { no(e); } }); if (!working) { working = true; requestAnimationFrame(work); } }); }

    /* ---------- pictures: decoded beside the page, sent to the graphics card in strips. One texture for one address: a new size of the window needs no second copy ---------- */
    var texs = {}, STRIP = 384, PRE = { premultiplyAlpha: "premultiply" }, HALF = "UklGRh4AAABXRUJQVlA4TBEAAAAvA8AAEAfQ//73v4CBiOh/AAA=";      // HALF: 4 x 4, white, alpha 128
    function cut(im, y, h) { return createImageBitmap(im, 0, y, im.width, h, PRE); }
    /* the same road as every picture takes (file, bitmap, strip, texture), then one point is read back: 128 is right, 64 = the cut has multiplied once more */
    var whole = createImageBitmap(new Blob([Uint8Array.from(atob(HALF), function (c) { return c.charCodeAt(0); })], { type: "image/webp" }), PRE).then(function (im) { return cut(im, 0, 2); }).then(function (part) {
      return job(function () {
        var tex = gl.createTexture(), fb = gl.createFramebuffer(), px = new Uint8Array(4); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, part); if (part.close) part.close();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fb); gl.deleteTexture(tex); return Math.abs(px[0] - 128) > 16;
      });
    }).catch(function () { return true; });
    function texture(url) {
      if (texs[url]) return texs[url];
      return texs[url] = fetch(url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); }).then(function (b) { return Promise.all([createImageBitmap(b, PRE), whole]); }).then(function (r) {
        var im = r[0], t = { w: im.width, h: im.height, tex: null, im: im }, rows = [];
        for (var y = 0; y < im.height && !r[1]; y += STRIP) rows.push(y);
        return Promise.all(r[1] ? rows.push(0) && [im] : rows.map(function (y) { return cut(im, y, Math.min(STRIP, im.height - y)); })).then(function (parts) {
          job(function () {
            t.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, im.width, im.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            ["WRAP_S", "WRAP_T", "MIN_FILTER", "MAG_FILTER"].forEach(function (k, i) { gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], i < 2 ? gl.CLAMP_TO_EDGE : i === 2 && two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); });
          });
          parts.forEach(function (part, i) { job(function () { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rows[i], gl.RGBA, gl.UNSIGNED_BYTE, part); if (part.close && part !== im) part.close(); }); });
          return job(function () { if (two) { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); } return t; });
        });
      }).catch(function (e) { delete texs[url]; throw e; });
    }
    function outline(t) {                                                 // where he is, 96 cells wide: only there a seed is sown
      var c = document.createElement("canvas"), w = c.width = 96, h = c.height = Math.round(96 * t.h / t.w), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(t.im, 0, 0, w, h);
      if (t.im.close) t.im.close(); t.im = null; return { w: w, h: h, a: x.getImageData(0, 0, w, h).data };
    }
    /* the seeds lie evenly (a golden sequence), so any first part of them covers him evenly too: fewer grains on a slow phone need no new buffer */
    var rnd = YK.rnd(20261223), sown = {};
    function sow(key, total, mask) {
      if (sown[key]) return sown[key];
      var s = new Uint16Array(total * 6), i = 0, k = 0, out;
      function some() {
        for (var end = Math.min(total, k + 15000); k < end; i++) {
          var x = (.5 + i * .7548776662466927 + rnd() * .003) % 1, y = (.5 + i * .5698402909980532 + rnd() * .002) % 1;
          if (mask && mask.a[((y * mask.h | 0) * mask.w + (x * mask.w | 0)) * 4 + 3] < 24) continue;
          var q = 6 * k++; s[q] = x * 65535; s[q + 1] = y * 65535; for (var j = 2; j < 6; j++) s[q + j] = rnd() * 65535;
        }
        return k < total ? job(some) : job(function () { return { b: buffer(s), n: total }; });
      }
      return out = sown[key] = job(some);
    }
    function shine(p) {
      var L = p.lights, s = new Uint16Array(p.land * 2), m = L.length / 2;
      for (var i = 0; i < p.land; i++) { var k = (rnd() * m | 0) * 2; for (var j = 0; j < 2; j++) s[2 * i + j] = Math.min(1, Math.max(0, L[k + j] + (rnd() - .5) * .012)) * 65535; }
      if (lights) gl.deleteBuffer(lights); lights = buffer(s); lit = p.land;
    }

    /* ---------- start: the shaders are compiled beside the page, the page asks only when they are done ---------- */
    grain = program(GRAIN_V, GRAIN_F); plate = program(PLATE_V, PLATE_F);
    var par = gl.getExtension("KHR_parallel_shader_compile"), tries = 0;
    var built = new Promise(function (ok, no) {
      (function poll() {
        if (dead) return;
        if (par ? tries++ < 500 && ![grain, plate].every(function (x) { return gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR); }) : !tries++) { setTimeout(poll, 12); return; }
        if (!names(grain) || !names(plate)) { fail(); no(new Error("grains")); return; }
        corners = buffer(new Uint16Array([0, 0, 65535, 0, 0, 65535, 65535, 65535])); ok();
      })();
    });
    function fail() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); canvas.remove(); opt.fail(); }
    canvas.addEventListener("webglcontextlost", fail);

    function now() { return performance.now() / 1000; }
    function T() { return stopped != null ? stopped : gathering ? clock : 99; }
    function timing() { return quick ? [0, .22, .5, QUICK] : [.02, .62, .95, LAND]; }

    /* ---------- one picture ---------- */
    function common(x, t) {
      gl.useProgram(x.p); var u = x.u, k = timing(), arr = new Float32Array(SLOTS * 4), at = now();
      pts = pts.filter(function (q) { return q === cur || at - q.t < 1; });
      pts.slice(-SLOTS).forEach(function (q, i) {                         // let go: they swing a little past their place and settle
        var on = Math.min(1, (at - q.born) / .17); on = on * on * (3 - 2 * on);
        var age = q === cur ? 0 : at - q.t, back = Math.min(1, Math.max(0, (age - .46) / .5));
        arr.set([q.x, q.y, on * Math.exp(-4.2 * age) * Math.cos(6 * age), on * (1 - back * back * (3 - 2 * back))], i * 4);
      });
      gl.uniform4fv(u.P, arr);
      if (wave) { var w = (at - wave.t) / wave.d; gl.uniform4f(u.W, wave.x, wave.y, w * wave.r - ph.wave * .5, w >= 1 ? 0 : Math.min(1, (1 - w) * 4)); } else gl.uniform4f(u.W, 0, 0, 0, 0);
      var tall = ph.bottom - ph.top, soft = tall * .34;
      gl.uniform4f(u.F, rel > .001 ? ph.top - soft * .2 + rel * (tall + soft * 2.1) : ph.top - 1e4, soft, tall * .3, -tall * .17);
      gl.uniform4fv(u.K, k); gl.uniform4f(u.C, stopped != null ? stopped + 3 : at % 3600, t, R || ph.reach[0], ph.wave);
      gl.uniform4f(u.Y, ph.top, tall, 0, 0); gl.uniform4fv(u.V, ph.view); gl.uniform4fv(u.B, ph.box);
      var D = new Float32Array(12), D2 = new Float32Array(12);              // the three patches that take the most from him
      signs.filter(function (s) { return s && s.m > 0; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 3).forEach(function (s, i) {
        var c = s.c, x = c[2] - c[0], y = c[3] - c[1], l = Math.hypot(x, y) || 1; D.set([spot(s).x, s.at.y, wide(s, s.m), s.at.w], i * 4); D2.set([x / l, y / l, c[1] % 97, 0], i * 4);
      });
      gl.uniform4fv(u.D, D); gl.uniform4fv(u.D2, D2);
      return u;
    }
    function feed(seeds, places) {
      [0, 1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); });
      gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 12, 0); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 12, 8);
      gl.bindBuffer(gl.ARRAY_BUFFER, places); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 0, 0);
    }
    /* a stream has more grains than a sign has places: the others run to its middle. With fewer places than grains in the buffer Safari does not draw the stream at all (Chrome puts zeros there: the upper left corner of the sign) */
    function enough(places) { var s = new Uint16Array(2 * STREAM[1]).fill(32768); s.set(places); return s; }
    function solid(x, y) {                                                // how much of him is at this place, 0..1
      var m = ph.mask, u = (x - ph.box[0]) / ph.box[2] * m.w - .5, v = (y - ph.box[1]) / ph.box[3] * m.h - .5, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j;
      function at(x, y) { return x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.a[(y * m.w + x) * 4 + 3] / 255; }
      return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
    }
    function ha(x, y) { var a = x * .1031, b = y * .1031, c, k; a -= Math.floor(a); b -= Math.floor(b); k = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); c = (a + b + 2 * k) * (a + k); return c - Math.floor(c); }
    function cloudy(x, y) { var u = .8 * x - .6 * y, v = .6 * x + .8 * y, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return (ha(i, j) * (1 - f) + ha(i + 1, j) * f) * (1 - g) + (ha(i, j + 1) * (1 - f) + ha(i + 1, j + 1) * f) * g - .5; }
    /* a patch: its middle lies a little inside his outline. For every place of him round it: how wide the patch is when this place goes, with the clouds of drawn(), sorted. So the width follows from how much is to be missing, at a shoulder as well as at a hand */
    function spot(s) {
      if (s.at) return s.at; var c = s.c, r = Math.sqrt(c[7] / Math.PI), x = c[0] - c[6] * r * .42, y = c[1], far = [], seed = c[1] % 97, w = r * 2;
      if (ph.mask) for (var i = -r * 2.6; i <= r * 2.6; i += 2) for (var j = -r * 2.6; j <= r * 2.6; j += 2) if (solid(x + i, y + j) >= .5) far.push(Math.hypot(i, j * .82) / Math.max(.1, EDGE - cloudy((x + i) / (w * .36) + seed, (y + j) / (w * .36) + seed) * .7 - cloudy((x + i) / 3.7, (y + j) / 3.7) * .4));
      return s.at = { x: x, y: y, far: far.sort(function (a, b) { return a - b; }), r: r, w: w };
    }
    function wide(s, m) { var f = spot(s).far, n = m * s.c[7] / 4, i = Math.floor(n); return m > 0 ? i + 1 < f.length ? f[i] + (f[i + 1] - f[i]) * (n - i) : s.at.r * Math.sqrt(m) / EDGE : 0; }
    /* how much of a patch is there after so many seconds, and the other way round: a name that is chosen again goes on from where its patch is */
    function grown(h) { return h < HOLD[0] ? HOLD[2] * h / HOLD[0] : HOLD[2] + (1 - HOLD[2]) * (1 - Math.pow(1 - Math.min(1, (h - HOLD[0]) / (HOLD[1] - HOLD[0])), HOLD[3])); }
    function since(m) { return m < HOLD[2] ? HOLD[0] * m / HOLD[2] : HOLD[0] + (HOLD[1] - HOLD[0]) * (1 - Math.pow(1 - (m - HOLD[2]) / (1 - HOLD[2]), 1 / HOLD[3])); }
    function alive(s) { return s && (s.g > 0 || s.m > 0); }
    function resting() { return T() >= timing()[3] + MELT; }
    function left() { return rel === 1 && relTo === 1 && !gathering; }      // he has gone with the wind: the place without him stands there, no grain is drawn, no hand wakes one
    function draw(all) {                                                  // all: every kind of grain, for the warm-up
      var t = T(), u, at = now(), busy = all || !resting() || pts.length || wave || rel > .001 || signs.some(alive), many = Math.round(ph.land * share);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      if (busy) {
        u = common(plate, t); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, true, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, ph.tPlate); gl.uniform1i(u.T, 0); gl.uniform4fv(u.G, veil); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (left() && !all && !signs.some(alive) && !flights.some(function (f) { return f && at - f.t < f.d * 1.5; })) return busy;
      u = common(grain, t); feed(ph.seeds, lights);
      gl.bindTexture(gl.TEXTURE_2D, ph.tHim); gl.uniform1i(u.T, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (from || ph).tHim); gl.uniform1i(u.T0, 1); gl.activeTexture(gl.TEXTURE0);
      var src = from || ph, dx = src.dx || 0, dy = src.dy || 0, d = canvas.width / ph.view[2], area = ph.fill * ph.box[2] * ph.box[3], size = Math.min(ph.grain[1] / Math.sqrt(share), Math.max(ph.grain[0], Math.sqrt(area / many) * 2.1)), edges = new Float32Array(64), i, q;
      for (i = 0; i < 16; i++) edges.set([ph.rows[2 * i], ph.rows[2 * i + 1], src.rows[2 * i] + dx, src.rows[2 * i + 1] + dx], i * 4);
      gl.uniform4fv(u.R, edges); gl.uniform2f(u.Y0, src.top + dy, src.bottom - src.top);
      gl.uniform4f(u.B0, src.box[0] + dx, src.box[1] + dy, src.box[2], src.box[3]); gl.uniform2fv(u.H, ph.size); gl.uniform2f(u.E, 3.5 / ph.box[2], 3.5 / ph.box[3]);
      gl.uniform4fv(u.I, ph.light.concat(ph.glow));
      if (busy) { gl.uniform4f(u.Q, 0, d, size, from && t < 90 ? 1 : 0); gl.drawArrays(gl.POINTS, 0, many); }
      if (all || t > timing()[3] + .3 && rel < .5) { gl.uniform4f(u.Q, 1, d, Math.min(size, 2.2), all ? 0 : Math.max(0, rel * 2 - .2) / .8); gl.drawArrays(gl.POINTS, 0, Math.round(Math.min(many, 4200))); }
      gl.uniform4f(u.Q, 3, d, 1, 0);
      flights.forEach(function (f, i) {
        var x = f ? stopped != null ? 9 : (at - f.t) / f.d : 9, e; if (x <= 0 || x >= 1.5) return;
        gl.uniform4fv(u.A0, f.c.slice(0, 4)); e = Math.min(1, x); e = 1 - Math.pow(1 - e, 2.4) + Math.max(0, x - 1) * .7; if (f.back) e = 1 - e; gl.uniform4f(u.A1, f.c[4], f.c[5], f.back ? e + .22 * (1 - x) : e, .34); gl.drawArrays(gl.POINTS, 300 + i * 48, 48);
      });
      if (all || pts.length) {
        var r = R || ph.reach[0], box = all ? [ph.box[0], ph.box[1], ph.box[0] + 1, ph.box[1] + 1] : [1e5, 1e5, -1e5, -1e5], x, y;
        pts.forEach(function (q) { box = [Math.min(box[0], q.x - r), Math.min(box[1], q.y - r), Math.max(box[2], q.x + r), Math.max(box[3], q.y + r)]; });
        feed(cloud.b, cloud.b); gl.uniform4f(u.Q, 2, d, size, 0); q = Math.round(Math.min(cloud.n, TILE * TILE * many / area * share));
        for (x = Math.floor(Math.max(box[0], ph.box[0]) / TILE); x * TILE < Math.min(box[2], ph.box[0] + ph.box[2]); x++) for (y = Math.floor(Math.max(box[1], ph.top) / TILE); y * TILE < Math.min(box[3], ph.bottom); y++) { gl.uniform4f(u.A0, x * TILE, y * TILE, TILE, 0); gl.drawArrays(gl.POINTS, 0, q); }
      }
      signs.forEach(function (s) {
        if (!s || s.g <= .001 && !all) return;
        feed(cloud.b, s.b); gl.uniform4fv(u.A0, s.c.slice(0, 4)); gl.uniform4f(u.A1, s.c[4], s.c[5], s.size, s.g);
        var l = Math.hypot(s.c[4] - s.c[0], s.c[5] - s.c[1]), w = wide(s, Math.max(s.m, HOLD[2])); gl.uniform4f(u.N, s.at.x, s.at.y, w, Math.min(.55, (w * 1.3 + 20) / l));
        gl.uniform4f(u.Q, 5, d, s.run, 0); gl.drawArrays(gl.POINTS, 0, Math.round(Math.min(STREAM[1], Math.max(STREAM[0], l * 17)) * (.45 + .55 * Math.sqrt(s.m)) * Math.max(.5, share)));
        gl.uniform4f(u.Q, 4, d, s.size > 28 ? 1.5 : 1.35, 0); gl.drawArrays(gl.POINTS, 0, SIGN);
      });
      return busy;
    }

    /* ---------- the clock ---------- */
    function frame(ms) {
      raf = 0; if (dead || !on || !seen || !YK.motionOn() && !opt.fixed) return;
      var gap = Math.max(0, ms - last), moving = Math.abs(relTo - rel) > .002 || !resting() || pts.length || wave || flights.some(function (f) { return f && now() - f.t < f.d * 1.6; }) || signs.some(alive) || Math.abs(veilTo - veil[3]) > .01;
      if (!moving && gap < 31 && !opt.fixed) { raf = requestAnimationFrame(frame); return; }        // at rest half the pictures are enough
      last = ms; var step = Math.min(1, gap / 1000 * 11), sec = Math.min(gap, 50) / 1000;
      if (gathering) { if (hold > 0) hold = gap < STEP ? hold - 1 : ms - begun < 700 ? 2 : 0; else clock += Math.min(gap, STEP) / 1000; if (ms - begun > 9000) clock = 99; }
      rel += Math.max(-1.7 * sec, Math.min(1.7 * sec, (relTo - rel) * step)); if (Math.abs(relTo - rel) < .001) rel = relTo; if (left()) { pts = []; cur = wave = null; } veil[3] += (veilTo - veil[3]) * step * .8;
      signs.forEach(function (s, i) {
        if (!s) return; s.g = opt.fixed ? s.to : Math.min(1, Math.max(0, s.g + (s.to ? sec / 1.05 : -sec / .62))); s.run += sec * (s.to ? .46 : -1.15);
        var real = Math.min(gap, 250) / 1000; if (opt.fixed) s.m = s.to && grown(opt.held() == null ? HOLD[1] : opt.held()); else if (s.to) s.m = grown(since(s.m) + real); else s.m = Math.max(0, s.m - real * (.5 + 1.4 * s.m));      // by the clock, not by the pictures
        if (!alive(s) && !s.to) { gl.deleteBuffer(s.b); signs[i] = null; }
      });
      speed *= Math.pow(.02, sec); if (ph.reach) R += (ph.reach[0] + (ph.reach[1] - ph.reach[0]) * Math.min(1, speed / 1100) - R) * Math.min(1, sec * 9);
      if (wave && now() - wave.t > wave.d) wave = null;
      if (gathering && !told && T() >= timing()[3]) { told = true; opt.here(); }
      if (gathering && resting()) { gathering = false; from = null; }
      /* no graphics card: three pictures in a row over a tenth of a second, together 0.7 s or more, and the photo stands. One long pause (another tab, a busy page) does not count */
      if (gap > 100) { late += Math.min(gap, 400); if (++bad > 2 && late > 700 && !opt.fixed && !opt.keep) { fail(); return; } } else bad = late = 0;
      if (draw() && moving && !opt.fixed && !opt.keep && gap < 400) {      // too slow: fewer and larger grains; still too slow: the photo stands
        slow += gap; if (++n >= 24) { if (slow / n > 24) { if (share > .3) share *= slow / n > 70 ? .45 : .72; else if (slow / n > 70) { fail(); return; } } slow = n = 0; }
      }
      if (!opt.fixed && !(left() && !moving)) raf = requestAnimationFrame(frame);                 // a frozen picture is drawn once, and so is the place he has left
    }
    function kick() { if (!raf && !dead && on && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    var io = new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; kick(); });
    YK.onMotion(function () { kick(); }); document.addEventListener("visibilitychange", function () { kick(); });

    /* every kind of grain is drawn once and wiped before anybody sees it: Windows compiles a shader at its first use. Then the same picture is timed on this graphics card and the number of grains follows from it */
    function warm() {
      if (warmed) return Promise.resolve(); warmed = true;
      var best = 1e9, was = stopped, trial = [{ c: [0, 0, 1, 1, 2, 2, 1, 1200], at: { x: 0, y: 0, far: [], r: 20, w: 40 }, g: .5, m: .5, to: 1, size: 40, run: 0, b: cloud.b }];
      function round(left) {
        return new Promise(function (ok) { requestAnimationFrame(function () {
          var t = performance.now(), keep = signs, sync = null, px = new Uint8Array(4); if (dead) return;
          signs = trial; stopped = 1.1; draw(left > 2); if (two) sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          gl.clear(gl.COLOR_BUFFER_BIT); gl.flush(); signs = keep; stopped = was;
          (function wait() {
            if (dead) return; var ms = performance.now() - t;
            if (sync && ms < 1500 && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) { setTimeout(wait, 0); return; }
            if (left < 3) best = Math.min(best, ms); ok(left);
          })();
        }); }).then(function (k) { return k > 1 ? round(k - 1) : null; });
      }
      return round(opt.fixed ? 1 : 3).then(function () { if (!opt.fixed && !opt.keep && best > 10) share = Math.max(.3, 10 / best); });
    }

    var api = {
      load: function (plate, him) { return Promise.all([plate && texture(plate), texture(him)]); },
      ready: function (p) {
        return Promise.all([built, api.load(p.plate, p.him)]).then(function (r) {
          p.tPlate = r[1][0].tex; p.tHim = r[1][1].tex; var t = r[1][1], key = p.him + p.land; p.mask = t.mask = t.mask || outline(t); if (r[1][0].im && r[1][0].im.close) { r[1][0].im.close(); r[1][0].im = null; }
          return Promise.all([sow(key, p.land, t.mask), cloud || sow("cloud", 14000), job(function () { if (lit !== p.land || p.lights.length) shine(p); })]);
        }).then(function (r) { p.seeds = r[0].b; cloud = r[1].b ? r[1] : cloud; if (warmed) return null; api.to(p); return warm(); });
      },
      to: function (p) {
        if (dead) return api;
        if (!p.seeds && ph) ["tPlate", "tHim", "seeds", "mask"].forEach(function (k) { p[k] = ph[k]; });      // the same photo at another size
        ph = p; ph.light = p.light || (p.glow ? [1, .84, .52] : [.2, .21, .23]); R = R || ph.reach[0];
        var d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (p.view[2] * p.view[3]))), w = Math.round(p.view[2] * d), h = Math.round(p.view[3] * d), over = p.host.querySelector("[data-over]");
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        ["left", "top", "width", "height"].forEach(function (k, i) { canvas.style[k] = p.view[i] + "px"; });
        if (canvas.parentNode !== p.host) { p.host.insertBefore(canvas, over ? over.nextSibling : null); io.disconnect(); io.observe(p.host); }
        kick(); return api;
      },
      gather: function (o) {
        from = o.from; quick = !!o.quick; stopped = o.at; on = gathering = true; told = false; clock = 0; hold = quick ? 0 : 2; begun = performance.now(); pts = []; cur = wave = null;
        draw(); if (raf) cancelAnimationFrame(raf); raf = 0; kick(); return api;          // the first picture stands before anything else on the page changes
      },
      here: function () { on = true; gathering = false; stopped = null; from = null; told = true; opt.here(); draw(); kick(); },
      release: function (r) { relTo = Math.min(1, Math.max(0, r)); if (opt.fixed) rel = relTo; kick(); },
      point: function (x, y) {
        var at = now();
        if (x == null) { if (cur) { cur.t = at; cur = null; } return; }
        if (T() < timing()[3] + .3 || relTo > .92) return;
        if (cur) speed = Math.max(speed, Math.min(1600, Math.hypot(x - cur.x, y - cur.y) / Math.max(.004, at - cur.at)) * .7);
        if (cur && Math.hypot(x - cur.dx, y - cur.dy) > R * .42) { pts.splice(-1, 0, { x: cur.x, y: cur.y, born: cur.born, t: at }); cur.dx = x; cur.dy = y; if (pts.length > SLOTS) pts.shift(); }
        if (!cur) { cur = { born: at, dx: x, dy: y }; pts.push(cur); }
        cur.x = x; cur.y = y; cur.at = at; kick();
      },
      wave: function (x, y) {
        if (T() < timing()[3] + .3 || relTo > .5) return;
        var b = ph.box, r = Math.hypot(Math.max(x - b[0], b[0] + b[2] - x), Math.max(y - ph.top, ph.bottom - y)) + ph.wave * 1.6;      // to the far corner of him
        wave = { x: x, y: y, t: now(), r: r, d: Math.min(1.25, .5 + r / 900) }; kick(); return true;
      },
      fly: function (i, c, delay, back) { flights[i] = c && { c: c, t: now() + (delay || 0), d: .72, back: !!back }; kick(); },
      sign: function (i, c, size, places) {                               // all others go home, each from where it is
        signs.forEach(function (s, k) { if (s) s.to = k === i ? 1 : 0; });
        if (i == null || dead) { kick(); return; }
        var s = signs[i] || (signs[i] = { g: 0, m: 0, to: 1, run: 0, b: buffer(enough(places)) }); s.c = c; s.size = size; s.at = null; kick();
      },
      edge: function (y, side) {
        if (dead || !ph || !ph.mask) return;
        for (var x = side < 0 ? ph.box[0] : ph.box[0] + ph.box[2], n = Math.ceil(ph.box[2]); n--; x -= side) if (solid(x, y) >= .5) return x;
      },
      veil: function (rgb, k) { veil = rgb.concat(opt.fixed ? k : veil[3]); veilTo = k; kick(); },
      still: function () { if (dead || !ph) return; on = gathering = false; stopped = null; from = null; pts = []; cur = wave = null; flights = []; signs = []; rel = relTo = 0; gl.clear(gl.COLOR_BUFFER_BIT); if (raf) cancelAnimationFrame(raf); raf = 0; },
      destroy: function () { io.disconnect(); fail(); }
    };
    return api;
  };
})();
