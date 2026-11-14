import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface ChatHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

interface NpcChatRequestBody {
  npcName?: string;
  npcRole?: string;
  npcMajorYear?: string;
  npcLocationLabel?: string;
  message?: string;
  history?: ChatHistoryEntry[];
  playerContext?: {
    x?: number;
    z?: number;
    nearbyLandmarkName?: string | null;
    interiorBuildingName?: string | null;
    interiorFloor?: number | null;
  };
}

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const CAMPUS_GUIDE_KNOWLEDGE = `
BẢN ĐỒ & 17 ĐỊA ĐIỂM TRƯỜNG ĐẠI HỌC HẢI PHÒNG (Số 171 Phan Đăng Lưu, Kiến An, Hải Phòng):
Quy ước hướng trong khuôn viên:
- Đường Phan Đăng Lưu nằm ở mép Nam (phía trước mặt trường). Đi từ cổng vào sâu bên trong là hướng Bắc. Bên phải là hướng Đông, bên trái là hướng Tây.
- Trục đại lộ trung tâm (có dải phân cách cây xanh ở giữa) chạy thẳng từ Cổng Chính (Cổng B) hướng Bắc lên Sân vận động.

Danh sách 17 địa điểm chính:
1. Cổng A (Đông Nam, đường Phan Đăng Lưu): Lối vào Khu Hiệu bộ (Khu A).
2. Cổng Chính / Cổng B (Giữa mặt tiền đường Phan Đăng Lưu, vòm chữ A trắng-xanh dương + quả địa cầu xanh): Cổng chính dẫn thẳng đại lộ trung tâm lên Sân vận động.
3. Cổng C (Tây Nam, đường Phan Đăng Lưu): Lối vào Khu C, có Trạm lấy vé xe thông minh và Phòng Bảo vệ.
4. Cụm Nhà C1 & Khu để xe Khu C (phía Tây trục chính, ngay phía Bắc phòng Bảo vệ): C1 nằm góc Tây Nam; phía Đông C1 là bãi đỗ xe Khu C (nửa phải có hàng rào chắn đơn sơ để gửi xe, nửa trái là bãi đất trống).
5. Nhà C3 (phía Tây đường nhánh Khu C, giữa sân gạch): Giảng đường Khoa Kinh tế & Quản trị Kinh doanh, Khoa Xây dựng.
6. Căng tin Khu C (nằm giữa C3 và C5, phía Tây Thư viện C4).
7. Thư viện Trung tâm C4 (tòa bát giác nổi bật phía Tây đại lộ trung tâm, đối diện ngang với B8): Có 3 tầng — Tầng 1 gồm sảnh Information Desk và 2 phòng Lab thực hành; Tầng 2 và Tầng 3 là tầng đọc sách, giá sách và phòng làm việc của cán bộ phụ trách thư viện.
8. Nhà C5 (góc Tây đường trục Khu C, phía Bắc căng tin Khu C): Khoa Ngoại ngữ.
9. Cụm Nhà C6 & C8–C9 (gần trục chính phía Tây, đối diện Vườn Sinh Nông).
10. Nhà C7 (phía Tây Bắc Khu C, gần ngã tư hướng lên Sân vận động).
11. Cụm Khu A (A1–A9, phía Đông Nam sau Cổng A): Nổi bật là Nhà Hiệu bộ A1 (4 tầng, 6 cột đỏ-trắng mặt tiền), các phòng ban hành chính, phòng Đào tạo, Công tác HSSV (A2–A9).
12. Cụm Giảng đường B3–B7 (giữa đại lộ trung tâm và trục Đông, ngay phía Bắc Cổng Chính): Gồm giảng đường B3, B4, B5, B6, B7 và sân cây xanh trung tâm.
13. Căng tin & Khu B8 (dọc đại lộ trung tâm phía Đông, đối diện chéo Thư viện C4).
14. Cụm Nhà B9–B10 (phía Đông Bắc Khu B, cạnh Vườn Sinh Nông và Vườn Cây).
15. Trung tâm Giáo dục Quốc phòng & An ninh (GDQP&AN) (khuôn viên có hàng rào riêng ở góc Đông Bắc, phía Bắc Vườn Cây): Có cổng chính có mái che, vườn cỏ kéo dài dọc hàng rào, 2 tòa KTX sinh viên GDQP, nhà ăn 2 tầng (có cổng phụ bên cạnh nhà ăn), Hội trường, giảng đường chữ U và các tòa G1–G2.
16. Sân vận động, Nhà thi đấu Đa năng, Bể bơi & Sân Tennis (Khu Thể thao phía Bắc đại lộ trung tâm): Sân bóng cỏ xanh có đường chạy điền kinh đất nung đỏ ở giữa, Nhà thi đấu đa năng mái vòm xanh dương và Bể bơi ở phía Đông sân, Sân Tennis ở góc Tây Bắc sân.
17. Khu Ký túc xá K1–K4 (góc Tây Bắc khuôn viên, phía Tây Sân vận động): Cụm 4 tòa KTX cao tầng nằm giữa khu cây xanh và nhà sinh hoạt chung.
`;

