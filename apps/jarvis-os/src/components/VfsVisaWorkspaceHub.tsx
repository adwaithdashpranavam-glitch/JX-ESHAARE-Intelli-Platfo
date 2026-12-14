import React, { useState, useMemo } from 'react';
import {
  Globe2,
  CalendarCheck,
  FileCheck2,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Search,
  Send,
  Bell,
  Users,
  FileText,
  CreditCard,
  ShieldAlert,
  Video,
  Archive,
  RefreshCw,
  Plus,
  Copy,
  Sparkles,
  MapPin,
  Clock,
  Terminal
} from 'lucide-react';
import { jarvisAudio } from '../utils/audioSynthesizer';

// ============================================================================
// DATA EXTRACTED FROM Wlwu1zDtONESo8wu-grok-workspace_90eb9215.zip
// ============================================================================

export type CityId = 'dubai' | 'abu-dhabi';
export type SlotStatus = 'date' | 'waitlist' | 'none' | 'unpublished';
export type SlotSource = 'visa-catcher' | 'second-board';

export interface SlotRoute {
  city: CityId;
  cityLabel: string;
  country: string;
  slug: string;
  category: string;
  status: SlotStatus;
  earliestDate: string | null;
  sourceChecked: string;
  lastSeen: string | null;
  portalUrl: string;
  centre: string;
  source: SlotSource;
  watched?: boolean;
}

export const VFS_PORTALS: Record<string, string> = {
  austria: 'https://visa.vfsglobal.com/are/en/aut/',
  belgium: 'https://visa.vfsglobal.com/are/en/bel/',
  bulgaria: 'https://visa.vfsglobal.com/are/en/bgr/login',
  croatia: 'https://visa.vfsglobal.com/are/en/hrv/',
  cyprus: 'https://visa.vfsglobal.com/are/en/cyp/login',
  'czech republic': 'https://visa.vfsglobal.com/are/en/cze/',
  denmark: 'https://visa.vfsglobal.com/are/en/dnk/',
  estonia: 'https://visa.vfsglobal.com/are/en/est/',
  finland: 'https://visa.vfsglobal.com/are/en/fin/',
  france: 'https://visa.vfsglobal.com/are/en/fra/login',
  germany: 'https://visa.vfsglobal.com/are/en/deu/',
  greece: 'https://visa.vfsglobal.com/are/en/grc/',
  hungary: 'https://visa.vfsglobal.com/are/en/hun/',
  iceland: 'https://visa.vfsglobal.com/are/en/isl/login',
  ireland: 'https://visa.vfsglobal.com/are/en/irl/login',
  italy: 'https://visa.vfsglobal.com/are/en/ita/',
  japan: 'https://visa.vfsglobal.com/are/en/jpn/',
  latvia: 'https://visa.vfsglobal.com/are/en/lva/',
  lithuania: 'https://visa.vfsglobal.com/are/en/ltu/login',
  luxembourg: 'https://visa.vfsglobal.com/are/en/lux/login',
  malta: 'https://visa.vfsglobal.com/are/en/mlt/',
  netherlands: 'https://visa.vfsglobal.com/are/en/nld/',
  norway: 'https://visa.vfsglobal.com/are/en/nor/',
  portugal: 'https://visa.vfsglobal.com/are/en/prt/',
  'south africa': 'https://visa.vfsglobal.com/are/en/zaf/',
  sweden: 'https://visa.vfsglobal.com/are/en/swe/',
  switzerland: 'https://visa.vfsglobal.com/are/en/che/',
  'united kingdom': 'https://visa.vfsglobal.com/are/en/gbr/',
  canada: 'https://visa.vfsglobal.com/are/en/can/',
  australia: 'https://visa.vfsglobal.com/are/en/aus/',
  turkey: 'https://visa.vfsglobal.com/are/en/tur/',
  ukraine: 'https://visa.vfsglobal.com/are/en/ukr/'
};

export const INITIAL_UAE_SLOTS: SlotRoute[] = [
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'United Kingdom',
    slug: 'united kingdom',
    category: 'Standard Visitor / Tourism',
    status: 'date',
    earliestDate: '04 Nov',
    sourceChecked: '2m ago',
    lastSeen: 'Just now',
    portalUrl: VFS_PORTALS['united kingdom'],
    centre: 'VFS Global Wafi Mall',
    source: 'visa-catcher',
    watched: true
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Germany',
    slug: 'germany',
    category: 'Schengen Short Stay / Business',
    status: 'date',
    earliestDate: '11 Nov',
    sourceChecked: '4m ago',
    lastSeen: '4m ago',
    portalUrl: VFS_PORTALS.germany,
    centre: 'VFS Global Dubai',
    source: 'visa-catcher',
    watched: true
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Italy',
    slug: 'italy',
    category: 'Tourism',
    status: 'waitlist',
    earliestDate: null,
    sourceChecked: '3m ago',
    lastSeen: 'Yesterday 18:40',
    portalUrl: VFS_PORTALS.italy,
    centre: 'VFS Global Dubai',
    source: 'second-board',
    watched: true
  },
  {
    city: 'abu-dhabi',
    cityLabel: 'Abu Dhabi',
    country: 'Netherlands',
    slug: 'netherlands',
    category: 'Tourism & Family Visit',
    status: 'date',
    earliestDate: '08 Nov',
    sourceChecked: '5m ago',
    lastSeen: '5m ago',
    portalUrl: VFS_PORTALS.netherlands,
    centre: 'VFS Global Abu Dhabi WTC',
    source: 'visa-catcher',
    watched: true
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Switzerland',
    slug: 'switzerland',
    category: 'Schengen Tourism',
    status: 'date',
    earliestDate: '14 Nov',
    sourceChecked: '6m ago',
    lastSeen: '6m ago',
    portalUrl: VFS_PORTALS.switzerland,
    centre: 'VFS Global Dubai',
    source: 'second-board',
    watched: false
  },
  {
    city: 'abu-dhabi',
    cityLabel: 'Abu Dhabi',
    country: 'France',
    slug: 'france',
    category: 'Short Stay All Categories',
    status: 'waitlist',
    earliestDate: null,
    sourceChecked: '7m ago',
    lastSeen: '2h ago',
    portalUrl: VFS_PORTALS.france,
    centre: 'VFS Global Abu Dhabi',
    source: 'visa-catcher',
    watched: false
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Canada',
    slug: 'canada',
    category: 'Biometrics & Student Permit',
    status: 'date',
    earliestDate: '06 Nov',
    sourceChecked: '3m ago',
    lastSeen: '3m ago',
    portalUrl: VFS_PORTALS.canada,
    centre: 'VFS Global Dubai',
    source: 'visa-catcher',
    watched: true
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Japan',
    slug: 'japan',
    category: 'Single / Multiple Entry eVisa',
    status: 'date',
    earliestDate: '09 Nov',
    sourceChecked: '8m ago',
    lastSeen: '8m ago',
    portalUrl: VFS_PORTALS.japan,
    centre: 'VFS Global Dubai',
    source: 'visa-catcher',
    watched: false
  },
  {
    city: 'abu-dhabi',
    cityLabel: 'Abu Dhabi',
    country: 'Austria',
    slug: 'austria',
    category: 'Tourism',
    status: 'unpublished',
    earliestDate: null,
    sourceChecked: 'Not published',
    lastSeen: '3d ago',
    portalUrl: VFS_PORTALS.austria,
    centre: 'VFS Global Abu Dhabi',
    source: 'visa-catcher',
    watched: false
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Greece',
    slug: 'greece',
    category: 'Schengen Tourist',
    status: 'date',
    earliestDate: '18 Nov',
    sourceChecked: '9m ago',
    lastSeen: '9m ago',
    portalUrl: VFS_PORTALS.greece,
    centre: 'VFS Global Dubai',
    source: 'second-board',
    watched: false
  },
  {
    city: 'dubai',
    cityLabel: 'Dubai',
    country: 'Turkey',
    slug: 'turkey',
    category: 'Sticker Visa Appointment',
    status: 'date',
    earliestDate: '05 Nov',
    sourceChecked: '4m ago',
    lastSeen: '4m ago',
    portalUrl: VFS_PORTALS.turkey,
    centre: 'VFS Global Dubai',
    source: 'visa-catcher',
    watched: false
  },
  {
    city: 'abu-dhabi',
    cityLabel: 'Abu Dhabi',
    country: 'Portugal',
    slug: 'portugal',
    category: 'Schengen D7 / Tourist',
    status: 'none',
    earliestDate: null,
    sourceChecked: '11m ago',
    lastSeen: '5d ago',
    portalUrl: VFS_PORTALS.portugal,
    centre: 'VFS Global Abu Dhabi',
    source: 'visa-catcher',
    watched: false
  }
];

