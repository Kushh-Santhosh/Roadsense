'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Lightweight custom WebGL wet-asphalt + orange road-line shader (<4KB).
 * Pauses automatically when scrolled off-screen; falls back to CSS gradient
 * when WebGL is unavailable or prefers-reduced-motion is enabled.
 */
export function AsphaltShader({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;

    const vsSrc = `
      attribute vec2 p;
      void main(){ gl_Position = vec4(p, 0.0, 1.0); }
    `;
    const fsSrc = `
      precision mediump float;
      uniform float t;
      uniform vec2 r;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 uv = gl_FragCoord.xy / r;
        float rain = smoothstep(0.975, 1.0, hash(vec2(floor(uv.x * 260.0), floor((uv.y + t * 0.65) * 18.0))));
        vec3 base = mix(vec3(0.05, 0.09, 0.14), vec3(0.08, 0.145, 0.21), uv.y);
        float center = abs(uv.x - (0.5 + sin(uv.y * 2.2) * 0.08));
        float roadLine = smoothstep(0.008, 0.001, center) * smoothstep(0.0, 0.6, fract(uv.y * 6.0 - t * 0.45));
        vec3 col = base + rain * vec3(0.28, 0.36, 0.46) * 0.35 + roadLine * vec3(0.95, 0.55, 0.16) * 0.55;
        gl_FragColor = vec4(col, 0.32);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const locP = gl.getAttribLocation(prog, 'p');
    const locT = gl.getUniformLocation(prog, 't');
    const locR = gl.getUniformLocation(prog, 'r');

    let running = true;
    let rafId = 0;
    const start = performance.now();

    const observer = new IntersectionObserver(([entry]) => {
      running = Boolean(entry?.isIntersecting);
    });
    observer.observe(canvas);

    const render = (now: number) => {
      if (running) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);
        gl.enableVertexAttribArray(locP);
        gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(locT, (now - start) / 1000);
        gl.uniform2f(locR, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
