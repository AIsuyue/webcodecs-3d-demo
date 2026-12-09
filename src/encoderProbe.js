/**
 * WebCodecs H.264 encoder capability probe with hardware -> software fallback.
 *
 * Hardcoding `hardwareAcceleration: 'prefer-hardware'` throws immediately on
 * machines without hardware H.264 encoders (VMs, older laptops, headless CI).
 * Probing `VideoEncoder.isConfigSupported()` across prioritized candidates
 * ensures clean fallback to `no-preference` (software/auto).
 */

export const VIDEO_ENCODER_CANDIDATES = [
  {
    codec: 'avc1.64002a',
    profileLabel: 'High (avc1.64002a)',
    hardwareAcceleration: 'prefer-hardware',
    accelLabel: 'HW',
  },
  {
    codec: 'avc1.4d002a',
    profileLabel: 'Main (avc1.4d002a)',
    hardwareAcceleration: 'prefer-hardware',
    accelLabel: 'HW',
  },
  {
    codec: 'avc1.64002a',
    profileLabel: 'High (avc1.64002a)',
    hardwareAcceleration: 'no-preference',
    accelLabel: 'Auto-SW',
  },
  {
    codec: 'avc1.4d002a',
    profileLabel: 'Main (avc1.4d002a)',
    hardwareAcceleration: 'no-preference',
    accelLabel: 'Auto-SW',
  },
];

export async function probeAllEncoderCandidates({
  width = 1280,
  height = 720,
  bitrate = 4_000_000,
  framerate = 30,
} = {}) {
  const results = [];
  if (typeof globalThis.VideoEncoder === 'undefined') {
    return {
      apiAvailable: false,
      selected: null,
      candidates: VIDEO_ENCODER_CANDIDATES.map((c) => ({ ...c, supported: false })),
    };
  }

  let selected = null;
  for (const candidate of VIDEO_ENCODER_CANDIDATES) {
    let supported = false;
    try {
      const res = await globalThis.VideoEncoder.isConfigSupported({
        codec: candidate.codec,
        width,
        height,
        bitrate,
        framerate,
        hardwareAcceleration: candidate.hardwareAcceleration,
      });
      supported = Boolean(res?.supported);
    } catch {
      supported = false;
    }
    const entry = { ...candidate, supported };
    results.push(entry);
    if (supported && !selected) {
      selected = entry;
    }
  }

  return {
    apiAvailable: true,
    selected,
    candidates: results,
  };
}