export const FLAG_LABELS: Record<string, string> = {
  missing_document: 'Document missing',
  expired_document: 'Document expired',
  low_quality_upload: 'Poor image quality',
  wrong_file_type: 'Wrong file type',
  name_mismatch: 'Name mismatch with application',
  passport_expiry_under_6m: 'Passport expires in < 6 months',
  emirates_id_expired: 'Emirates ID expired',
  residence_visa_expired: 'Residence visa expired',
  bank_statement_too_old: 'Bank statement older than 3 months',
  photo_background_issue: 'Photo background not plain white',
  noc_missing_stamp: 'NOC missing company stamp',
  noc_missing_signature: 'NOC missing authorized signature',
  incomplete_document: 'Document appears incomplete'
};

export const INITIAL_CRM_DATA: {
  leads: Array<{ id: string; name: string; phone: string; email: string; source: string; status: string; visaType: string; targetCountry: string; createdAt: string }>;
  clients: Array<{ id: string; name: string; nationality: string; passportNo: string; emiratesId: string; status: string; apps: number }>;
  applications: Array<{ id: string; clientName: string; clientId: string; visaType: string; portal: string; targetCountry: string; status: string; assignedTo: string; appointmentDate: string | null; refNo: string | null }>;
  documents: Array<{ id: string; appId: string; clientName: string; type: string; fileName: string; status: string; flags: string[]; uploadedAt: string; confidence: number }>;
  captchaCheckpoints: Array<{ id: string; appId: string; clientName: string; portal: string; status: string; captchaType: string; sessionUrl: string; createdAt: string }>;
  tasks: Array<{ id: string; appId: string; clientName: string; type: string; status: string; dueDate: string; assignedTo: string; note: string }>;
  payments: Array<{ id: string; clientName: string; appId: string; amount: number; currency: string; status: string; method: string | null; paidAt: string | null }>;
} = {
  leads: [],
  clients: [],
  applications: [],
  documents: [],
  captchaCheckpoints: [],
  tasks: [],
  payments: []
};

export const ZEAL_CONNECT_MEETING = {
  summary: 'Exploratory Call with Zeal Connect Team - Adwaith and Zealtech',
  dtStart: '2026-09-30 13:45:00 (Arabian Standard Time / GST)',
  dtEnd: '2026-09-30 14:00:00 (Arabian Standard Time / GST)',
  meetingId: '474 287 469 429 149',
  passcode: 'c8dr2n8w',
  joinUrl: 'https://teams.microsoft.com/meet/474287469429149?p=qekDPjuR0rLRELAC9E',
  organizerId: 'c0faaf66-679c-4412-a206-f5d6bd5e7ffa',
  tenantId: '1bcf7aaa-c889-467e-8d77-dce39a0fdb28',
  status: 'CONFIRMED · PRIORITY 5'
};

export const ARCHIVE_BOT_MANIFEST = [
  { name: 'make-appointment-vfsglobal-main.zip', size: '51.4 MB', target: 'VFS Global Multi-Mission Auto-Booker', lang: 'Python / Selenium' },
  { name: 'randevu_main.py', size: '42.3 KB', target: 'PyQt5 + Chrome WebDriver Visa Slot Sniper (Kayit & KrediKarti Engine)', lang: 'Python 3 / PyQt5' },
  { name: 'vfsglobal-main.zip', size: '6.77 MB', target: 'VFS Global Cloudflare Turnstile & Slot Poll Engine', lang: 'Node.js / Puppeteer' },
  { name: 'vfs-main.zip', size: '657 KB', target: 'Schengen Visa Catcher Daemon', lang: 'TypeScript' },
  { name: 'termi-main.zip', size: '254 KB', target: 'Embassy Terminal Appointment Poller', lang: 'Python' },
  { name: 'slovakia-visa-alert-main.zip', size: '112 KB', target: 'Slovakia Schengen Slot Notifier', lang: 'Python' },
  { name: 'vfs-appointment-bot-main.zip', size: '39.3 KB', target: 'Automated VFS Calendar Watcher', lang: 'Python' },
  { name: 'vfs-italy-china-slot-monitor-main.zip', size: '38.8 KB', target: 'Italy & China Consular Slot Monitor', lang: 'Python' },
  { name: 'vfspp-master.zip', size: '36.7 KB', target: 'VFS++ Browser Extension & DOM Autofill', lang: 'JavaScript' },
  { name: 'uyari.wav', size: '10.5 MB', target: 'Acoustic High-Decibel Slot Found Alert Wave', lang: 'WAV PCM Audio' }
];

export interface VfsCertificationItem {
  id: string;
  code: string;
  title: string;
  category: 'Privacy & Information Security' | 'Governance & Anti-Bribery' | 'Quality & Web Engineering' | 'Continuity, Environment & OH&S';
  description: string;
}

