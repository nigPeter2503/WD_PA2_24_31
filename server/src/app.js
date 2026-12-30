import express from 'express';
import { createCreateAdmin, createListAdmins } from './admins.js';
import { createAnswerProposal, createRequireProposal, PROPOSAL_ANSWER_PATH } from './answers.js';
import { createAuthenticate, createSignIn, readJsonObject, requireRole } from './auth.js';
import { createChangeBooking, createRequireBooking as createRequireChangeBooking } from './booking-changes.js';
import {
  createReceivePhotos,
  createRequireBooking,
  createSetFinalLink,
  FINAL_LINK_PATH,
  RECEIVE_PATH,
} from './booking-delivery.js';
import { BOOKING_PATH, createCreateBooking, createListBookings, createReadBooking } from './bookings.js';
import { createReadCatalog } from './catalog.js';
import { requireJwtSecret } from './config.js';
import {
  CONVERSATION_MESSAGES_PATH,
  CONVERSATION_PATH,
  CONVERSATION_PROPOSALS_PATH,
  createListConversations,
  createReadConversation,
  createRequireConversation,
} from './conversations.js';
import { createOpenConversation } from './conversation-start.js';
import { handleError, handleUnknownPath } from './errors.js';
import { createListJobs, createRequireJob, createUpdateJob, JOB_PATH } from './jobs.js';
import { createSendMessage } from './messages.js';
import {
  createReadPayment,
  createRequirePaymentBooking,
  createStartPayment,
  PAYMENT_PATH,
  START_PAYMENT_PATH,
} from './payments.js';
import { createChoosePhotos, SELECTION_PATH } from './photo-selection.js';
import {
  createReadGallery,
  createReadPhotoFile,
  createRequirePhotoBooking,
  createUploadPhotos,
  GALLERY_PATH,
  PHOTO_FILE_PATH,
} from './photos.js';
import { createProposeTime } from './proposals.js';
import { createReadResources } from './resources.js';
import { createConfirmPayment } from './payment-confirmation.js';
import { createRequirePayment, createSettlePayment, SETTLE_PAYMENT_PATH } from './payment-settlement.js';
import { createListReminders } from './reminders.js';
import { createCheckSchedule } from './schedule.js';
import { createReadSettings, createReplaceSettings } from './settings.js';

