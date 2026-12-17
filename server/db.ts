import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { buildDefaultPreferencesForTeacher } from '../src/lib/templatePresets.ts';
import type {
  AddonLibrary,
  AlgebraDiagramRecord,
  AuditLog,
  AuthTokenRecord,
  BannedDeviceRecord,
  ChemistryDiagramRecord,
  ExamExportRecord,
  ExamFolder,
  ExamVersion,
  GradedSubmission,
  PhysicsDiagramRecord,
  Plan,
  PlaneGeometryShapeRecord,
  PlatformSettings,
  Purchase,
  Question,
  QuestionBank,
  TeacherCustomTemplate,
  ThreatEventRecord,
  UserProfile,
} from '../src/types/exam.ts';
import { getSessionSecretDiagnostics, hashPassword } from './auth.ts';
import { getEnvironmentReadinessDiagnostics, scheduleSupabaseSync } from './supabaseBridge.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  sessionVersion?: number;
}

export interface DatabaseState {
  users: StoredUser[];
  exams: ExamFolder[];
  questionBanks: QuestionBank[];
  questions: Question[];
  versions: ExamVersion[];
  examExports: ExamExportRecord[];
  submissions: GradedSubmission[];
  libraries: AddonLibrary[];
  geometryShapes: PlaneGeometryShapeRecord[];
  physicsShapes: PhysicsDiagramRecord[];
  chemistryShapes: ChemistryDiagramRecord[];
  algebraShapes: AlgebraDiagramRecord[];
  customTemplates: TeacherCustomTemplate[];
  plans: Plan[];
  purchases: Purchase[];
  auditLogs: AuditLog[];
  bannedDevices: BannedDeviceRecord[];
  threatEvents: ThreatEventRecord[];
  authTokens: AuthTokenRecord[];
  settings: PlatformSettings;
  uploadOwners?: Record<string, string>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const BACKUPS_DIR = path.resolve(DATA_DIR, 'backups');
const DB_FILE = path.resolve(DATA_DIR, 'examstore.json');
const DB_KEY_FILE = path.resolve(DATA_DIR, '.db_key');

let cachedDbKey: Buffer | null = null;

function getDbEncryptionKey(): Buffer {
  const envKey = process.env.DB_ENCRYPTION_KEY?.trim();
  if (envKey) {
    return crypto.createHash('sha256').update(envKey, 'utf8').digest();
  }
  if (cachedDbKey) return cachedDbKey;
  ensureDataDirs();
  if (fs.existsSync(DB_KEY_FILE)) {
    const rawHex = fs.readFileSync(DB_KEY_FILE, 'utf8').trim();
    if (/^[0-9a-fA-F]{64}$/.test(rawHex)) {
      cachedDbKey = Buffer.from(rawHex, 'hex');
      return cachedDbKey;
    }
  }
  const generated = crypto.randomBytes(32);
  fs.writeFileSync(DB_KEY_FILE, generated.toString('hex'), { encoding: 'utf8', mode: 0o600 });
  cachedDbKey = generated;
  return generated;
}

interface SealedDbEnvelope {
  __sealedFormat: 'examstore_sealed_db_v1';
  alg: 'aes-256-gcm';
  iv: string;
  tag: string;
  hmac: string;
  ciphertext: string;
  sealedAt: string;
}

function sealDbState(state: DatabaseState): string {
  const key = getDbEncryptionKey();
  const iv = crypto.randomBytes(12);
  const plaintext = Buffer.from(JSON.stringify(state), 'utf8');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  const hmac = crypto.createHmac('sha256', key).update(iv).update(tag).update(ciphertext).digest('hex');
  const envelope: SealedDbEnvelope = {
    __sealedFormat: 'examstore_sealed_db_v1',
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    hmac,
    ciphertext: ciphertext.toString('base64'),
    sealedAt: new Date().toISOString(),
  };
  return JSON.stringify(envelope);
}

function unsealOrParseDbFile(rawText: string): { state: DatabaseState; wasPlaintext: boolean } {
  const parsedRaw = JSON.parse(rawText) as Record<string, unknown>;
  if (
    parsedRaw &&
    typeof parsedRaw === 'object' &&
    parsedRaw.__sealedFormat === 'examstore_sealed_db_v1' &&
    parsedRaw.alg === 'aes-256-gcm'
  ) {
    const env = parsedRaw as unknown as SealedDbEnvelope;
    const key = getDbEncryptionKey();
    const iv = Buffer.from(env.iv, 'base64');
    const tag = Buffer.from(env.tag, 'base64');
    const ciphertext = Buffer.from(env.ciphertext, 'base64');
    const expectedHmac = crypto.createHmac('sha256', key).update(iv).update(tag).update(ciphertext).digest('hex');
    const a = Buffer.from(expectedHmac, 'utf8');
    const b = Buffer.from(String(env.hmac || ''), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error('Database HMAC integrity check failed.');
    }
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return {
      state: stripPrototypeKeys(JSON.parse(decrypted) as DatabaseState),
      wasPlaintext: false,
    };
  }
  return {
    state: stripPrototypeKeys(parsedRaw as unknown as DatabaseState),
    wasPlaintext: true,
  };
}

export function stripPrototypeKeys<T>(input: T): T {
  if (!input || typeof input !== 'object') return input;
  if (Array.isArray(input)) {
    return input.map((item) => stripPrototypeKeys(item)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    clean[k] = stripPrototypeKeys(v);
  }
  return clean as T;
}

export function ensureDataDirs(): string {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(BACKUPS_DIR)) fs.mkdirSync(BACKUPS_DIR, { recursive: true, mode: 0o700 });
  return UPLOADS_DIR;
}

export function createDefaultLibraries(): AddonLibrary[] {
  return [
    {
      id: 'lib_plane_geometry',
      slug: 'plane_geometry',
      nameAr: 'مكتبة الهندسة المستوية والأشكال الرياضية',
      nameEn: 'Plane Geometry & Math Diagrams Studio',
      taglineAr: 'بيئة رسم هندسي تفاعلية بالرموز والأرقام العربية (أ، ب، جـ، ٠١٢٣) مع ربط مباشر بأسئلة الامتحان.',
      taglineEn: 'Interactive CAD & curriculum geometry presets with Arabic/English symbols and direct exam insertion.',
      usageGuideAr:
        'تنويه هام: هذه المكتبة مخصصة لمعلمي الرياضيات والهندسة (المرحلة الابتدائية والإعدادية والثانوية). تتيح لك تعديل أطوال الأضلاع والزوايا بالماوس، رسم الدوائر المتداخلة والمثلثات المتشابهة، وكتابة السؤال بفقراته وإدراجه مباشرة في الامتحان كوحدة واحدة لا تنفصل عند خلط النماذج.',
      usageGuideEn:
        'Intended for Mathematics & Geometry teachers (Primary, Preparatory, Secondary). Edit lengths/angles interactively, build concentric circles and similar triangles, author multi-part proof or MCQ questions, and insert atomically into any exam.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات والهندسة (ابتدائي · إعدادي · ثانوي)',
      targetAudienceEn: 'Math & Geometry Teachers (Grades 4–12)',
      iconName: 'Compass',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '1.0.0',
      featuresAr: [
        '+375 نموذجاً هندسياً مستوياً جاهزاً: فيثاغورس، إقليدس، طاليس والتشابه، الدوائر المتداخلة والمتماسة، المضلعات، والمزيد',
        'تبديل فوري بين الأرقام العربية (٠١٢٣) والإنجليزية (0123) ولوحة رموز عربية سريعة (أ، ب، جـ، د، هـ، م)',
        'رسم حر من الصفر مع تحريك الرؤوس بالسحب، وإضافة علامات القائمة والتساوي والتوازي وتظليل المساحات',
        'حفظ الأشكال في مكتبتك الخاصة وتأليف السؤال وإدراجه مباشرة في الامتحان مع بقاء الشكل ملتصقاً بالسؤال في كل النماذج',
      ],
      featuresEn: [
        '375+ pure Plane Geometry presets: Pythagoras, Euclid, Thales similarity, concentric & tangent circles, cyclic quads, and polygons',
        'Instant toggle between Arabic-Indic and Western numerals with Arabic vertex labels',
        'Scratch CAD canvas: drag vertices, right-angle markers, congruence ticks, parallel arrows, shaded fills',
        'Save shapes to personal library & insert complete questions bound to the figure across shuffled versions',
      ],
    },
    {
      id: 'lib_solid_geometry_3d',
      slug: 'solid_geometry_3d',
      nameAr: 'مكتبة الهندسة الفراغية والمجسمات ثلاثية الأبعاد',
      nameEn: '3D Solid Geometry & Stereometry',
      taglineAr: 'مكعبات، مخاريط، أهرامات، أسطوانات، ومقاطع مستوية ثلاثية الأبعاد للمرحلة الثانوية.',
      taglineEn: 'Prisms, pyramids, cones, spheres, and cross-sections for high school geometry.',
      usageGuideAr:
        'مخصصة لمعلمي الرياضيات في المرحلة الثانوية (الهندسة الفراغية). تُفعّل من الإدارة عند جاهزيتها للتشغيل.',
      usageGuideEn: 'Intended for Secondary Solid Geometry educators. Will unlock once activated by platform admin.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات — المرحلة الثانوية',
      targetAudienceEn: 'High School Math Teachers',
      iconName: 'Box',
      isAvailable: false,
      isFree: false,
      priceMonthly: 6,
      version: '0.9.0-beta',
      featuresAr: [
        'توليد تلقائي للأحرف المخفية المتقطعة والارتفاعات العمودية',
        'تدوير المنظور وإظهار المساقط الهندسية بدقة الطباعة',
      ],
      featuresEn: [
        'Automatic hidden dashed edges and perpendicular altitudes',
        'Perspective rotation and crisp printable projections',
      ],
    },
    {
      id: 'lib_chemistry_organic',
      slug: 'chemistry_organic',
      nameAr: 'مكتبة الكيمياء العضوية والمعادلات والأدوات المخبرية',
      nameEn: 'Organic Chemistry, Reactions & Lab Studio',
      taglineAr:
        'استوديو كيمياء متكامل: حلقات البنزين والهيدروكربونات، موازن معادلات وحاسبة الكتلة المولية، خلايا جلفانية ومنحنيات الطاقة.',
      taglineEn:
        'Complete Chemistry CAD: benzene & cyclic structures, automatic equation balancer & molar mass calculator, galvanic cells, and enthalpy diagrams.',
      usageGuideAr:
        'مخصصة لمعلمي الكيمياء والعلوم والجامعات. تتيح رسم الصيغ البنائية والحلقات العضوية، موازنة أي معادلة كيميائية تلقائياً وحساب الكتلة المولية، رسم أدوات المعامل والخلايا الجلفانية ونماذج بور، وإدراجها في أسئلة الامتحان.',
      usageGuideEn:
        'Built for Chemistry and Science educators. Draw skeletal rings and functional groups, auto-balance chemical equations, compute molar masses, place lab glassware & galvanic cells, and embed directly in A4 exams.',
      category: 'science',
      targetAudienceAr: 'معلمو الكيمياء والعلوم (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Chemistry & Science Educators',
      iconName: 'FlaskConical',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '2.0.0',
      featuresAr: [
        'موازن معادلات كيميائية ذكي وحاسبة كتلة مولية (g/mol) فورية مع نسخ مباشر للسؤال أو نموذج الإجابة',
        'قوالب جاهزة شاملة: البنزين، الفينول، الهيدروكربونات، التفاعلات المتزنة، خلية دانيال الجلفانية، المعايرة بالسحاحة، وذرة بور',
        'رسم حر من الصفر: ختم الحلقات السداسية والخماسية، روابط أحادية/ثنائية/ثلاثية/إسفينية/تناسقية، وزجاجيات المختبر',
        'إدراج مرتبط بسؤال الامتحان يطبع بدقة متناهية على ورقة A4 ويُصدّر بصيغة Word وPNG',
      ],
      featuresEn: [
        'Automatic stoichiometric equation balancer & exact molar mass (g/mol) calculator with 1-click answer insertion',
        '20+ rich presets: Benzene, Phenol, hydrocarbons, Haber equilibrium, Daniell galvanic cell, titration burette, and Bohr atoms',
        'Interactive molecular CAD: ring stamps, single/double/triple/wedge/dashed bonds, reaction arrows, and lab glassware',
        'Atomic question binding for A4 print, PDF, and crisp DOCX export',
      ],
    },
    {
      id: 'lib_physics_circuits',
      slug: 'physics_circuits',
      nameAr: 'مكتبة الفيزياء المتقدمة والدوائر الكهربائية والبصريات',
      nameEn: 'Advanced Physics, Circuits & Optics Lab Studio',
      taglineAr:
        'استوديو فيزيائي وهندسي متكامل: دوائر تيار مستمر ومتردد، كيرشوف، بوابات منطقية، عدسات ومرايا، وميكانيكا القوى مع محلل قياسات لحظي.',
      taglineEn:
        'Full Physics & Electrical CAD lab: DC/AC/Kirchhoff circuits, logic gates, optics ray tracing, mechanics FBD, and live circuit solver.',
      usageGuideAr:
        'مخصصة لمعلمي الفيزياء والعلوم والهندسة الكهربائية (الإعدادي والثانوي والجامعي). تتيح بناء الدوائر بالرموز القياسية (IEC/IEEE)، حساب المقاومة المكافئة والتيار والقدرة لحظياً، تتبع الأشعة الضوئية ومخططات القوى، وتوليد سؤال امتحان رسمي متكامل بمفتاح الحل.',
      usageGuideEn:
        'Built for Physics, Science, and Electrical Engineering educators. Construct IEC/IEEE schematics, compute real-time Req/I/P via nodal analysis, trace optical rays and force vectors, and insert exam questions directly.',
      category: 'science',
      targetAudienceAr: 'معلمو الفيزياء والهندسة الكهربائية (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Physics & Electrical Engineering Educators',
      iconName: 'Cpu',
      isAvailable: true,
      isFree: false,
      priceMonthly: 9,
      version: '2.0.0',
      featuresAr: [
        'محاكاة وحساب لحظي للدوائر الكهربائية: المقاومة المكافئة R_eq، شدة التيار الكلي، القدرة، محصلة القوى، ومعادلة العدسات والمرايا',
        '٦ مجالات فيزيائية شاملة: قانون أوم والتوالي/التوازي، كيرشوف وويتستون، البوابات المنطقية، البصريات والمنشور، الميكانيكا والبكرات، الكهرومغناطيسية والموجات',
        'تبديل فوري بين الرموز العربية (م، بط، ت، ح، أوم، فولت، ٠١٢٣) والإنجليزية (R, V, I, Ω, 0123) وبين معيار IEC الأوروبي وIEEE الأمريكي',
        'رسم هندسي فيزيائي حر من الصفر بالسحب والربط والتعديل المزدوج لأي قيمة، مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        'Real-time physics solver: Nodal DC analysis (Req, current, power), thin-lens image magnification, and vector net force calculation',
        '6 complete domains: DC Ohm/Series/Parallel, Kirchhoff/Wheatstone/RLC, Logic Gates, Lenses/Mirrors/Prisms, Inclines/Pulleys/Springs, Solenoids/Waves',
        'Instant RTL Arabic ↔ LTR English unit & symbol switching plus IEC rectangular / IEEE zigzag resistor toggle',
        'Interactive scratch schematic CAD with direct Question Authoring, A4 print fidelity, and crisp DOCX raster export',
      ],
    },
    {
      id: 'lib_algebra_studio',
      slug: 'algebra_studio',
      nameAr: 'مكتبة الجبر الشاملة (من الابتدائي للجامعي)',
      nameEn: 'Complete Algebra Studio (Primary to University)',
      taglineAr:
        'استوديو متخصص بالكامل في الجبر فقط: خط الأعداد والميزان الجبري، الدوال وكثيرات الحدود، المتباينات، الأعداد المركبة ومستوى أرجاند، والمصفوفات والمحددات.',
      taglineEn:
        '100% Pure Algebra studio: primary number lines & balance scales, polynomials & functions, inequalities, complex Argand plane, and matrices & determinants.',
      usageGuideAr:
        'مخصصة حصرياً لمعلمي الرياضيات والجبر عبر جميع المراحل (الابتدائية والإعدادية والثانوية والجامعية). تتيح رسم الدوال الجبرية، تمثيل الأعداد المركبة على مستوى أرجاند والصورة القطبية، بناء المصفوفات والمحددات، وحل المعادلات التربيعية والمركبة والأنظمة والمصفوفات لحظياً بالعربية أو الإنجليزية.',
      usageGuideEn:
        'Dedicated exclusively to Algebra educators across Primary, Prep, Secondary, and University levels. Plot algebraic functions, visualize complex numbers on the Argand plane, construct matrices & determinants, and solve equations/systems/complex numbers in full Arabic or English notation.',
      category: 'math',
      targetAudienceAr: 'معلمو الرياضيات والجبر (ابتدائي · إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Algebra Educators (Grades 1–12 & University)',
      iconName: 'Calculator',
      isAvailable: true,
      isFree: true,
      priceMonthly: 0,
      version: '3.0.0',
      featuresAr: [
        'تغطية شاملة للجبر فقط من الابتدائي للجامعي: قفزات خط الأعداد، ميزان المعادلات، جدول المدخلات والمخرجات، الدوال الجبرية، المتباينات، مستوى أرجاند، والمصفوفات',
        'تعريب وأنجلزة ١٠٠٪ لكل العناصر: د(س) وس² وجا ولو وت وأرقام عربية ٠١٢٣ بالعربية ↔ f(x), x², sin, log, i والأرقام اللاتينية بالإنجليزية',
        'محلل جبري لحظي متعدد الوحدات: حل التربيعية، الأنظمة الخطية ٢×٢ و٣×٣، الأعداد المركبة والصورة القطبية وديموافر، ومحدد ومعكوس المصفوفات',
        '٤٥+ قالباً منهجياً جاهزاً في الجبر مع إدراج مباشر في الورقة الرسمية A4 وتصدير Word عالي الدقة',
      ],
      featuresEn: [
        '100% Pure Algebra from Primary to University: number-line hops, balance scales, function tables, polynomials, inequalities, Argand complex plane, and matrices',
        'Complete bilingual Arabic ↔ English math engine: د(س), س², جا, لو, ت, ٠١٢٣ ↔ f(x), x², sin, log, i, 0123 across labels, axes, and expressions',
        'Multi-module live Algebra solver: quadratic roots/vertex, 2×2 & 3×3 systems, complex polar & De Moivre roots, and matrix determinants/inverses',
        '45+ pure Algebra curriculum presets with direct A4 exam binding and crisp Word (.docx) export',
      ],
    },
    {
      id: 'lib_calculus_analysis',
      slug: 'calculus_analysis',
      nameAr: 'مكتبة التفاضل والتكامل والتحليل الرياضي',
      nameEn: 'Calculus & Mathematical Analysis Studio',
      taglineAr:
        'مكتبة متخصصة مستقلة للنهايات، المشتقات، المماسات والعموديات، التقعر ونقاط الانقلاب، والتكامل المحدد والمساحات المحصورة.',
      taglineEn:
        'Dedicated Calculus library for limits, derivatives, tangents & normals, concavity, definite integrals, and solids of revolution.',
      usageGuideAr:
        'مخصصة لمعلمي الرياضيات في المرحلة الثانوية والجامعية لمادة التفاضل والتكامل والتحليل الرياضي. تُفعّل عند جاهزية إطلاقها المستقل.',
      usageGuideEn:
        'Dedicated to Secondary & University Calculus educators. Unlocks independently when activated by platform administration.',
      category: 'math',
      targetAudienceAr: 'معلمو التفاضل والتكامل (ثانوي · جامعي)',
      targetAudienceEn: 'Calculus Educators (High School & University)',
      iconName: 'TrendingUp',
      isAvailable: false,
      isFree: false,
      priceMonthly: 8,
      version: '0.9.0-beta',
      featuresAr: [
        'رسم المماسات والعموديات ونقاط الانقلاب والقيم الحرجة وتظليل المساحة بين منحنيين',
        'تمثيل النهايات والاتصال ومجاميع ريمان وخطوط التقارب المائلة بالعربية والإنجليزية',
      ],
      featuresEn: [
        'Tangents, normals, inflection points, critical extrema, and shaded area between curves',
        'Limits, continuity holes, Riemann sums, and oblique asymptotes in Arabic & English',
      ],
    },
    {
      id: 'lib_statistics_probability',
      slug: 'statistics_probability',
      nameAr: 'مكتبة الإحصاء والاحتمالات والتمثيل البياني',
      nameEn: 'Statistics, Probability & Data Studio',
      taglineAr:
        'مكتبة متخصصة مستقلة للمدرجات التكرارية، منحنى التوزيع الطبيعي (جاوس)، الصندوق وطرفيه، أشجار الاحتمالات، وأشكال فن والارتباط.',
      taglineEn:
        'Dedicated Statistics & Probability studio for histograms, normal bell curves, box plots, probability trees, Venn diagrams, and regression.',
      usageGuideAr:
        'مخصصة لمعلمي الإحصاء والاحتمالات في المراحل الإعدادية والثانوية والجامعية. تُفعّل عند جاهزية إطلاقها المستقل.',
      usageGuideEn:
        'Dedicated to Statistics & Probability educators across Prep, Secondary, and University. Unlocks independently when activated by admin.',
      category: 'math',
      targetAudienceAr: 'معلمو الإحصاء والاحتمالات (إعدادي · ثانوي · جامعي)',
      targetAudienceEn: 'Statistics & Probability Educators',
      iconName: 'BarChart3',
      isAvailable: false,
      isFree: false,
      priceMonthly: 7,
      version: '0.9.0-beta',
      featuresAr: [
        'المدرج والمضلع التكراري، المنحنى الطبيعي وتظليل المساحات المعيارية Z، ومخطط الصندوق والانتشار',
        'أشجار الاحتمالات الشرطية، أشكال فن المظللة للعمليات، وحاسبة مقاييس النزعة والتشتت',
      ],
      featuresEn: [
        'Histograms, frequency polygons, standard normal Z-shaded curves, box plots, and scatter regression',
        'Conditional probability trees, shaded Venn set operations, and descriptive statistics solver',
      ],
    },
  ];
}

function createInitialSeed(): DatabaseState {
  const now = new Date().toISOString();
  const plans: Plan[] = [
    {
      id: 'plan_free',
      nameAr: 'الخطة التأسيسية (مجاناً)',
      nameEn: 'Starter Free',
      descriptionAr: 'للمعلمين في المرحلة التأسيسية لتجربة المنصة بكامل أدواتها الأساسية.',
      descriptionEn: 'Built for individual educators starting with official A4 exam generation.',
      priceMonthly: 0,
      currency: 'USD',
      maxExams: 10,
      maxQuestions: 150,
      maxQuestionBanks: 10,
      maxVersionsPerExam: 4,
      allowDocxExport: true,
      allowCustomWatermark: true,
      isActive: true,
    },
    {
      id: 'plan_pro',
      nameAr: 'الخطة الأكاديمية المتقدمة',
      nameEn: 'Academic Pro',
      descriptionAr: 'للمدرسين وأعضاء هيئة التدريس ذوي بنوك الأسئلة الكبيرة وتعدد النماذج.',
      descriptionEn: 'For faculty and senior teachers running multi-version question banks.',
      priceMonthly: 19,
      currency: 'USD',
      maxExams: 250,
      maxQuestions: 5000,
      maxQuestionBanks: 150,
      maxVersionsPerExam: 12,
      allowDocxExport: true,
      allowCustomWatermark: true,
      isActive: true,
    },
    {
      id: 'plan_inst',
      nameAr: 'خطة المدارس والجامعات',
      nameEn: 'Institutional',
      descriptionAr: 'للأقسام العلمية والكليات التي تحتاج أرشفة موسعة وتوليد حتى 20 نموذجاً.',
      descriptionEn: 'For departments and faculties generating up to 20 parallel versions.',
      priceMonthly: 79,
      currency: 'USD',
      maxExams: 9999,
      maxQuestions: 50000,
      maxQuestionBanks: 9999,
      maxVersionsPerExam: 20,
      allowDocxExport: true,
      allowCustomWatermark: true,
      isActive: true,
    },
  ];

  const settings: PlatformSettings = {
    platformName: 'Exam Store',
    registrationOpen: true,
    requireAdminApproval: true,
    defaultPlanId: 'plan_free',
    defaultPresetKey: 'arabic_school',
    defaultPaperGradingMode: 'in_paper',
    maintenanceBannerAr: '',
    maintenanceBannerEn: '',
    monetizationEnabled: false,
    freeLaunchMode: true,
    payPerExamPrice: 2,
  };

  return {
    users: [],
    exams: [],
    questionBanks: [],
    questions: [],
    versions: [],
    examExports: [],
    submissions: [],
    libraries: createDefaultLibraries(),
    geometryShapes: [],
    physicsShapes: [],
    chemistryShapes: [],
    algebraShapes: [],
    customTemplates: [],
    plans,
    purchases: [],
    auditLogs: [
      {
        id: 'audit_init',
        actorId: 'system',
        actorEmail: 'system',
        action: 'SYSTEM_INITIALIZED',
        targetType: 'platform',
        targetId: 'examstore',
        details: 'Initialized Exam Store database with default plans and settings.',
        createdAt: now,
      },
    ],
    bannedDevices: [],
    threatEvents: [],
    authTokens: [],
    settings,
    uploadOwners: {},
  };
}

let cachedState: DatabaseState | null = null;

export function ensureDefaultApprovedTeacher(state: DatabaseState): boolean {
  const email = (process.env.SEED_TEACHER_EMAIL?.trim() || 'teacher@examstore.local').toLowerCase();
  const exists = state.users.some((u) => u.id === 'tch_owner_demo' || u.email.toLowerCase() === email);
  if (exists) return false;

  const now = new Date().toISOString();
  const fullName = 'محمد رضوان إبراهيم أحمد';
  const institution = 'أكاديمية التميز التعليمية';
  const defaultPassword = process.env.SEED_TEACHER_PASSWORD?.trim() || 'ExamTeacher@2026';

  const demoTeacher: StoredUser = {
    id: 'tch_owner_demo',
    role: 'teacher',
    fullName,
    email,
    phone: '01000000000',
    institution,
    specialization: 'اللغة الإنجليزية والعلوم',
    preferredLanguage: 'ar',
    status: 'approved',
    idImageUrl: '/assets/aistudio/image_23b4a220.png',
    avatarUrl: '/assets/aistudio/image_23b4a220.png',
    planId: 'plan_pro',
    subscriptionStatus: 'active',
    examCredits: 25,
    installedLibraries: [],
    preferences: buildDefaultPreferencesForTeacher('ar', institution, fullName),
    passwordHash: hashPassword(defaultPassword),
    sessionVersion: 1,
    createdAt: now,
  };

  state.users.push(demoTeacher);
  seedStarterExamForTeacher(state, demoTeacher);
  return true;
}

export function loadDb(): DatabaseState {
  ensureDataDirs();
  if (cachedState) return cachedState;
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    ensureDefaultApprovedTeacher(seed);
    saveDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const { state: parsed, wasPlaintext } = unsealOrParseDbFile(raw);
    let mutated = wasPlaintext;
    if (!Array.isArray(parsed.questionBanks)) {
      parsed.questionBanks = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.examExports)) {
      parsed.examExports = [];
      mutated = true;
    }
    if (Array.isArray(parsed.plans)) {
      for (const pl of parsed.plans) {
        if (typeof pl.maxQuestionBanks !== 'number') {
          pl.maxQuestionBanks = pl.id === 'plan_inst' ? 9999 : pl.id === 'plan_pro' ? 150 : 10;
          mutated = true;
        }
      }
    }
    if (!Array.isArray(parsed.submissions)) {
      parsed.submissions = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.libraries) || parsed.libraries.length === 0) {
      parsed.libraries = createDefaultLibraries();
      mutated = true;
    }
    if (!Array.isArray(parsed.geometryShapes)) {
      parsed.geometryShapes = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.physicsShapes)) {
      parsed.physicsShapes = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.chemistryShapes)) {
      parsed.chemistryShapes = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.algebraShapes)) {
      parsed.algebraShapes = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.customTemplates)) {
      parsed.customTemplates = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.bannedDevices)) {
      parsed.bannedDevices = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.threatEvents)) {
      parsed.threatEvents = [];
      mutated = true;
    }
    if (!Array.isArray(parsed.authTokens)) {
      parsed.authTokens = [];
      mutated = true;
    }
    if (!parsed.uploadOwners || typeof parsed.uploadOwners !== 'object') {
      parsed.uploadOwners = {};
      mutated = true;
    }
    if (parsed.settings && typeof parsed.settings.freeLaunchMode !== 'boolean') {
      parsed.settings.freeLaunchMode = true;
      mutated = true;
    }
    if (parsed.settings && typeof parsed.settings.payPerExamPrice !== 'number') {
      parsed.settings.payPerExamPrice = 2;
      mutated = true;
    }
    if (parsed.settings && !parsed.settings.defaultPresetKey) {
      parsed.settings.defaultPresetKey = 'arabic_school';
      mutated = true;
    }
    if (
      parsed.settings &&
      parsed.settings.defaultPaperGradingMode !== 'in_paper' &&
      parsed.settings.defaultPaperGradingMode !== 'external_sheet'
    ) {
      parsed.settings.defaultPaperGradingMode = 'in_paper';
      mutated = true;
    }
    const geoLib = parsed.libraries.find((l) => l.slug === 'plane_geometry');
    if (geoLib) {
      if (
        geoLib.featuresAr?.[0]?.startsWith('15 نموذجاً') ||
        geoLib.featuresAr?.[0]?.startsWith('270 نموذجاً') ||
        geoLib.featuresAr?.[0]?.startsWith('+320 نموذجاً')
      ) {
        geoLib.featuresAr[0] =
          '+375 نموذجاً هندسياً مستوياً جاهزاً: فيثاغورس، إقليدس، طاليس والتشابه، الدوائر المتداخلة والمتماسة، المضلعات، والمزيد';
        mutated = true;
      }
      if (
        geoLib.featuresEn?.[0]?.startsWith('15 curriculum presets') ||
        geoLib.featuresEn?.[0]?.startsWith('270 pure Plane Geometry') ||
        geoLib.featuresEn?.[0]?.startsWith('320+ pure Plane Geometry')
      ) {
        geoLib.featuresEn[0] =
          '375+ pure Plane Geometry presets: Pythagoras, Euclid, Thales similarity, concentric & tangent circles, cyclic quads, and polygons';
        mutated = true;
      }
    }
    const physicsSeed = createDefaultLibraries().find((l) => l.slug === 'physics_circuits');
    const physIdx = parsed.libraries.findIndex((l) => l.slug === 'physics_circuits');
    if (physicsSeed) {
      if (physIdx === -1) {
        parsed.libraries.push(physicsSeed);
        mutated = true;
      } else if (parsed.libraries[physIdx].version === '0.8.0-beta') {
        parsed.libraries[physIdx] = {
          ...physicsSeed,
        };
        mutated = true;
      }
    }
    const chemSeed = createDefaultLibraries().find((l) => l.slug === 'chemistry_organic');
    const chemIdx = parsed.libraries.findIndex((l) => l.slug === 'chemistry_organic');
    if (chemSeed) {
      if (chemIdx === -1) {
        parsed.libraries.push(chemSeed);
        mutated = true;
      } else if (!parsed.libraries[chemIdx].isAvailable || parsed.libraries[chemIdx].version === '0.8.0-beta') {
        parsed.libraries[chemIdx] = {
          ...chemSeed,
        };
        mutated = true;
      }
    }
    const seeds = createDefaultLibraries();
    const legacyAlgIdx = parsed.libraries.findIndex((l) => l.slug === 'algebra_calculus');
    if (legacyAlgIdx !== -1) {
      parsed.libraries.splice(legacyAlgIdx, 1);
      mutated = true;
    }
    for (const slug of ['algebra_studio', 'calculus_analysis', 'statistics_probability'] as const) {
      const seedLib = seeds.find((l) => l.slug === slug);
      const foundIdx = parsed.libraries.findIndex((l) => l.slug === slug);
      if (seedLib) {
        if (foundIdx === -1) {
          parsed.libraries.push(seedLib);
          mutated = true;
        } else if (parsed.libraries[foundIdx].version !== seedLib.version) {
          parsed.libraries[foundIdx] = {
            ...seedLib,
            isAvailable: slug === 'algebra_studio' ? true : parsed.libraries[foundIdx].isAvailable,
          };
          mutated = true;
        }
      }
    }
    if (Array.isArray(parsed.users)) {
      for (const u of parsed.users) {
        if (Array.isArray(u.installedLibraries) && u.installedLibraries.includes('algebra_calculus')) {
          u.installedLibraries = Array.from(
            new Set(u.installedLibraries.map((s) => (s === 'algebra_calculus' ? 'algebra_studio' : s)))
          );
          mutated = true;
        }
        const libPrefs = u.preferences?.librarySettings as Record<string, unknown> | undefined;
        if (libPrefs && libPrefs.algebra_calculus) {
          if (!libPrefs.algebra_studio) {
            libPrefs.algebra_studio = libPrefs.algebra_calculus;
          }
          delete libPrefs.algebra_calculus;
          mutated = true;
        }
      }
    }
    if (ensureDefaultApprovedTeacher(parsed)) {
      mutated = true;
    }
    if (mutated) {
      saveDb(parsed);
      return cachedState!;
    }
    cachedState = parsed;
    return cachedState;
  } catch {
    const seed = createInitialSeed();
    ensureDefaultApprovedTeacher(seed);
    cachedState = seed;
    return seed;
  }
}

