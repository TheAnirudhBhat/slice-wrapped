// Debug-panel controls for the recap game: its look, the voice of its copy, and its HUD.
// They write to the settings in data.js; the game reads them live.
import React, { useEffect, useState } from 'react';
import { Group, Chip } from '../../components/ControlPanel.jsx';
import { loadSettings, saveSettings, subscribeSettings } from './data.js';

// title, settings key, choices, and which games it belongs to. Only the picked game's options show under it;
// an option with no games listed always shows.
const OPTIONS = [
  ['Recap: game', 'game', [['pack', 'Card pack'], ['town', 'Town (code hunt)'], ['quiz', 'Quiz']]],
  ['Card pack: text', 'lead', [['quirk', 'Quirk first'], ['stat', 'Stat first']], ['pack']],
  ['Card pack: open card', 'open', [['same', 'Same place'], ['varied', 'Different each time']], ['pack']],
  ['Card pack: art', 'cards', [['app', 'In-app style'], ['metaphor', 'Your images'], ['sguy', 'S guy']], ['pack']],
  ['Town: style', 'style', [['toy', '3D toy'], ['day', 'Pixel, day'], ['night', 'Pixel, night'], ['concept:isometric', 'Isometric (concept)'], ['concept:night', 'Night art (concept)']], ['town']],
  ['Quiz: insights', 'count', [[8, '8'], [5, '5'], [3, '3']], ['quiz']],
  ['Both: language', 'lang', [['genz', 'Gen Z'], ['hinglish', 'Hinglish']], ['town', 'quiz']],
  ['Town: code on screen', 'code', [['digits', 'Pixel digits'], ['slots', 'Slots'], ['off', 'Hidden']], ['town']],
  ['Town: name tags', 'tags', [[true, 'On'], [false, 'Off']], ['town']],
  ['Town: D-pad', 'dpad', [[false, 'Off'], [true, 'On']], ['town']],
];

export default function RecapDebug() {
  const [v, setV] = useState(loadSettings);
  useEffect(() => subscribeSettings(setV), []);
  return OPTIONS.filter(([, , , games]) => !games || games.includes(v.game)).map(([title, key, choices, games]) => (
    <Group key={key} title={games ? title.split(': ').pop() : title}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {choices.map(([value, name]) => <Chip key={String(value)} active={v[key] === value} onClick={() => saveSettings({ [key]: value })}>{name}</Chip>)}
      </div>
    </Group>
  ));
}
