import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
} from 'mediabunny';
import { render3DSceneFrame } from './compositor.js';
import { probeAllEncoderCandidates } from './encoderProbe.js';

export async function export720pMp4({
  videoBlob = null,
  durationSec = 8,
  fps = 30,
  renderOptions,
  signal,
  onProgress,
}) {
  const width = 1280;
  const height = 720;
  const bitrate = 4_000_000;
  const totalFrames = Math.max(30, Math.round(durationSec * fps));

  const probe = await probeAllEncoderCandidates({ width, height, bitrate, framerate: fps });
  if (!probe.apiAvailable) {
    throw new Error('WebCodecs VideoEncoder API is not available in this browser.');
  }
  if (!probe.selected) {
    throw new Error('No supported H.264 VideoEncoder profile found for 1280x720.');
  }

  let input = null;
  let frameIter = null;
  let currentSample = null;
  let nextSample = null;

  const advanceToTime = async (targetTime) => {
    if (!frameIter) return null;
    while (nextSample && nextSample.timestamp <= targetTime) {
      if (currentSample && currentSample.close) currentSample.close();
      currentSample = nextSample;
      const next = await frameIter.next();
      nextSample = next.done ? null : next.value;
    }
    return currentSample;
  };

  try {
    let mediaWidth = 1280;
    let mediaHeight = 720;

    if (videoBlob) {
      input = new Input({
        formats: ALL_FORMATS,
        source: new BlobSource(videoBlob),
      });
      const track = await input.getPrimaryVideoTrack();
      if (!track) {
        throw new Error('Selected video has no primary video track.');
      }
      mediaWidth = track.displayWidth || 1280;
      mediaHeight = track.displayHeight || 720;
      const sink = new CanvasSink(track, {
        poolSize: 2,
        fit: 'contain',
      });
      frameIter = sink.canvases(0, durationSec);
      const first = await frameIter.next();
      if (!first.done) {
        currentSample = first.value;
        const second = await frameIter.next();
        nextSample = second.done ? null : second.value;
      }
    }

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const exportCtx = exportCanvas.getContext('2d');
    const cardCanvas = document.createElement('canvas');

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: new BufferTarget(),
    });

    const videoSource = new CanvasSource(exportCanvas, {
      codec: 'avc',
      bitrate,
      hardwareAcceleration: probe.selected.hardwareAcceleration,
    });
    output.addVideoTrack(videoSource, { frameRate: fps });

    await output.start();

    const frameDur = 1 / fps;
    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        throw new DOMException('Export aborted', 'AbortError');
      }
      const t = i * frameDur;
      let mediaSource = null;
      if (frameIter) {
        const sample = await advanceToTime(t);
        mediaSource = sample?.canvas || null;
      }

      render3DSceneFrame(exportCtx, cardCanvas, {
        ...renderOptions,
        targetWidth: width,
        targetHeight: height,
        timeSec: t,
        mediaSource,
        mediaWidth,
        mediaHeight,
      });

      await videoSource.add(t, frameDur);

      if (onProgress && (i % 5 === 0 || i === totalFrames - 1)) {
        onProgress({
          frame: i + 1,
          totalFrames,
          percent: Math.round(((i + 1) / totalFrames) * 100),
          encoder: `${probe.selected.profileLabel} (${probe.selected.accelLabel})`,
        });
      }
    }

    await output.finalize();
    const buffer = output.target.buffer;
    return {
      blob: new Blob([buffer], { type: 'video/mp4' }),
      encoder: `${probe.selected.profileLabel} (${probe.selected.accelLabel})`,
      durationSec,
      totalFrames,
    };
  } finally {
    if (currentSample?.close) currentSample.close();
    if (nextSample?.close) nextSample.close();
    if (frameIter?.return) {
      try {
        await frameIter.return();
      } catch {
        // ignore iterator cleanup errors
      }
    }
    if (input?.dispose) {
      input.dispose();
    }
  }
}
