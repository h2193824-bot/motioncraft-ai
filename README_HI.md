# MotionCraft AI — फोटो से AI वीडियो

यह मोबाइल-फ्रेंडली हिंदी वेबसाइट आपकी अपलोड की हुई फोटो और लिखे हुए motion prompt से छोटा AI वीडियो बनाने के लिए Magic Hour API से जुड़ती है।

## वेबसाइट में शामिल सुविधाएँ

- मोबाइल और डेस्कटॉप के लिए responsive dark studio interface
- JPG / PNG / WEBP फोटो upload और preview (अधिकतम 15 MB)
- तैयार motion prompt बटन: natural smile, head turn, camera movement और wave
- Prompt character counter और फोटो हटाने का बटन
- LTX 2.5 मॉडल, 480p, 3 सेकंड, बिना ऑडियो का कम-क्रेडिट preset
- Server-side image upload, generation status polling, video preview और download link
- API key केवल server environment में; browser में नहीं
- प्रति IP प्रति घंटे generation limit (डिफॉल्ट 3)

## जरूरी: ZIP और live website में फर्क

यह एक तैयार project package है، ابھی live/public website نہیں۔ اسے internet پر کھولنے کے لیے hosting پر deploy کرنا اور اپنی Magic Hour API key محفوظ طریقے سے server environment میں ڈالنا ضروری ہے۔ یہ کام آپ کے hosting/API accounts کی منظوری اور credentials کے بغیر خودکار طور پر مکمل نہیں ہو سکتا۔ API credits محدود ہو سکتے ہیں؛ unlimited free generation کی guarantee نہیں ہے۔ کوئی auto-payment یا auto-top-up اس code میں enable نہیں ہے۔

## Render پر deploy (एक बार सेटअप)

1. ZIP को extract करें। `motioncraft-ai` folder के अंदर की files को GitHub repository के root में upload करें। `.env` या API key कभी GitHub पर upload न करें।
2. Render.com में New → Web Service चुनकर GitHub repository connect करें।
3. Build Command `npm install` और Start Command `npm start` रखें। Node version 20 रखें।
4. Magic Hour Developer Hub पर account बनाकर API key बनाएँ: https://magichour.ai/developer?tab=api-keys
5. Render → Environment में `MAGIC_HOUR_API_KEY` नाम का secret environment variable बनाएँ और उसमें अपनी API key डालें। वैकल्पिक: `GENERATIONS_PER_HOUR` = `3`। API key किसी chat या public post में साझा न करें।
6. Deploy करें। Render द्वारा दिया गया URL खोलें। `/api/health` पर `{ "ok": true }` आना चाहिए। फिर फोटो और prompt से टेस्ट करें।

## लोकल कंप्यूटर पर चलाना

Node.js 20+ चाहिए। `motioncraft-ai` folder में terminal खोलें:

```bash
npm install
```

`.env.example` की कॉपी `.env` नाम से बनाएँ और उसमें अपनी key भरें:

```env
MAGIC_HOUR_API_KEY=अपनी_असली_key
PORT=3000
GENERATIONS_PER_HOUR=3
```

फिर चलाएँ:

```bash
npm start
```

ब्राउज़र में `http://localhost:3000` खोलें।

## सीमाएँ और सुरक्षा

- API key के बिना image-to-video generation काम नहीं करेगा। वेबसाइट का free preview और API trial credits अलग हो सकते हैं। अपने Magic Hour dashboard में API credits और model access जाँचें।
- यह project 3 सेकंड / 480p / no-audio preset भेजता है; provider की उपलब्धता और credit cost account के अनुसार बदल सकती है।
- Video पूरा होने पर provider temporary download URL देता है; वीडियो तुरंत अपने फोन/कंप्यूटर में save कर लें।
- वेबसाइट server पर upload की गई फोटो को इस app में स्थायी रूप से store नहीं करती; provider processing के लिए फोटो भेजी जाती है। केवल अपनी या अनुमति-प्राप्त फोटो upload करें।
- यह project किसी third-party AI service की official website नहीं है; यह उस service की API का उपयोग करने वाला independent interface है।
