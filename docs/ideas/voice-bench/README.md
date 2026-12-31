# Voice bench

Made-up gym sets, said by computer voices, over quiet / gym / loud noise. Not a real person: use it to compare, not to promise.

- `bench.py` + `score.js`: the first test (22 phrases), words only.
- `gen.py` > `hear.py` > `second-pass.mjs`: the second test (100 sets x 3 noise levels, twice). `dev` is for tuning. `test` is
  SEALED: it was opened Dec 31 after the logic was frozen. Tune on `dev`; to claim a new number, make a new sealed set (new seed and voices).

Run from this folder, with `sherpa-onnx<2` and the models (sherpa-onnx releases on GitHub) in `m/`:
`python gen.py dev`, `python hear.py small dev`, `node second-pass.mjs dev small 20` (the 20 prints misses). Several listeners: `small,parakeet`.
