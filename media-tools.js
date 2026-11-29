(() => {
  const card = document.createElement('section');
  card.className = 'media-tools-card';
  card.innerHTML = `
    <h2>🎞 Công cụ MP4 & MP3</h2>
    <p class="media-tools-desc">Chọn tệp video hoặc âm thanh bạn sở hữu hay được phép sử dụng. Việc xử lý diễn ra trên thiết bị, không tải tệp lên máy chủ TTDL.</p>
    <label class="media-tools-label" for="mediaFile">Chọn tệp MP4 hoặc âm thanh</label>
    <input id="mediaFile" class="media-tools-input" type="file" accept="video/mp4,.mp4,audio/*">
    <p id="mediaFileInfo" class="media-tools-info" aria-live="polite">Chưa chọn tệp.</p>
    <div class="media-tools-actions">
      <button id="saveMp4Btn" type="button" disabled>Tải bản MP4 gốc</button>
      <button id="makeMp3Btn" type="button" disabled>Trích xuất / chuyển MP3</button>
    </div>
    <p id="mediaToolsStatus" class="media-tools-status" role="status">MP4: tải lại tệp gốc đã chọn. MP3: chuyển tệp âm thanh hoặc trích xuất âm thanh từ video MP4 tương thích trong trình duyệt.</p>
    <p class="media-tools-foot">Tải trực tiếp video TikTok và chọn chất lượng từ nguồn TikTok chưa khả dụng: backend chưa có nguồn tải được cấp phép và dữ liệu độ phân giải. TTDL không vượt giới hạn truy cập của nền tảng.</p>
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

  const fileInput=document.getElementById('mediaFile');
  const info=document.getElementById('mediaFileInfo');
  const status=document.getElementById('mediaToolsStatus');
  const mp4Button=document.getElementById('saveMp4Btn');
  const mp3Button=document.getElementById('makeMp3Btn');
  let selectedFile=null;

  const isMp4=file=>!!file&&(file.type==='video/mp4'||/\.mp4$/i.test(file.name));
  const isAudio=file=>!!file&&file.type.startsWith('audio/');

  function report(message,error=false){
    status.textContent=message;
    status.style.background=error?'#fff4e8':'#eef8f1';
    status.style.color=error?'#80520d':'#24623c';
  }
  function setBusy(busy){
    mp3Button.disabled=busy||!selectedFile||(!isMp4(selectedFile)&&!isAudio(selectedFile));
    mp4Button.disabled=busy||!isMp4(selectedFile);
  }
  fileInput.addEventListener('change',()=>{
    selectedFile=fileInput.files&&fileInput.files[0]||null;
    if(!selectedFile){info.textContent='Chưa chọn tệp.';setBusy(false);return;}
    info.textContent=selectedFile.name+' · '+(selectedFile.size/1024/1024).toFixed(2)+' MB';
    setBusy(false);
    report(isMp4(selectedFile)?'Đã nhận video MP4. Bạn có thể tải bản gốc hoặc thử trích xuất âm thanh thành MP3.'
      :isAudio(selectedFile)?'Đã nhận tệp âm thanh. Có thể chuyển sang MP3.'
      :'Định dạng chưa được hỗ trợ.',!isMp4(selectedFile)&&!isAudio(selectedFile));
  });

  mp4Button.addEventListener('click',()=>{
    if(!isMp4(selectedFile))return;
    const url=URL.createObjectURL(selectedFile);
    const link=document.createElement('a');
    link.href=url;link.download=selectedFile.name;
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    report('Đã tải bản MP4 gốc bạn chọn. TTDL không thay đổi chất lượng hoặc logo của tệp.');
  });

  async function encodeMp3(audioBuffer,baseName){
    if(!window.lamejs||!window.lamejs.Mp3Encoder)throw new Error('Không tải được bộ mã hóa MP3. Hãy kiểm tra kết nối và tải lại trang.');
    const channels=Math.min(2,audioBuffer.numberOfChannels);
    const targetRate=44100;
    let buffer=audioBuffer;
    if(buffer.sampleRate!==targetRate||buffer.numberOfChannels!==channels){
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      if(!Offline)throw new Error('Trình duyệt không hỗ trợ chuẩn hóa âm thanh.');
      const length=Math.ceil(buffer.length*targetRate/buffer.sampleRate);
      const offline=new Offline(channels,length,targetRate);
      const source=offline.createBufferSource();source.buffer=buffer;source.connect(offline.destination);source.start(0);
      buffer=await offline.startRendering();
    }
    const encoder=new lamejs.Mp3Encoder(channels,targetRate,128),chunks=[];
    const left=buffer.getChannelData(0),right=channels===2?buffer.getChannelData(1):null;
    const toInt16=(data,start,end)=>{
      const out=new Int16Array(end-start);
      for(let i=start;i<end;i++){const sample=Math.max(-1,Math.min(1,data[i]));out[i-start]=sample<0?sample*32768:sample*32767;}
      return out;
    };
    for(let start=0;start<buffer.length;start+=1152){
      const end=Math.min(start+1152,buffer.length),l=toInt16(left,start,end);
      const encoded=channels===2?encoder.encodeBuffer(l,toInt16(right,start,end)):encoder.encodeBuffer(l);
      if(encoded.length)chunks.push(new Uint8Array(encoded));
    }
    const tail=encoder.flush();if(tail.length)chunks.push(new Uint8Array(tail));
    const blob=new Blob(chunks,{type:'audio/mpeg'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=(baseName.replace(/\.[^.]+$/,'')||'audio')+'.mp3';
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  async function decodeAudioFile(file){
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)throw new Error('Trình duyệt không hỗ trợ xử lý âm thanh.');
    const context=new AudioCtx();
    try{return await context.decodeAudioData(await file.arrayBuffer());}
    finally{await context.close();}
  }

  async function extractVideoAudio(file){
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)throw new Error('Trình duyệt không hỗ trợ xử lý âm thanh.');
    const video=document.createElement('video');
    const objectUrl=URL.createObjectURL(file);
    video.preload='auto';video.playsInline=true;video.src=objectUrl;
    video.style.position='fixed';video.style.width='2px';video.style.height='2px';video.style.opacity='0';video.style.pointerEvents='none';
    document.body.appendChild(video);
    let stream=null,recorder=null;
    try{
      await new Promise((resolve,reject)=>{
        video.onloadedmetadata=()=>resolve();
        video.onerror=()=>reject(new Error('Không đọc được video. Hãy thử tệp MP4 khác.'));
      });
      if(!Number.isFinite(video.duration)||video.duration<=0)throw new Error('Không xác định được thời lượng video.');
      if(video.duration>600)throw new Error('Video dài hơn 10 phút. Hãy chọn tệp ngắn hơn.');
      if(typeof video.captureStream!=='function'&&typeof video.mozCaptureStream!=='function')
        throw new Error('Trình duyệt này chưa hỗ trợ trích xuất âm thanh từ video. Hãy thử Chrome hoặc Edge trên máy tính.');
      stream=(video.captureStream||video.mozCaptureStream).call(video);
      const tracks=stream.getAudioTracks();
      if(!tracks.length)throw new Error('Video không có luồng âm thanh để trích xuất.');
      if(!window.MediaRecorder)throw new Error('Trình duyệt không hỗ trợ ghi luồng âm thanh.');
      const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(type=>MediaRecorder.isTypeSupported(type));
      if(!mime)throw new Error('Trình duyệt không hỗ trợ định dạng trung gian âm thanh cần thiết.');
      const audioStream=new MediaStream(tracks);
      const parts=[];
      recorder=new MediaRecorder(audioStream,{mimeType:mime,audioBitsPerSecond:160000});
      const finished=new Promise((resolve,reject)=>{
        recorder.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data);};
        recorder.onerror=()=>reject(new Error('Có lỗi khi đọc luồng âm thanh từ video.'));
        recorder.onstop=()=>resolve(new Blob(parts,{type:mime}));
      });
      recorder.start(1000);
      await video.play();
      await new Promise((resolve,reject)=>{
        video.onended=resolve;
        video.onerror=()=>reject(new Error('Video bị gián đoạn trong khi trích xuất.'));
      });
      if(recorder.state!=='inactive')recorder.stop();
      const recorded=await finished;
      if(!recorded.size)throw new Error('Không thu được âm thanh. Video có thể không có tiếng.');
      return await decodeAudioFile(recorded);
    }finally{
      if(recorder&&recorder.state!=='inactive')recorder.stop();
      if(stream)stream.getTracks().forEach(track=>track.stop());
      video.pause();video.removeAttribute('src');video.load();video.remove();URL.revokeObjectURL(objectUrl);
    }
  }

  mp3Button.addEventListener('click',async()=>{
    if(!selectedFile||(!isMp4(selectedFile)&&!isAudio(selectedFile)))return;
    if(selectedFile.size>100*1024*1024){report('Tệp vượt quá 100 MB. Hãy chọn tệp nhỏ hơn để tránh quá tải bộ nhớ.',true);return;}
    setBusy(true);
    try{
      let audio;
      if(isAudio(selectedFile)){
        report('Đang đọc và giải mã âm thanh...');
        audio=await decodeAudioFile(selectedFile);
      }else{
        report('Đang phát video trong trình duyệt để trích xuất âm thanh. Quá trình diễn ra theo thời lượng video...');
        audio=await extractVideoAudio(selectedFile);
      }
      if(audio.duration>600)throw new Error('Âm thanh dài hơn 10 phút. Hãy chọn tệp ngắn hơn.');
      report('Đang mã hóa MP3...');
      await encodeMp3(audio,selectedFile.name);
      report('Hoàn tất! Tệp MP3 đã được tạo ngay trên thiết bị của bạn.');
    }catch(error){report('Không thể chuyển đổi: '+error.message,true);}
    finally{setBusy(false);}
  });
})();