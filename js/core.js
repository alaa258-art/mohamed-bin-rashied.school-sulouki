/* ============================================================
   سلوكي - الوحدة الأساسية: الحالة، البيانات، المنطق، الأدوات
   ============================================================ */
window.S = (function () {
  'use strict';
  const R = window.SULOUKI_REG;
  const api = {};
  const KEY = 'sulouki_state_v1';
  const PREV_KEY = 'sulouki_state_v1_prev';
  const META_KEY = 'sulouki_state_v1_meta';

  /* ---------- أدوات ---------- */
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const uid = function (p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const today = function () { return new Date().toISOString().slice(0, 10); };
  const nowTime = function () { return new Date().toTimeString().slice(0, 5); };
  const fmtDate = function (d) {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('ar-AE', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return String(d); }
  };
  const shiftDate = function (n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const initials = function (name) {
    const p = String(name || '').trim().split(/\s+/);
    return ((p[0] || '')[0] || '') + ((p[1] || '')[0] || '');
  };
  const inDays = function (dateStr, n) { return !!dateStr && new Date(dateStr) >= new Date(shiftDate(n)); };
  const termForDate = function (dateStr) {
    const month = Number(String(dateStr || '').slice(5, 7)) || new Date(dateStr || S_TODAY_FALLBACK).getMonth() + 1;
    if (month >= 9 && month <= 11) return R.terms[0];
    if (month === 12 || month <= 2) return R.terms[1];
    return R.terms[2];
  };
  const S_TODAY_FALLBACK = '2026-01-01';

  /* ---------- أيقونات ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 2 2-2 2 2 2-3 3-2-2-2 2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 6.5a3 3 0 0 1 0 5.8"/><path d="M18 14.5c2 .9 3 2.7 3 5.5"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 3 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.1l5.9-.8L12 3Z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4"/><path d="M17 6h3v2a4 4 0 0 1-4 4"/><path d="M12 14v4M9 21h6M10 18h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4V4Z"/><path d="M20 4h-3a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h3V4Z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21H9v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1-2.8-2.8.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3V9h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2.8-2.8.1.1a1.7 1.7 0 0 0 1.9.3H9V3h6v.6a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1 2.8 2.8-.1.1a1.7 1.7 0 0 0-.3 1.9V8a1.7 1.7 0 0 0 1.6 1H21v6h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    heart: '<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21l8.8-8a5.2 5.2 0 0 0 0-7.4Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v3h16v-3"/>',
    upload: '<path d="M12 21V9m0 0 4 4m-4-4-4 4"/><path d="M4 5h16"/>',
    print: '<path d="M7 9V3h10v6"/><path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M7 15h10v6H7z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7A2 2 0 0 1 22 16.9Z"/>',
    logout: '<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 10h4.5a1.5 1.5 0 0 1 0 3H9"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
  };
  const icon = function (name, size) {
    const p = ICONS[name] || ICONS.info;
    return '<svg class="ico" width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  };

  /* ---------- الحالة والبيانات الحقيقية ---------- */
  const REAL = window.REAL_DATA || { students: [], classes: [], staff: [] };

  const defaultState = function () {
    return {
      version: 2,
      updatedAt: null,
      lang: 'ar',
      dark: false,
      settings: {
        school: 'مدرسة محمد بن راشد للتعليم الثانوي بنين',
        year: '2025/2026',
        principal: 'الأستاذ عبدالله عيسى',
        counselor: 'الأستاذ أحمد المغاوري',
        developer: 'الأستاذ علاء محمد عبدالسميع',
        counselorPhone: '+971542147656',
        supportPhone: '+971450652620',
        whatsapp: R.defaultMessages.whatsapp,
        sms: R.defaultMessages.sms,
        positivePoints: 2,
        leadershipPoints: 3,
        classes: REAL.classes.map(function (c) { return c.id; })
      },
      users: REAL.staff.map(function (u) { return Object.assign({}, u); }),
      students: REAL.students.map(function (s) { return Object.assign({}, s, { balance: 100 }); }),
      records: [], notifications: [], cases: [], decisionLog: []
    };
  };

  const seedState = function () { return defaultState(); };

  const migrate = function (s) {
    const d = defaultState();
    if (!s || typeof s !== 'object' || Array.isArray(s)) return d;
    /* لا تُرمى السجلات أبداً بسبب رقم الإصدار: نُحدّث البنية ونحتفظ بالبيانات */
    const out = Object.assign({}, d, s);
    out.version = 2;
    const srcSettings = s.settings || {};
    out.settings = Object.assign({}, d.settings, srcSettings);
    out.settings.classes = Array.isArray(srcSettings.classes) && srcSettings.classes.length ? srcSettings.classes : d.settings.classes;
    out.users = Array.isArray(s.users) && s.users.length ? s.users : d.users;
    out.students = Array.isArray(s.students) && s.students.length ? s.students : d.students;
    out.records = Array.isArray(s.records) ? s.records : [];
    out.notifications = Array.isArray(s.notifications) ? s.notifications : [];
    out.cases = Array.isArray(s.cases) ? s.cases : [];
    out.decisionLog = Array.isArray(s.decisionLog) ? s.decisionLog : [];
    out.lang = out.lang === 'en' ? 'en' : 'ar';
    out.dark = !!out.dark;
    out.updatedAt = s.updatedAt || null;
    out.users.forEach(function (u) {
      if (!u.password) u.password = 'alaa1234';
      if (!u.scope) u.scope = 'all';
      if (!u.className) u.className = 'all';
    });
    out.records.forEach(function (r) {
      if (!isFinite(Number(r.points))) r.points = r.type === 'positive' ? (out.settings.positivePoints || 2) : (R.degrees[r.degree] ? R.degrees[r.degree].points : 0);
      if (R.terms.indexOf(r.term) < 0) r.term = termForDate(r.date);
    });
    return out;
  };

  let ready = false;
  let loadIssue = null;
  const loadState = function () {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
    } catch (e) {
      loadIssue = 'تعذرت قراءة البيانات المحلية. تم الاحتفاظ بنسخة من الملف التالف، لا تغلق الصفحة قبل استعادتها.';
      try { if (raw) localStorage.setItem('sulouki_state_v1_corrupt_' + Date.now(), raw); } catch (e2) { /* تجاهل */ }
    }
    return seedState();
  };
  let state = loadState();

  const saveState = function () {
    try {
      state.updatedAt = new Date().toISOString();
      const str = JSON.stringify(state);
      /* احتفظ بالحالة السابقة قبل كل تعديل حتى يمكن التراجع عن الحذف أو إعادة الضبط */
      if (ready) {
        const old = localStorage.getItem(KEY);
        if (old && old !== str) {
          try { localStorage.setItem(PREV_KEY, JSON.stringify({ savedAt: Date.now(), raw: old })); } catch (e2) { /* تجاهل */ }
        }
      }
      localStorage.setItem(KEY, str);
      localStorage.setItem(META_KEY, JSON.stringify({ savedAt: state.updatedAt, records: state.records.length, origin: location.origin }));
    } catch (e) {
      try { if (api.toast) api.toast('تعذر حفظ البيانات في المتصفح', 'error'); } catch (e2) { /* تجاهل */ }
    }
  };
  const setState = function (s) {
    state = s;
    api.state = s;
    recalcAll();
    api.saveState();
  };
  const storageInfo = function () {
    let meta = null, prev = null;
    try { meta = JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch (e) { /* تجاهل */ }
    try {
      const w = JSON.parse(localStorage.getItem(PREV_KEY) || 'null');
      if (w && w.raw) {
        const p = JSON.parse(w.raw);
        prev = { savedAt: w.savedAt, records: Array.isArray(p.records) ? p.records.length : 0, version: p.version || null };
      }
    } catch (e) { /* تجاهل */ }
    return {
      origin: location.origin,
      savedAt: (meta && meta.savedAt) || state.updatedAt || null,
      records: state.records.length,
      prev: prev,
      loadIssue: loadIssue
    };
  };
  const recoverPrevious = function () {
    try {
      const w = JSON.parse(localStorage.getItem(PREV_KEY) || 'null');
      if (!w || !w.raw) return { ok: false, msg: 'لا توجد نسخة سابقة متاحة' };
      const prev = migrate(JSON.parse(w.raw));
      setState(prev);
      return { ok: true, records: prev.records.length, savedAt: w.savedAt };
    } catch (e) {
      return { ok: false, msg: 'تعذرت قراءة النسخة السابقة' };
    }
  };

  /* ---------- منطق الأعمال ---------- */
  const findStudent = function (id) { return state.students.find(function (s) { return s.id === id; }); };
  const studentRecords = function (id) {
    return state.records.filter(function (r) { return r.studentId === id; })
      .sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
  };
  const counts = function (id) {
    const rs = studentRecords(id);
    return {
      violations: rs.filter(function (r) { return r.type === 'violation'; }).length,
      positives: rs.filter(function (r) { return r.type === 'positive'; }).length,
      points: rs.filter(function (r) { return r.type === 'positive'; }).reduce(function (a, r) { return a + r.points; }, 0)
    };
  };
  const recalcBalance = function (st) {
    let b = R.thresholds.scaleStart;
    studentRecords(st.id).forEach(function (r) {
      const p = Number(r.points);
      if (!isFinite(p)) return;
      b += r.type === 'positive' ? p : -p;
    });
    st.balance = Math.max(0, Math.min(100, Math.round(b)));
    return st.balance;
  };
  const recalcAll = function () { state.students.forEach(recalcBalance); };
  const projectedBalanceWithout = function (record) {
    if (!record || !record.studentId) return null;
    let b = R.thresholds.scaleStart;
    studentRecords(record.studentId).forEach(function (r) {
      if (r.id === record.id) return;
      const p = Number(r.points);
      if (!isFinite(p)) return;
      b += r.type === 'positive' ? p : -p;
    });
    return Math.max(0, Math.min(100, Math.round(b)));
  };
  const cumulative = function (id, degree) {
    return studentRecords(id).filter(function (r) { return r.type === 'violation' && r.degree === degree; })
      .reduce(function (a, r) { return a + r.points; }, 0);
  };
  const checkEscalation = function (record) {
    const st = findStudent(record.studentId);
    if (!st || record.type !== 'violation') return null;
    const same = studentRecords(st.id).filter(function (r) { return r.type === 'violation' && r.degree === record.degree; });
    const sum = same.reduce(function (a, r) { return a + r.points; }, 0);
    let reason = '';
    if (record.degree === 1 && (sum >= R.thresholds.firstDegreeCumulative || same.length >= R.thresholds.firstDegreeCountToEscalate)) {
      reason = 'تكرار مخالفات الدرجة الأولى (' + same.length + ' مخالفات / ' + sum + ' درجة مخصومة)';
    }
    if (record.degree === 2 && sum >= R.thresholds.secondDegreeCumulative) {
      reason = 'تكرار مخالفات الدرجة الثانية (' + same.length + ' مخالفات / ' + sum + ' درجة مخصومة)';
    }
    if (record.degree === 3) reason = 'مخالفة من الدرجة الثالثة - استدعاء ولي الأمر';
    if (record.degree === 4) reason = 'مخالفة من الدرجة الرابعة - إجراءات خطيرة';
    if (!reason) return null;
    const exist = state.cases.find(function (c) { return c.studentId === st.id && c.reason === reason && c.status === 'مفتوحة'; });
    if (exist) return exist;
    const c = {
      id: uid('case'), studentId: st.id, reason: reason, openedAt: new Date().toISOString(),
      status: 'مفتوحة', notes: '', decision: '', recordIds: [record.id]
    };
    state.cases.unshift(c);
    record.escalated = true;
    return c;
  };
  const fillTemplate = function (tpl, ctx) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return ctx[k] != null ? ctx[k] : m; });
  };
  const messageFor = function (record) {
    const st = findStudent(record.studentId) || { name: 'الطالب', className: '—' };
    const d = R.degrees[record.degree] || {};
    return fillTemplate(state.settings.whatsapp, {
      type: record.type === 'violation' ? 'مخالفة سلوكية' : 'سلوك إيجابي',
      student: st.name,
      class: classLabel(st.className),
      date: fmtDate(record.date),
      item: record.itemText,
      action: record.type === 'violation' ? (d.action || '') : 'إضافة نقاط إيجابية',
      balance: (st.balance != null ? st.balance : 100) + ' من 100'
    });
  };
  const smsFor = function (record) {
    const st = findStudent(record.studentId) || { name: 'الطالب', className: '—' };
    const d = R.degrees[record.degree] || {};
    return fillTemplate(state.settings.sms, {
      type: record.type === 'violation' ? 'مخالفة' : 'سلوك إيجابي',
      student: st.name, class: classLabel(st.className), date: fmtDate(record.date),
      action: record.type === 'violation' ? (d.action || '') : 'إضافة نقاط',
      balance: (st.balance != null ? st.balance : 100) + '/100'
    });
  };
  const normalizePhone = function (p) {
    let x = String(p || '').replace(/[^\d+]/g, '');
    x = x.replace(/^00/, '+');
    if (/^0/.test(x)) x = '+971' + x.slice(1);
    if (x && x[0] !== '+') x = '+' + x;
    return x;
  };
  const whatsappLink = function (phone, text) {
    return 'https://wa.me/' + normalizePhone(phone).replace('+', '') + '?text=' + encodeURIComponent(text || '');
  };

  const currentUser = function () {
    const byId = api.ui.userId && state.users.find(function (u) { return u.id === api.ui.userId; });
    if (byId) return byId;
    return state.users.find(function (u) { return u.role === api.ui.role; }) || state.users[0];
  };

  const classLabel = function (id) {
    const c = REAL.classes.find(function (x) { return x.id === id || x.name === id; });
    if (!c) return id || '—';
    return api.ui.lang === 'en' ? c.labelEn : (c.labelAr || c.name);
  };

  const normalizeKey = function (v) { return String(v || '').trim().toLowerCase().replace(/\s+/g, ''); };

  const findStudentByIdentifier = function (identifier, includeParentPhone) {
    const k = normalizeKey(identifier);
    if (!k) return null;
    return state.students.find(function (s) {
      const no = normalizeKey(s.studentNo);
      if (no === k) return true;
      return !!includeParentPhone && normalizeKey(s.parentPhone) === k;
    }) || null;
  };

  const isOfficialEmail = function (email) {
    const e = String(email || '').trim().toLowerCase();
    const domain = e.split('@')[1] || '';
    const free = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'hotmail.com', 'outlook.com',
      'live.com', 'icloud.com', 'me.com', 'aol.com', 'protonmail.com', 'proton.me', 'mail.com',
      'yandex.com', 'yandex.ru', 'gmx.com', 'zoho.com', 'qq.com', '163.com'];
    if (free.indexOf(domain) >= 0) return false;
    return /^(moe\.sch\.ae|moe\.gov\.ae|ehs\.gov\.ae|.*\.gov\.ae)$/i.test(domain);
  };

  const findUserByIdentifier = function (role, identifier) {
    const k = normalizeKey(identifier);
    return state.users.find(function (u) {
      if (u.role !== role) return false;
      const keys = [u.email, u.loginEmail, u.altEmail, u.username].map(normalizeKey).filter(Boolean);
      if (role === 'principal') keys.push('admin');
      return keys.indexOf(k) >= 0;
    }) || null;
  };

  const authenticate = function (role, identifier, password) {
    if (role === 'student' || role === 'parent' || role === 'portal') {
      const st = findStudentByIdentifier(identifier, true);
      if (!st) return { ok: false, msg: api.ui.lang === 'en' ? 'Student number or parent phone not found' : 'رقم الطالب أو هاتف ولي الأمر غير صحيح، يرجى المراجعة' };
      return { ok: true, student: st, studentId: st.id };
    }
    const u = findUserByIdentifier(role, identifier);
    if (!u) return { ok: false, msg: api.ui.lang === 'en' ? 'Account not found' : 'الحساب غير موجود، يرجى مراجعة البريد و نوع الحساب' };
    if (String(password || '') !== String(u.password || 'alaa1234')) {
      return { ok: false, msg: api.ui.lang === 'en' ? 'Incorrect password' : 'كلمة المرور غير صحيحة' };
    }
    return { ok: true, user: u };
  };

  const registerTeacher = function (data) {
    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim().toLowerCase();
    const password = String(data.password || 'alaa1234');
    if (!name) return { ok: false, msg: api.ui.lang === 'en' ? 'Please enter your name' : 'يرجى إدخال الاسم' };
    if (!isOfficialEmail(email)) {
      return { ok: false, msg: api.ui.lang === 'en' ? 'Use your official ministry email' : 'استخدم البريد الوزاري المؤسسي (moe.sch.ae) — البريدات المجانية غير مسموحة' };
    }
    if (state.users.some(function (u) { return normalizeKey(u.email) === normalizeKey(email); })) {
      return { ok: false, msg: api.ui.lang === 'en' ? 'This email is already registered' : 'هذا البريد مسجل بالفعل' };
    }
    if (password.length < 6) return { ok: false, msg: api.ui.lang === 'en' ? 'Password must be at least 6 characters' : 'كلمة المرور يجب ألا تقل عن 6 أحرف' };
    const u = {
      id: uid('u'), name: name, role: 'teacher', roleTitle: 'معلم مسجل ذاتياً',
      email: email, loginEmail: email, phone: String(data.phone || ''), password: password,
      className: 'all', scope: 'all', selfRegistered: true
    };
    state.users.push(u);
    saveState();
    return { ok: true, user: u, msg: api.ui.lang === 'en' ? 'Teacher account created' : 'تم إنشاء حساب المعلم بنجاح' };
  };

  const changePassword = function (userId, current, next) {
    const u = state.users.find(function (x) { return x.id === userId; });
    if (!u) return { ok: false, msg: 'الحساب غير موجود' };
    if (String(current || '') !== String(u.password || 'alaa1234')) return { ok: false, msg: 'كلمة المرور الحالية غير صحيحة' };
    if (String(next || '').length < 6) return { ok: false, msg: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف' };
    u.password = String(next);
    saveState();
    return { ok: true, msg: 'تم تغيير كلمة المرور بنجاح' };
  };

  const applyImported = function (payload) {
    const data = Array.isArray(payload) ? { students: payload } : (payload || {});
    let added = { students: 0, staff: 0, classes: 0 };
    if (Array.isArray(data.students)) {
      data.students.forEach(function (raw) {
        const no = String(raw.studentNo || raw['الرقم المدرسي'] || raw['رقم الطالب'] || '').trim();
        if (!no) return;
        if (!state.students.some(function (s) { return String(s.studentNo) === no; })) {
          state.students.push(Object.assign({
            id: uid('st'), studentNo: no, name: raw.name || raw['الاسم'] || raw['إسم_الطالب'] || no,
            nameEn: raw.nameEn || raw['Name_En'] || '', className: raw.className || raw['الصف'] || '',
            parentPhone: raw.parentPhone || raw['هاتف_ولي_الأمر'] || '', studentPhone: raw.studentPhone || raw['هاتف_الطالب'] || '',
            balance: 100, note: ''
          }, raw));
          added.students++;
        }
      });
    }
    if (Array.isArray(data.staff)) {
      data.staff.forEach(function (raw) {
        const email = String(raw.email || raw['الايميل'] || '').trim().toLowerCase();
        if (!email) return;
        if (!state.users.some(function (u) { return normalizeKey(u.email) === normalizeKey(email); })) {
          state.users.push(Object.assign({
            id: uid('u'), name: raw.name || raw['اسم المعلم'] || email, role: raw.role || 'teacher',
            email: email, loginEmail: email, phone: raw.phone || raw['رقم الهاتف'] || '',
            password: raw.password || 'alaa1234', className: 'all', scope: 'all'
          }, raw));
          added.staff++;
        }
      });
    }
    if (Array.isArray(data.classes)) {
      data.classes.forEach(function (c) {
        const id = typeof c === 'string' ? c : (c.id || c.name);
        if (id && state.settings.classes.indexOf(id) < 0) { state.settings.classes.push(id); added.classes++; }
      });
    }
    saveState();
    return added;
  };

  const scopedStudents = function () { return state.students; };
  /* المعلم يرى فقط السجلات التي سجّلها بنفسه؛ المدير والمرشد والمطوّر يرون الكل */
  const visibleRecord = function (r) {
    if (!r) return false;
    const u = currentUser();
    const email = String((u && (u.email || u.loginEmail)) || '').toLowerCase();
    if (api.ui.role !== 'teacher' || (u && (u.isDeveloper || email === 'alaa.amoud@moe.sch.ae'))) return true;
    if (!u) return false;
    const owner = r.created_by || (r.data && r.data.created_by);
    if (owner && u.id) return String(owner) === String(u.id);
    const name = String(u.name || '');
    return !!name && String(r.teacher || '') === name;
  };
  const balanceClass = function (b) { return b <= R.thresholds.unacceptableBalance ? 'low' : (b < R.thresholds.positiveBalance ? 'mid' : 'high'); };
  const balanceBadge = function (b) {
    const c = balanceClass(b);
    return '<span class="balance ' + c + '">' + b + '</span>';
  };

  /* ---------- واجهات مشتركة ---------- */
  const options = function (list, selected, valueKey, labelKey) {
    return list.map(function (o) {
      const v = valueKey ? o[valueKey] : o;
      const l = labelKey ? o[labelKey] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  };
  const barsHTML = function (rows, kind) {
    const max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    return '<div class="bars">' + rows.map(function (r) {
      const w = Math.round((r.value / max) * 100);
      return '<div class="bar-row"><span>' + esc(r.label) + '</span>' +
        '<div class="bar-track"><div class="bar-fill ' + (kind || '') + '" style="width:' + w + '%"></div></div>' +
        '<strong>' + r.value + '</strong></div>';
    }).join('') + '</div>';
  };
  /* ---------- رسوم بيانية مشتركة بين شاشة التقارير ومستند الطباعة ---------- */
  const charts = {};

  charts.donut = function (segments, opts) {
    opts = opts || {};
    const total = segments.reduce(function (a, s) { return a + (Number(s.value) || 0); }, 0);
    let acc = 0;
    const stops = segments.map(function (s) {
      const v = total ? (Number(s.value) || 0) / total * 100 : 0;
      const from = acc; acc += v;
      return esc(s.color || '#1d6fa5') + ' ' + from.toFixed(2) + '% ' + acc.toFixed(2) + '%';
    }).join(',');
    return '<div class="chart-donut">' +
      '<div class="donut-ring" style="background:conic-gradient(' + (stops || '#e6ebf2 0% 100%') + ')">' +
      '<div class="donut-hole"><strong>' + esc(opts.center == null ? total : opts.center) + '</strong><span>' + esc(opts.centerLabel || 'الإجمالي') + '</span></div></div>' +
      '<div class="chart-legend">' + segments.map(function (s) {
        return '<div class="legend-item"><i style="background:' + esc(s.color || '#1d6fa5') + '"></i><span>' + esc(s.label) + '</span><strong>' + esc(s.value) + '</strong></div>';
      }).join('') + '</div></div>';
  };

  charts.gauge = function (pct, opts) {
    opts = opts || {};
    const value = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div class="chart-gauge">' +
      '<div class="gauge-arc" style="--gauge-pct:' + value + '%;--gauge-color:' + esc(opts.color || '#0f9f8f') + '"><div class="gauge-inner"></div></div>' +
      '<div class="gauge-read"><strong>' + value + '%</strong><span>' + esc(opts.label || '') + '</span></div></div>';
  };

  charts.area = function (series, labels) {
    const W = 600, H = 210, L = 38, Rr = 18, T = 16, B = 34;
    const all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { all.push(Number(v) || 0); }); });
    const max = Math.max.apply(null, all.concat([1]));
    const n = Math.max(1, labels.length);
    const px = function (i) { return n === 1 ? L + (W - L - Rr) / 2 : L + i * (W - L - Rr) / (n - 1); };
    const py = function (v) { return H - B - (Number(v) || 0) / max * (H - T - B); };
    let svg = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img">';
    [0, 0.5, 1].forEach(function (g) {
      const gy = H - B - g * (H - T - B);
      svg += '<line x1="' + L + '" y1="' + gy + '" x2="' + (W - Rr) + '" y2="' + gy + '" stroke="#e6ebf2" stroke-dasharray="4 5"/>' +
        '<text x="' + (L - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="12" fill="#73849a">' + Math.round(g * max) + '</text>';
    });
    series.forEach(function (s) {
      const pts = s.values.map(function (v, i) { return px(i) + ',' + py(v); }).join(' ');
      svg += '<polygon points="' + L + ',' + (H - B) + ' ' + pts + ' ' + px(s.values.length - 1) + ',' + (H - B) + '" fill="' + esc(s.color) + '" opacity="0.14"/>';
      svg += '<polyline points="' + pts + '" fill="none" stroke="' + esc(s.color) + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>';
      s.values.forEach(function (v, i) {
        svg += '<circle cx="' + px(i) + '" cy="' + py(v) + '" r="5" fill="#fff" stroke="' + esc(s.color) + '" stroke-width="3"/>';
      });
    });
    labels.forEach(function (l, i) {
      svg += '<text x="' + px(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="13" fill="#3d5570">' + esc(l) + '</text>';
    });
    svg += '</svg>';
    return '<div class="chart-area">' + svg + '<div class="chart-legend">' + series.map(function (s) {
      return '<div class="legend-item"><i style="background:' + esc(s.color) + '"></i><span>' + esc(s.name) + '</span><strong>' + s.values.reduce(function (a, b) { return a + (Number(b) || 0); }, 0) + '</strong></div>';
    }).join('') + '</div></div>';
  };

  charts.vbars = function (rows) {
    const max = Math.max.apply(null, rows.map(function (r) { return Number(r.value) || 0; }).concat([1]));
    return '<div class="vbars">' + rows.map(function (r) {
      const h = Math.max(2, Math.round((Number(r.value) || 0) / max * 100));
      return '<div class="vbar-col"><div class="vbar-track"><div class="vbar-fill" style="height:' + h + '%;background:' + esc(r.color || '#1d6fa5') + '"><span>' + esc(r.value) + '</span></div></div><div class="vbar-label">' + esc(r.label) + '</div></div>';
    }).join('') + '</div>';
  };

  charts.heatmap = function (rows, cols) {
    const vals = [];
    rows.forEach(function (r) { r.values.forEach(function (v) { vals.push(Number(v) || 0); }); });
    const max = Math.max.apply(null, vals.concat([1]));
    const grid = 'minmax(104px,1.6fr) repeat(' + cols.length + ',minmax(52px,1fr))';
    const rowHTML = function (label, values, head) {
      return '<div class="heat-row' + (head ? ' heat-head' : '') + '" style="grid-template-columns:' + grid + '">' +
        '<div class="heat-label">' + esc(label) + '</div>' + values.map(function (v) {
          const t = max ? (Number(v) || 0) / max : 0;
          const bg = t === 0 ? '#f1f4f8' : 'rgba(207,69,69,' + (0.16 + 0.72 * t).toFixed(2) + ')';
          return '<div class="heat-cell" style="background:' + bg + ';color:' + (t > 0.55 ? '#fff' : '#3d5570') + '">' + esc(v) + '</div>';
        }).join('') + '</div>';
    };
    return '<div class="heatmap">' + rowHTML('', cols, true) +
      rows.map(function (r) { return rowHTML(r.label, r.values, false); }).join('') + '</div>';
  };

  const toast = function (msg, type) {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = window.I18N ? window.I18N.t(msg, api.ui.lang) : msg;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
  };
  /* يضيف اسم العمود لكل خلية حتى تُعرض الجداول كبطاقات على الموبايل */
  const labelTables = function (root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('table').forEach(function (table) {
      const heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) {
        return String(th.textContent || '').trim();
      });
      if (!heads.length) return;
      table.querySelectorAll('tbody tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (cell, i) {
          if (cell.tagName !== 'TD' && cell.tagName !== 'TH') return;
          if (cell.hasAttribute('colspan') || cell.hasAttribute('data-label')) return;
          if (!heads[i]) return;
          cell.setAttribute('data-label', heads[i]);
        });
      });
    });
  };

  let lastModalArgs = null;
  const openModal = function (title, body, foot, wide) {
    lastModalArgs = { title: title, body: body, foot: foot, wide: wide };
    const root = $('#modal-root');
    root.innerHTML = '<div class="modal-box ' + (wide ? 'wide' : '') + '">' +
      '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="icon-btn" data-action="close-modal" aria-label="إغلاق">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + body + '</div>' +
      (foot ? '<div class="modal-foot">' + foot + '</div>' : '') + '</div>';
    root.hidden = false;
    labelTables(root);
  };
  const closeModal = function () { const r = $('#modal-root'); r.hidden = true; r.innerHTML = ''; };
  const rerenderModal = function () {
    if (lastModalArgs) openModal(lastModalArgs.title, lastModalArgs.body, lastModalArgs.foot, lastModalArgs.wide);
  };
  const download = function (filename, content, mime) {
    const blob = new Blob(['\ufeff' + content], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  const toCSV = function (headers, rows) {
    const cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    return headers.map(cell).join(',') + '\r\n' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n');
  };
  const printWindow = function (html) {
    const w = window.open('', '_blank', 'width=900,height=760');
    if (!w) { toast('يرجى السماح بالنوافذ المنبثقة للطباعة', 'error'); return; }
    w.document.open();
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>سلوكي - مستند</title>' +
      '<style>body{font-family:Tahoma,Arial,sans-serif;color:#111;margin:0}@media print{.no-print{display:none}}</style>' +
      '<link rel="stylesheet" href="' + (location.href.indexOf('/') >= 0 ? location.href.substring(0, location.href.lastIndexOf('/') + 1) : '') + 'css/styles.css">' +
      '</head><body>' + html + '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},350)})<\/script></body></html>');
    w.document.close();
  };
  const printDocWrap = function (inner) { return '<div class="print-doc">' + inner + '</div>'; };

  api.ui = {
    logged: false, role: 'counselor', loginRole: 'teacher', userId: null, view: 'dashboard',
    lang: state.lang || 'ar', dark: !!state.dark,
    draft: {}, filters: { type: 'all', degree: 'all', term: 'all', className: 'all', period: '30' },
    boardTab: 'balance', portalStudentId: null
  };
  api.R = R; api.$ = $; api.$$ = $$; api.uid = uid; api.esc = esc;
  api.today = today; api.nowTime = nowTime; api.fmtDate = fmtDate; api.shiftDate = shiftDate; api.termForDate = termForDate;
  api.initials = initials; api.inDays = inDays; api.icon = icon;
  api.state = state; api.saveState = saveState; api.setState = setState; api.migrate = migrate; api.defaultState = defaultState; api.seedState = seedState;
  api.findStudent = findStudent; api.studentRecords = studentRecords; api.counts = counts;
  api.recalcBalance = recalcBalance; api.recalcAll = recalcAll; api.projectedBalanceWithout = projectedBalanceWithout; api.cumulative = cumulative;
  api.checkEscalation = checkEscalation; api.fillTemplate = fillTemplate; api.messageFor = messageFor;
  api.smsFor = smsFor; api.normalizePhone = normalizePhone; api.whatsappLink = whatsappLink;
  api.currentUser = currentUser; api.scopedStudents = scopedStudents; api.visibleRecord = visibleRecord;
  api.classLabel = classLabel; api.findStudentByIdentifier = findStudentByIdentifier;
  api.isOfficialEmail = isOfficialEmail; api.findUserByIdentifier = findUserByIdentifier;
  api.authenticate = authenticate; api.registerTeacher = registerTeacher; api.changePassword = changePassword;
  api.applyImported = applyImported; api.REAL = REAL;
  api.storageInfo = storageInfo; api.recoverPrevious = recoverPrevious;
  api.balanceClass = balanceClass; api.balanceBadge = balanceBadge;
  api.options = options; api.barsHTML = barsHTML; api.charts = charts; api.toast = toast;
  api.openModal = openModal; api.closeModal = closeModal; api.rerenderModal = rerenderModal; api.download = download; api.toCSV = toCSV;
  api.labelTables = labelTables;
  api.printWindow = printWindow; api.printDocWrap = printDocWrap;

  recalcAll();
  saveState();
  ready = true;
  return api;
})();
