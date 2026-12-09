// Debug-panel controls for the recap game: its look and its HUD.
// They write to the settings in data.js; the game reads them live.
import React, { useEffect, useState } from 'react';
import { Group, Chip } from '../../components/ControlPanel.jsx';
import { loadSettings, saveSettings, subscribeSettings } from './data.js';

// title, settings key, choices, and which games it belongs to. Only the picked game's options show under it;
// an option with no games listed always shows.
const OPTIONS = [
  ['Recap: game', 'game', [['pack', 'Card pack'], ['book', 'Passbook'], ['vbook', 'Passbook vertical'], ['town', 'Town']]],
  ['Card pack: user', 'user', [['heavy', 'Power user'], ['regular', 'Regular'], ['light', 'Light']], ['pack', 'book', 'vbook']],
  ['Card pack: layout', 'cardLayout', [['inside', 'Words in card'], ['corner', 'Words on top']], ['pack']],
  ['Insight: text', 'lead', [['quirk', 'Quirk first'], ['stat', 'Stat first']], ['pack', 'book', 'vbook']],
  ['Card pack: cut', 'cut', [['finger', 'Follows your finger'], ['straight', 'Straight']], ['pack']],
  ['Card pack: pagination', 'progress', [['dots', 'On'], ['off', 'Off']], ['pack']],
  ['Card pack: open card', 'open', [['same', 'Same place'], ['varied', 'Different each time']], ['pack']],
  ['Card pack: shine', 'shine', [['iris', 'Iridescent'], ['gloss', 'Gloss']], ['pack']],
  ['Card pack: pack', 'packLook', [['tuck', 'Tuck box'], ['lockup', 'slice wrapped 2026'], ['wrapped', 'With S guy'], ['sguy', 'First S guy'], ['gem', 'Gem'], ['fan', 'Card fan'], ['box', 'Lidded box']], ['pack']],
  ['Card pack: card back', 'cardBack', [['simple', 'Simple'], ['weave', 'Weave'], ['rosette', 'Rosette'], ['prism', 'Prism'], ['satin', 'Satin']], ['pack']],
  ['Card pack: cards below (words in card, summary card)', 'cardRow', [['fan', 'Fan'], ['arc', 'Hand'], ['shelf', 'Straight row'], ['rows', 'Two rows']], ['pack']],
  ['Card pack: last page', 'end', [['summary', 'Summary card'], ['grid', 'Grid'], ['two', 'Two columns']], ['pack']],
  ['Card pack: art', 'cardSet', [['cut', 'Object in the corner'], ['named', 'Name in the art'], ['personal', 'Personal headline'], ['app', 'In-app style']], ['pack']],
  ['Passbook: summary page', 'bookSummary', [['off', 'Off'], ['on', 'On']], ['book']],
  ['Passbook: cover', 'bookCover', [['valentino', 'Valentino'], ['pearl', 'Pearl'], ['leather', 'Leather'], ['band', 'Foil band'], ['guilloche', 'Guilloche'], ['silver', 'Silver'], ['swirl', 'Neon swirl']], ['book']],
  ['Passbook: background', 'bookGround', [['mix', 'Plain covers, page colours inside'], ['grey', 'Grey'], ['wash', 'Page colours'], ['plain', 'White']], ['book']],
  ['Passbooks: page texture', 'bookStock', [['laid', 'Laid paper'], ['grain', 'Paper grain'], ['fibre', 'Fibre paper'], ['none', 'Foil']], ['book', 'vbook']],
  ['Passbook vertical: summary', 'vbookRecap', [['light', 'With names'], ['dark', 'With characters']], ['vbook']],
  ['Passbook vertical: summary colour', 'vbookTone', [['own', 'As designed'], ['white', 'White'], ['blush', 'Blush'], ['night', 'Night'], ['valentino', 'Valentino'], ['plum', 'Plum'], ['brand', 'Valentino to blue']], ['vbook']],
  ['Passbooks: glass texture', 'pageTexture', [['none', 'None'], ['frost', 'Frosted grain'], ['reeded', 'Reeded glass'], ['caustics', 'Light caustics'], ['paper', 'Paper'], ['glitter', 'Prism glitter']], ['book', 'vbook']],
  ['Passbook vertical: page name', 'vbookName', [['label', 'Small label'], ['pattern', 'Name as background']], ['vbook']],
  ['Town: style', 'style', [['toy', '3D toy'], ['day', 'Pixel, day']], ['town']],
  ['Town: place pages', 'pages', [['town', 'Over the town'], ['flat', 'Flat']], ['town']],
  ['Town: name tags', 'tags', [[true, 'On'], [false, 'Off']], ['town']],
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
