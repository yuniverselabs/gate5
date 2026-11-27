import type { ArtScene, Stroke } from "../core/ArtEngine";

const colors: Record<Stroke["layer"], [number, number, number]> = {
  established: [0.773, 0.682, 0.529],
  unresolved: [0.561, 0.682, 0.69],
  relationship: [0.922, 0.82, 0.667],
  flow: [0.443, 0.561, 0.545],
  growth: [0.678, 0.761, 0.616],
  orbital: [0.51, 0.616, 0.627],
  fragment: [0.788, 0.678, 0.514],
  trace: [0.631, 0.545, 0.522],
  light: [0.941, 0.851, 0.678],
};

const vertexSource = `#version 300 es
in vec2 position;
in vec4 color;
out vec4 vColor;
void main() { gl_Position = vec4(position, 0.0, 1.0); vColor = color; }`;
const fragmentSource = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 outColor;
void main() { outColor = vColor; }`;

function shader(gl: WebGL2RenderingContext, type: number, source: string) {
  const result = gl.createShader(type);
  if (!result) return null;
  gl.shaderSource(result, source);
  gl.compileShader(result);
  if (gl.getShaderParameter(result, gl.COMPILE_STATUS)) return result;
  gl.deleteShader(result);
  return null;
}

/** Returns false if WebGL2 is unavailable; the caller can then use Canvas 2D. */
export function renderWebGL2(
  canvas: HTMLCanvasElement,
  scene: ArtScene,
  phase = 0,
): boolean {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!gl || gl.isContextLost()) return false;
  const vertex = shader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return false;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return false;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return false;
  }
  const values: number[] = [];
  scene.strokes.forEach((stroke, strokeIndex) => {
    const color = colors[stroke.layer];
    const drift =
      stroke.layer === "flow" || stroke.layer === "light"
        ? Math.sin(phase + strokeIndex * 0.7) * 0.003
        : 0;
    for (let i = 1; i < stroke.points.length; i++) {
      for (const point of [stroke.points[i - 1], stroke.points[i]]) {
        values.push(
          point.x * 2 - 1,
          1 - (point.y + drift) * 2,
          ...color,
          stroke.opacity,
        );
      }
    }
  });
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return false;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0.067, 0.114, 0.125, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
  const stride = 6 * Float32Array.BYTES_PER_ELEMENT;
  const position = gl.getAttribLocation(program, "position");
  const color = gl.getAttribLocation(program, "color");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(color);
  gl.vertexAttribPointer(
    color,
    4,
    gl.FLOAT,
    false,
    stride,
    2 * Float32Array.BYTES_PER_ELEMENT,
  );
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.LINES, 0, values.length / 6);
  gl.disableVertexAttribArray(position);
  gl.disableVertexAttribArray(color);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.deleteBuffer(buffer);
  gl.deleteProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  return true;
}
