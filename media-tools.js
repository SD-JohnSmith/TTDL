(() => {
  const card = document.createElement('section');
  card.className = 'media-tools-card';
  card.innerHTML = `
    <h2>🎞 Công cụ MP4 & MP3</h2>
    <p class="media-tools-desc">Chọn tệp do bạn sở hữu hoặc được phép sử dụng. Tệp được xử lý ngay trên thiết bị, không tải lên máy chủ TTDL.</p>
    <label class="media-tools-label" for="mediaFile">Chọn tệp MP4 hoặc âm thanh</label>
    <input id="mediaFile" class="media-tools-input" type="file" accept="video/mp4,.mp4,audio/*">
    <p id="mediaFileInfo" class="media-tools-info" aria-live="polite">Chưa chọn tệp.</p>
    <div class="media-tools-actions">
      <button id="saveMp4Btn" type="button" disabled>Tải bản MP4 gốc</button>
      <button id="makeMp3Btn" type="button" disabled>Chuyển sang MP3</button>
    </div>
    <p id="mediaToolsStatus" class="media-tools-status" role="status">MP4: chỉ lưu bản MP4 bạn đã chọn. MP3: chuyển đổi từ tệp âm thanh tương thích; chưa trích xuất âm thanh từ link TikTok hoặc video.</p>
    <p class="media-tools-foot">Lưu ý: Tải MP4 trực tiếp từ liên kết TikTok chưa khả dụng vì TTDL chưa có nguồn/API tải xuống được cấp phép. Không dùng công cụ này để tải nội dung khi chưa có quyền.</p>
  `;
  const preview = document.getElementById('preview');
  preview.insertAdjacentElement('afterend', card);

  const style = document.createElement('style');
  style.textContent = `
    .media-tools-card{margin-top:22px;padding:20px;border:1px solid var(--line);border-radius:16px;background:#fbfcff}
    .media-tools-card h2{font-size:19px;margin:0 0 6px}
    .media-tools-desc,.media-tools-info,.media-tools-status,.media-tools-foot{font-size:13px;color:var(--muted);line-height:1.5}
    .media-tools-label{display:block;font-size:14px;font-weight:750;margin:14px 0 8px}
    .media-tools-input{width:100%;font:inherit;font-size:13px}
    .media-tools-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
    .media-tools-actions button{border:0;border-radius:11px;padding:13px 10px;background:linear-gradient(110deg,var(--blue),var(--blue2));color:#fff;font:inherit;font-weight:750;cursor:pointer}
    .media-tools-actions button:disabled{opacity:.45;cursor:not-allowed}
    .media-tools-status{margin:14px 0 0;padding:11px 12px;border-radius:10px;background:#eef2ff;color:#394bc5}
    .media-tools-foot{margin:10px 0 0}
    @media(max-width:520px){.media-tools-actions{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);

  const fileInput = document.getElementById('mediaFile');
  const info = document.getElementById('mediaFileInfo');
  const status = document.getElementById('mediaToolsStatus');
  const mp4Button = document.getElementById('saveMp4Btn');
  const mp3Button = document.getElementById('makeMp3Btn');
  let selectedFile = null;

  function report(message, error = false) {
    status.textContent = message;
    status.style.background = error ? '#fff4e8' : '#eef8f1';
    status.style.color = error ? '#80520d' : '#24623c';
  }

  fileInput.addEventListener('change', () => {
    selectedFile = fileInput.files && fileInput.files[0] || null;
    if (!selectedFile) {
      info.textContent = 'Chưa chọn tệp.';
      mp4Button.disabled = true;
      mp3Button.disabled = true;
      return;
    }
    const isMp4 = selectedFile.type === 'video/mp4' || /\.mp4$/i.test(selectedFile.name);
    const isAudio = selectedFile.type.startsWith('audio/');
    info.textContent = selectedFile.name + ' · ' + (selectedFile.size / 1024 / 1024).toFixed(2) + ' MB';
    mp4Button.disabled = !isMp4;
    mp3Button.disabled = !isAudio;
    report(isMp4
      ? 'Đã nhận tệp MP4. Bạn có thể tải lại bản gốc; chưa có chức năng đổi độ phân giải.'
      : isAudio
        ? 'Đã nhận tệp âm thanh. Có thể chuyển sang MP3 nếu trình duyệt giải mã được định dạng này.'
        : 'Loại tệp chưa được hỗ trợ. Hãy chọn MP4 hoặc tệp âm thanh.', !isMp4 && !isAudio);
  });

  mp4Button.addEventListener('click', () => {
    if (!selectedFile || mp4Button.disabled) return;
    const url = URL.createObjectURL(selectedFile);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFile.name.toLowerCase().endsWith('.mp4') ? selectedFile.name : 'video.mp4';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    report('Đã tạo lượt tải bản MP4 gốc từ tệp bạn chọn. TTDL không lấy video từ TikTok.');
  });

  mp3Button.addEventListener('click', async () => {
    if (!selectedFile || !selectedFile.type.startsWith('audio/')) return;
    if (selectedFile.size > 25 * 1024 * 1024) {
      report('Tệp vượt quá 25 MB. Hãy chọn tệp nhỏ hơn để tránh quá tải bộ nhớ trình duyệt.', true);
      return;
    }
    if (!window.lamejs || !window.lamejs.Mp3Encoder) {
      report('Không tải được bộ mã hóa MP3. Kiểm tra kết nối rồi tải lại trang.', true);
      return;
    }
    mp3Button.disabled = true;
    mp4Button.disabled = true;
    report('Đang đọc và giải mã âm thanh...');
    let audioContext;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Trình duyệt không hỗ trợ xử lý âm thanh.');
      audioContext = new AudioContextClass();
      const decoded = await audioContext.decodeAudioData(await selectedFile.arrayBuffer());
      if (decoded.duration > 600) throw new Error('Tệp dài hơn 10 phút. Hãy chọn tệp ngắn hơn.');
      const channels = Math.min(2, decoded.numberOfChannels);
      const targetRate = 44100;
      let audioBuffer = decoded;

      if (decoded.sampleRate !== targetRate) {
        const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        if (!OfflineContext) throw new Error('Trình duyệt không hỗ trợ đổi tần số lấy mẫu.');
        const targetLength = Math.ceil(decoded.length * targetRate / decoded.sampleRate);
        const offline = new OfflineContext(channels, targetLength, targetRate);
        const source = offline.createBufferSource();
        source.buffer = decoded;
        source.connect(offline.destination);
        source.start(0);
        audioBuffer = await offline.startRendering();
      }

      const encoder = new lamejs.Mp3Encoder(channels, targetRate, 128);
      const chunks = [];
      const left = audioBuffer.getChannelData(0);
      const right = channels === 2 ? audioBuffer.getChannelData(1) : null;
      const chunkSize = 1152;
      const toInt16 = (data, start, end) => {
        const result = new Int16Array(end - start);
        for (let i = start; i < end; i++) {
          const sample = Math.max(-1, Math.min(1, data[i]));
          result[i - start] = sample < 0 ? sample * 32768 : sample * 32767;
        }
        return result;
      };
      for (let start = 0; start < audioBuffer.length; start += chunkSize) {
        const end = Math.min(start + chunkSize, audioBuffer.length);
        const leftChunk = toInt16(left, start, end);
        const encoded = channels === 2
          ? encoder.encodeBuffer(leftChunk, toInt16(right, start, end))
          : encoder.encodeBuffer(leftChunk);
        if (encoded.length) chunks.push(new Uint8Array(encoded));
      }
      const finalChunk = encoder.flush();
      if (finalChunk.length) chunks.push(new Uint8Array(finalChunk));
      const mp3Blob = new Blob(chunks, { type: 'audio/mpeg' });
      const url = URL.createObjectURL(mp3Blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (selectedFile.name.replace(/\.[^.]+$/, '') || 'audio') + '.mp3';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      report('Chuyển đổi MP3 hoàn tất. Âm thanh được xử lý cục bộ trên thiết bị của bạn.');
    } catch (error) {
      report('Không thể chuyển đổi: ' + error.message, true);
    } finally {
      if (audioContext) await audioContext.close();
      mp3Button.disabled = !selectedFile || !selectedFile.type.startsWith('audio/');
      mp4Button.disabled = !selectedFile || !(selectedFile.type === 'video/mp4' || /\.mp4$/i.test(selectedFile.name));
    }
  });
})();