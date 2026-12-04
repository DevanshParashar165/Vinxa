const TARGET_SAMPLE_RATE = 16000;

function resampleTo16kHz(
  input: Float32Array,
  inputSampleRate: number
): Float32Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) return input;
  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio;
    const low = Math.floor(srcIndex);
    const high = Math.min(low + 1, input.length - 1);
    const frac = srcIndex - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}

function floatToPcm16Base64(float32: Float32Array): string {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export class MeetingAudioMixer {
  private audioCtx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sinkGain: GainNode | null = null;
  private sources = new Map<string, MediaStreamAudioSourceNode>();
  private active = false;

  constructor(private readonly onPcm16Chunk: (base64: string) => void) {}

  async start(localStream: MediaStream | null): Promise<void> {
    if (this.active) return;
    this.active = true;

    const audioCtx = new AudioContext();
    this.audioCtx = audioCtx;
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    this.processor = processor;

    // Silent sink so ScriptProcessorNode fires without creating an audio feedback loop
    const sinkGain = audioCtx.createGain();
    sinkGain.gain.value = 0;
    this.sinkGain = sinkGain;

    processor.onaudioprocess = (event) => {
      if (!this.active) return;
      const input = event.inputBuffer.getChannelData(0);
      const resampled = resampleTo16kHz(input, audioCtx.sampleRate);
      const base64 = floatToPcm16Base64(resampled);
      this.onPcm16Chunk(base64);
    };

    processor.connect(sinkGain);
    sinkGain.connect(audioCtx.destination);

    if (localStream) {
      for (const track of localStream.getAudioTracks()) {
        this.addTrack(track);
      }
    }
  }

  addTrack(track: MediaStreamTrack): void {
    if (!this.audioCtx || !this.processor || track.kind !== "audio") return;
    if (this.sources.has(track.id)) return;

    const stream = new MediaStream([track]);
    const source = this.audioCtx.createMediaStreamSource(stream);
    source.connect(this.processor);
    this.sources.set(track.id, source);
  }

  removeTrack(trackId: string): void {
    const source = this.sources.get(trackId);
    if (source) {
      source.disconnect();
      this.sources.delete(trackId);
    }
  }

  stop(): void {
    this.active = false;
    for (const source of this.sources.values()) {
      source.disconnect();
    }
    this.sources.clear();

    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.sinkGain) {
      this.sinkGain.disconnect();
      this.sinkGain = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
