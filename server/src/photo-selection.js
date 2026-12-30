import { isText } from './auth.js';
import { withTransaction } from './db.js';
import { ApiError, invalidFields } from './errors.js';
import { readGallery } from './photos.js';

export const SELECTION_PATH = /^\/api\/bookings\/[^/]+\/selection\/?$/i;

function invalid(message) {
  return invalidFields({ photoIds: message });
}
function checkList(photoIds) {
  if (!Array.isArray(photoIds) || !photoIds.every((id) => typeof id === 'string')) {
    throw invalid('Vui lòng gửi danh sách ảnh đã chọn.');
  }
  if (!photoIds.every(isText)) {
    throw invalid('Giá trị không đúng kiểu dữ liệu.');
  }
}
function checkStatus(id, status) {
  const message =
    status === 'Chờ cọc 30%'
      ? 'Booking ' + id + ' chưa đặt cọc, chưa thể chọn ảnh.'
      : status === 'Hoàn thành'
        ? 'Booking ' + id + ' đã hoàn thành, không thể đổi ảnh đã chọn.'
        : 'Booking ' + id + ' đã hủy.';
  if (status !== 'Đã đặt lịch') {
    throw new ApiError(409, 'INVALID_STATE', message);
  }
}

// The booking lock serializes selections with uploads, receipt and payments.
// Validation precedes state refusals; no financial state is changed here.
export function createChoosePhotos({ pool }) {
  return async (req, res) => {
    const { photoIds } = req.body;
    checkList(photoIds);
    const id = req.photoBookingId;
    const answer = await withTransaction(pool, async (client) => {
      const {
        rows: [booking],
      } = await client.query(
        `SELECT b.status, p.edited_photos AS "limit"
           FROM gradstudio.bookings b JOIN gradstudio.packages p ON p.id = b.package_id
          WHERE b.id = $1 AND b.customer_id = $2 FOR UPDATE OF b`,
        [id, req.user.id],
      );
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy booking ' + id + '.');
      }
      if (photoIds.length > booking.limit) {
        throw invalid('Gói của bạn cho chọn tối đa ' + booking.limit + ' ảnh.');
      }
      const { rows } = await client.query('SELECT id FROM gradstudio.photos WHERE booking_id = $1', [id]);
      const available = new Set(rows.map((photo) => photo.id));
      for (const photoId of photoIds) {
        if (!available.has(photoId)) {
          throw invalid('Ảnh ' + photoId + ' không thuộc booking này.');
        }
      }
      if (new Set(photoIds).size !== photoIds.length) {
        throw invalid('Mỗi ảnh chỉ được chọn một lần.');
      }
      checkStatus(id, booking.status);
      await client.query(
        `UPDATE gradstudio.photos SET selected = (id = ANY($2::text[]))
          WHERE booking_id = $1 AND selected IS DISTINCT FROM (id = ANY($2::text[]))`,
        [id, photoIds],
      );
      return readGallery(client, id);
    });
    res.json(answer);
  };
}
