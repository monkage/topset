import React from 'react';
import { Ruler } from '../Ruler';
import { Stepper } from '../ui';
import { body, bodyText, BU, inStone, TU, unbody } from '../units';

/** The dial for your own weight, in the unit you picked. In and out it is always pounds. */
export const WeightDial = ({ lb, onChange, span = 40 }: { lb: number; onChange: (lb: number) => void; span?: number }) => <Ruler key={BU()} label="Weight" unit={BU()} step={BU() === 'kg' ? 0.1 : 0.2} span={BU() === 'kg' ? span / 2 : span} value={body(lb)} onChange={(v) => onChange(unbody(v))} say={inStone() ? bodyText : undefined} />;
export const HeightStep = ({ cm, onChange, big }: { cm: number; onChange: (cm: number) => void; big?: number }) => (TU() === 'cm' ? <Stepper label="Height" type unit="cm" value={Math.round(cm)} step={1} min={120} max={230} big={big} onChange={onChange} /> : <Stepper label="Height" unit="in" value={Math.round(cm / 2.54)} step={1} min={48} max={90} big={big} onChange={(n) => onChange(n * 2.54)} />);
/** Your weight with plus and minus, for the first questions. */
export const WeightStep = ({ lb, onChange, big, label = 'Weight' }: { lb: number; onChange: (lb: number) => void; big?: number; label?: string }) => <Stepper label={label} type unit={BU()} value={Math.round(body(lb))} step={1} min={BU() === 'kg' ? 30 : 60} max={BU() === 'kg' ? 270 : 600} big={big} onChange={(v) => onChange(unbody(v))} />;
