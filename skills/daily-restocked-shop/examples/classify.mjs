// Rules, not a model: free, explainable, fixable with one edit. Names are examples; use your own words.
const MAKE = /\b(synth\w*|sampler|sequencer|reverb|delay|compressor|looper|arpeggiat\w*|midi)\b/gi;   // what we collect
const LISTEN = /\b(streaming|podcasts?|lyrics|karaoke|marketplace|used gear)\b/gi;                    // what we never collect
const ROLES = {
  instrument: { name: 'Instruments', words: /\b(synth\w*|sampler|drum ?machine|piano|wavetable)\b/gi },
  effect:     { name: 'Effects',     words: /\b(reverb|delay|echo|compressor|distortion|chorus)\b/gi },
};
const count = (re, s) => (s.match(re) || []).length;
export function classify(item) {
  const text = `${item.name} ${item.subtitle || ''} ${item.description || ''}`.toLowerCase();
  const make = count(MAKE, text), listen = count(LISTEN, text);
  if (make < 2 || listen > make) return { keep: false, why: `make ${make} / listen ${listen}` };
  const role = Object.entries(ROLES).map(([k, r]) => [k, count(r.words, text)]).sort((a, b) => b[1] - a[1])[0];
  return { keep: true, role: role && role[1] ? role[0] : 'utility' };
}