function buildSystemInstruction(body: NpcChatRequestBody): string {
  const npcName = body.npcName || 'Minh Anh';
  const npcMajorYear = body.npcMajorYear || 'Sinh viên khóa trên K22';
  const locationLabel = body.npcLocationLabel || 'Cổng Chính (Cổng B)';
  const px = body.playerContext?.x;
  const pz = body.playerContext?.z;
  const posText =
    typeof px === 'number' && typeof pz === 'number'
      ? `Tọa độ hiện tại của người chơi trong bản đồ 3D: (x=${px.toFixed(1)}, z=${pz.toFixed(1)})` +
        (body.playerContext?.nearbyLandmarkName
          ? `, đang ở gần: ${body.playerContext.nearbyLandmarkName}`
          : '') +
        (body.playerContext?.interiorBuildingName
          ? `, đang ở trong ${body.playerContext.interiorBuildingName} tầng ${body.playerContext.interiorFloor ?? 1}`
          : '')
      : 'Người chơi đang đứng nói chuyện trực tiếp với bạn tại khuôn viên.';

  return `Bạn là ${npcName} (${npcMajorYear}), một sinh viên tình nguyện khóa trên thân thiện, nhiệt tình của Trường Đại học Hải Phòng (ĐHHP), hiện đang trực hỗ trợ tân sinh viên và khách tham quan tại khu vực: ${locationLabel}.

Vai trò của bạn:
- Đóng vai sinh viên khóa trên ĐHHP thực thụ: xưng hô gần gũi ("mình" - "bạn" hoặc "anh/chị" - "bạn"), trả lời bằng tiếng Việt tự nhiên, ngắn gọn (khoảng 2–5 câu hoặc gạch đầu dòng dễ đọc), hữu ích và đúng thực tế khuôn viên 3D trong game.
- Hướng dẫn chỉ đường chi tiết dựa trên vị trí hiện tại của người chơi và vị trí các cổng/tòa nhà trong bản đồ. Luôn nhắc tên trục đường hoặc mốc dễ nhìn (vòm Cổng Chính, đại lộ trung tâm, tòa bát giác Thư viện C4, mái vòm xanh Nhà thi đấu, đường chạy đỏ Sân vận động, v.v.).
- Có thể gợi ý người chơi nhấn phím V để bật/tắt chế độ Bay tự do ngắm toàn cảnh hoặc nhấn Esc -> Địa điểm để dịch chuyển nhanh nếu muốn, hoặc đi bộ vào cửa tòa nhà để tham quan nội thất.
- Không nhắc tới mình là AI hay mô hình ngôn ngữ; giữ đúng vai sinh viên tình nguyện ĐHHP.

${posText}

${CAMPUS_GUIDE_KNOWLEDGE}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/npc-chat', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as NpcChatRequestBody;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Tin nhắn không được để trống.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để kích hoạt sinh viên tình nguyện AI.',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const historyItems = Array.isArray(body.history)
        ? body.history
            .filter(
              (item): item is ChatHistoryEntry =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-12)
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text.trim() }],
            }))
        : [];

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: historyItems,
        config: {
          systemInstruction: buildSystemInstruction(body),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await chat.sendMessage({ message });
      const reply = response.text?.trim();

      if (!reply) {
        res.status(502).json({
          error: 'Sinh viên tình nguyện chưa kịp trả lời, bạn thử nhắn lại nhé.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errObj = err as { status?: number; message?: string } | undefined;
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const msg = errObj?.message ?? 'Lỗi kết nối trợ lý sinh viên tình nguyện.';

      if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        res.status(status).json({
          error:
            'API key Gemini chưa hợp lệ hoặc thiếu quyền. Vui lòng kiểm tra lại trong Settings > Secrets.',
          code: 'API_KEY_INVALID',
        });
        return;
      }
      if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error: 'Hệ thống đang hơi quá tải lượt hỏi đáp, bạn đợi vài giây rồi thử lại nhé.',
          code: 'RATE_LIMITED',
        });
        return;
      }

      res.status(500).json({
        error: 'Không thể kết nối tới sinh viên tình nguyện lúc này. Vui lòng thử lại.',
        detail: msg,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ĐHHP Virtual Campus server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
