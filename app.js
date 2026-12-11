(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const source = $('source');
  const output = $('output');
  const status = $('status');
  let type = 'js';

  function setStatus(text, kind = '') {
    status.textContent = text;
    status.className = `status ${kind}`;
  }
  function formatBytes(n) {
    return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(2)} KB`;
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
    button.addEventListener('click', () => {
      type = button.dataset.type;
      document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === button));
      source.placeholder = type === 'js'
        ? 'วาง JavaScript ที่ต้องการ Obfuscate...'
        : 'วาง HTML ที่ต้องการ Minify...';
      $('level').disabled = type === 'html';
      output.value = '';
      $('outputTag').textContent = 'WAITING';
      $('before').textContent = $('after').textContent = $('delta').textContent = '—';
      setStatus(type === 'js' ? 'JavaScript mode พร้อมแปลง' : 'HTML mode จะย่อ HTML/CSS และคง inline JavaScript ไว้');
    });
  });

  $('run').addEventListener('click', async () => {
    const code = source.value;
    if (!code.trim()) return setStatus('กรุณาวางโค้ดก่อนเริ่มทำงาน', 'bad');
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
    source.value = type === 'js'
      ? 'function greet(name) {\\n  const message = "Hello, " + name;\\n  console.log(message);\\n  return message;\\n}\\ngreet("Developer");'
      : '<!doctype html>\\n<html><head><title>Demo</title><style>.title { color: purple; padding: 10px; }</style></head><body><!-- demo --><h1 class="title">Hello OBF</h1></body></html>';
    setStatus('ใส่ตัวอย่างแล้ว');
  });

  $('clear').addEventListener('click', () => {
    source.value = '';
    output.value = '';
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
    const blob = new Blob([output.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = type === 'html' ? 'minified.html' : 'obfuscated.js';
    link.click();
    URL.revokeObjectURL(url);
  });

  checkServer();
})();
