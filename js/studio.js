/* Ave TV - preview de câmara/microfone (local, no navegador) */
(function () {
  const startBtn = document.getElementById('cam-start');
  const stopBtn = document.getElementById('cam-stop');
  const video = document.getElementById('cam-video');
  const status = document.getElementById('cam-status');
  if (!startBtn || !video) return;

  let stream = null;

  function setStatus(text, kind) {
    if (!status) return;
    status.textContent = text;
    status.style.color = kind === 'ok' ? '#8fdca8' : kind === 'err' ? '#ffb3b1' : '#a7b0ba';
  }

  async function start() {
    try {
      setStatus('A pedir acesso à câmara/microfone...', '');
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      video.srcObject = stream;
      await video.play();
      setStatus('Câmara/microfone ativos (pré-visualização local).', 'ok');
      startBtn.style.display = 'none';
      stopBtn.style.display = '';
    } catch (e) {
      const msg = (e && e.name === 'NotAllowedError')
        ? 'Permissão negada. Autoriza a câmara/microfone no navegador.'
        : 'Não foi possível aceder à câmara/microfone. Usa HTTPS ou localhost.';
      setStatus(msg, 'err');
    }
  }

  function stop() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    video.srcObject = null;
    setStatus('Câmara desligada.', '');
    startBtn.style.display = '';
    stopBtn.style.display = 'none';
  }

  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', stop);
  window.addEventListener('beforeunload', stop);
})();