export const VFS_CERTIFICATIONS_AND_ACCREDITATIONS: VfsCertificationItem[] = [
  {
    id: 'cert-27701',
    code: 'ISO/IEC 27701:2019',
    title: 'ISO/IEC 27701:2019 - Privacy Information Management System',
    category: 'Privacy & Information Security',
    description:
      "By obtaining ISO/IEC 27701:2019 certification, VFS has demonstrated its commitment to effective Privacy Information Management System (PIMS) to support compliance to European General Data Protection Regulation (GDPR) and other data privacy regulations. Alignment with this standard shows VFS Global's commitment to the privacy and protection of customers' personally identifiable information (PII) and ensures compliance with international and local Data Privacy legislations."
  },
  {
    id: 'cert-37001',
    code: 'ISO 37001:2016',
    title: 'ISO 37001:2016 - Anti-bribery Management System Certification',
    category: 'Governance & Anti-Bribery',
    description:
      'The Anti-bribery Management System based on ISO 37001:2016 helps VFS Global to be effective in addressing bribery-related risks and also prevent, detect, and respond to bribery. VFS Global has zero tolerance towards any form of bribery and ISO 37001 assures that we continually monitor, evaluate, and improve our controls to mitigate the risk of bribery occurring in a constantly changing business environment.'
  },
  {
    id: 'cert-23026',
    code: 'ISO 23026:2015',
    title: 'ISO/IEC/IEEE 23026:2015 – Systems and Software Engineering – Engineering and Management of Websites for Systems, Software, and Services Information',
    category: 'Quality & Web Engineering',
    description:
      'The ISO/IEC/IEEE 23026:2015 international standard defines system engineering and management requirements for the life cycle of websites, including strategy, design, engineering, testing and validation, and management and sustainment for Intranet and Extranet environments. The goal of this standard is to improve the usability of informational websites and ease of maintenance of managed Web operations in terms of locating relevant and timely information, applying information security management, facilitating ease of use, and providing for consistent and efficient development and maintenance practices. The quality and standard of information on VFS Global’s websites are of critical importance to the organisation as these platforms act as the primary channel through which customers seek and access services. In implementing practices from ISO/IEC/IEEE 23026:2015 the organisation ensures the world-class management, delivery and usability of online information and services.'
  },
  {
    id: 'cert-10002',
    code: 'ISO 10002:2018',
    title: 'ISO 10002:2018 - Quality management - Customer Satisfaction - Guidelines for complaints handling in organisations',
    category: 'Quality & Web Engineering',
    description:
      'ISO 10002:2018 is an international standard, which provides guidance in defining and implementing processes to monitor and measure the management of customer complaints received by an organisation. The standard ensures that an organisation converts customer complaints into opportunities to improve the quality of service. Customer Care is a primary focus area for VFS Global and an integral part of our business strategy. A dedicated Customer Care Unit at VFS Global is committed to delivering superior customer care through implementation of the ISO 10002:2018 guidelines. All complaints received across multiple channels are effectively monitored, efficiently addressed and built-upon to ensure ongoing improvement in the quality of services we deliver.'
  },
  {
    id: 'cert-9001',
    code: 'ISO 9001:2015',
    title: 'ISO 9001:2015 - Quality Management System Certification',
    category: 'Quality & Web Engineering',
    description:
      'The ISO 9001:2015 Quality Management System is the world’s most popular quality improvement standard, with over one million certified organisations in 180 countries around the globe. It is the only standard in the 9000 family of standards published by the International Organization for Standardization (ISO) that can be used for the purpose of conformity assessment. ISO 9001:2015 also serves as the basis for many other important sector-specific standards, including ISO 13485 medical devices), ISO/TS 16949 (automotive) and AS/EN 9100 (aerospace), as well as widely used management system standards such as OHSAS 18001:2007 and ISO 14001:2015.'
  },
  {
    id: 'cert-27001',
    code: 'ISO 27001:2013',
    title: 'ISO 27001:2022 - Information Security Management System Certification',
    category: 'Privacy & Information Security',
    description:
      'ISO/IEC 27001:2022 is the known international standard for information security management. It specifies the requirements for establishing, implementing, maintaining and continually improving an information security management system. By ensuring the compliance to ISO/IEC 27001:2022 standard, VFS has demonstrated that information processing systems and processes put in place preserve the confidentiality, integrity and availability of information and data.'
  },
  {
    id: 'cert-14001',
    code: 'ISO 14001:2015',
    title: 'ISO 14001:2015 - Environmental Management System Certification',
    category: 'Continuity, Environment & OH&S',
    description:
      'Beyond demonstrating your organisation is a responsible corporate citizen, certification may significantly reduce the risk of regulatory and environmental liability fines. Companies that implement the system reduce costs and improve company wide morale, while increasing the marketability of their brand.'
  },
  {
    id: 'cert-45001',
    code: 'ISO 45001:2018',
    title: 'ISO 45001:2018 - Occupational Health and Safety Management System',
    category: 'Continuity, Environment & OH&S',
    description:
      'ISO 45001:2018 focuses on continual improvement and mitigation of health and safety related risks that could impact internal and external customers. It specifies requirements for an occupational health and safety (OH&S) management system, and gives guidance for its use, to enable organisations to provide safe and healthy workplaces by preventing work-related injury and ill health, as well as by proactively improving its OH&S performance.'
  },
  {
    id: 'cert-bsi',
    code: 'ISO 37001:2016',
    title: 'BSI IT-Grundschutz Certification',
    category: 'Privacy & Information Security',
    description:
      'The IT-Grundschutz standard by the Bundesamt für Sicherheit in der Informationstechnik (BSI) or the German Federal Office of Information Security, provides a sound and sustainable methodology for VFS Global’s information security management system (ISMS). IT-Grundschutz covers technical, organisational, infrastructural, and personnel aspects in equal measure and offers a systematic approach to information security that is compatible to ISO/IEC 27001.'
  },
  {
    id: 'cert-22301',
    code: 'ISO 22301:2019',
    title: 'ISO 22301:2019 — Business Continuity Management System',
    category: 'Continuity, Environment & OH&S',
    description:
      'ISO 22301:2019 focuses on our commitment towards an effective Business Continuity Management System (BCMS) and other leading business continuity frameworks. It provides a framework for VFS Global to plan, establish, implement, operate, monitor, review, maintain, and continually improve a documented management system to protect against, reduce the likelihood of, and ensure recovery from disruptive incidents.'
  }
];

export const VFS_GOVERNMENTS_PORTAL_URL = 'https://www.vfsglobal.com/en/governments/index.html';

export type MilestoneCategory =
  | 'Visa & Consular Centres'
  | 'eVisa & Digital AI Innovation'
  | 'Citizen Services & Sub-Registrar'
  | 'Sustainability, CSR & Education'
  | 'Awards & Workplace Excellence';

export interface VfsGovernmentMilestone {
  id: string;
  cohort: 'Latest' | '2025';
  category: MilestoneCategory;
  headline: string;
}

