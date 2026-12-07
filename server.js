import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API = 'https://api.magichour.ai';
const KEY = process.env.MAGIC_HOUR_API_KEY;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(allowed.includes(file.mimetype) ? null : new Error('केवल JPG, PNG या WEBP फोटो अपलोड करें।'), allowed.includes(file.mimetype));
  }
});

const generationLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.GENERATIONS_PER_HOUR || 3),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'इस वेबसाइट की प्रति घंटे की सुरक्षा सीमा पूरी हो गई है। एक घंटे बाद फिर कोशिश करें।' }
});

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'MotionCraft AI', provider: 'Magic Hour', mode: 'free-trial-credits' }));

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${KEY}`, Accept: 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = data.code || '';
    if (response.status === 402 || code === 'insufficient_credits') {
      throw new Error('आपके Magic Hour के फ्री ट्रायल क्रेडिट खत्म हो गए हैं। कोई भुगतान अपने-आप नहीं होगा।');
    }
    if (response.status === 401) throw new Error('Magic Hour API Key सही नहीं है। सर्वर सेटिंग में इसे जाँचें।');
    throw new Error(data.message || `AI सेवा से समस्या आई (HTTP ${response.status})।`);
  }
  return data;
}

app.post('/api/generate', generationLimit, upload.single('image'), async (req, res) => {
  try {
    if (!KEY) return res.status(503).json({ error: 'सर्वर पर MAGIC_HOUR_API_KEY सेट नहीं है।' });
    if (!req.file) return res.status(400).json({ error: 'पहले अपनी फोटो अपलोड करें।' });
    const prompt = String(req.body.prompt || '').trim();
    if (prompt.length < 5 || prompt.length > 1500) return res.status(400).json({ error: 'वीडियो प्रॉम्प्ट 5 से 1500 अक्षरों के बीच होना चाहिए।' });

    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[req.file.mimetype];
    const uploadInfo = await apiRequest(`${API}/v1/files/upload-urls`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ type: 'image', extension: ext }] })
    });
    const asset = uploadInfo.items?.[0];
    if (!asset?.upload_url || !asset?.file_path) throw new Error('फोटो अपलोड लिंक नहीं मिला। कृपया फिर कोशिश करें।');

    const putResponse = await fetch(asset.upload_url, {
      method: 'PUT', headers: { 'Content-Type': req.file.mimetype }, body: req.file.buffer
    });
    if (!putResponse.ok) throw new Error('फोटो AI सेवा पर अपलोड नहीं हो सकी।');

    const job = await apiRequest(`${API}/v1/image-to-video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({
        name: 'MotionCraft AI Video',
        end_seconds: 3,
        model: 'ltx-2.5',
        resolution: '480p',
        audio: false,
        style: { prompt },
        assets: { image_file_path: asset.file_path }
      })
    });
    if (!job.id) throw new Error('AI वीडियो प्रोजेक्ट शुरू नहीं हो पाया।');
    res.json({ projectId: job.id, creditsCharged: job.credits_charged ?? null, status: 'queued' });
  } catch (error) {
    console.error('Generation request failed:', error?.message || error);
    res.status(500).json({ error: String(error?.message || 'वीडियो जनरेशन में समस्या आई।').slice(0, 400) });
  }
});

app.get('/api/status/:id', async (req, res) => {
  try {
    if (!KEY) return res.status(503).json({ error: 'सर्वर पर MAGIC_HOUR_API_KEY सेट नहीं है।' });
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{5,100}$/.test(id)) return res.status(400).json({ error: 'गलत प्रोजेक्ट ID।' });
    const project = await apiRequest(`${API}/v1/video-projects/${encodeURIComponent(id)}`);
    const videoUrl = project.status === 'complete' ? project.downloads?.[0]?.url : null;
    res.json({ status: project.status, videoUrl, error: project.error?.message || null, creditsCharged: project.credits_charged ?? null });
  } catch (error) {
    res.status(500).json({ error: String(error?.message || 'वीडियो की स्थिति नहीं मिल सकी।').slice(0, 400) });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'फोटो 15 MB से छोटी होनी चाहिए।' });
  return res.status(400).json({ error: err.message || 'अपलोड में समस्या आई।' });
});

app.listen(PORT, () => console.log(`MotionCraft AI running on port ${PORT}`));