export function saveDb(state: DatabaseState): void {
  ensureDataDirs();
  if (!Array.isArray(state.authTokens)) {
    state.authTokens = [];
  } else if (state.authTokens.length > 0) {
    const pruneBefore = Date.now() - 24 * 60 * 60 * 1000;
    state.authTokens = state.authTokens.filter((t) => {
      const exp = Date.parse(t.expiresAt);
      if (Number.isFinite(exp) && exp < pruneBefore) return false;
      if (t.consumedAt) {
        const consumedMs = Date.parse(t.consumedAt);
        if (Number.isFinite(consumedMs) && consumedMs < pruneBefore) return false;
      }
      return true;
    });
  }
  cachedState = state;
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, sealDbState(state), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tempFile, DB_FILE);

  scheduleSupabaseSync(() => ({
    plans: state.plans,
    libraries: state.libraries,
    settings: state.settings,
    sanitizedSnapshot: createSanitizedDbSnapshot(state),
    bannedDevices: state.bannedDevices || [],
    threatEvents: state.threatEvents || [],
    auditLogs: state.auditLogs || [],
    counts: {
      plans: state.plans.length,
      libraries: state.libraries.length,
      users: state.users.length,
      exams: state.exams.length,
      questionBanks: (state.questionBanks || []).length,
      questions: state.questions.length,
      versions: state.versions.length,
      examExports: (state.examExports || []).length,
      submissions: state.submissions.length,
    },
  }));
}