export const VFS_GOVERNMENT_MILESTONES: VfsGovernmentMilestone[] = [
  // Cohort: Latest (36 items)
  {
    id: 'gov-01',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'Consulate General of Italy in Casablanca partners with VFS Global to support Emergency Shelter for Italian women and their children'
  },
  {
    id: 'gov-02',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'Property registration in Mumbai, Navi Mumbai, and Nagpur becomes faster and efficient with Model Sub-Registrar Offices'
  },
  {
    id: 'gov-03',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches Netherlands visa services in Makassar, Medan and Ambon, eliminating the need for applicants to travel to Jakarta'
  },
  {
    id: 'gov-04',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'South Africans living in Adelaide, Brisbane, and Canberra can now avail passport, ID, and birth registration services with ease'
  },
  {
    id: 'gov-05',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global Expands Korea Visa Services Across South Asia to Six Centres across India, Sri Lanka and Bangladesh'
  },
  {
    id: 'gov-06',
    cohort: 'Latest',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global launches JAPAN eVISA services in Singapore, enabling fully online tourist visa applications'
  },
  {
    id: 'gov-07',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: "VFS Global launches New Zealand visa services in Nuku'alofa, Tongas"
  },
  {
    id: 'gov-08',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches South Korea visa services in Bangladesh with a modern centre in Dhaka'
  },
  {
    id: 'gov-09',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global enhances UK visa submission experience across Indonesia, the Philippines, Thailand, and Vietnam.'
  },
  {
    id: 'gov-10',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches Republic of Korea visa services in Sri Lanka with modern and easily accessible centre in Colombo'
  },
  {
    id: 'gov-11',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: "Pune becomes home to Maharashtra's first Model Sub-Registrar Office streamlining and transforming property registration"
  },
  {
    id: 'gov-12',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Charts Next Phase of Sustainable Growth in Latest Sustainability Report, Drives Global Impact'
  },
  {
    id: 'gov-13',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Employees Unite for World Blood Donor Day, Contributing Over 200 Litres of Blood'
  },
  {
    id: 'gov-14',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'Indian diaspora to benefit from enhanced consular services across Australia'
  },
  {
    id: 'gov-15',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'UAE extends pre-approved - New visit entry permit (14 days) for Emirates customers from select markets; service offered through VFS Global'
  },
  {
    id: 'gov-16',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global empowers over 600 Filipino youth to drive the future of tourism'
  },
  {
    id: 'gov-17',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'Filipinos in KSA gain easier access to Contract Verification with new VFS Global centres in three cities'
  },
  {
    id: 'gov-18',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global joins Dubai’s Flame Tree Initiative in support of sustainability, urban beautification and community wellbeing in partnership with Dubai Municipality'
  },
  {
    id: 'gov-19',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global inaugurates new Visa Application Centre for Türkiye in Bahrain'
  },
  {
    id: 'gov-20',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Foundation opens skill training centre in Chandigarh with VFS Global Academy as knowledge partner'
  },
  {
    id: 'gov-21',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global enhances UK visa submission experience with 12 Premium Application Centres across India'
  },
  {
    id: 'gov-22',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS Global-led consortium wins major citizen services contract to drive technology-enabled transformation of 60 Model Sub-Registrar Offices across Maharashtra'
  },
  {
    id: 'gov-23',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches Singapore Visa services in Punjab and Tamil Nadu making the application process seamless'
  },
  {
    id: 'gov-24',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global alerts residents of Türkiye against visa frauds, advises to apply early to avoid delays'
  },
  {
    id: 'gov-25',
    cohort: 'Latest',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global wins Award of Excellence and 4.0-star Innovation Rating at the 16th Aegis Graham Bell Awards'
  },
  {
    id: 'gov-26',
    cohort: 'Latest',
    category: 'eVisa & Digital AI Innovation',
    headline: 'UK eVisa rollout to transform visa application experience'
  },
  {
    id: 'gov-27',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global Continues its Long-standing Commitment to Türkiye through Enhanced Services and Key Operational Milestones'
  },
  {
    id: 'gov-28',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global urges Turkish travellers to apply for visas in advance ahead of peak travel season and beware of fraud'
  },
  {
    id: 'gov-29',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'Philippine officials and VFS Global formally launch Contract Verification services in the World’s Largest Visa Application Centre, located in Dubai'
  },
  {
    id: 'gov-30',
    cohort: 'Latest',
    category: 'Awards & Workplace Excellence',
    headline: 'World’s Largest Visa Application Centre, operated by VFS Global, achieves prestigious LEED v4 ID+C Gold Certification'
  },
  {
    id: 'gov-31',
    cohort: 'Latest',
    category: 'eVisa & Digital AI Innovation',
    headline: 'Official Mozambique e Visa platform goes live with a new digitally powered system as part of the Visit Mozambique initiative'
  },
  {
    id: 'gov-32',
    cohort: 'Latest',
    category: 'Sustainability, CSR & Education',
    headline: 'High-level TU Leoben delegation visits Delhi to boost Indo-Austria educational collaboration through VFS Education Services tie-up'
  },
  {
    id: 'gov-33',
    cohort: 'Latest',
    category: 'eVisa & Digital AI Innovation',
    headline: "VFS Global Releases 2025 Visa Trends Insights: ‘Deep Experience’ and Personalization Drive New Demand for China's Outbound Travelers"
  },
  {
    id: 'gov-34',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global unveils upgraded, state-of-the-art premises for Czech Republic and the Federal Republic of Germany visa services in Kuwait'
  },
  {
    id: 'gov-35',
    cohort: 'Latest',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'UAE based Filipino Workers able to verify contracts seamlessly via VFS Global'
  },
  {
    id: 'gov-36',
    cohort: 'Latest',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global and Korea Association of Travel Agents collaborate to promote inbound tourism to South Korea'
  },

  // Cohort: 2025 (44 items)
  {
    id: 'gov-37',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches Malta visa application centre in Sri Lanka'
  },
  {
    id: 'gov-38',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'EcoVadis Platinum Medal places VFS Global in the top 1% of companies assessed worldwide'
  },
  {
    id: 'gov-39',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global Launches Brazil Visa Services in China with State-of-the-Art Application Centres'
  },
  {
    id: 'gov-40',
    cohort: '2025',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global Partners with Philippine Foreign Service Posts in China to Launch eVisa platform and Operate Philippine Visa Application Centers in Six Cities'
  },
  {
    id: 'gov-41',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches the Netherlands visa services in Bangladesh with state-of-the-art centre in Dhaka'
  },
  {
    id: 'gov-42',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS Global reimagines citizen experience at Asia Pacific Cities Summit 2025 — Supporting Smarter Cities and Happier Citizens'
  },
  {
    id: 'gov-43',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches Bulgaria long-term visa services in India with state-of-the-art centres in 6 major cities'
  },
  {
    id: 'gov-44',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global Honoured with Dr. A.P.J. Abdul Kalam Leadership Award by FUEL'
  },
  {
    id: 'gov-45',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global India Recognised Among India’s Best Workplaces™ in Diversity, Equity, Inclusion & Belonging 2025 – Third Time in a Row'
  },
  {
    id: 'gov-46',
    cohort: '2025',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Academy, knowledge partner to VFS Global Foundation, opens its skill training academy in Ahmedabad'
  },
  {
    id: 'gov-47',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global China Achieves Dual Recognition: 2025 Belonging Awards for the Third Consecutive Year and ISO30415 Diversity & Inclusion Certification'
  },
  {
    id: 'gov-48',
    cohort: '2025',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global and Together AI partner to advance AI in cross-border mobility'
  },
  {
    id: 'gov-49',
    cohort: '2025',
    category: 'Sustainability, CSR & Education',
    headline: 'Austrian Ambassador showcases TU Austria and VFS Education Services tie-up to boost Indo-Austria educational collaboration and mobility'
  },
  {
    id: 'gov-50',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches France visa services in Bangladesh with state-of-the-art centre in Dhaka to enhance mobility'
  },
  {
    id: 'gov-51',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: "Indonesia's Tourism Ministry partners with VFS Global to promote tourism under Wonderful Indonesia campaign"
  },
  {
    id: 'gov-52',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Portugal Embassy extends contract with VFS Global to provide visa services to applicants in Indonesia'
  },
  {
    id: 'gov-53',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS Global expands Indian Consular Application Centres in USA to 16; unveils 8 new centres'
  },
  {
    id: 'gov-54',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global introduces 38 new UK Visa Application Centres in the United States'
  },
  {
    id: 'gov-55',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'South Africans living in Australia and New Zealand can now avail passport, ID, and birth registration services with ease'
  },
  {
    id: 'gov-56',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global Unveils Platinum Lounge at Visa Application Centre in Guangzhou – Your Private, Exclusive & Personalized Experience'
  },
  {
    id: 'gov-57',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global Celebrates 20 Years in China: A Legacy of Transforming Visa Services and Driving Industry Innovation'
  },
  {
    id: 'gov-58',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global Honoured as One of the “Best Workplaces for Women™ in Greater China 2025”'
  },
  {
    id: 'gov-59',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'New UK Premium Application Centre opens in Bulawayo'
  },
  {
    id: 'gov-60',
    cohort: '2025',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Academy collaborates with Austria’s leading Technical Universities to enable Indian students to pursue higher education in engineering and technology'
  },
  {
    id: 'gov-61',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Apply for your UK visa now at the new Premium Application Centre in Kano'
  },
  {
    id: 'gov-62',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Apply for your UK visa now at the new Premium Application Centre in Kumasi'
  },
  {
    id: 'gov-63',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global is Great Place To Work Certified™ in the United States of America highlighting its focus on creating a welcoming and supportive professional environment'
  },
  {
    id: 'gov-64',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS ETM partners with Rayad Group to provide immigration advisory services in USA'
  },
  {
    id: 'gov-65',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global launches UK Premium Application Centre in Bhopal; adds to network in non-metro cities'
  },
  {
    id: 'gov-66',
    cohort: '2025',
    category: 'Awards & Workplace Excellence',
    headline: 'VFS Global Wins ‘Excellence in Process Optimization’ Award at 15th BPO Innovation Summit and Awards 2025'
  },
  {
    id: 'gov-67',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: "Dubai becomes home to the World's Largest Visa Application Centre, revolutionising visa services for a new era"
  },
  {
    id: 'gov-68',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS Global acquires majority stake in CiX Citizen Experience to create a centre of excellence and promote Brazilian knowhow in Public Service abroad'
  },
  {
    id: 'gov-69',
    cohort: '2025',
    category: 'Citizen Services & Sub-Registrar',
    headline: 'VFS Global’s ONECI Application Centre moves to a spacious and easily accessible location in Abidjan'
  },
  {
    id: 'gov-70',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Apply for your UK visa now at the new Premium Application Centres in Enugu and Port Harcourt'
  },
  {
    id: 'gov-71',
    cohort: '2025',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global Leverages SAP Software to Power Digital Cross-Border Mobility'
  },
  {
    id: 'gov-72',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Germany long-term visa applicants in Bengaluru & Kochi can now get expert guidance to complete their Consular Services Portal submission smoothly and accurately'
  },
  {
    id: 'gov-73',
    cohort: '2025',
    category: 'Sustainability, CSR & Education',
    headline: 'WTTC launches its global ‘Together in Travel’ SME initiative with VFS Global joining as a Founding Partner'
  },
  {
    id: 'gov-74',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Newly Upgraded VFS Global Italy Visa Application Centre inaugurated in Guangzhou to facilitate Rapidly Growing Travel Demand'
  },
  {
    id: 'gov-75',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Upgraded VFS Global Schengen Visa Application Centre inaugurated in Guangzhou, China'
  },
  {
    id: 'gov-76',
    cohort: '2025',
    category: 'Sustainability, CSR & Education',
    headline: 'VFS Global Academy and Transformative Academy Completes First Batch of Training in Riyadh, KSA'
  },
  {
    id: 'gov-77',
    cohort: '2025',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global pioneers AI & digital innovation; Launches AI-Powered Chatbot for UK visa customers in 141 countries'
  },
  {
    id: 'gov-78',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'VFS Global’s UK Application Centre inaugurated in Angola'
  },
  {
    id: 'gov-79',
    cohort: '2025',
    category: 'Visa & Consular Centres',
    headline: 'Portugal Visa Application Centre moves to a more spacious and easily accessible location in Mozambique'
  },
  {
    id: 'gov-80',
    cohort: '2025',
    category: 'eVisa & Digital AI Innovation',
    headline: 'VFS Global’s new Indonesia e-Visa on Arrival official platform goes live for 97 nationalities'
  }
];

