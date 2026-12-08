// BAC EXPRESS — Laboratoire: projectile without air resistance (uniform field g).
// Angle and launch speed by buttons or by dragging the launch vector; the date t by buttons,
// by dragging along the trajectory, or with « Lancer » (animated unless reduced motion).
// Velocity vector v⃗(t) and constant acceleration g⃗ are drawn at the current position.
// Energy bars are optional: the energy chapter is outside the kinematics course lock.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme, Button, announce } from '../design/components';
import { SPACE, TYPE, RADIUS } from '../design/tokens.mjs';
import { projectile, energies, vec, G_EARTH, describeProjectile } from '../../../../packages/lab-engine/kinematics.mjs';
import { fmt, clamp } from '../../../../packages/lab-engine/num.mjs';
import { SvgText, LabFrame, Figure, StepControl, Arrow, useDrag, useWidth } from './kit';

const MASS = 0.5; // kg
const ARROW_PX_PER_MS = 3; // launch-vector length in pixels per m/s

function EnergyBars({ e, max, t }) {
  const rows = [['Énergie cinétique Ec', e.kinetic, t.indicator], ['Énergie potentielle Ep', e.potential, t.violetFill], ['Énergie mécanique Em', e.mechanical, t.ink]];
  return <View accessible accessibilityLabel={`Énergies : cinétique ${fmt(e.kinetic, 1)} joules, potentielle ${fmt(e.potential, 1)} joules, mécanique ${fmt(e.mechanical, 1)} joules, constante sans frottement.`} style={{ gap: 6 }}>
    {rows.map(([label, v, c]) => <View key={label} style={{ gap: 2 }}>
      <Text style={[TYPE.small, { color: t.muted }]}>{label + ' : ' + fmt(v, 1) + ' J'}</Text>
      <View style={{ height: 10, borderRadius: RADIUS.s, backgroundColor: t.sub, overflow: 'hidden' }}>
        <View style={{ width: (max > 0 ? clamp(v / max, 0, 1) * 100 : 0) + '%', height: 10, backgroundColor: c }} />
      </View>
    </View>)}
  </View>;
}

