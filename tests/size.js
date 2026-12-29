// how big the robot is, front and side, without its weapon (gjs -m tests/size.js)
import { robotPose } from '../js/pose.js'; import { robot, marine } from '../js/models.js'; import { at } from '../js/shape.js'; for (const [who, mesh] of [['ROBOT', robot()], ['MARINE', marine()]]) { print(who);
for (const [name, o] of [['standing, pistol', { weapon: 'pistol' }], ['standing, shotgun', { weapon: 'shotgun' }], ['walking', { weapon: 'shotgun', go: 1, phase: 0 }], ['running', { weapon: 'shotgun', go: 1, run: 1, phase: 0 }], ['crouching', { weapon: 'shotgun', low: 1 }]]) {
  const p = robotPose({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, low: 0, phase: 0, go: 0, run: 0, way: 0, ready: 1, aim: 0, ...o }), P = []; for (let i = 0; i < mesh.length; i += 12) P.push([...at(p.body[mesh[i + 11]], mesh[i], mesh[i + 1], mesh[i + 2]), mesh[i + 11]]); const top = Math.max(...P.map(q => q[2])), sp = (k, f) => { const v = P.filter(f).map(q => q[k]); return `${Math.min(...v).toFixed(1)}..${Math.max(...v).toFixed(1)} (${(Math.max(...v) - Math.min(...v)).toFixed(1)})`; };
  print(`${name}: high ${top.toFixed(1)} | side to side: all ${sp(1, () => true)}, head ${sp(1, q => q[3] === 2)}, body and shoulders ${sp(1, q => [0, 1, 3, 6].includes(q[3]))}, legs ${sp(1, q => q[3] > 8)} | front to back ${sp(0, () => true)}`);
}
}