export const VfsVisaWorkspaceHub: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'radar' | 'crm' | 'documents' | 'calendar' | 'certifications' | 'governments'>('radar');
  const [certCategoryFilter, setCertCategoryFilter] = useState<string>('ALL');
  const [selectedCert, setSelectedCert] = useState<VfsCertificationItem>(VFS_CERTIFICATIONS_AND_ACCREDITATIONS[0]);
  const [milestoneCohortFilter, setMilestoneCohortFilter] = useState<'ALL' | 'Latest' | '2025'>('ALL');
  const [milestoneCategoryFilter, setMilestoneCategoryFilter] = useState<string>('ALL');
  const [milestoneSearch, setMilestoneSearch] = useState<string>('');

  // Slot Radar State
  const [slots, setSlots] = useState<SlotRoute[]>(INITIAL_UAE_SLOTS);
  const [cityFilter, setCityFilter] = useState<'all' | CityId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'actionable' | 'watched'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('adwaith_leo_uae_channel');
  const [telegramWindow, setTelegramWindow] = useState('08:00 - 23:00 GST');
  const [telegramAlertSent, setTelegramAlertSent] = useState<string | null>(null);

  // CRM & Document State
  const [leads, setLeads] = useState(INITIAL_CRM_DATA.leads);
  const [applications, setApplications] = useState(INITIAL_CRM_DATA.applications);
  const [documents, setDocuments] = useState(INITIAL_CRM_DATA.documents);
  const [checkpoints, setCheckpoints] = useState(INITIAL_CRM_DATA.captchaCheckpoints);
  const [payments] = useState(INITIAL_CRM_DATA.payments);
  const [tasks, setTasks] = useState(INITIAL_CRM_DATA.tasks);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadCountry, setNewLeadCountry] = useState('UK');
  const [newLeadVisa, setNewLeadVisa] = useState('Tourist Visa');

  const filteredSlots = useMemo(() => {
    return slots.filter(s => {
      if (cityFilter !== 'all' && s.city !== cityFilter) return false;
      if (statusFilter === 'actionable' && s.status !== 'date' && s.status !== 'waitlist') return false;
      if (statusFilter === 'watched' && !s.watched) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return s.country.toLowerCase().includes(q) || s.cityLabel.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [slots, cityFilter, statusFilter, searchQuery]);

  const toggleWatchSlot = (slug: string, city: CityId) => {
    jarvisAudio.playSound('blip');
    setSlots(prev =>
      prev.map(s => (s.slug === slug && s.city === city ? { ...s, watched: !s.watched } : s))
    );
  };

  const handleDispatchTelegramDigest = () => {
    jarvisAudio.playSound('synapse');
    const openDates = slots.filter(s => s.status === 'date');
    setTelegramAlertSent(
      `Dispatched ${openDates.length} open UAE VFS dates (UK 04 Nov, Canada 06 Nov, Netherlands 08 Nov, Germany 11 Nov) to Telegram @${telegramChatId}`
    );
    jarvisAudio.speakJarvis(
      `Telegram slot radar digest transmitted to Master Leo's channel with ${openDates.length} actionable VFS Global appointments in Dubai and Abu Dhabi.`
    );
    setTimeout(() => setTelegramAlertSent(null), 5000);
  };

  const handleApproveDoc = (docId: string) => {
    jarvisAudio.playSound('confirm');
    setDocuments(prev =>
      prev.map(d => (d.id === docId ? { ...d, status: 'approved', flags: [], confidence: 0.99 } : d))
    );
  };

  const handleResolveCaptcha = (cpId: string) => {
    jarvisAudio.playSound('synapse');
    setCheckpoints(prev => prev.map(c => (c.id === cpId ? { ...c, status: 'resolved' } : c)));
    setApplications(prev =>
      prev.map(a => (a.id === 'APP003' ? { ...a, status: 'submitted', appointmentDate: '2026-06-24', refNo: 'DEU-EMB-2026-089' } : a))
    );
    jarvisAudio.speakJarvis('German Embassy CAPTCHA checkpoint resolved. David Chen Employment Visa application submitted.');
  };

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim()) return;
    jarvisAudio.playSound('confirm');
    const newEntry = {
      id: `L00${leads.length + 1}`,
      name: newLeadName.trim(),
      phone: '+971509988776',
      email: `${newLeadName.trim().toLowerCase().replace(/\s+/g, '.')}@uae.ae`,
      source: 'Direct Sovereign Intake',
      status: 'qualified',
      visaType: newLeadVisa,
      targetCountry: newLeadCountry,
      createdAt: new Date().toISOString().slice(0, 10)
    };
    setLeads(prev => [newEntry, ...prev]);
    setNewLeadName('');
  };

  const totalPaidAed = payments.filter(p => p.status === 'paid').reduce((acc, p) => acc + p.amount, 0);
  const totalPipelineAed = payments.reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="clean-panel p-5 rounded-xl border border-white/[0.08] space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold uppercase tracking-wider">
              WORKSPACE ARCHIVE SYNCHRONIZED
            </span>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              UAE VFS Slot Radar &middot; Visa CRM &middot; Zeal Connect ICS
            </span>
          </div>
          <h2 className="text-base font-semibold text-white mt-1">
            UAE VFS Global Slot Radar, Visa CRM &amp; Zeal Connect Intelligence Hub
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Live Dubai &amp; Abu Dhabi VFS appointment monitor (25 missions), Client Visa Applications &amp; Document AI Verifier, CAPTCHA Queue, and Adwaith&apos;s Zeal Connect Teams Calendar.
          </p>
        </div>

        {/* Sub-Tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/[0.06]">
          <button
            onClick={() => {
              setActiveSubTab('radar');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'radar'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5 text-amber-400" />
            <span>UAE VFS Slot Radar ({slots.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('crm');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'crm'
                ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span>Visa CRM &amp; AED Ledger</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('documents');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'documents'
                ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Doc AI &amp; CAPTCHA ({documents.filter(d => d.status === 'flagged').length} Flagged)</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('calendar');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'calendar'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-emerald-400" />
            <span>Zeal Connect Call &amp; Bot Archive</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('certifications');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'certifications'
                ? 'bg-purple-500/20 text-purple-200 border border-purple-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
            <span>Certification &amp; Accreditation (10)</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('governments');
              jarvisAudio.playSound('blip');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeSubTab === 'governments'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Governments &amp; Global News (80)</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: UAE VFS GLOBAL & SCHENGEN SLOT RADAR (DUBAI & ABU DHABI)
         ===================================================================== */}
      {activeSubTab === 'radar' && (
        <div className="space-y-4">
          {/* Controls & Telegram Alert Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-lg p-0.5 text-xs font-mono">
                <button
                  onClick={() => setCityFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    cityFilter === 'all' ? 'bg-amber-500/20 text-amber-200 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  All UAE
                </button>
                <button
                  onClick={() => setCityFilter('dubai')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    cityFilter === 'dubai' ? 'bg-amber-500/20 text-amber-200 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Dubai
                </button>
                <button
                  onClick={() => setCityFilter('abu-dhabi')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    cityFilter === 'abu-dhabi' ? 'bg-amber-500/20 text-amber-200 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Abu Dhabi
                </button>
              </div>

              <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-lg p-0.5 text-xs font-mono">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    statusFilter === 'all' ? 'bg-sky-500/20 text-sky-200 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  All Routes
                </button>
                <button
                  onClick={() => setStatusFilter('actionable')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    statusFilter === 'actionable' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Open Dates &amp; Waitlist
                </button>
                <button
                  onClick={() => setStatusFilter('watched')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    statusFilter === 'watched' ? 'bg-purple-500/20 text-purple-300 font-bold' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Watched Only
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search country or category..."
                  className="bg-black/60 border border-white/10 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Telegram Bot Alert Trigger */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-neutral-400 hidden xl:inline">
                Telegram: @{telegramChatId} ({telegramWindow})
              </span>
              <button
                onClick={handleDispatchTelegramDigest}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Push Slot Alert to Telegram</span>
              </button>
            </div>
          </div>

          {telegramAlertSent && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{telegramAlertSent}</span>
            </div>
          )}

          {/* Slot Board Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSlots.map((slot, idx) => (
              <div
                key={`${slot.city}-${slot.slug}-${idx}`}
                className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                  slot.status === 'date'
                    ? 'bg-emerald-950/15 border-emerald-500/30'
                    : slot.status === 'waitlist'
                    ? 'bg-amber-950/15 border-amber-500/30'
                    : 'bg-black/40 border-white/[0.06]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{slot.country}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-neutral-300">
                        {slot.cityLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleWatchSlot(slot.slug, slot.city)}
                        className={`p-1 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                          slot.watched
                            ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                            : 'bg-white/[0.03] border-white/10 text-neutral-500 hover:text-white'
                        }`}
                        title="Toggle Watch Alert"
                      >
                        <Bell className="w-3 h-3" />
                      </button>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                          slot.status === 'date'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : slot.status === 'waitlist'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-white/[0.05] text-neutral-400 border border-white/10'
                        }`}
                      >
                        {slot.status === 'date' ? `OPEN: ${slot.earliestDate}` : slot.status.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-neutral-400 mt-1">{slot.category}</p>
                </div>

                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10.5px] font-mono">
                  <span className="text-neutral-400">
                    {slot.centre} &middot; {slot.sourceChecked}
                  </span>
                  <a
                    href={slot.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold"
                  >
                    <span>Book VFS</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 2: VISA CRM, APPLICATIONS & AED PAYMENTS LEDGER
         ===================================================================== */}
      {activeSubTab === 'crm' && (
        <div className="space-y-4">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Active Visa Applications</span>
              <span className="text-base font-bold text-white font-mono mt-0.5 block">{applications.length} Active Cases</span>
              <span className="text-[10px] text-sky-400 font-mono">VFS Global, BLS, ICA Golden Visa</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Settled Revenue (AED)</span>
              <span className="text-base font-bold text-emerald-400 font-mono mt-0.5 block">
                {totalPaidAed.toLocaleString()} AED
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">
                Pipeline: {totalPipelineAed.toLocaleString()} AED
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Qualified Leads</span>
              <span className="text-base font-bold text-amber-300 font-mono mt-0.5 block">{leads.length} Applicants</span>
              <span className="text-[10px] text-neutral-400 font-mono">WhatsApp, Instagram, Referral</span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
              <span className="text-[11px] text-neutral-400 block">Case Officers</span>
              <span className="text-base font-bold text-purple-300 font-mono mt-0.5 block">Sara Ahmed &amp; Omar Khalid</span>
              <span className="text-[10px] text-neutral-400 font-mono">{tasks.filter(t => t.status !== 'done').length} Open Action Tasks</span>
            </div>
          </div>

          {/* Add New Lead Quick Bar */}
          <form onSubmit={handleAddLead} className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <span className="text-xs font-semibold text-white mr-2 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-sky-400" />
              <span>Quick Intake Lead:</span>
            </span>
            <input
              type="text"
              value={newLeadName}
              onChange={e => setNewLeadName(e.target.value)}
              placeholder="Applicant Full Name..."
              className="bg-black/60 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-500"
            />
            <select
              value={newLeadVisa}
              onChange={e => setNewLeadVisa(e.target.value)}
              className="bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              <option value="Tourist Visa">Tourist Visa</option>
              <option value="Golden Visa">UAE Golden Visa</option>
              <option value="Employment Visa">Employment Visa</option>
              <option value="Student Visa">Student Visa</option>
            </select>
            <select
              value={newLeadCountry}
              onChange={e => setNewLeadCountry(e.target.value)}
              className="bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              <option value="UK">United Kingdom</option>
              <option value="Germany">Germany</option>
              <option value="Canada">Canada</option>
              <option value="UAE">UAE (ICA / GDRFA)</option>
              <option value="Switzerland">Switzerland</option>
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Add Applicant Lead
            </button>
          </form>

          {/* Applications & Payments Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white">Active Portal Applications</h3>
              {applications.map(app => (
                <div key={app.id} className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{app.clientName}</span>
                      <span className="text-[10px] font-mono text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded">
                        {app.visaType} &rarr; {app.targetCountry}
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-400 block mt-1 font-mono">
                      Portal: {app.portal} &middot; Ref: {app.refNo || 'Pending CAPTCHA'} &middot; Officer: {app.assignedTo}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      app.status === 'approved'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : app.status === 'captcha_pending'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white">AED Payments &amp; Officer Tasks</h3>
              {payments.map(pay => (
                <div key={pay.id} className="p-3.5 rounded-xl bg-black/40 border border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-white block">{pay.clientName}</span>
                    <span className="text-[11px] text-neutral-400 font-mono">
                      Invoice {pay.id} ({pay.appId}) &middot; Method: {pay.method || 'Awaiting Settlement'}
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-sm font-bold text-white block">
                      {pay.amount.toLocaleString()} {pay.currency}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold ${
                        pay.status === 'paid'
                          ? 'text-emerald-400'
                          : pay.status === 'partial'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {pay.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: DOCUMENT AI CHECKER & CAPTCHA CHECKPOINT QUEUE
         ===================================================================== */}
      {activeSubTab === 'documents' && (
        <div className="space-y-4">
          {/* CAPTCHA Checkpoint Alert Banner */}
          {checkpoints.map(cp => (
            <div
              key={cp.id}
              className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase font-mono">
                      CAPTCHA CHECKPOINT [{cp.id}]: {cp.clientName} ({cp.portal})
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-200 font-bold">
                      {cp.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-300 mt-1">
                    Session URL: <span className="font-mono text-sky-300">{cp.sessionUrl}</span> &middot; Type: {cp.captchaType} &middot; Created: {cp.createdAt}
                  </p>
                </div>
              </div>

              {cp.status !== 'resolved' ? (
                <button
                  onClick={() => handleResolveCaptcha(cp.id)}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                >
                  Solve &amp; Resume Embassy Bot
                </button>
              ) : (
                <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Resolved &amp; Submitted
                </span>
              )}
            </div>
          ))}

          {/* Document AI Verification Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {documents.map(doc => (
              <div
                key={doc.id}
                className={`p-4 rounded-xl border space-y-2.5 flex flex-col justify-between ${
                  doc.status === 'flagged'
                    ? 'bg-rose-950/15 border-rose-500/30'
                    : 'bg-black/40 border-white/[0.06]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white font-mono">{doc.fileName}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        doc.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-neutral-300">
                    Applicant: <span className="font-semibold text-white">{doc.clientName}</span> ({doc.appId})
                  </div>

                  <div className="text-[10.5px] font-mono text-neutral-400">
                    AI OCR Confidence: <span className="text-sky-300 font-bold">{Math.round(doc.confidence * 100)}%</span> &middot; Uploaded {doc.uploadedAt}
                  </div>

                  {doc.flags.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {doc.flags.map((fl, i) => (
                        <div
                          key={i}
                          className="text-[10.5px] font-mono px-2 py-1 rounded bg-rose-500/15 border border-rose-500/30 text-rose-200 flex items-center gap-1.5"
                        >
                          <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                          <span>{FLAG_LABELS[fl] || fl}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {doc.status === 'flagged' && (
                  <button
                    onClick={() => handleApproveDoc(doc.id)}
                    className="w-full py-1.5 rounded-lg bg-white/[0.06] hover:bg-emerald-600/30 border border-white/10 hover:border-emerald-400/40 text-xs font-mono text-neutral-200 hover:text-emerald-200 transition-all cursor-pointer"
                  >
                    Override Flag &amp; Approve Document
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: ZEAL CONNECT CALENDAR INVITE (.ICS) & BOT ARCHIVE MANIFEST
         ===================================================================== */}
      {activeSubTab === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Parsed invite.ics Card */}
          <div className="lg:col-span-5 p-4 rounded-xl bg-emerald-950/15 border border-emerald-500/30 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  PARSED FROM ATTACHMENTS/INVITE.ICS
                </span>
                <span className="text-[10px] font-mono text-emerald-400">{ZEAL_CONNECT_MEETING.status}</span>
              </div>

              <h3 className="text-sm font-bold text-white leading-snug">
                {ZEAL_CONNECT_MEETING.summary}
              </h3>

              <div className="space-y-1.5 text-xs font-mono text-neutral-300 bg-black/40 p-3 rounded-lg border border-white/[0.06]">
                <div>
                  <span className="text-neutral-500">Start: </span>
                  <span className="text-white">{ZEAL_CONNECT_MEETING.dtStart}</span>
                </div>
                <div>
                  <span className="text-neutral-500">End: </span>
                  <span className="text-white">{ZEAL_CONNECT_MEETING.dtEnd}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Teams Meeting ID: </span>
                  <span className="text-sky-300 font-bold">{ZEAL_CONNECT_MEETING.meetingId}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Passcode: </span>
                  <span className="text-amber-300 font-bold">{ZEAL_CONNECT_MEETING.passcode}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Tenant ID: </span>
                  <span className="text-neutral-400 text-[10px]">{ZEAL_CONNECT_MEETING.tenantId}</span>
                </div>
              </div>
            </div>

            <a
              href={ZEAL_CONNECT_MEETING.joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg"
            >
              <Video className="w-4 h-4" />
              <span>Join Microsoft Teams Call (Adwaith &amp; Zealtech)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Right: Indexed Bot & Attachment Archive Manifest */}
          <div className="lg:col-span-7 p-4 rounded-xl bg-black/40 border border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                <Archive className="w-4 h-4 text-amber-400" />
                <span>Indexed Automation Bot Packages (/public/assets/aistudio/Wlwu1zDtONESo8wu...)</span>
              </h3>
              <span className="text-[10px] font-mono text-neutral-400">10 Modules Indexed</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
              {ARCHIVE_BOT_MANIFEST.map((bot, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-white/[0.02] border border-white/[0.06] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-sky-300 font-mono truncate">{bot.name}</span>
                      <span className="text-[9.5px] font-mono text-neutral-400 shrink-0">{bot.size}</span>
                    </div>
                    <p className="text-[10.5px] text-neutral-300 mt-0.5">{bot.target}</p>
                  </div>
                  <span className="text-[9.5px] font-mono text-amber-400/90 mt-1.5 block">{bot.lang}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CERTIFICATION AND ACCREDITATION SUITE (ALWAYS VISIBLE + DEDICATED TAB)
         ===================================================================== */}
      {(activeSubTab === 'certifications' || activeSubTab === 'radar') && (
        <div className="pt-4 border-t border-white/[0.08] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">
                  Certification and Accreditation (VFS Global Compliance Registry)
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
                  10 INTERNATIONAL STANDARDS VERIFIED
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Official ISO/IEC, IEEE, and German Federal Office for Information Security (BSI IT-Grundschutz) certifications governing PIMS/GDPR, ISMS, Anti-Bribery, Quality, OH&amp;S, and Business Continuity.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
              {[
                'ALL',
                'Privacy & Information Security',
                'Governance & Anti-Bribery',
                'Quality & Web Engineering',
                'Continuity, Environment & OH&S'
              ].map(cat => (
                <button
                  key={cat}
                  onClick={() => {
                    setCertCategoryFilter(cat);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                    certCategoryFilter === cat
                      ? 'bg-purple-500/20 text-purple-200 border-purple-500/40 font-bold'
                      : 'bg-black/40 text-neutral-400 border-white/10 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All (10)' : cat.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Highlighted Selected Certification Inspector */}
          {selectedCert && (
            <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/35 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-purple-500/25 text-purple-200 border border-purple-400/40">
                    {selectedCert.code}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-white">{selectedCert.title}</h4>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {selectedCert.category}
                </span>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed">{selectedCert.description}</p>
            </div>
          )}

          {/* Complete 10-Standard Certification Table / Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {VFS_CERTIFICATIONS_AND_ACCREDITATIONS.filter(
              c => certCategoryFilter === 'ALL' || c.category === certCategoryFilter
            ).map(cert => {
              const isSelected = selectedCert?.id === cert.id;
              return (
                <div
                  key={cert.id}
                  onClick={() => {
                    setSelectedCert(cert);
                    jarvisAudio.playSound('blip');
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-purple-950/25 border-purple-400/50 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                      : 'bg-black/40 border-white/[0.07] hover:border-white/20 hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 shrink-0">
                        {cert.code}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-400">{cert.category}</span>
                    </div>

                    <h4 className="text-xs font-bold text-white leading-snug">{cert.title}</h4>

                    <p className="text-[11px] text-neutral-300 leading-relaxed">{cert.description}</p>
                  </div>

                  <div className="pt-2 border-t border-white/[0.05] flex items-center justify-between text-[10px] font-mono text-emerald-400">
                    <span>STATUS: ACTIVE ACCREDITATION</span>
                    <span>CONFORMITY VERIFIED</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          VFS GLOBAL GOVERNMENTS & GLOBAL MILESTONES (80 VERBATIM RELEASES + PORTAL)
         ===================================================================== */}
      {(activeSubTab === 'governments' || activeSubTab === 'radar') && (
        <div className="pt-4 border-t border-white/[0.08] space-y-4">
          {/* Header & Official Governments Portal Link */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-xl bg-cyan-950/15 border border-cyan-500/30">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Globe2 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">
                  VFS Global Government Partnerships, Consular Expansions &amp; Global Milestones
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 font-bold">
                  {VFS_GOVERNMENT_MILESTONES.length} OFFICIAL RELEASES (36 LATEST + 44 IN 2025)
                </span>
              </div>
              <p className="text-xs text-neutral-300">
                Complete verbatim directory of VFS Global diplomatic missions, eVisa platforms, Model Sub-Registrar Offices, AI mobility partnerships, and global awards.
              </p>
            </div>

            <a
              href={VFS_GOVERNMENTS_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-2 shrink-0 transition-colors shadow-md"
            >
              <span>Official Governments Portal</span>
              <span className="text-[10px] text-cyan-100 hidden sm:inline">({VFS_GOVERNMENTS_PORTAL_URL})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 p-3.5 rounded-xl bg-black/40 border border-white/[0.06]">
            {/* Cohort Filter (ALL / Latest / 2025) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-white/[0.03] border border-white/[0.08] rounded-lg p-0.5 text-xs font-mono">
                <button
                  onClick={() => {
                    setMilestoneCohortFilter('ALL');
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    milestoneCohortFilter === 'ALL'
                      ? 'bg-cyan-500/20 text-cyan-200 font-bold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  All ({VFS_GOVERNMENT_MILESTONES.length})
                </button>
                <button
                  onClick={() => {
                    setMilestoneCohortFilter('Latest');
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    milestoneCohortFilter === 'Latest'
                      ? 'bg-emerald-500/20 text-emerald-200 font-bold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Latest Cohort (36)
                </button>
                <button
                  onClick={() => {
                    setMilestoneCohortFilter('2025');
                    jarvisAudio.playSound('blip');
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    milestoneCohortFilter === '2025'
                      ? 'bg-amber-500/20 text-amber-200 font-bold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  2025 Archive (44)
                </button>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                {[
                  'ALL',
                  'Visa & Consular Centres',
                  'eVisa & Digital AI Innovation',
                  'Citizen Services & Sub-Registrar',
                  'Sustainability, CSR & Education',
                  'Awards & Workplace Excellence'
                ].map(cat => (
                  <button
                    key={cat}
                    onClick={() => {
                      setMilestoneCategoryFilter(cat);
                      jarvisAudio.playSound('blip');
                    }}
                    className={`px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                      milestoneCategoryFilter === cat
                        ? 'bg-sky-500/20 text-sky-200 border-sky-500/40 font-bold'
                        : 'bg-black/40 text-neutral-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={milestoneSearch}
                onChange={e => setMilestoneSearch(e.target.value)}
                placeholder="Search country, city, eVisa, award..."
                className="w-full bg-black/60 border border-white/10 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* 80-Item Verbatim Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[620px] overflow-y-auto pr-1">
            {VFS_GOVERNMENT_MILESTONES.filter(item => {
              if (milestoneCohortFilter !== 'ALL' && item.cohort !== milestoneCohortFilter) return false;
              if (milestoneCategoryFilter !== 'ALL' && item.category !== milestoneCategoryFilter) return false;
              if (milestoneSearch.trim()) {
                const q = milestoneSearch.toLowerCase();
                return (
                  item.headline.toLowerCase().includes(q) ||
                  item.category.toLowerCase().includes(q) ||
                  item.cohort.toLowerCase().includes(q)
                );
              }
              return true;
            }).map((item, idx) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-black/40 border border-white/[0.07] hover:border-cyan-500/35 transition-all flex flex-col justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-neutral-300 font-bold">
                        #{idx + 1}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                          item.cohort === 'Latest'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.cohort === 'Latest' ? 'LATEST RELEASE' : '2025 MILESTONE'}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-300/90">{item.category}</span>
                  </div>

                  <p className="text-xs font-medium text-white leading-relaxed">{item.headline}</p>
                </div>

                <div className="pt-1.5 border-t border-white/[0.04] flex items-center justify-between text-[10px] font-mono text-neutral-400">
                  <span>SOURCE: VFS GLOBAL GOVERNMENTS</span>
                  <a
                    href={VFS_GOVERNMENTS_PORTAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <span>vfsglobal.com/en/governments</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
