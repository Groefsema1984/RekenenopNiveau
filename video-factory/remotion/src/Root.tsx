import React from 'react';
import { Composition } from 'remotion';
import { Les } from './Les';
import { maat } from './brand';
import type { LesProps } from './types';
import voorbeeld from './voorbeeld.json';

export const Root: React.FC = () => (
  <Composition
    id="Les"
    component={Les}
    width={maat.breed}
    height={maat.hoog}
    fps={maat.fps}
    durationInFrames={300}
    defaultProps={voorbeeld as unknown as LesProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(30, props.totaal) })}
  />
);
