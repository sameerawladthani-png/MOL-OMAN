import sys, subprocess, numpy as np, sherpa_onnx
w = '/root/tts/sherpa-onnx-whisper-medium'
r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{w}/medium-encoder.int8.onnx', decoder=f'{w}/medium-decoder.int8.onnx', tokens=f'{w}/medium-tokens.txt', language='ar', task='transcribe', num_threads=4)
for f in sys.argv[1:]:
    x = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    x = np.concatenate([np.zeros(8000, 'float32'), x, np.zeros(16000, 'float32')])
    s = r.create_stream(); s.accept_waveform(16000, x); r.decode_stream(s); print(f.split('/')[-1], '|', s.result.text, flush=True)