/**
 * Seeds a realistic starter sample exam + questions into a newly approved teacher's folder
 * so they immediately experience the full A4 template designer and multi-version generator.
 */
export function seedStarterExamForTeacher(state: DatabaseState, teacher: StoredUser): void {
  const existing = state.exams.some((e) => e.teacherId === teacher.id);
  if (existing) return;

  const now = new Date().toISOString();
  const examId = `exam_sample_${teacher.id}`;
  const sec1Id = `sec_1_${teacher.id}`;
  const sec2Id = `sec_2_${teacher.id}`;

  const sampleExam: ExamFolder = {
    id: examId,
    teacherId: teacher.id,
    title: 'امتحان منتصف الفصل — الفيزياء العامة والرياضيات التطبيقية',
    subject: teacher.specialization || 'الفيزياء العامة',
    gradeLevel: 'الفرقة الأولى — الفصل الدراسي الأول',
    durationMinutes: 90,
    totalMarks: 25,
    language: teacher.preferredLanguage || 'ar',
    description: 'نموذج تطبيقي جاهز للتجربة يضم أسئلة اختيار من متعدد بمعادلات رياضية، وقطعة تحليلية، وسؤال مقالي بمعايير تصحيح.',
    folderColor: '#1d4ed8',
    sections: [
      {
        id: sec1Id,
        title: 'القسم الأول: أسئلة الاختيار من متعدد والمفاهيم الأساسية',
        instructions: 'اختر الإجابة الصحيحة لكل فقرة من الفقرات الآتية:',
        orderIndex: 0,
      },
      {
        id: sec2Id,
        title: 'القسم الثاني: الفهم التحليلي والمسائل المقالية',
        instructions: 'أجب عن الأسئلة الآتية موضحاً خطوات الحل كاملة:',
        orderIndex: 1,
      },
    ],
    template: {
      examTitle: 'امتحان منتصف الفصل الدراسي الأول',
      institutionName: teacher.institution || 'جامعة المعرفة الأكاديمية',
      confidentialityLabel: 'ورقة أسئلة رسمية',
      logoUrl: '/assets/aistudio/image_23b4a220.png',
      headerBoxes: [
        { id: 'hb1', side: 'right', label: 'المادة', value: teacher.specialization || 'الفيزياء العامة' },
        { id: 'hb2', side: 'center', label: 'الزمن', value: 'ساعة ونصف (90 دقيقة)' },
        { id: 'hb3', side: 'left', label: 'أستاذ المادة', value: teacher.fullName },
        { id: 'hb4', side: 'right', label: 'الفرقة / الصف', value: 'الفرقة الأولى' },
        { id: 'hb5', side: 'center', label: 'التاريخ', value: '2026 / 11 / 29' },
        { id: 'hb6', side: 'left', label: 'الدرجة الكلية', value: '25 درجة' },
      ],
      showStudentBlock: true,
      studentFields: [
        { id: 'sf1', label: 'اسم الطالب رباعياً', valueMode: 'blank_dots', width: 'half' },
        { id: 'sf2', label: 'رقم الجلوس / الرقم الجامعي', valueMode: 'blank_dots', width: 'half' },
        { id: 'sf3', label: 'الشعبة / القاعة', valueMode: 'blank_dots', width: 'half' },
        { id: 'sf4', label: 'التوقيع', valueMode: 'blank_dots', width: 'half' },
      ],
      showInstructions: true,
      instructionsHtml: '<p>يُمنع اصطحاب الهاتف المحمول داخل قاعة الامتحان. تأكد من كتابة اسمك ورقم جلوسك بوضوح، ومراجعة عدد صفحات الورقة قبل البدء.</p>',
      borderStyle: 'classic_double',
      pageNumberStyle: 'arabic_of',
      showWatermark: true,
      watermarkText: '',
      showQrCode: true,
      fontFamily: 'ibm_plex',
      fontSizePt: 11,
      maxQuestionsPerPage: null,
      footerRight: 'توقيع المصحح: ........................',
      footerCenter: 'تمنياتنا لكم بالتوفيق والنجاح',
      footerLeft: 'لجنة الامتحانات',
    },
    createdAt: now,
    updatedAt: now,
  };

  const sampleQuestions: Question[] = [
    {
      id: `q_sample_1_${teacher.id}`,
      teacherId: teacher.id,
      examId,
      sectionId: sec1Id,
      orderIndex: 0,
      type: 'mcq_single',
      stemHtml: '<p>إذا تحرك جسم بعجلة منتظمة وفق المعادلة <span data-latex="x(t) = v_0 t + \\frac{1}{2} a t^2"></span>، فما وحدة قياس الكمية <span data-latex="a"></span> في النظام الدولي؟</p>',
      marks: 3,
      difficulty: 'easy',
      bloomLevel: 'remember',
      subject: teacher.specialization || 'الفيزياء العامة',
      gradeLevel: 'الفرقة الأولى',
      language: 'ar',
      tags: ['الحركة', 'الميكانيكا', 'وحدات القياس'],
      learningObjective: 'التمييز بين وحدات السرعة والعجلة في النظام الدولي.',
      options: [
        { id: 'opt1', textHtml: '<span data-latex="\\text{m/s}^2"></span>', isCorrect: true },
        { id: 'opt2', textHtml: '<span data-latex="\\text{m/s}"></span>', isCorrect: false },
        { id: 'opt3', textHtml: '<span data-latex="\\text{kg}\\cdot\\text{m/s}"></span>', isCorrect: false },
        { id: 'opt4', textHtml: '<span data-latex="\\text{N}\\cdot\\text{m}"></span>', isCorrect: false },
      ],
      modelAnswerHtml: '<p>الإجابة الصحيحة هي <strong>متر / ثانية مربعة</strong> لأن العجلة هي معدل تغير السرعة بالنسبة للزمن.</p>',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `q_sample_2_${teacher.id}`,
      teacherId: teacher.id,
      examId,
      sectionId: sec1Id,
      orderIndex: 1,
      type: 'mcq_single',
      stemHtml: '<p>احسب قيمة التكامل المحدد الآتي: <span data-latex="\\int_{0}^{2} (3x^2 + 2)\\,dx"></span></p>',
      marks: 4,
      difficulty: 'medium',
      bloomLevel: 'apply',
      subject: 'الرياضيات التطبيقية',
      gradeLevel: 'الفرقة الأولى',
      language: 'ar',
      tags: ['التكامل', 'التفاضل والتكامل'],
      learningObjective: 'تطبيق قواعد التكامل المحدد على كثيرات الحدود.',
      options: [
        { id: 'opt1', textHtml: '10', isCorrect: false },
        { id: 'opt2', textHtml: '12', isCorrect: true },
        { id: 'opt3', textHtml: '8', isCorrect: false },
        { id: 'opt4', textHtml: '14', isCorrect: false },
      ],
      modelAnswerHtml: '<p>المشتق العكسي هو <span data-latex="x^3 + 2x"></span> وبالتعويض من 0 إلى 2 نحصل على <span data-latex="(8 + 4) - 0 = 12"></span>.</p>',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `q_sample_3_${teacher.id}`,
      teacherId: teacher.id,
      examId,
      sectionId: sec1Id,
      orderIndex: 2,
      type: 'true_false',
      stemHtml: '<p>تبقى الطاقة الميكانيكية الكلية محفوظة في غياب القوى غير المحافظة مثل قوى الاحتكاك.</p>',
      marks: 2,
      difficulty: 'easy',
      bloomLevel: 'understand',
      subject: teacher.specialization || 'الفيزياء العامة',
      gradeLevel: 'الفرقة الأولى',
      language: 'ar',
      tags: ['الطاقة', 'قوانين الحفظ'],
      correctBoolean: true,
      modelAnswerHtml: '<p>العبارة <strong>صحيحة</strong> وفق مبدأ حفظ الطاقة الميكانيكية.</p>',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `q_sample_4_${teacher.id}`,
      teacherId: teacher.id,
      examId,
      sectionId: sec2Id,
      orderIndex: 3,
      type: 'reading_passage',
      stemHtml: '<p><strong>اقرأ النص العلمي الآتي ثم أجب عن الأسئلة التابعة له:</strong><br/>عند توصيل عدة مقاومات كهربائية على التوازي مع مصدر جهد ثابت <span data-latex="V"></span>، يتوزع التيار الكهربائي الكلي على الأفرع بنسبة عكسية مع قيمة كل مقاومة، بينما يظل فرق الجهد متساوياً عبر جميع الأفرع.</p>',
      marks: 8,
      difficulty: 'medium',
      bloomLevel: 'analyze',
      subject: teacher.specialization || 'الفيزياء العامة',
      gradeLevel: 'الفرقة الأولى',
      language: 'ar',
      tags: ['الكهرباء', 'الدوائر الكهربائية'],
      subQuestions: [
        {
          id: 'sq1',
          type: 'mcq_single',
          stemHtml: 'إذا وصلت مقاومتان متساويتان قيمة كل منهما 6 أوم على التوازي، فإن المقاومة المكافئة تساوي:',
          marks: 4,
          options: [
            { id: 'sqo1', textHtml: '3 أوم', isCorrect: true },
            { id: 'sqo2', textHtml: '12 أوم', isCorrect: false },
            { id: 'sqo3', textHtml: '6 أوم', isCorrect: false },
            { id: 'sqo4', textHtml: '1.5 أوم', isCorrect: false },
          ],
          modelAnswerHtml: '1/R = 1/6 + 1/6 = 2/6 وبالتالي R = 3 أوم.',
        },
        {
          id: 'sq2',
          type: 'short_essay',
          stemHtml: 'فسّر لماذا تُوصّل الأجهزة الكهربائية المنزلية على التوازي وليس على التوالي؟',
          marks: 4,
          modelAnswerHtml: 'لضمان ثبوت فرق الجهد لجميع الأجهزة وتشغيل كل جهاز بشكل مستقل دون انقطاع الدائرة عند تلف أحدها.',
        },
      ],
      modelAnswerHtml: '<p>الفقرة الأولى: 3 أوم. الفقرة الثانية: لثبوت الجهد واستقلالية التشغيل.</p>',
      answerSpaceLines: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `q_sample_5_${teacher.id}`,
      teacherId: teacher.id,
      examId,
      sectionId: sec2Id,
      orderIndex: 4,
      type: 'equations',
      stemHtml: '<p>أثبت أن الشغل المبذول بواسطة قوة محصلة يساوي التغير في طاقة الحركة (<span data-latex="W = \\Delta K"></span>)، مع كتابة الخطوات الرياضية كاملة.</p>',
      marks: 8,
      difficulty: 'hard',
      bloomLevel: 'evaluate',
      subject: teacher.specialization || 'الفيزياء العامة',
      gradeLevel: 'الفرقة الأولى',
      language: 'ar',
      tags: ['الشغل والطاقة', 'إثبات رياضي'],
      modelAnswerHtml: '<p>نبدأ من <span data-latex="W = \\int F\\,dx = \\int m \\frac{dv}{dt}\\,dx = \\int m v\\,dv = \\frac{1}{2}m v_2^2 - \\frac{1}{2}m v_1^2"></span>.</p>',
      rubricHtml: '<p>درجتان لكتابة تعريف الشغل، 3 درجات للتكامل بالتعويض، 3 درجات للوصول للصيغة النهائية.</p>',
      answerSpaceLines: 5,
      createdAt: now,
      updatedAt: now,
    },
  ];

  state.exams.push(sampleExam);
  state.questions.push(...sampleQuestions);

  if (!Array.isArray(state.questionBanks)) state.questionBanks = [];
  if (!state.questionBanks.some((b) => b.teacherId === teacher.id)) {
    const bankId = `bank_sample_${teacher.id}`;
    const sampleBank: QuestionBank = {
      id: bankId,
      teacherId: teacher.id,
      title: 'بنك أساسيات الفيزياء والعلوم العامة',
      subject: teacher.specialization || 'الفيزياء العامة',
      gradeLevel: 'الفرقة الأولى — المرحلة الجامعية / الثانوية',
      institution: teacher.institution || '',
      chapter: 'الوحدة الأولى: الميكانيكا والكهرباء',
      description: 'بنك أسئلة مرجعي جاهز يحتوي على أسئلة مصنفة يمكنك استيرادها لأي امتحان أو تحويلها إلى امتحان متكامل بضغطة زر.',
      language: teacher.preferredLanguage || 'ar',
      bankColor: '#0284c7',
      createdAt: now,
      updatedAt: now,
    };
    state.questionBanks.push(sampleBank);
    state.questions.push(
      {
        id: `q_bank_1_${teacher.id}`,
        teacherId: teacher.id,
        bankId,
        orderIndex: 0,
        type: 'mcq_single',
        stemHtml: '<p>تُقاس شدة التيار الكهربائي المار في موصل بوحدة:</p>',
        marks: 2,
        difficulty: 'easy',
        bloomLevel: 'remember',
        subject: teacher.specialization || 'الفيزياء العامة',
        gradeLevel: 'الفرقة الأولى',
        language: 'ar',
        tags: ['الكهرباء', 'الوحدات'],
        options: [
          { id: 'bopt1', textHtml: 'الأمبير (A)', isCorrect: true },
          { id: 'bopt2', textHtml: 'الفولت (V)', isCorrect: false },
          { id: 'bopt3', textHtml: 'الأوم (Ω)', isCorrect: false },
          { id: 'bopt4', textHtml: 'الواط (W)', isCorrect: false },
        ],
        modelAnswerHtml: '<p>الإجابة الصحيحة هي <strong>الأمبير (A)</strong>.</p>',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `q_bank_2_${teacher.id}`,
        teacherId: teacher.id,
        bankId,
        orderIndex: 1,
        type: 'true_false',
        stemHtml: '<p>تزداد المقاومة المكافئة لعدة مقاومات عند توصيلها على التوازي مقارنة بأصغر مقاومة فيها.</p>',
        marks: 1,
        difficulty: 'medium',
        bloomLevel: 'understand',
        subject: teacher.specialization || 'الفيزياء العامة',
        gradeLevel: 'الفرقة الأولى',
        language: 'ar',
        tags: ['التوازي', 'المقاومات'],
        correctBoolean: false,
        modelAnswerHtml: '<p>العبارة <strong>خاطئة</strong>؛ لأن المقاومة المكافئة على التوازي تكون أصغر من أصغر مقاومة.</p>',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `q_bank_3_${teacher.id}`,
        teacherId: teacher.id,
        bankId,
        orderIndex: 2,
        type: 'short_essay',
        stemHtml: '<p>اذكر نص قانون أوم موضحاً العلاقة الرياضية بين فرق الجهد وشدة التيار والمقاومة.</p>',
        marks: 3,
        difficulty: 'easy',
        bloomLevel: 'apply',
        subject: teacher.specialization || 'الفيزياء العامة',
        gradeLevel: 'الفرقة الأولى',
        language: 'ar',
        tags: ['قانون أوم'],
        modelAnswerHtml: '<p>يتناسب شدة التيار المار في موصل طردياً مع فرق الجهد بين طرفيه عند ثبوت درجة الحرارة: <span data-latex="V = I \\cdot R"></span>.</p>',
        answerSpaceLines: 3,
        createdAt: now,
        updatedAt: now,
      }
    );
  }
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, sessionVersion: _ver, ...safe } = user;
  return safe;
}

