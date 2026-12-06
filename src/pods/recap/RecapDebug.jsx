// Debug-panel controls for the recap game: its look, the voice of its copy, and its HUD.
// They write to the settings in data.js; the game reads them live.
import React, { useEffect, useState } from 'react';
import { Group, Chip } from '../../components/ControlPanel.jsx';
import { loadSettings, saveSettings, subscribeSettings } from './data.js';

const OPTIONS = [
  ['Recap: game', 'game', [['pack', 'Card pack'], ['town', 'Town (code hunt)'], ['quiz', 'Quiz']]],
  ['Town: style', 'style', [['toy', '3D toy'], ['day', 'Pixel, day'], ['night', 'Pixel, night'], ['concept:isometric', 'Isometric (concept)'], ['concept:night', 'Night art (concept)']]],
  ['Quiz: insights', 'count', [[8, '8'], [5, '5'], [3, '3']]],
  ['Both: language', 'lang', [['genz', 'Gen Z'], ['hinglish', 'Hinglish']]],
  ['Town: code on screen', 'code', [['digits', 'Pixel digits'], ['slots', 'Slots'], ['off', 'Hidden']]],
  ['Town: name tags', 'tags', [[true, 'On'], [false, 'Off']]],
  ['Town: D-pad', 'dpad', [[false, 'Off'], [true, 'On']]],
];

export default function RecapDebug() {
  const [v, setV] = useState(loadSettings);
  useEffect(() => subscribeSettings(setV), []);
  return OPTIONS.map(([title, key, choices]) => (
    <Group key={key} title={title}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {choices.map(([value, name]) => <Chip key={String(value)} active={v[key] === value} onClick={() => saveSettings({ [key]: value })}>{name}</Chip>)}
      </div>
    </Group>
  ));
}
