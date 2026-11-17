import { PhotoFrameStyle } from '../types/campus';

export interface PostcardComposeOptions {
  dataUrl: string;
  frameStyle: PhotoFrameStyle;
  studentName: string;
  classGroup?: string;
  facultyName: string;
  spotTitle?: string | null;
  dateLabel?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load captured frame'));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function composeCheckinPostcard({
  dataUrl,
  frameStyle,
  studentName,
  classGroup,
  facultyName,
  spotTitle,
  dateLabel,
}: PostcardComposeOptions): Promise<string> {
  if (frameStyle === 'none') {
    return dataUrl;
  }

  try {
    const img = await loadImage(dataUrl);
    const srcW = Math.max(640, img.naturalWidth || img.width || 1280);
    const srcH = Math.max(360, img.naturalHeight || img.height || 720);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    const unit = Math.min(srcW, srcH);
    const todayText =
      dateLabel ||
      new Date().toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    const studentMeta = [
      studentName.trim() || 'Sinh viên ĐHHP',
      classGroup?.trim(),
      facultyName,
    ]
      .filter(Boolean)
      .join(' · ');
    const locationText =
      spotTitle || 'Khuôn viên Đại học Hải Phòng · 171 Phan Đăng Lưu';

    if (frameStyle === 'postcard_dhhp') {
      const padX = Math.round(unit * 0.045);
      const headerH = Math.round(unit * 0.095);
      const footerH = Math.round(unit * 0.145);

      canvas.width = srcW + padX * 2;
      canvas.height = srcH + headerH + footerH;

      // Crisp navy + cream academic postcard backdrop
      ctx.fillStyle = '#f8f4ea';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer navy accent frame
      ctx.strokeStyle = '#0c3570';
      ctx.lineWidth = Math.max(4, Math.round(unit * 0.008));
      ctx.strokeRect(
        ctx.lineWidth / 2,
        ctx.lineWidth / 2,
        canvas.width - ctx.lineWidth,
        canvas.height - ctx.lineWidth
      );

      // Top Navy Ribbon Header
      ctx.fillStyle = '#0c3570';
      ctx.fillRect(0, 0, canvas.width, headerH);

      // Gold underline under header
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, headerH - Math.max(3, Math.round(unit * 0.005)), canvas.width, Math.max(3, Math.round(unit * 0.005)));

      const titleSize = Math.max(16, Math.round(headerH * 0.38));
      const subSize = Math.max(12, Math.round(headerH * 0.25));
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${titleSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText('TRƯỜNG ĐẠI HỌC HẢI PHÒNG · HPUNI', padX, headerH * 0.48);

      ctx.fillStyle = '#fcd34d';
      ctx.font = `700 ${subSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('171 PHAN ĐĂNG LƯU · KIẾN AN', canvas.width - padX, headerH * 0.48);
      ctx.textAlign = 'left';

      // Screenshot inset
      const imgX = padX;
      const imgY = headerH + Math.round(padX * 0.45);
      const imgH = srcH - Math.round(padX * 0.45);
      ctx.save();
      drawRoundedRectPath(ctx, imgX, imgY, srcW, imgH, Math.round(unit * 0.016));
      ctx.clip();
      ctx.drawImage(img, 0, 0, srcW, srcH, imgX, imgY, srcW, imgH);
      ctx.restore();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, imgX, imgY, srcW, imgH, Math.round(unit * 0.016));
      ctx.stroke();

      // Bottom Editorial Postcard Metadata
      const footTop = headerH + srcH;
      const footCenterY = footTop + footerH * 0.5;
      const spotSize = Math.max(15, Math.round(footerH * 0.27));
      const metaSize = Math.max(12, Math.round(footerH * 0.2));

      ctx.fillStyle = '#0f172a';
      ctx.font = `800 ${spotSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(locationText, padX, footCenterY - footerH * 0.16);

      ctx.fillStyle = '#475569';
      ctx.font = `600 ${metaSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(studentMeta, padX, footCenterY + footerH * 0.19);

      // Right-hand postage-style date stamp
      const stampW = Math.round(unit * 0.24);
      const stampH = Math.round(footerH * 0.62);
      const stampX = canvas.width - padX - stampW;
      const stampY = footTop + (footerH - stampH) / 2;
      ctx.save();
      ctx.strokeStyle = '#b45309';
      ctx.fillStyle = '#fef3c7';
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, stampX, stampY, stampW, stampH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#92400e';
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.max(11, Math.round(stampH * 0.28))}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.fillText('CHECK-IN ĐHHP', stampX + stampW / 2, stampY + stampH * 0.34);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.max(12, Math.round(stampH * 0.32))}px "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(todayText, stampX + stampW / 2, stampY + stampH * 0.72);
      ctx.restore();

      return canvas.toDataURL('image/png');
    }

    // 'ky_yeu' — Warm Polaroid / Yearbook Matte Memory Frame
    const sidePad = Math.round(unit * 0.055);
    const topPad = Math.round(unit * 0.055);
    const bottomPad = Math.round(unit * 0.21);

    canvas.width = srcW + sidePad * 2;
    canvas.height = srcH + topPad + bottomPad;

    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Inner film frame border
    ctx.drawImage(img, sidePad, topPad, srcW, srcH);
    ctx.strokeStyle = '#e7decb';
    ctx.lineWidth = Math.max(2, Math.round(unit * 0.004));
    ctx.strokeRect(sidePad, topPad, srcW, srcH);

    // Decorative top corner tag
    const tagSize = Math.max(12, Math.round(topPad * 0.42));
    ctx.fillStyle = '#78350f';
    ctx.font = `700 ${tagSize}px "Georgia", "Times New Roman", serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('THANH XUÂN ĐẠI HỌC HẢI PHÒNG · 171 PHAN ĐĂNG LƯU', sidePad, topPad * 0.5);

    // Handwritten-inspired yearbook bottom signature block
    const footerStart = topPad + srcH;
    const headlineSize = Math.max(18, Math.round(bottomPad * 0.24));
    const captionSize = Math.max(13, Math.round(bottomPad * 0.16));

    ctx.fillStyle = '#1e293b';
    ctx.font = `italic 700 ${headlineSize}px "Georgia", "Times New Roman", serif`;
    ctx.fillText(`Kỷ yếu tại ${locationText}`, sidePad, footerStart + bottomPad * 0.36);

    ctx.fillStyle = '#64748b';
    ctx.font = `600 ${captionSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(
      `${studentMeta}  ·  Ngày ${todayText}`,
      sidePad,
      footerStart + bottomPad * 0.69
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#be123c';
    ctx.font = `700 ${captionSize}px "Georgia", "Times New Roman", serif`;
    ctx.fillText('♥ HPUni Memories', canvas.width - sidePad, footerStart + bottomPad * 0.69);
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}
