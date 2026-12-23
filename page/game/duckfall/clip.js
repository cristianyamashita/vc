// Capture the rendered scene only. No camera or microphone permissions.
export function canRecord(canvas) {
  return !!(canvas.captureStream && window.MediaRecorder);
}

export function record(canvas, audio, name, failed) {
  const stream = canvas.captureStream(30);
  const mix = audio.capture();
  if (mix) stream.addTrack(mix.track);
  const chunks = [];
  const formats = mix
    ? ['video/mp4;codecs=avc1.42E02A,mp4a.40.2', 'video/webm;codecs=vp9,opus']
    : ['video/mp4;codecs=avc1.42E02A', 'video/webm;codecs=vp9'];
  const mimeType = formats.find((type) => MediaRecorder.isTypeSupported(type));
  let recorder,
    save = false;
  function release() {
    mix?.disconnect();
    for (const track of stream.getTracks()) track.stop();
  }
  try {
    recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 8000000 });
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      release();
      if (!save) return;
      if (!chunks.length) {
        failed();
        return;
      }
      const file = new Blob(chunks, { type: recorder.mimeType });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = name + (file.type.includes('mp4') ? '.mp4' : '.webm');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    recorder.onerror = () => {
      save = false;
      failed();
    };
    recorder.start();
  } catch {
    release();
    failed();
    return null;
  }
  return (keep) => {
    if (recorder.state === 'inactive') return;
    save = keep;
    recorder.stop();
  };
}