export interface DatabaseHealthReport {
  dbFileBytes: number;
  uploadsCount: number;
  uploadsBytes: number;
  backups: Array<{ filename: string; sizeBytes: number; createdAt: string }>;
  supabaseConfigured: boolean;
  collections: {
    users: number;
    exams: number;
    questionBanks: number;
    questions: number;
    versions: number;
    examExports: number;
    submissions: number;
    geometryShapes: number;
    physicsShapes: number;
    chemistryShapes: number;
    algebraShapes: number;
    customTemplates: number;
    libraries: number;
    plans: number;
    purchases: number;
    auditLogs: number;
    bannedDevices: number;
    threatEvents: number;
  };
  integrity: {
    orphanedExamQuestions: number;
    orphanedBankQuestions: number;
    orphanedVersions: number;
    orphanedSubmissions: number;
    usersMissingSessionVersion: number;
    untrackedUploadAssets: number;
  };
  omrSummary: {
    pendingManualEssay: number;
    flaggedSubmissions: number;
  };
  cloudReadiness: {
    sessionSecretSource: 'env' | 'local_file' | 'ephemeral';
    sessionSecretProdReady: boolean;
    mailerConfigured: boolean;
    mailerProvider: 'resend' | 'brevo' | 'none';
    supabaseConfigured: boolean;
    supabaseKeyFormat?: 'modern_secret' | 'legacy_service_role' | 'none';
    supabaseJwksUrl?: string;
    supabaseBucketsReady: boolean;
    turnstileConfigured: boolean;
    lastCloudSyncAt: string | null;
    lastCloudSyncError: string | null;
  };
}

