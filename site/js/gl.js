// WebGL2 for the 3D scenes, or null where there's no graphics card and the pictures do better. ?gl or ?test draws anyway.
export const webgl2 = (cv, o) => {
  const gl = cv.getContext('webgl2', { powerPreference: 'high-performance', ...o }); if (!gl || /[?&](gl|test)\b/.test(location.search)) return gl;
  const e = gl.getExtension('WEBGL_debug_renderer_info'), name = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  return gl;
};
