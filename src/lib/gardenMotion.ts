import * as THREE from 'three'

// Each lane starts at the nearest real leaf on the forward edge of the tree.
// Touchdown points stay clear of the rocks, lanterns and right-hand stepping stones.
const lanes = [
  [-3.47, 3.12, .48, -4.17, 2.58], [.72, 3.25, .72, 1.91, 2.10],
  [-1.4, 4.74, .39, -.68, 3.85], [1.87, 3.27, .52, 2.35, 1.60],
  [-2.48, 3.24, .74, -2.75, 4.27], [.12, 4.29, .3, -.59, 1.89],
  [2.39, 2.89, .32, 2.26, 4.56], [-3.04, 3.05, .6, -3.77, 1.77],
  [1.24, 4.71, .27, .63, 3.45], [-.86, 4.48, .33, -1.73, 2.7],
  [-2.04, 4.02, .44, -2.91, 2.38], [1.38, 3.46, .74, 2.46, 3.02],
  [-3.29, 3.38, .54, -4.58, 4.78], [-1.67, 4.33, .62, -1.15, 1.91],
  [2.57, 3.03, .27, 2.17, 2.82], [-.31, 4.96, .16, .27, 4.87],
  [-2.39, 3.73, .60, -1.97, 3.49], [.46, 2.78, .62, 1.10, 1.64],
]
const colors = [0xe34414, 0xc62c0d, 0xf48227, 0xc0270c, 0xe6530e, 0xa11a0c]
const spacing = .84
const period = lanes.length * spacing
const { sin, cos, PI } = Math

export function fallingMaples(model: THREE.Object3D, night: THREE.IUniform<number>) {
  let branch: THREE.InstancedMesh | undefined
  model.traverse(o => {
    if (o instanceof THREE.InstancedMesh && o.geometry.hasAttribute('sunlight') &&
        (!branch || branch.count < o.count)) branch = o
  })
  if (!branch) throw new Error('Missing maple canopy')
  const canopy = branch as THREE.InstancedMesh
  model.updateMatrixWorld(true)
  const positions = new THREE.Vector3()
  const matrix = new THREE.Matrix4()
  const leaves = lanes.map(([x,y,z,tx,tz], i) => {
    const target = new THREE.Vector3(x,y,z)
    const start = new THREE.Vector3()
    let best = Infinity
    for (let k = 0; k < canopy.count; k++) {
      canopy.getMatrixAt(k, matrix)
      positions.setFromMatrixPosition(matrix).applyMatrix4(canopy.matrixWorld)
      const d = positions.distanceToSquared(target)
      if (d < best) { best = d; start.copy(positions) }
    }
    return { start, tx, tz, size: .092 + .026 * sin(i * 2.87) ** 2,
      duration: 4.8 + .43 * start.y + .55 * cos(i * 4.7), phase: i * 2.39996 }
  })

  const geometry = canopy.geometry.clone()
  geometry.deleteAttribute('sunlight')
  geometry.deleteAttribute('twilight')
  const material = new THREE.ShaderMaterial({
    uniforms: { night },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 leaf;
      varying vec2 shape;
      uniform float night;
      void main() {
        vec4 world = instanceMatrix * vec4(position,1.);
        vec3 N = normalize(mat3(instanceMatrix) * normal);
        float tilt = dot(N,normalize(vec3(-.68,.64,.32)));
        float lighting = (.45+.85*abs(tilt)) * mix(1.,.57,night);
        leaf = instanceColor * lighting * (.77 + .35*smoothstep(.0,1.9,world.y));
        shape = position.xy;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 leaf;
      varying vec2 shape;
      void main(){
        float vein = 1. - smoothstep(.008,.029,abs(shape.y));
        gl_FragColor = vec4(leaf * (.79+.29*length(shape)+.26*vein),1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, leaves.length)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  leaves.forEach((_, i) => mesh.setColorAt(i,new THREE.Color(colors[i % colors.length])))
  const transform = new THREE.Object3D()
  const impacts = Array.from({ length: 5 }, () => new THREE.Vector3(0,0,-1))

  function update(time: number) {
    let count = 0
    for (let i = 0; i < leaves.length; i++) {
      const { start, tx, tz, duration, size, phase } = leaves[i]
      // Schedule by impact time, so a small number of concurrent wave fronts suffices.
      const age = (time + period - i * spacing + duration) % period
      const wet = age - duration
      const t = Math.min(1, age / duration)
      const swing = age * (2.35 + .31*sin(phase)) + phase
      const envelope = sin(PI*t)
      const roll = 1 - THREE.MathUtils.smoothstep(t,.83,1)
      const drift = Math.max(0, wet)
      const breeze = (.39*sin(swing)+.18*sin(1.6*age + phase*.5)) * envelope
      const glide = t*(.64+.36*t)
      const x = THREE.MathUtils.lerp(start.x,tx,t) + breeze
        + drift*.043*cos(phase) + .046*(sin(drift*.98+phase)-sin(phase))
      const z = THREE.MathUtils.lerp(start.z,tz,t) + envelope*.12*cos(swing)
        + .13*drift+.04*sin(1.2*drift)
      const y = .008 + start.y*(1-glide) + .092*envelope*sin(2*swing)
        + .003*sin(drift*3.8)
      transform.position.set(x,y,z)
      transform.rotation.set(
        -PI/2 + roll*(.72*sin(swing)+.48*cos(2*swing)) + .038*sin(drift*3.4),
        phase + 1.04*age - .91*drift + .31*sin(swing)*roll,
        .96*roll*cos(swing)+.05*sin(drift*2.6), 'YXZ')
      transform.scale.setScalar(size * THREE.MathUtils.smoothstep(age,0,.38)
        * (1-THREE.MathUtils.smoothstep(age,period-2.1,period)))
      transform.updateMatrix()
      mesh.setMatrixAt(i,transform.matrix)
      if (wet >= 0 && wet < 3.65 && count < impacts.length) {
        impacts[count++].set(tx,tz,wet)
      }
    }
    for (;count < impacts.length;count++) impacts[count].z = -1
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, impacts, update }
}

// Keep the full-resolution color and depth of the still courtyard. Restoring both
// lets the leaves pass behind the trunk and the water meet the edges of the rocks.
export function stillCourt() {
  const target = new THREE.WebGLRenderTarget(1,1,{
    samples: 4, colorSpace: THREE.SRGBColorSpace,
    depthTexture: new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
  })
  const background = new THREE.Mesh(new THREE.PlaneGeometry(2,2), new THREE.ShaderMaterial({
    uniforms: { picture: { value: target.texture }, depthMap: { value: target.depthTexture } },
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D picture, depthMap;
      varying vec2 coords;
      void main() {
        gl_FragColor=texture2D(picture,coords);
        gl_FragDepth=texture2D(depthMap,coords).x;
        #include <colorspace_fragment>
      }`,
    depthFunc: THREE.AlwaysDepth,
  }))
  background.frustumCulled = false
  background.renderOrder = -10
  return { target, background }
}
