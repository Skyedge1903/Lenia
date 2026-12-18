// Density and fading history share one RG texture. Only display data is quantized.
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 uv=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D field;
uniform float n, trail;
uniform bool spectral;
// Cubic B-spline reconstruction with four hardware bilinear samples.
vec2 smoothField(vec2 p){
 vec2 x=p*n-.5,f=fract(x),g=1.-f;
 vec2 a=g*g*g/6.,d=f*f*f/6.;
 vec2 b=(4.-6.*f*f+3.*f*f*f)/6.,c=(4.-6.*g*g+3.*g*g*g)/6.;
 vec2 l=(floor(x)-.5+b/(a+b))/n,h=(floor(x)+1.5+d/(c+d))/n;
 return mix(mix(texture(field,l).rg,texture(field,vec2(h.x,l.y)).rg,c.x+d.x),
 mix(texture(field,vec2(l.x,h.y)).rg,texture(field,h).rg,c.x+d.x),c.y+d.y);
}
void main(){
 vec2 value=smoothField(uv);
 float v=value.r;

 float halo=0.;
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 vec2 o=vec2(cos(a),sin(a))/n;
 halo+=texture(field,uv+o*3.).r+.55*texture(field,uv+o*6.).r;
 }
 halo*=.081;
 vec2 grad=vec2(dFdx(v),dFdy(v))/max(.0001,dFdx(uv.x)*n);
 float rim=length(grad);
 vec3 normal=normalize(vec3(grad*5.,1.));
 float shine=pow(max(0.,dot(normal,normalize(vec3(.48,-.56,.75)))),12.);
 vec3 ink=mix(vec3(.18,.06,.65),vec3(.53,.27,.99),smoothstep(.0,.48,v));
 ink=mix(ink,vec3(.26,.86,.98),smoothstep(.43,.88,v));
 ink=mix(ink,vec3(.90,.99,1.),smoothstep(.86,1.,v));
 if(spectral)ink=.56+.44*cos(6.283*(vec3(.65,.32,.03)+v*.97));
 float history=trail*max(0.,value.g-v);
 vec3 light=vec3(.25,.095,.64)*(halo*.5+history*.86)+ink*smoothstep(.0,.086,v)+vec3(.85,.60,.97)*(rim*.67+shine*min(v*3.,1.)*.58);
 color=vec4(light,clamp(halo*.62+history*.4+smoothstep(.0,.09,v),0.,1.));
}`;
function shader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(s));
  return s;
}
export function renderer(canvas) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) return cpu(canvas);
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const loc = (name) => gl.getUniformLocation(program, name),
    size = loc("n"),
    trail = loc("trail"),
    spectral = loc("spectral");
  let last = 0;
  return function draw({ n, pixels }, history, rainbow) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (n !== last) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RG8,
        n,
        n,
        0,
        gl.RG,
        gl.UNSIGNED_BYTE,
        null,
      );
      last = n;
    }
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      n,
      n,
      gl.RG,
      gl.UNSIGNED_BYTE,
      pixels,
    );
    gl.uniform1f(size, n);
    gl.uniform1f(trail, history);
    gl.uniform1i(spectral, +rainbow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
function cpu(canvas) {
  const ctx = canvas.getContext("2d"),
    buf = document.createElement("canvas"),
    b = buf.getContext("2d");
  let img;
  return ({ n, pixels }, history, rainbow) => {
    if (buf.width !== n) {
      buf.width = buf.height = n;
      img = b.createImageData(n, n);
    }
    for (let i = 0; i < n * n; i++) {
      const v = pixels[2 * i] / 255,
        m = pixels[2 * i + 1] / 255;
      for (let j = 0; j < 3; j++)
        img.data[4 * i + j] = rainbow
          ? 143 + 112 * Math.cos(6.283 * ([0.65, 0.32, 0.03][j] + v * 0.97))
          : [95 + 160 * v, 27 + 225 * v, 250][j];
      img.data[4 * i + 3] = 255 * Math.min(1, 4 * v + 0.3 * history * m);
    }
    b.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(buf, 0, 0, canvas.width, canvas.height);
  };
}