export default function ProjectileLab({ showEnergy = true, free = false }) {
  const { t, reduceMotion } = useTheme();
  const [angle, setAngle] = useState(45), [v0, setV0] = useState(12), [tau, setTau] = useState(0.5);
  const [width, onLayout] = useWidth();
  const height = Math.round(width * 0.62);
  const p = useMemo(() => projectile({ v0, angleDeg: angle, g: G_EARTH }), [v0, angle]);
  const time = tau * p.flightTime;
  // Equal scales on both axes so that angles look right.
  const pad = 14, W = width - 2 * pad, H = height - 2 * pad;
  const worldW = Math.max(p.range, 1) * 1.08, worldH = Math.max(p.maxHeight, 1) * 1.2;
  const scale = Math.min(W / worldW, H / worldH);
  const S = (x, y) => ({ px: pad + x * scale, py: height - pad - y * scale });
  const O = S(0, 0);
  const tip = { px: O.px + ARROW_PX_PER_MS * v0 * Math.cos(angle * Math.PI / 180), py: O.py - ARROW_PX_PER_MS * v0 * Math.sin(angle * Math.PI / 180) };

  const anim = useRef(null);
  useEffect(() => () => anim.current && cancelAnimationFrame(anim.current), []);
  const launch = () => {
    if (anim.current) cancelAnimationFrame(anim.current);
    if (reduceMotion) { setTau(1); announce(`Point d’impact : portée ${fmt(p.range)} mètres.`); return; }
    const start = Date.now(), dur = 1600;
    const step = () => { const k = Math.min(1, (Date.now() - start) / dur); setTau(k); anim.current = k < 1 ? requestAnimationFrame(step) : null; };
    setTau(0); anim.current = requestAnimationFrame(step);
  };

  const mode = useRef('time');
  const drag = useDrag({
    onStart: q => { mode.current = Math.hypot(q.x - tip.px, q.y - tip.py) < 36 || Math.hypot(q.x - O.px, q.y - O.py) < 30 ? 'launch' : 'time'; if (anim.current) cancelAnimationFrame(anim.current); },
    onMove: q => {
      if (mode.current === 'launch') {
        const dx = q.x - O.px, dy = O.py - q.y;
        setAngle(clamp(Math.round(Math.atan2(dy, dx) * 180 / Math.PI), 0, 90));
        setV0(clamp(Math.round(Math.hypot(dx, dy) / ARROW_PX_PER_MS), 1, 30));
      } else setTau(clamp(Math.round(((q.x - pad) / scale) / Math.max(p.range, 1e-9) * 20) / 20, 0, 1));
    },
  });

  const P = p.position(time), V = p.velocity(time), speed = vec.norm(V);
  const M = S(P.x, P.y);
  const path = p.trajectory(80).map((q, i) => { const s = S(q.x, q.y); return (i ? 'L' : 'M') + s.px.toFixed(1) + ' ' + s.py.toFixed(1); }).join(' ');
  const e = energies(MASS, speed, P.y), E0 = energies(MASS, v0, 0).mechanical;
  const lines = [
    `t = ${fmt(time)} s : x = ${fmt(P.x)} m ; y = ${fmt(P.y)} m ; v = ${fmt(speed)} m/s`,
    `vₓ = ${fmt(V.x)} m/s (constante) ; vᵧ = ${fmt(V.y)} m/s ; accélération = g, verticale vers le bas, ${fmt(G_EARTH)} m/s²`,
    `Portée ${fmt(p.range)} m ; flèche ${fmt(p.maxHeight)} m ; durée de vol ${fmt(p.flightTime)} s`,
  ];
  return <LabFrame free={free} eyebrow={showEnergy ? 'Mécanique · énergie' : 'Cinématique'} title="Mouvement d’un projectile"
    hint="Fais glisser la flèche de lancement (angle, vitesse) ou le long de la trajectoire (date t)." readout={lines}>
    <View onLayout={onLayout}>
      <Figure label={describeProjectile(p, time, showEnergy ? MASS : 0) + ` Angle de tir ${angle} degrés.`} width={width} height={height} drag={drag}>
        <Svg width={width} height={height}>
          <Line x1={0} x2={width} y1={O.py} y2={O.py} stroke={t.muted} strokeWidth={1.5} />
          <Path d={path} stroke={t.line} strokeWidth={2.5} strokeDasharray="6 5" fill="none" />
          <Arrow x1={O.px} y1={O.py} x2={tip.px} y2={tip.py} color={t.violet} />
          <Circle cx={tip.px} cy={tip.py} r={20} fill={t.violet} fillOpacity={0.16} />
          <SvgText x={O.px + 4} y={O.py - 6} fill={t.violet} fontSize={11}>{angle + '°'}</SvgText>
          <Arrow x1={M.px} y1={M.py} x2={M.px + V.x * 2} y2={M.py - V.y * 2} color={t.indicator} />
          <Arrow x1={M.px} y1={M.py} x2={M.px} y2={M.py + 26} color={t.muted} width={2} h={7} />
          <Circle cx={M.px} cy={M.py} r={8} fill={t.ink} />
          <SvgText x={M.px + V.x * 2 + 4} y={M.py - V.y * 2} fill={t.ink} fontSize={12} fontWeight="bold">v</SvgText>
          <SvgText x={M.px + 5} y={M.py + 26} fill={t.muted} fontSize={12}>g</SvgText>
          <Rect x={width - 96} y={6} width={90} height={20} rx={6} fill={t.card} />
          <SvgText x={width - 10} y={20} fill={t.muted} fontSize={11} textAnchor="end">{'t = ' + fmt(time) + ' s'}</SvgText>
        </Svg>
      </Figure>
    </View>
    {showEnergy ? <EnergyBars e={e} max={E0} t={t} /> : null}
    <View style={{ gap: SPACE.s }}>
      <StepControl label="Angle de tir" unit="°" valueText={String(angle)} onDec={() => setAngle(Math.max(0, angle - 5))} onInc={() => setAngle(Math.min(90, angle + 5))} decDisabled={angle <= 0} incDisabled={angle >= 90} />
      <StepControl label="Vitesse initiale" unit=" m/s" valueText={String(v0)} onDec={() => setV0(Math.max(1, v0 - 1))} onInc={() => setV0(Math.min(30, v0 + 1))} decDisabled={v0 <= 1} incDisabled={v0 >= 30} />
      <StepControl label="Date t (fraction du vol)" valueText={fmt(tau * 100, 0) + ' %'} onDec={() => setTau(Math.max(0, Math.round(tau * 20 - 1) / 20))} onInc={() => setTau(Math.min(1, Math.round(tau * 20 + 1) / 20))} decDisabled={tau <= 0} incDisabled={tau >= 1} />
      <Button title={reduceMotion ? 'Aller au point d’impact' : 'Lancer'} variant="primary" onPress={launch} />
    </View>
  </LabFrame>;
}
