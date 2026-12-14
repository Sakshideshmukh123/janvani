import { env } from '../../config/env.js';
import { DEPARTMENTS } from '../../config/departments.js';
import { getCategory } from '../ai/taxonomy.js';

const STATUS_LABELS = {
  en: {
    submitted: 'Submitted', under_review: 'Under review', assigned: 'Assigned',
    in_progress: 'In progress', resolved: 'Resolved', rejected: 'Rejected',
  },
  mr: {
    submitted: 'नोंदवली', under_review: 'तपासणी सुरू', assigned: 'विभागाकडे सोपवली',
    in_progress: 'काम सुरू', resolved: 'निवारण झाले', rejected: 'नाकारली',
  },
  hi: {
    submitted: 'दर्ज', under_review: 'समीक्षा में', assigned: 'विभाग को सौंपी गई',
    in_progress: 'कार्य जारी', resolved: 'समाधान हुआ', rejected: 'अस्वीकृत',
  },
};

const PRIORITY_LABELS = {
  en: { P1: 'P1 Critical', P2: 'P2 Normal', P3: 'P3 Low' },
  mr: { P1: 'P1 अतितातडीची', P2: 'P2 सामान्य', P3: 'P3 कमी तातडीची' },
  hi: { P1: 'P1 अति आवश्यक', P2: 'P2 सामान्य', P3: 'P3 कम आवश्यक' },
};

const NEEDS_REVIEW = { en: 'Under review', mr: 'तपासणी सुरू', hi: 'समीक्षा में' };

function departmentLabel(code, lang) {
  return DEPARTMENTS.find((d) => d.code === code)?.label[lang] ?? NEEDS_REVIEW[lang];
}

const trackLink = (complaintId) => `${env.appBaseUrl}/citizen/complaints/${complaintId}`;
const MAX_NOTE = 120;
const shortNote = (note) => (note ? ` ${note.length > MAX_NOTE ? `${note.slice(0, MAX_NOTE - 1)}…` : note}` : '');

/** Citizen messages, in the citizen's preferred language. Kept short to limit SMS segments. */
const CITIZEN = {
  submitted: {
    en: (c, l) => `CivicSense: Complaint ${c.complaintId} received. Dept: ${departmentLabel(c.department, l)}. Priority: ${PRIORITY_LABELS[l][c.priority]}. Track: ${trackLink(c.complaintId)}`,
    mr: (c, l) => `CivicSense: तक्रार ${c.complaintId} प्राप्त झाली. विभाग: ${departmentLabel(c.department, l)}. प्राधान्य: ${PRIORITY_LABELS[l][c.priority]}. स्थिती: ${trackLink(c.complaintId)}`,
    hi: (c, l) => `CivicSense: शिकायत ${c.complaintId} प्राप्त हुई। विभाग: ${departmentLabel(c.department, l)}। प्राथमिकता: ${PRIORITY_LABELS[l][c.priority]}। स्थिति: ${trackLink(c.complaintId)}`,
  },
  status_changed: {
    en: (c, l, note) => `CivicSense: Complaint ${c.complaintId} is now "${STATUS_LABELS[l][c.status]}".${shortNote(note)}`,
    mr: (c, l, note) => `CivicSense: तक्रार ${c.complaintId} ची स्थिती आता "${STATUS_LABELS[l][c.status]}".${shortNote(note)}`,
    hi: (c, l, note) => `CivicSense: शिकायत ${c.complaintId} की स्थिति अब "${STATUS_LABELS[l][c.status]}" है।${shortNote(note)}`,
  },
  department_assigned: {
    en: (c, l) => `CivicSense: Complaint ${c.complaintId} has been assigned to ${departmentLabel(c.department, l)}.`,
    mr: (c, l) => `CivicSense: तक्रार ${c.complaintId} ${departmentLabel(c.department, l)} विभागाकडे सोपवली आहे.`,
    hi: (c, l) => `CivicSense: शिकायत ${c.complaintId} ${departmentLabel(c.department, l)} विभाग को सौंपी गई है।`,
  },
  merged: {
    en: (c, l, parentId) => `CivicSense: Complaint ${c.complaintId} was combined with ${parentId}, a similar report. You will keep receiving updates.`,
    mr: (c, l, parentId) => `CivicSense: तक्रार ${c.complaintId} ही समान तक्रार ${parentId} सोबत एकत्र केली आहे. अपडेट्स मिळत राहतील.`,
    hi: (c, l, parentId) => `CivicSense: शिकायत ${c.complaintId} को समान शिकायत ${parentId} के साथ जोड़ा गया है। अपडेट मिलते रहेंगे।`,
  },
};

export function citizenMessage(type, complaint, lang = 'en', extra) {
  const language = CITIZEN[type]?.[lang] ? lang : 'en';
  return CITIZEN[type][language](complaint, language, extra);
}

/** Admin alerts are in English, matching the admin console. */
export function adminNewComplaintMessage(complaint) {
  const category = getCategory(complaint.category).label.en;
  const flag = complaint.safetyRisk === 'high' ? ' SAFETY HAZARD.' : '';
  return `CivicSense alert: New ${PRIORITY_LABELS.en[complaint.priority]} complaint ${complaint.complaintId} - ${category}, ${complaint.locality}.${flag} ${env.appBaseUrl}/admin/complaints/${complaint._id}`;
}
