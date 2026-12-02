// The mock's state: loaded once from mock/data/ at start, then changed in memory only.
// Also the lookups and the views that turn stored records into the contract's objects.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const FILES = ['users', 'catalog', 'settings', 'rooms', 'conversations', 'proposals', 'bookings', 'jobs', 'payments', 'photos', 'reminders'];

export const db = {};
for (const name of FILES) {
  db[name] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), 'utf8'));
}

// ------------------------------------------------------------ lookups

export const userById = (id) => db.users.find((u) => u.id === id) || null;
export const allPackages = () => db.catalog.services.flatMap((s) => s.packages);
export const packageById = (id) => allPackages().find((p) => p.id === id) || null;
export const extraById = (id) => db.catalog.extras.find((e) => e.id === id) || null;
export const roomById = (id) => db.rooms.find((r) => r.id === id) || null;
export const conversationById = (id) => db.conversations.find((c) => c.id === id) || null;
export const proposalById = (id) => db.proposals.find((p) => p.id === id) || null;
export const bookingById = (id) => db.bookings.find((b) => b.id === id) || null;
export const paymentById = (id) => db.payments.find((p) => p.id === id) || null;
export const bookingNumber = (id) => Number(id.replace(/^GS-/, ''));

/** A staff member with the given skill (makeup or photographer). */
export function staffWithSkill(id, skill) {
  const user = typeof id === 'string' ? userById(id) : null;
  return user && user.role === 'staff' && user.skill === skill ? user : null;
}

// ------------------------------------------------------------ views

export function proposalView(p) {
  return {
    id: p.id,
    status: p.status,
    date: p.date,
    packageId: p.packageId,
    packageName: packageById(p.packageId)?.name ?? null,
    milestones: p.milestones,
  };
}

export function messageView(m) {
  const sender = userById(m.senderId);
  return {
    id: m.id,
    kind: m.kind,
    senderId: m.senderId,
    senderName: sender?.name ?? null,
    senderRole: sender?.role ?? null,
    text: m.text,
    sentAt: m.sentAt,
    request: m.request,
    proposal: m.proposalId ? proposalView(proposalById(m.proposalId)) : null,
  };
}

export function conversationView(c, withMessages) {
  const last = c.messages[c.messages.length - 1] || null;
  const view = {
    id: c.id,
    customerId: c.customerId,
    customerName: userById(c.customerId)?.name ?? null,
    topic: c.topic,
    status: c.status,
    bookingId: c.bookingId,
    agreedProposalId: c.agreedProposalId,
    lastMessage: last ? last.text : null,
    lastMessageAt: last ? last.sentAt : null,
  };
  if (withMessages) view.messages = c.messages.map(messageView);
  return view;
}

export function bookingView(b) {
  const pkg = packageById(b.packageId);
  return {
    id: b.id,
    status: b.status,
    paymentStatus: b.paymentStatus,
    customerId: b.customerId,
    customerName: userById(b.customerId)?.name ?? null,
    conversationId: b.conversationId,
    packageId: b.packageId,
    packageName: pkg.name,
    shootType: pkg.shootType,
    durationMinutes: pkg.durationMinutes,
    editedPhotos: pkg.editedPhotos,
    groupSize: b.groupSize,
    extras: b.extraIds.map((id) => {
      const extra = extraById(id);
      return { id, name: extra.name, price: extra.price };
    }),
    date: b.date,
    milestones: b.milestones,
    price: b.price,
    deposit: b.deposit,
    remainder: b.remainder,
    note: b.note,
    finalLink: b.finalLink,
  };
}

/** The short booking that payment answers carry. */
export const bookingShort = (b) => ({ id: b.id, status: b.status, paymentStatus: b.paymentStatus });

export const paymentView = (p) => ({
  id: p.id, bookingId: p.bookingId, kind: p.kind, amount: p.amount, status: p.status, message: p.message,
});

export const jobView = (j) => ({
  id: j.id, bookingId: j.bookingId, kind: j.kind, title: j.title, date: j.date, from: j.from, to: j.to, place: j.place, status: j.status,
});

export const reminderView = (r) => ({
  id: r.id, bookingId: r.bookingId, sendAt: r.sendAt, channels: r.channels, emailStatus: r.emailStatus, text: r.text,
});

export function galleryView(b) {
  const photos = db.photos.filter((p) => p.bookingId === b.id);
  return {
    bookingId: b.id,
    limit: packageById(b.packageId).editedPhotos,
    selectedCount: photos.filter((p) => p.selected).length,
    photos: photos.map((p) => ({ id: p.id, fileName: p.fileName, url: p.url, selected: p.selected })),
  };
}
