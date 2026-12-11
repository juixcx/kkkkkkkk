(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const source = $('source');
  const output = $('output');
  const status = $('status');
  let type = 'js';
  let loadedName = '';

  function setStatus(text, kind = '') {
    status.textContent = text;
    status.className = `status ${kind}`;
  }
  function formatBytes(n) {
    return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(2)} KB`;
  }
  function setType(nextType) {
    type = nextType;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.type === type));
    source.placeholder = type === 'js'
      ? 'วาง JavaScript ที่ต้องการ Obfuscate...'
      : 'วาง HTML ที่ต้องการ Minify...';
    $('level').disabled = type === 'html';
    output.value = '';
    $('outputTag').textContent = 'WAITING';
    $('before').textContent = $('after').textContent = $('delta').textContent = '—';
    setStatus(type === 'js' ? 'JavaScript mode พร้อมแปลง' : 'HTML mode จะย่อ HTML/CSS และคง inline JavaScript ไว้');
  }
  async function checkServer() {
    try {
      const r = await fetch('/api/health');
      if (!r.ok) throw new Error();
      setStatus('✓ เซิร์ฟเวอร์พร้อมใช้งาน', 'good');
    } catch {
      setStatus('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณารันคำสั่ง npm start', 'bad');
    }
  }

  document.querySelectorAll('.tab').forEach(button => {
    button.addEventListener('click', () => setType(button.dataset.type));
  });

  $('fileInput').addEventListener('change', async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    const nextType = ['html', 'htm'].includes(ext) ? 'html' : 'js';
    if (!['js', 'mjs', 'cjs', 'html', 'htm'].includes(ext)) {
      setStatus('รองรับเฉพาะไฟล์ .js, .mjs, .cjs, .html และ .htm', 'bad');
      event.target.value = '';
      return;
    }
    if (file.size > 5000000) {
      setStatus('ไฟล์ใหญ่เกินกำหนด (สูงสุด 5000 KB)', 'bad');
      event.target.value = '';
      return;
    }
    try {
      source.value = await file.text();
      loadedName = file.name;
      $('fileName').textContent = `${file.name} (${formatBytes(file.size)})`;
      setType(nextType);
      setStatus(`โหลดไฟล์ ${file.name} แล้ว`, 'good');
    } catch {
      setStatus('อ่านไฟล์ไม่สำเร็จ', 'bad');
    }
  });

  $('run').addEventListener('click', async () => {
    const code = source.value;
    if (!code.trim()) return setStatus('กรุณาเลือกไฟล์หรือวางโค้ดก่อน', 'bad');
    const button = $('run');
    button.disabled = true;
    button.textContent = 'กำลังประมวลผล...';
    setStatus('กำลังแปลงโค้ดบนเซิร์ฟเวอร์...');
    try {
      const response = await fetch('/api/obfuscate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: code, type, level: $('level').value })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'ประมวลผลไม่สำเร็จ');
      output.value = data.output;
      $('outputTag').textContent = 'SUCCESS';
      $('before').textContent = formatBytes(data.inputBytes);
      $('after').textContent = formatBytes(data.outputBytes);
      const change = data.outputBytes - data.inputBytes;
      $('delta').textContent = `${change >= 0 ? '+' : ''}${(change / Math.max(data.inputBytes, 1) * 100).toFixed(1)}%`;
      setStatus('✓ แปลงโค้ดสำเร็จแล้ว', 'good');
    } catch (error) {
      setStatus(error.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่', 'bad');
    } finally {
      button.disabled = false;
      button.textContent = '⚡ เริ่มแปลงโค้ด';
    }
  });

  $('sample').addEventListener('click', () => {
    loadedName = '';
    $('fileName').textContent = 'ใช้โค้ดตัวอย่าง';
    source.value = type === 'js'
      ? 'function greet(name) {\n  const message = "Hello, " + name;\n  console.log(message);\n  return message;\n}\ngreet("Developer");'
      : '<!doctype html>\n<html><head><title>Demo</title><style>.title { color: purple; padding: 10px; }</style></head><body><!-- demo --><h1 class="title">Hello OBF</h1></body></html>';
    setStatus('ใส่ตัวอย่างแล้ว');
  });

  $('clear').addEventListener('click', () => {
    source.value = '';
    output.value = '';
    loadedName = '';
    $('fileInput').value = '';
    $('fileName').textContent = 'ยังไม่ได้เลือกไฟล์';
    $('outputTag').textContent = 'WAITING';
    $('before').textContent = $('after').textContent = $('delta').textContent = '—';
    setStatus('ล้างข้อมูลแล้ว');
  });

  $('copy').addEventListener('click', async () => {
    if (!output.value) return setStatus('ยังไม่มีผลลัพธ์ให้คัดลอก', 'bad');
    try {
      await navigator.clipboard.writeText(output.value);
      setStatus('คัดลอกผลลัพธ์แล้ว', 'good');
    } catch {
      output.focus();
      output.select();
      document.execCommand('copy');
      setStatus('คัดลอกผลลัพธ์แล้ว', 'good');
    }
  });

  $('download').addEventListener('click', () => {
    if (!output.value) return setStatus('ยังไม่มีผลลัพธ์ให้ดาวน์โหลด', 'bad');
    const blob = new Blob([output.value], { type: type === 'html' ? 'text/html;charset=utf-8' : 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fallback = type === 'html' ? 'minified.html' : 'obfuscated.js';
    link.href = url;
    link.download = loadedName ? loadedName.replace(/\.(mjs|cjs|js|html|htm)$/i, type === 'html' ? '.min.html' : '.obf.js') : fallback;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  checkServer();
})();
