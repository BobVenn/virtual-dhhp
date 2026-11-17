import { CampusNpcDef } from './npcs';
import { QuestStep } from '../types/campus';

export interface QuestDefinition {
  step: 1 | 2 | 3 | 4;
  title: string;
  shortDesc: string;
  locationHint: string;
}

export const ONBOARDING_QUESTS: QuestDefinition[] = [
  {
    step: 1,
    title: 'Nhiệm vụ 1 · Báo danh',
    shortDesc:
      'Lại gần bác bảo vệ hoặc sinh viên tình nguyện ở cổng 171 Phan Đăng Lưu và bấm [E] để nhận Thẻ Sinh Viên.',
    locationHint: 'Cổng Chính / Cổng A / Cổng C (171 Phan Đăng Lưu)',
  },
  {
    step: 2,
    title: 'Nhiệm vụ 2 · Nạp năng lượng',
    shortDesc:
      'Đi vào Căng-tin (B8 hoặc Khu C), bấm [E] vào quầy đồ ăn và chọn mua Bánh mì pate Hải Phòng hoặc Trà cúc.',
    locationHint: 'Căng-tin Khu B8 (bên phải đại lộ) hoặc Căng-tin Khu C',
  },
  {
    step: 3,
    title: 'Nhiệm vụ 3 · Thử thách Thư viện',
    shortDesc:
      'Vào Thư viện tròn C4, bấm [E] ở kệ sách hoặc cô thủ thư để trả lời đúng hết 3 câu hỏi về ĐH Hải Phòng.',
    locationHint: 'Thư viện Trung tâm C4 (tòa tròn phía Tây đại lộ)',
  },
  {
    step: 4,
    title: 'Nhiệm vụ 4 · Kịp giờ khai giảng',
    shortDesc:
      'Đến Hội trường Lớn A1 (tòa 1 tầng bề thế giữa sân Khu A) và bấm [E] ngồi vào một hàng ghế đại biểu/sinh viên để hoàn thành ngày nhập học.',
    locationHint: 'Hội trường Lớn A1 (1 tầng) · Trung tâm Khu A (Cổng A)',
  },
];

export const LIBRARY_CHALLENGE_INDICES = [0, 1, 2];

export function formatDurationVietnamese(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  return `${mins} phút ${secs < 10 ? `0${secs}` : secs} giây`;
}

