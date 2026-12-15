/* global AudioWorkletProcessor, registerProcessor */
// Passes the microphone's sound on in steps of 64 ms (two frames of the speech model).
const STEP = 1024;

class VoiceCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = new Float32Array(STEP);
    this.filled = 0;
  }

  process([input]) {
    for (const sample of input[0] ?? []) {
      this.step[this.filled] = sample;
      this.filled += 1;
      if (this.filled === STEP) {
        this.port.postMessage(this.step);
        this.step = new Float32Array(STEP);
        this.filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('voice-capture', VoiceCapture);
