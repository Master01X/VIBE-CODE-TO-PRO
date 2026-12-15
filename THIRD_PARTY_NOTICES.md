# Third-party notices

Vibely is licensed under the GNU General Public License v3.0 or later (see `LICENSE`).
It includes or downloads the following components under their own licences.

## Lesson voice

| Component                                                                                                                  | Licence                     | How it is used                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) model weights and voices, by hexgrad                          | Apache-2.0                  | Downloaded on request from Settings → Lesson voice (ONNX build from [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), pinned revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231`). The Michael voice file ships with the app. |
| [kokoro-js](https://www.npmjs.com/package/kokoro-js)                                                                       | Apache-2.0                  | Runs the voice model.                                                                                                                                                                                                                                                          |
| [Transformers.js](https://github.com/huggingface/transformers.js)                                                          | Apache-2.0                  | Model loading and tokenisation.                                                                                                                                                                                                                                                |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) (onnxruntime-node, onnxruntime-web)                               | MIT                         | Runs the model on the CPU.                                                                                                                                                                                                                                                     |
| [phonemizer](https://www.npmjs.com/package/phonemizer), which contains [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | eSpeak NG: GPL-3.0-or-later | Turns text into speech sounds.                                                                                                                                                                                                                                                 |

## Voice chat

| Component                                                                                              | Licence      | How it is used                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Moonshine base](https://huggingface.co/UsefulSensors/moonshine) speech recognition, by Useful Sensors | MIT          | Downloaded on request from the Tutor (ONNX build from [onnx-community/moonshine-base-ONNX](https://huggingface.co/onnx-community/moonshine-base-ONNX), pinned revision `b1e9b6aae3c3c7298f10c3798393fdf38e8fbbad`). Turns the learner's speech into text on this PC. |
| [Silero VAD](https://github.com/snakers4/silero-vad), by Silero Team                                   | MIT          | Downloaded with voice chat (ONNX build from [onnx-community/silero-vad](https://huggingface.co/onnx-community/silero-vad), pinned revision `e71cae966052b992a7eca6b17738916ce0eca4ec`). Notices when the learner is speaking, on this PC.                            |
| [Smart Turn v3.2](https://huggingface.co/pipecat-ai/smart-turn-v3), by Daily                           | BSD-2-Clause | Downloaded with voice chat (pinned revision `f766f81d3cfdf7737ac64aad813d91bbfd56bf93`). Tells a pause from the end of a question, on this PC.                                                                                                                       |

Kokoro's training data includes material under Creative Commons licences, including the
SIWIS French Speech Synthesis Database (CC BY 4.0). See the Kokoro model card for the full
list of training sources.

The full text of every npm dependency's licence is included in its package folder inside the
installed app.
