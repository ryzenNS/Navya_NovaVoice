import { pipeline, env } from "@xenova/transformers";

// Configure Xenova Transformers for browser execution
env.allowLocalModels = false;
env.useBrowserCache = true;

let transcriberPromise: Promise<any> | null = null;

export interface TranscribeProgressCallback {
  (progress: { status: string; file?: string; progress?: number }): void;
}

/**
 * Initializes or returns cached Whisper Speech Recognition Pipeline.
 */
export async function getLocalWhisperPipeline(onProgress?: TranscribeProgressCallback) {
  if (!transcriberPromise) {
    transcriberPromise = pipeline(
      "automatic-speech-recognition",
      "Xenova/whisper-tiny.en",
      {
        progress_callback: (p: any) => {
          if (onProgress) onProgress(p);
        }
      }
    );
  }
  return transcriberPromise;
}

function decodeAudioDataSafe(audioCtx: AudioContext, arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      const res = audioCtx.decodeAudioData(
        arrayBuffer,
        (buf) => resolve(buf),
        (err) => reject(err)
      );
      if (res && typeof res.then === "function") {
        res.then(resolve).catch(reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Decodes audio blob and resamples to 16,000 Hz Float32Array PCM required by Whisper ONNX model.
 */
export async function decodeAudioTo16kHzPCM(audioBlob: Blob): Promise<Float32Array> {
  const arrayBuffer = await audioBlob.arrayBuffer();
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioContextClass();

  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await decodeAudioDataSafe(audioCtx, arrayBuffer);
  } finally {
    audioCtx.close().catch(() => {});
  }

  const length = Math.max(1, Math.ceil(audioBuffer.duration * 16000));
  const OfflineAudioContextClass = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const offlineCtx = new OfflineAudioContextClass(1, length, 16000);

  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const renderedBuffer = await offlineCtx.startRendering();
  return renderedBuffer.getChannelData(0);
}

/**
 * Transcribes audio blob directly in browser using local ONNX Whisper model.
 */
export async function transcribeAudioLocally(
  audioBlob: Blob,
  onProgress?: TranscribeProgressCallback
): Promise<string> {
  const transcriber = await getLocalWhisperPipeline(onProgress);

  const pcm16k = await decodeAudioTo16kHzPCM(audioBlob);

  // Run inference with local Whisper pipeline on 16kHz PCM Float32Array
  const result = await transcriber(pcm16k, {
    chunk_length_s: 30,
    stride_length_s: 5,
    language: "english",
    task: "transcribe"
  });

  if (Array.isArray(result)) {
    return result[0]?.text || "";
  }
  return result?.text || "";
}