// Builds the app without listening, reading settings or opening a connection.
// It refuses to be built without a JWT_SECRET. The caller owns the pool.
// No body parser is mounted for all routes: a route reads its body only after it
// has checked the caller, and uploads are not JSON.
export function createApp({ config, pool }) {
  requireJwtSecret(config);
  const { appNow, jwtSecret } = config;
  const authenticate = createAuthenticate({ jwtSecret, pool });

  const app = express();
  app.disable('x-powered-by');

  app.post('/api/auth/login', readJsonObject, createSignIn({ jwtSecret, pool }));

  const requireSuperadmin = requireRole('superadmin');
  app.get('/api/admins', authenticate, requireSuperadmin, createListAdmins({ pool }));
  app.post('/api/admins', authenticate, requireSuperadmin, readJsonObject, createCreateAdmin({ pool }));
  app.get('/api/settings', authenticate, requireSuperadmin, createReadSettings({ pool }));
  app.put('/api/settings', authenticate, requireSuperadmin, readJsonObject, createReplaceSettings({ pool }));

  app.get('/api/catalog', createReadCatalog({ pool }));
  app.get('/api/reminders', authenticate, requireRole('customer'), createListReminders({ pool }));

  const requireChatRole = requireRole('customer', 'admin');
  app.get('/api/conversations', authenticate, requireChatRole, createListConversations({ pool }));
  app.post(
    '/api/conversations',
    authenticate,
    requireRole('customer'),
    readJsonObject,
    createOpenConversation({ appNow, pool }),
  );
  app.get(CONVERSATION_PATH, authenticate, requireChatRole, createReadConversation({ pool }));
  app.post(
    CONVERSATION_MESSAGES_PATH,
    authenticate,
    requireChatRole,
    createRequireConversation({ pool }),
    readJsonObject,
    createSendMessage({ appNow, pool }),
  );

  app.post(
    PROPOSAL_ANSWER_PATH,
    authenticate,
    requireRole('customer'),
    createRequireProposal({ pool }),
    readJsonObject,
    createAnswerProposal({ appNow, pool }),
  );

  const requireAdmin = requireRole('admin');
  app.post(
    CONVERSATION_PROPOSALS_PATH,
    authenticate,
    requireAdmin,
    createRequireConversation({ pool }),
    readJsonObject,
    createProposeTime({ appNow, pool }),
  );
  app.get('/api/resources', authenticate, requireAdmin, createReadResources({ pool }));
  app.post('/api/schedule/check', authenticate, requireAdmin, readJsonObject, createCheckSchedule({ pool }));

  const requireBookingReader = requireRole('customer', 'admin');
  app.post('/api/bookings', authenticate, requireAdmin, readJsonObject, createCreateBooking({ pool }));
  app.get('/api/bookings', authenticate, requireBookingReader, createListBookings({ pool }));
  app.get(BOOKING_PATH, authenticate, requireBookingReader, createReadBooking({ pool }));
  app.patch(
    BOOKING_PATH,
    authenticate,
    requireAdmin,
    createRequireChangeBooking({ pool }),
    readJsonObject,
    createChangeBooking({ pool }),
  );
  app.post(
    '/api/payments/confirm',
    authenticate,
    requireRole('customer'),
    readJsonObject,
    createConfirmPayment({ pool, vnpay: config.vnpay }),
  );
  app.post(
    SETTLE_PAYMENT_PATH,
    authenticate,
    requireAdmin,
    createRequirePayment({ pool }),
    readJsonObject,
    createSettlePayment({ pool }),
  );
  app.get(PAYMENT_PATH, authenticate, requireBookingReader, createReadPayment({ pool }));
  app.post(
    START_PAYMENT_PATH,
    authenticate,
    requireRole('customer'),
    createRequirePaymentBooking({ pool }),
    readJsonObject,
    createStartPayment({ pool, vnpay: config.vnpay }),
  );
  app.put(
    FINAL_LINK_PATH,
    authenticate,
    requireAdmin,
    createRequireBooking({ pool }),
    readJsonObject,
    createSetFinalLink({ pool }),
  );
  app.post(
    RECEIVE_PATH,
    authenticate,
    requireRole('customer'),
    createRequireBooking({ pool }),
    createReceivePhotos({ pool }),
  );

  const requireStaff = requireRole('staff');
  app.get('/api/jobs', authenticate, requireStaff, createListJobs({ pool }));
  app.patch(
    JOB_PATH,
    authenticate,
    requireStaff,
    createRequireJob({ pool }),
    readJsonObject,
    createUpdateJob({ pool }),
  );

  const requireGalleryReader = requireRole('customer', 'staff', 'admin');
  app.get(
    GALLERY_PATH,
    authenticate,
    requireGalleryReader,
    createRequirePhotoBooking({ pool }),
    createReadGallery({ pool }),
  );
  app.post(
    GALLERY_PATH,
    authenticate,
    requireStaff,
    createRequirePhotoBooking({ pool }),
    createUploadPhotos({ pool, uploadDir: config.uploadDir }),
  );
  app.get(
    PHOTO_FILE_PATH,
    authenticate,
    requireGalleryReader,
    createReadPhotoFile({ pool, uploadDir: config.uploadDir }),
  );
  app.put(
    SELECTION_PATH,
    authenticate,
    requireRole('customer'),
    createRequirePhotoBooking({ pool }),
    readJsonObject,
    createChoosePhotos({ pool }),
  );

  app.use(handleUnknownPath);
  app.use(handleError);
  return app;
}
