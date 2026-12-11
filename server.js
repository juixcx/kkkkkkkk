'use strict';

const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const JavaScriptObfuscator = require('javascript-obfuscator');
const { minify: minifyHtml } = require('html-minifier-terser');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MAX_CHARS = 50 * 1024 * 1024;

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve the main web interface explicitly at the root URL.
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use('/api/', rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่' }
}));

function obfuscatorOptions(level) {
  const base = {
    compact: true,
    simplify: true,
    identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false,
    stringArray: true,
    stringArrayThreshold: 0.75,
    rotateStringArray: true,
    shuffleStringArray: true,
    transformObjectKeys: false,
    numbersToExpressions: true,
    unicodeEscapeSequence: false,
    sourceMap: false,
    selfDefending: false,
    debugProtection: false,
    disableConsoleOutput: false
  };

  if (level === 'normal') return base;

  if (level === 'strong') {
    return {
      ...base,
      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 0.45,
      stringArrayEncoding: ['base64'],
      stringArrayWrappersCount: 1,
      stringArrayWrappersType: 'function',
      stringArrayWrappersChainedCalls: true
    };
  }

  if (level === 'maximum') {
    return {
      ...base,
      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 0.7,
      deadCodeInjection: true,
      deadCodeInjectionThreshold: 0.12,
      stringArrayEncoding: ['base64'],
      stringArrayWrappersCount: 2,
      stringArrayWrappersType: 'function',
      stringArrayWrappersChainedCalls: true,
      splitStrings: true,
      splitStringsChunkLength: 8
    };
  }

  return {
    ...base,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.85,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 0.18,
    stringArrayEncoding: ['rc4'],
    stringArrayWrappersCount: 3,
    stringArrayWrappersType: 'function',
    stringArrayWrappersChainedCalls: true,
    splitStrings: true,
    splitStringsChunkLength: 5,
    numbersToExpressions: true,
    simplify: true
  };
}

app.post('/api/obfuscate', async (req, res) => {
  try {
    const { source, type, level = 'strong' } = req.body || {};

    if (typeof source !== 'string' || !source.trim()) {
      return res.status(400).json({ error: 'กรุณาวางโค้ดก่อนเริ่มทำงาน' });
    }
    if (source.length > MAX_CHARS) {
      return res.status(413).json({ error: `โค้ดยาวเกินกำหนด สูงสุด ${MAX_CHARS.toLocaleString()} ตัวอักษร` });
    }
    if (!['html', 'js'].includes(type)) {
      return res.status(400).json({ error: 'ประเภทไฟล์ไม่ถูกต้อง' });
    }
    if (!['normal', 'strong', 'maximum', 'extreme'].includes(level)) {
      return res.status(400).json({ error: 'ระดับการแปลงไม่ถูกต้อง' });
    }

    let output;
    if (type === 'js') {
      output = JavaScriptObfuscator.obfuscate(source, obfuscatorOptions(level)).getObfuscatedCode();
    } else {
      output = await minifyHtml(source, {
        collapseWhitespace: true,
        removeComments: true,
        removeRedundantAttributes: true,
        removeEmptyAttributes: true,
        minifyCSS: true,
        minifyJS: false,
        removeOptionalTags: false,
        decodeEntities: false
      });
    }

    res.json({
      output,
      inputBytes: Buffer.byteLength(source, 'utf8'),
      outputBytes: Buffer.byteLength(output, 'utf8'),
      type,
      level
    });
  } catch (err) {
    console.error('Transform failed:', err);
    res.status(500).json({
      error: 'แปลงโค้ดไม่สำเร็จ กรุณาตรวจสอบ syntax แล้วลองอีกครั้ง',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`ULTRA OBF PRO ready: http://localhost:${PORT}`);
});