export function inspectDatabaseHealth(state: DatabaseState): DatabaseHealthReport {
  ensureDataDirs();
  let dbFileBytes = 0;
  try {
    if (fs.existsSync(DB_FILE)) dbFileBytes = fs.statSync(DB_FILE).size;
  } catch {
    dbFileBytes = 0;
  }

  let uploadsCount = 0;
  let uploadsBytes = 0;
  let untrackedUploadAssets = 0;
  const owners = state.uploadOwners || {};
  try {
    const files = fs.readdirSync(UPLOADS_DIR);
    for (const f of files) {
      const full = path.resolve(UPLOADS_DIR, f);
      if (!full.startsWith(UPLOADS_DIR + path.sep)) continue;
      const st = fs.statSync(full);
      if (st.isFile()) {
        uploadsCount++;
        uploadsBytes += st.size;
        if (!f.startsWith('id_') && !owners[f]) {
          untrackedUploadAssets++;
        }
      }
    }
  } catch {
    // ignore fs read errors
  }

  const backups: Array<{ filename: string; sizeBytes: number; createdAt: string }> = [];
  try {
    const bFiles = fs.readdirSync(BACKUPS_DIR).filter((f) => f.endsWith('.json'));
    for (const f of bFiles) {
      const full = path.resolve(BACKUPS_DIR, f);
      if (!full.startsWith(BACKUPS_DIR + path.sep)) continue;
      const st = fs.statSync(full);
      if (st.isFile()) {
        backups.push({
          filename: f,
          sizeBytes: st.size,
          createdAt: st.mtime.toISOString(),
        });
      }
    }
    backups.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    // ignore fs errors
  }

  const examIds = new Set(state.exams.map((e) => e.id));
  const bankIds = new Set((state.questionBanks || []).map((b) => b.id));
  const orphanedExamQuestions = state.questions.filter((q) => q.examId && !examIds.has(q.examId)).length;
  const orphanedBankQuestions = state.questions.filter((q) => q.bankId && !bankIds.has(q.bankId)).length;
  const orphanedVersions = state.versions.filter((v) => !examIds.has(v.examId)).length;
  const orphanedSubmissions = state.submissions.filter((s) => !examIds.has(s.examId)).length;
  const usersMissingSessionVersion = state.users.filter((u) => typeof u.sessionVersion !== 'number').length;

  const secDiag = getSessionSecretDiagnostics();
  const envDiag = getEnvironmentReadinessDiagnostics();

  return {
    dbFileBytes,
    uploadsCount,
    uploadsBytes,
    backups,
    supabaseConfigured: envDiag.supabaseConfigured,
    collections: {
      users: state.users.length,
      exams: state.exams.length,
      questionBanks: (state.questionBanks || []).length,
      questions: state.questions.length,
      versions: state.versions.length,
      examExports: (state.examExports || []).length,
      submissions: state.submissions.length,
      geometryShapes: state.geometryShapes.length,
      physicsShapes: (state.physicsShapes || []).length,
      chemistryShapes: (state.chemistryShapes || []).length,
      algebraShapes: (state.algebraShapes || []).length,
      customTemplates: state.customTemplates.length,
      libraries: state.libraries.length,
      plans: state.plans.length,
      purchases: state.purchases.length,
      auditLogs: state.auditLogs.length,
      bannedDevices: (state.bannedDevices || []).length,
      threatEvents: (state.threatEvents || []).length,
    },
    integrity: {
      orphanedExamQuestions,
      orphanedBankQuestions,
      orphanedVersions,
      orphanedSubmissions,
      usersMissingSessionVersion,
      untrackedUploadAssets,
    },
    omrSummary: {
      pendingManualEssay: state.submissions.filter((s) => s.essayStatus === 'pending_manual').length,
      flaggedSubmissions: state.submissions.filter((s) => (s.flaggedReviewCount || 0) > 0).length,
    },
    cloudReadiness: {
      sessionSecretSource: secDiag.source,
      sessionSecretProdReady: secDiag.productionReady,
      mailerConfigured: envDiag.mailerConfigured,
      mailerProvider: envDiag.mailerProvider,
      supabaseConfigured: envDiag.supabaseConfigured,
      supabaseKeyFormat: envDiag.supabaseKeyFormat,
      supabaseJwksUrl: envDiag.supabaseJwksUrl,
      supabaseBucketsReady: envDiag.supabaseBucketsReady,
      turnstileConfigured: envDiag.turnstileConfigured,
      lastCloudSyncAt: envDiag.lastCloudSyncAt,
      lastCloudSyncError: envDiag.lastCloudSyncError,
    },
  };
}

