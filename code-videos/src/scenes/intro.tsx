import {Code, Rect, Txt, lines, makeScene2D, word} from '@motion-canvas/2d';
import {all, createRef, waitFor} from '@motion-canvas/core';

export default makeScene2D(function* (view) {
  view.fill('#0d1117');
  const title = createRef<Txt>();
  const code = createRef<Code>();

  view.add(
    <>
      <Txt ref={title} y={-380} fontFamily="JetBrains Mono" fontSize={56}
           fill="#e6edf3" opacity={0} text="List comprehensions" />
      <Rect width={1400} height={560} radius={24} fill="#161b22" stroke="#30363d" lineWidth={2}>
        <Code ref={code} fontFamily="JetBrains Mono" fontSize={44} code="" />
      </Rect>
    </>,
  );

  yield* title().opacity(1, 0.6);

  // 1. Type out the "long" version
  yield* code().code.append(0.8)`squares = []
for n in range(10):
    squares.append(n * n)`;
  yield* waitFor(0.8);

  // 2. Highlight the loop
  yield* code().selection(lines(1, 2), 0.5);
  yield* waitFor(0.8);

  // 3. Morph into a one-liner
  yield* all(
    code().selection(lines(0, Infinity), 0.3),
    code().code('squares = [n * n for n in range(10)]', 1),
  );
  yield* waitFor(0.5);

  // 4. Emphasise the expression
  yield* code().selection(word(0, 11, 5), 0.5);
  yield* waitFor(1.5);
});