export function getStaticNpcReply(
  npc: CampusNpcDef,
  message: string,
  playerContext: {
    x: number;
    z: number;
    nearbyLandmarkName: string | null;
    interiorBuildingName: string | null;
    interiorFloor: number | null;
  },
  questStep: QuestStep
): string {
  const q = message.toLowerCase().trim();

  if (
    q.includes('thẻ') ||
    q.includes('báo danh') ||
    q.includes('nhập học') ||
    q.includes('nhiệm vụ')
  ) {
    if (questStep === 1) {
      return `Chào bạn! Ngay khi trò chuyện tại cổng trường 171 Phan Đăng Lưu, bạn đã được cấp Thẻ Sinh Viên ĐHHP rồi đấy. Nhiệm vụ tiếp theo hãy ghé Căng-tin (B8 hoặc Khu C) mua Bánh mì pate Hải Phòng hoặc Trà cúc để nạp năng lượng nhé!`;
    }
    if (questStep === 2) {
      return `Bạn đang ở Nhiệm vụ 2 (Nạp năng lượng): Hãy đi qua Cổng Chính, rẽ phải vào Căng-tin Khu B8 (hoặc rẽ trái lên Căng-tin Khu C), lại gần quầy bán hàng và bấm [E] chọn Bánh mì pate Hải Phòng hoặc Trà cúc nhé!`;
    }
    if (questStep === 3) {
      return `Bạn đang ở Nhiệm vụ 3 (Thử thách Thư viện): Hãy vào tòa nhà tròn Thư viện C4 ở phía Tây đại lộ, bấm [E] vào quầy cô thủ thư hoặc kệ sách để vượt qua 3 câu hỏi trắc nghiệm vui về ĐH Hải Phòng nha!`;
    }
    if (questStep === 4) {
      return `Chỉ còn Nhiệm vụ 4 thôi! Bạn đi sang Khu A phía Đông Nam (qua Cổng A hoặc rẽ phải từ đại lộ), bước lên bậc đá đen qua sảnh 2 cột tròn trắng vào Hội trường Lớn A1 (1 tầng) và bấm [E] ngồi vào một hàng ghế nệm đỏ nhé!`;
    }
    return `Chúc mừng tân sinh viên chính thức của HPUni! Bạn đã hoàn thành trọn vẹn cả 4 nhiệm vụ nhập học rồi. Cứ thoải mái dạo quanh khuôn viên, tập thể dục ngoài trời hoặc check-in chụp ảnh kỷ niệm nhé!`;
  }

  if (q.includes('thư viện') || q.includes('c4') || q.includes('sách') || q.includes('thủ thư')) {
    return `Từ Cổng Chính 171 Phan Đăng Lưu, bạn đi thẳng theo đại lộ trung tâm lên phía Bắc rồi rẽ trái sang dãy Khu C là thấy ngay Thư viện tròn C4 với mặt kính xanh nổi bật. Cửa chính mở ở mặt Đông — bên trong tầng 1 có quầy Information Desk của cô thủ thư và 2 phòng Lab, tầng 2–3 là kệ sách vòng cung và bàn đọc sách!`;
  }

  if (
    q.includes('căng-tin') ||
    q.includes('cang tin') ||
    q.includes('bánh mì') ||
    q.includes('trà cúc') ||
    q.includes('ăn') ||
    q.includes('uống') ||
    q.includes('đói')
  ) {
    return `Trường có 2 khu Căng-tin tiện lợi lắm:\n• Căng-tin B8: Từ Cổng Chính đi thẳng qua ngã tư đầu tiên rồi rẽ phải vào sân Khu B là tới.\n• Căng-tin Khu C: Nằm ở phía Tây gần Thư viện C4 và Nhà C3.\nỞ đó phục vụ Bánh mì pate Hải Phòng, Trà cúc, Cơm suất sinh viên và Nước mía. Bấm [E] trước quầy thu ngân để gọi món nhé!`;
  }

  if (
    q.includes('a1') ||
    q.includes('a8') ||
    q.includes('hội trường') ||
    q.includes('hiệu bộ') ||
    q.includes('lên lớp')
  ) {
    return `Hội trường Lớn A1 là tòa nhà 1 tầng bề thế nằm ngay trung tâm sân Khu A (gần Cổng A) với sảnh 2 cột tròn trắng và vách kính xanh ngọc — bên trong có sân khấu nhung đỏ, màn hình LED và 4 dãy ghế nệm đỏ để bấm [E] ngồi dự lễ. Ngay góc Tây Bắc sân Khu A là Nhà Hiệu bộ A8 nổi bật với vách gỗ gắn logo & chữ vàng ĐH Hải Phòng!`;
  }

  if (q.includes('gdqp') || q.includes('quốc phòng') || q.includes('an ninh')) {
    return `Trung tâm Giáo dục Quốc phòng – An ninh (GDQP&AN) nằm ở khu vực Đông Bắc khuôn viên. Từ Cổng Chính bạn đi thẳng đại lộ trung tâm lên giữa sân trường rồi rẽ phải qua trục đường Đông (hoặc đi dọc đại lộ phía Đông từ Khu A lên thẳng là tới cổng GDQP).`;
  }

  if (
    q.includes('sân vận động') ||
    q.includes('svđ') ||
    q.includes('thể thao') ||
    q.includes('bể bơi') ||
    q.includes('nhà thi đấu') ||
    q.includes('tập')
  ) {
    return `Khu Thể thao nằm ở phía Bắc khuôn viên: đi thẳng hết đại lộ trung tâm là tới Sân vận động có khán đài bậc thang 2 mặt, Nhà thi đấu đa năng mái xanh và Bể bơi. Ngoài ra ở sân trắng đối diện B8–B10 còn có Khu dụng cụ thể dục ngoài trời (máy đi bộ trên không, xe đạp tập, xoay eo) cho bạn bấm [E] tập luyện nữa đấy!`;
  }

  if (
    q.includes('giảng đường') ||
    q.includes('khu') ||
    q.includes('b3') ||
    q.includes('c3') ||
    q.includes('fit') ||
    q.includes('ktx') ||
    q.includes('ký túc xá')
  ) {
    return `Sơ đồ các khu của Trường ĐH Hải Phòng (171 Phan Đăng Lưu):\n• Phía Đông Nam (Khu A): Hội trường Lớn A1 (1 tầng), Nhà Hiệu bộ A8 chữ vàng và các dãy A2, A3, A5, A6, A7 (4 tầng), A9.\n• Trung tâm: Cụm giảng đường B3–B10, Căng-tin B8, Khu thể dục ngoài trời.\n• Phía Tây: Cụm giảng đường C1–C7, Thư viện tròn C4, Nhà C5 (Khoa Kế toán - Tài chính).\n• Phía Bắc: Sân vận động, Ký túc xá K1–K4 và Khu GDQP-AN (Đông Bắc).`;
  }

  const locNote = playerContext.interiorBuildingName
    ? `Hiện tại bạn đang ở trong ${playerContext.interiorBuildingName}${
        playerContext.interiorFloor ? ` (Tầng ${playerContext.interiorFloor})` : ''
      }.`
    : playerContext.nearbyLandmarkName
    ? `Bạn đang đứng gần khu vực ${playerContext.nearbyLandmarkName}.`
    : 'Bạn đang trên trục đường khuôn viên 171 Phan Đăng Lưu.';

  return `${npc.name} đây! ${locNote}\nBạn có thể bấm các nút câu hỏi gợi ý phía trên để mình chỉ đường nhanh tới Thư viện C4, Căng-tin, Nhà Hiệu bộ A1, Khu GDQP&AN hoặc Sân vận động nhé! (Mẹo: mua và đeo Balo Tên lửa Khoa học trong Cửa hàng để bấm [V] bay tự do ngắm toàn trường).`;
}