export function createSanitizedDbSnapshot(state: DatabaseState): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: '1.4',
    users: state.users.map(sanitizeUser),
    exams: state.exams,
    questionBanks: state.questionBanks || [],
    questions: state.questions,
    versions: state.versions,
    examExports: state.examExports || [],
    submissions: state.submissions,
    libraries: state.libraries,
    geometryShapes: state.geometryShapes,
    physicsShapes: state.physicsShapes || [],
    chemistryShapes: state.chemistryShapes || [],
    algebraShapes: state.algebraShapes || [],
    customTemplates: state.customTemplates,
    plans: state.plans,
    purchases: state.purchases,
    auditLogs: state.auditLogs,
    bannedDevices: state.bannedDevices || [],
    threatEvents: state.threatEvents || [],
    settings: state.settings,
  };
}

export function createDatabaseBackup(state: DatabaseState): { filename: string; sizeBytes: number; createdAt: string } {
  ensureDataDirs();
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `examstore_backup_${stamp}.json`;
  const targetPath = path.resolve(BACKUPS_DIR, filename);
  if (!targetPath.startsWith(BACKUPS_DIR + path.sep)) {
    throw new Error('Invalid backup path.');
  }
  const payload = JSON.stringify(createSanitizedDbSnapshot(state), null, 2);
  fs.writeFileSync(targetPath, payload, { encoding: 'utf8', mode: 0o600 });

  // Keep only the most recent 15 snapshots
  try {
    const all = fs
      .readdirSync(BACKUPS_DIR)
      .filter((f) => f.endsWith('.json'))
      .map((f) => {
        const p = path.resolve(BACKUPS_DIR, f);
        return { f, p, mtime: fs.statSync(p).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);
    for (const stale of all.slice(15)) {
      if (stale.p.startsWith(BACKUPS_DIR + path.sep)) {
        fs.unlinkSync(stale.p);
      }
    }
  } catch {
    // ignore cleanup failures
  }

  const stat = fs.statSync(targetPath);
  return { filename, sizeBytes: stat.size, createdAt: stat.mtime.toISOString() };
}

export function repairDatabaseIntegrity(state: DatabaseState): {
  detachedQuestions: number;
  removedVersions: number;
  removedSubmissions: number;
  normalizedUsers: number;
  repairedOrderCount: number;
  prunedStaleUploads: number;
} {
  const examIds = new Set(state.exams.map((e) => e.id));
  const bankIds = new Set((state.questionBanks || []).map((b) => b.id));
  let detachedQuestions = 0;
  for (const q of state.questions) {
    if (q.examId && !examIds.has(q.examId)) {
      q.examId = undefined;
      q.sectionId = undefined;
      detachedQuestions++;
    }
    if (q.bankId && !bankIds.has(q.bankId)) {
      q.bankId = undefined;
    }
  }

  const beforeVer = state.versions.length;
  state.versions = state.versions.filter((v) => examIds.has(v.examId));
  const removedVersions = beforeVer - state.versions.length;

  state.examExports = (state.examExports || []).filter((ex) => examIds.has(ex.examId));

  const beforeSub = state.submissions.length;
  state.submissions = state.submissions.filter((s) => examIds.has(s.examId));
  const removedSubmissions = beforeSub - state.submissions.length;
  for (const s of state.submissions) {
    if (!s.essayStatus) {
      s.essayStatus =
        (s.manualEssayMax || 0) > 0
          ? (s.manualEssayScore || 0) > 0
            ? 'graded'
            : 'pending_manual'
          : 'not_applicable';
    }
    if (typeof s.flaggedReviewCount !== 'number') {
      s.flaggedReviewCount = 0;
    }
  }

  if (!state.settings.defaultPresetKey) {
    state.settings.defaultPresetKey = 'arabic_school';
  }
  if (
    state.settings.defaultPaperGradingMode !== 'in_paper' &&
    state.settings.defaultPaperGradingMode !== 'external_sheet'
  ) {
    state.settings.defaultPaperGradingMode = 'in_paper';
  }

  let normalizedUsers = 0;
  for (const u of state.users) {
    let changed = false;
    if (typeof u.sessionVersion !== 'number') {
      u.sessionVersion = 1;
      changed = true;
    }
    if (!u.preferences) {
      u.preferences = buildDefaultPreferencesForTeacher(u.preferredLanguage || 'ar', u.institution || '', u.fullName);
      changed = true;
    } else {
      if (
        u.preferences.defaultPaperGradingMode !== 'in_paper' &&
        u.preferences.defaultPaperGradingMode !== 'external_sheet'
      ) {
        u.preferences.defaultPaperGradingMode = state.settings.defaultPaperGradingMode || 'in_paper';
        changed = true;
      }
      if (typeof u.preferences.defaultStudentBoxCount !== 'number') {
        u.preferences.defaultStudentBoxCount = 6;
        changed = true;
      }
      if (
        u.preferences.defaultStudentBoxSize !== 'large' &&
        u.preferences.defaultStudentBoxSize !== 'standard'
      ) {
        u.preferences.defaultStudentBoxSize = 'large';
        changed = true;
      }
    }
    if (changed) normalizedUsers++;
  }

  let repairedOrderCount = 0;
  for (const exam of state.exams) {
    const qs = state.questions
      .filter((q) => q.examId === exam.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    qs.forEach((q, idx) => {
      if (q.orderIndex !== idx) {
        q.orderIndex = idx;
        repairedOrderCount++;
      }
    });
  }

  if (!state.uploadOwners) state.uploadOwners = {};
  const referencedUserIds = new Set(
    state.users
      .map((u) => (u.idImageUrl ? path.basename(u.idImageUrl) : ''))
      .filter(Boolean)
  );
  let prunedStaleUploads = 0;
  const staleCutoffMs = Date.now() - 24 * 60 * 60 * 1000;
  for (const [filename, ownerId] of Object.entries(state.uploadOwners)) {
    if (ownerId !== 'pending_reg') continue;
    if (referencedUserIds.has(filename)) continue;
    const safeName = path.basename(filename);
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) continue;
    try {
      if (!fs.existsSync(resolved)) {
        delete state.uploadOwners[filename];
        prunedStaleUploads++;
      } else {
        const stat = fs.statSync(resolved);
        if (stat.mtimeMs < staleCutoffMs) {
          fs.unlinkSync(resolved);
          delete state.uploadOwners[filename];
          prunedStaleUploads++;
        }
      }
    } catch {
      // ignore fs errors on stale asset cleanup
    }
  }

  saveDb(state);

  return {
    detachedQuestions,
    removedVersions,
    removedSubmissions,
    normalizedUsers,
    repairedOrderCount,
    prunedStaleUploads,
  };
}

export function readServerBackupFile(filename: string): Record<string, unknown> | null {
  ensureDataDirs();
  if (!/^examstore_backup_[a-zA-Z0-9._-]+\.json$/.test(filename)) return null;
  const resolved = path.resolve(BACKUPS_DIR, filename);
  if (!resolved.startsWith(BACKUPS_DIR + path.sep) || !fs.existsSync(resolved)) return null;
  try {
    const raw = fs.readFileSync(resolved, 'utf8');
    const parsed = stripPrototypeKeys(JSON.parse(raw) as Record<string, unknown>);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function restoreDatabaseFromSnapshot(
  currentState: DatabaseState,
  rawSnapshot: Record<string, unknown>,
  actingAdminId: string
): {
  restoredUsers: number;
  restoredExams: number;
  restoredQuestions: number;
  safetyBackupFilename: string;
} {
  // Always create a safety backup before overwriting state
  const safety = createDatabaseBackup(currentState);
  const safeSnap = stripPrototypeKeys(rawSnapshot);

  const existingById = new Map(currentState.users.map((u) => [u.id, u]));
  const existingByEmail = new Map(currentState.users.map((u) => [u.email.toLowerCase(), u]));
  const lockedHash = hashPassword(`Locked-${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const incomingUsers = Array.isArray(safeSnap.users) ? (safeSnap.users as UserProfile[]) : [];
  const mergedUsers: StoredUser[] = incomingUsers
    .filter(
      (u) =>
        u &&
        typeof u.id === 'string' &&
        typeof u.email === 'string' &&
        (u.role === 'teacher' || u.role === 'admin') &&
        ['pending', 'approved', 'rejected', 'banned'].includes(String(u.status))
    )
    .map((u) => {
      const prev = existingById.get(u.id) || existingByEmail.get(u.email.toLowerCase());
      return {
        ...u,
        passwordHash: prev?.passwordHash || lockedHash,
        sessionVersion: prev?.sessionVersion ?? 1,
      };
    });

  // Never lock out the currently acting admin account during restore
  const activeAdmin = existingById.get(actingAdminId);
  if (activeAdmin && !mergedUsers.some((u) => u.id === activeAdmin.id || u.email.toLowerCase() === activeAdmin.email.toLowerCase())) {
    mergedUsers.push(activeAdmin);
  }

  const nextState: DatabaseState = {
    users: mergedUsers.length > 0 ? mergedUsers : currentState.users,
    exams: Array.isArray(safeSnap.exams) ? (safeSnap.exams as ExamFolder[]) : currentState.exams,
    questionBanks: Array.isArray(safeSnap.questionBanks)
      ? (safeSnap.questionBanks as QuestionBank[])
      : currentState.questionBanks || [],
    questions: Array.isArray(safeSnap.questions) ? (safeSnap.questions as Question[]) : currentState.questions,
    versions: Array.isArray(safeSnap.versions) ? (safeSnap.versions as ExamVersion[]) : [],
    examExports: Array.isArray(safeSnap.examExports) ? (safeSnap.examExports as ExamExportRecord[]) : [],
    submissions: Array.isArray(safeSnap.submissions) ? (safeSnap.submissions as GradedSubmission[]) : [],
    libraries:
      Array.isArray(safeSnap.libraries) && safeSnap.libraries.length > 0
        ? (safeSnap.libraries as AddonLibrary[])
        : currentState.libraries,
    geometryShapes: Array.isArray(safeSnap.geometryShapes)
      ? (safeSnap.geometryShapes as PlaneGeometryShapeRecord[])
      : [],
    physicsShapes: Array.isArray(safeSnap.physicsShapes)
      ? (safeSnap.physicsShapes as PhysicsDiagramRecord[])
      : [],
    chemistryShapes: Array.isArray(safeSnap.chemistryShapes)
      ? (safeSnap.chemistryShapes as ChemistryDiagramRecord[])
      : [],
    algebraShapes: Array.isArray(safeSnap.algebraShapes)
      ? (safeSnap.algebraShapes as AlgebraDiagramRecord[])
      : [],
    customTemplates: Array.isArray(safeSnap.customTemplates)
      ? (safeSnap.customTemplates as TeacherCustomTemplate[])
      : [],
    plans:
      Array.isArray(safeSnap.plans) && safeSnap.plans.length > 0
        ? (safeSnap.plans as Plan[])
        : currentState.plans,
    purchases: Array.isArray(safeSnap.purchases) ? (safeSnap.purchases as Purchase[]) : [],
    auditLogs: Array.isArray(safeSnap.auditLogs) ? (safeSnap.auditLogs as AuditLog[]) : currentState.auditLogs,
    bannedDevices: Array.isArray(safeSnap.bannedDevices)
      ? (safeSnap.bannedDevices as BannedDeviceRecord[])
      : currentState.bannedDevices || [],
    threatEvents: Array.isArray(safeSnap.threatEvents)
      ? (safeSnap.threatEvents as ThreatEventRecord[])
      : currentState.threatEvents || [],
    settings: (() => {
      const incoming =
        safeSnap.settings && typeof safeSnap.settings === 'object'
          ? (safeSnap.settings as Partial<PlatformSettings>)
          : {};
      const merged: PlatformSettings = {
        ...currentState.settings,
        ...incoming,
      };
      if (!merged.defaultPresetKey) merged.defaultPresetKey = 'arabic_school';
      if (merged.defaultPaperGradingMode !== 'in_paper' && merged.defaultPaperGradingMode !== 'external_sheet') {
        merged.defaultPaperGradingMode = 'in_paper';
      }
      return merged;
    })(),
    authTokens: currentState.authTokens || [],
    uploadOwners: currentState.uploadOwners || {},
  };

  saveDb(nextState);
  return {
    restoredUsers: nextState.users.length,
    restoredExams: nextState.exams.length,
    restoredQuestions: nextState.questions.length,
    safetyBackupFilename: safety.filename,
  };
}

export function createTeacherExportBundle(state: DatabaseState, teacherId: string): Record<string, unknown> {
  return {
    exportedAt: new Date().toISOString(),
    format: 'examstore_teacher_bundle_v1',
    exams: state.exams.filter((e) => e.teacherId === teacherId),
    questionBanks: (state.questionBanks || []).filter((b) => b.teacherId === teacherId),
    questions: state.questions.filter((q) => q.teacherId === teacherId),
    examExports: (state.examExports || []).filter((ex) => ex.teacherId === teacherId),
    geometryShapes: state.geometryShapes.filter((s) => s.teacherId === teacherId),
    physicsShapes: (state.physicsShapes || []).filter((s) => s.teacherId === teacherId),
    chemistryShapes: (state.chemistryShapes || []).filter((s) => s.teacherId === teacherId),
    algebraShapes: (state.algebraShapes || []).filter((s) => s.teacherId === teacherId),
    customTemplates: state.customTemplates.filter((t) => t.teacherId === teacherId),
  };
}

export function revokeAllUserSessions(state: DatabaseState, exceptUserId?: string): number {
  let revokedCount = 0;
  for (const user of state.users) {
    if (exceptUserId && user.id === exceptUserId) continue;
    user.sessionVersion = (user.sessionVersion ?? 1) + 1;
    revokedCount++;
  }
  if (revokedCount > 0) {
    saveDb(state);
  }
  return revokedCount;
}


