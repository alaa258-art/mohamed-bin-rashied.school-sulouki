/* ============================================================
   سلوكي - الوحدة الأساسية: الحالة، البيانات، المنطق، الأدوات
   ============================================================ */
window.S = (function () {
  'use strict';
  const R = window.SULOUKI_REG;
  const api = {};
  const KEY = 'sulouki_state_v1';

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

  /* ---------- أيقونات ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/>',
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
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"/>'
  };
  const icon = function (name, size) {
    const p = ICONS[name] || ICONS.info;
    return '<svg class="ico" width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  };

  /* ---------- الحالة والبيانات ---------- */
  const defaultState = function () {
    return {
      version: 1,
      settings: {
        school: 'مدرسة محمد بن راشد للحلقة الثانية والثالثة بنين',
        year: '2025/2026',
        principal: 'الأستاذ عبدالله عيسى',
        counselor: 'الأستاذ أحمد المغاوري',
        counselorPhone: '+971501234567',
        whatsapp: R.defaultMessages.whatsapp,
        sms: R.defaultMessages.sms,
        positivePoints: 2,
        leadershipPoints: 3,
        classes: R.classes.slice()
      },
      users: [
        { id: 'u_pr', name: 'الأستاذ عبدالله عيسى', role: 'principal', className: 'all' },
        { id: 'u_co', name: 'الأستاذ أحمد المغاوري', role: 'counselor', className: 'all' },
        { id: 'u_t1', name: 'أحمد محمد', role: 'teacher', className: '7أ' },
        { id: 'u_t2', name: 'خالد العتيبي', role: 'teacher', className: '8ب' },
        { id: 'u_t3', name: 'محمد سالم', role: 'teacher', className: '9أ' },
        { id: 'u_t4', name: 'عمر يوسف', role: 'teacher', className: '10ب' },
        { id: 'u_t5', name: 'سعيد الهاجري', role: 'teacher', className: '11أ' },
        { id: 'u_t6', name: 'فهد النعيمي', role: 'teacher', className: '12ب' }
      ],
      students: [], records: [], notifications: [], cases: []
    };
  };

  const studentNames = [
    'عبدالله محمد', 'أحمد خالد', 'محمد سالم', 'عمر يوسف', 'فهد النعيمي', 'سعيد الهاجري',
    'يوسف أحمد', 'إبراهيم محمد', 'مصعب خالد', 'خالد عمر', 'راشد سالم', 'سلطان محمد',
    'ناصر عبدالله', 'طلال يوسف', 'ماجد أحمد', 'زياد محمد', 'بدر سالم', 'عبدالرحمن خالد',
    'ياسر عمر', 'وليد محمد', 'رياض سالم', 'سمير أحمد', 'هشام خالد', 'نبيل محمد',
    'شادي عمر', 'عمار عبدالله', 'أنس يوسف', 'سامي محمد', 'علاء الدين أحمد', 'مهند خالد'
  ];

  const seedState = function () {
    const s = defaultState();
    s.students = studentNames.map(function (name, i) {
      return {
        id: 'st_' + (i + 1),
        studentNo: 'MBR-' + String(1001 + i),
        name: name,
        className: s.settings.classes[i % s.settings.classes.length],
        parentName: 'ولي أمر ' + name,
        parentPhone: '+9715' + String(10000000 + i * 137).slice(0, 8),
        note: ''
      };
    });
    const teachers = ['أحمد محمد', 'خالد العتيبي', 'محمد سالم', 'عمر يوسف', 'سعيد الهاجري', 'فهد النعيمي'];
    const addRec = function (studentIdx, type, degree, itemIdx, days, teacher) {
      const st = s.students[studentIdx];
      s.records.push({
        id: uid('rec'), studentId: st.id, type: type, degree: degree,
        itemText: type === 'violation' ? R.violations[degree][itemIdx] : 'سلوك إيجابي متميز',
        points: type === 'violation' ? R.degrees[degree].points : R.thresholds.positivePoints,
        date: shiftDate(days), time: '09:' + String(10 + (studentIdx % 40)).padStart(2, '0'),
        teacher: teacher, note: '', notified: studentIdx % 3 === 0,
        approved: degree <= 2, escalated: false, createdAt: new Date().toISOString()
      });
    };
    for (let i = 0; i < s.students.length; i++) {
      const t = teachers[i % teachers.length];
      if (i % 3 === 0) addRec(i, 'violation', 1, i % R.violations[1].length, (i * 2) % 26, t);
      if (i % 5 === 0) addRec(i, 'violation', 2, i % R.violations[2].length, (i * 3) % 22, t);
      if (i % 11 === 0) addRec(i, 'violation', 3, i % R.violations[3].length, (i * 4) % 18, t);
      if (i % 4 === 0) addRec(i, 'positive', 0, 0, (i * 5) % 24, t);
      if (i % 8 === 0) addRec(i, 'positive', 0, 0, (i * 7) % 15, t);
    }
    s.notifications = s.records.filter(function (r) { return r.notified; }).slice(0, 8).map(function (r) {
      const st = s.students.find(function (x) { return x.id === r.studentId; });
      return {
        id: uid('ntf'), recordId: r.id, studentId: r.studentId, channel: 'واتساب',
        message: 'إشعار تربوي للطالب ' + st.name + ' في الصف ' + st.className,
        date: r.date, status: 'تم الإرسال'
      };
    });
    const severe = s.records.find(function (r) { return r.degree === 3; });
    if (severe) {
      const st = s.students.find(function (x) { return x.id === severe.studentId; });
      s.cases.push({
        id: uid('case'), studentId: severe.studentId, reason: 'مخالفة من الدرجة الثالثة - استدعاء ولي الأمر',
        openedAt: severe.date, status: 'مفتوحة', notes: '', decision: '', recordIds: [severe.id]
      });
      severe.escalated = true;
    }
    return s;
  };

  const migrate = function (s) {
    const d = defaultState();
    s = s || {};
    s.settings = Object.assign({}, d.settings, s.settings || {});
    s.users = Array.isArray(s.users) && s.users.length ? s.users : d.users;
    s.students = Array.isArray(s.students) ? s.students : [];
    s.records = Array.isArray(s.records) ? s.records : [];
    s.notifications = Array.isArray(s.notifications) ? s.notifications : [];
    s.cases = Array.isArray(s.cases) ? s.cases : [];
    s.records.forEach(function (r) {
      if (!isFinite(Number(r.points))) r.points = r.type === 'positive' ? (s.settings.positivePoints || 2) : (R.degrees[r.degree] ? R.degrees[r.degree].points : 0);
    });
    return s;
  };

  const loadState = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
    } catch (e) { /* استخدم البيانات المبدئية */ }
    const s = seedState();
    return s;
  };
  let state = loadState();

  const saveState = function () {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { api.toast('تعذر حفظ البيانات في المتصفح', 'error'); }
  };
  const setState = function (s) {
    state = s;
    api.state = s;
    recalcAll();
    saveState();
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
      class: st.className,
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
      student: st.name, class: st.className, date: fmtDate(record.date),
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
    return state.users.find(function (u) { return u.role === api.ui.role; }) || state.users[0];
  };
  const scopedStudents = function () {
    const u = currentUser();
    if (api.ui.role === 'teacher' && u && u.className && u.className !== 'all') {
      return state.students.filter(function (s) { return s.className === u.className; });
    }
    return state.students;
  };
  const visibleRecord = function (r) {
    const u = currentUser();
    if (api.ui.role === 'teacher' && u && u.className && u.className !== 'all') {
      const st = findStudent(r.studentId);
      return !!st && st.className === u.className;
    }
    return true;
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
  const toast = function (msg, type) {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
  };
  const openModal = function (title, body, foot, wide) {
    const root = $('#modal-root');
    root.innerHTML = '<div class="modal-box ' + (wide ? 'wide' : '') + '">' +
      '<div class="modal-head"><h3>' + esc(title) + '</h3><button class="icon-btn" data-action="close-modal" aria-label="إغلاق">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + body + '</div>' +
      (foot ? '<div class="modal-foot">' + foot + '</div>' : '') + '</div>';
    root.hidden = false;
  };
  const closeModal = function () { const r = $('#modal-root'); r.hidden = true; r.innerHTML = ''; };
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
    logged: false, role: 'counselor', loginRole: 'counselor', view: 'dashboard',
    draft: {}, filters: { type: 'all', degree: 'all', className: 'all', period: '30' },
    boardTab: 'balance', portalStudentId: null
  };
  api.R = R; api.$ = $; api.$$ = $$; api.uid = uid; api.esc = esc;
  api.today = today; api.nowTime = nowTime; api.fmtDate = fmtDate; api.shiftDate = shiftDate;
  api.initials = initials; api.inDays = inDays; api.icon = icon;
  api.state = state; api.saveState = saveState; api.setState = setState; api.defaultState = defaultState; api.seedState = seedState;
  api.findStudent = findStudent; api.studentRecords = studentRecords; api.counts = counts;
  api.recalcBalance = recalcBalance; api.recalcAll = recalcAll; api.cumulative = cumulative;
  api.checkEscalation = checkEscalation; api.fillTemplate = fillTemplate; api.messageFor = messageFor;
  api.smsFor = smsFor; api.normalizePhone = normalizePhone; api.whatsappLink = whatsappLink;
  api.currentUser = currentUser; api.scopedStudents = scopedStudents; api.visibleRecord = visibleRecord;
  api.balanceClass = balanceClass; api.balanceBadge = balanceBadge;
  api.options = options; api.barsHTML = barsHTML; api.toast = toast;
  api.openModal = openModal; api.closeModal = closeModal; api.download = download; api.toCSV = toCSV;
  api.printWindow = printWindow; api.printDocWrap = printDocWrap;

  recalcAll();
  saveState();
  return api;
})();
