// The computer players, set one by one: each with a style (how it hunts, mind.js) and a skill (how well). One line for all of them, and for each one its own if wanted.
// Places 0-7: in everybody against everybody and in a duel in order; in teams 0-3 the opponents, 4-7 your own side. Nothing chosen = as it always was. (No screen needed.)
import { STYLES, pickStyle } from './mind.js';
// react: seconds before the first shot; aim: how far it strays; eyes, ears: how soon it notices; turn: how fast it turns. They never see or hear what a person could not: better means sooner
export const LEVELS = {
  recruit: { name: 'Recruit', about: 'slow to notice, slow to shoot, shaky aim', react: 0.95, aim: 0.15, eyes: 0.65, ears: 0.7, turn: 3 },
  regular: { name: 'Regular', about: 'the ordinary contestant', react: 0.52, aim: 0.075, eyes: 1, ears: 1, turn: 4.2 },
  veteran: { name: 'Veteran', about: 'notices sooner and aims well', react: 0.38, aim: 0.052, eyes: 1.2, ears: 1.1, turn: 4.8 },
  elite: { name: 'Elite', about: 'very quick and very sure', react: 0.27, aim: 0.034, eyes: 1.4, ears: 1.2, turn: 5.6 },
};
export const PLACES = 8, OWN = 4;
const style = s => s === 'mix' || s === 'plain' || Object.hasOwn(STYLES, s) ? s : '', level = k => Object.hasOwn(LEVELS, k) ? k : '';
// whatever comes out of the browser's store, made good
export const goodCrew = c => ({ skill: level(c?.skill), each: Array.from({ length: PLACES }, (_, i) => ({ s: style(c?.each?.[i]?.s), k: level(c?.each?.[i]?.k) })) });
// who comes in at this place: { style, level (or '': as it always was), skill: the numbers, name }. all: the style chosen for all of them
export function member(crew, i, all = null) {
  const e = crew?.each?.[i] || {}, st = pickStyle(e.s || all), k = e.k || crew?.skill || '', { react, aim, eyes, ears, turn } = LEVELS[k || 'regular'];
  return { style: st, level: k, skill: { react, aim, eyes, ears, turn }, name: k ? `${LEVELS[k].name} ${st ? STYLES[st].name : 'contestant'}` : 'Contestant' + (st ? ` the ${STYLES[st].name}` : '') };
}
// how many lines the menu shows: [place, what it is called]
export const lines = (type, foes, size) => type === 'duel' ? [[0, 'Contestant']] : type === 'all' ? Array.from({ length: foes }, (_, i) => [i, `Player ${i + 1}`]) : [...Array.from({ length: size }, (_, i) => [i, `Opponent ${i + 1}`]), ...Array.from({ length: size - 1 }, (_, i) => [OWN + i, `Your side ${i + 1}`])];
