import {makeProject} from '@motion-canvas/core';
import {Code, LezerHighlighter} from '@motion-canvas/2d';
import {parser} from '@lezer/python';
import intro from './scenes/intro?scene';

// Syntax highlighting for every <Code> node (swap @lezer/python for @lezer/javascript etc.)
Code.defaultHighlighter = new LezerHighlighter(parser);

export default makeProject({
  scenes: [intro],
});
