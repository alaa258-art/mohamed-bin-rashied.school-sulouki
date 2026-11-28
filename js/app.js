/* ============================================================
   سلوكي - وحدة التشغيل: التنقل، الأحداث، الحفظ، التهيئة
   ============================================================ */
(function () {
  'use strict';
  const S = window.S, R = S.R, esc = S.esc, icon = S.icon;
  const $ = S.$, $$ = S.$$;

  const NAV = [
    {
      group: 'الرئيسية', items: [
        { id: 'dashboard', label: 'لوحة التحكم', icon: 'home', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'studentPortal', label: 'بوابة الطالب', icon: 'user', roles: ['student'] },
        { id: 'parentPortal', label: 'متابعة ابني', icon: 'users', roles: ['parent'] },
        { id: 'approvals', label: 'اعتماد العقوبات', icon: 'shield', roles: ['principal'], badge: 'pending' }
      ]
    },
    {
      group: 'الطلاب والسلوك', items: [
        { id: 'students', label: 'إدارة الطلاب', icon: 'users', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'newViolation', label: 'تسجيل مخالفة', icon: 'alert', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'positive', label: 'السلوك الإيجابي', icon: 'star', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'records', label: 'السجلات', icon: 'list', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'cases', label: 'حالات دراسة', icon: 'file', roles: ['principal', 'counselor'], badge: 'cases' },
        { id: 'notifications', label: 'الإشعارات', icon: 'bell', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'leaderboard', label: 'لوحة الشرف', icon: 'trophy', roles: ['principal', 'counselor', 'teacher', 'student'] }
      ]
    },
    {
      group: 'الأدوات والمرجع', items: [
        { id: 'reports', label: 'التقارير', icon: 'chart', roles: ['principal', 'counselor'] },
        { id: 'regulation', label: 'اللائحة', icon: 'book', roles: ['principal', 'counselor', 'teacher', 'student', 'parent'] },
        { id: 'settings', label: 'الإعدادات والنسخ', icon: 'settings', roles: ['principal', 'counselor'] }
      ]
    }
  ];
  const flat = NAV.reduce(function (a, g) { return a.concat(g.items); }, []);
  const allowed = function (item) { return item.roles.indexOf(S.ui.role) >= 0; };
  const badgeCount = function (kind) {
    if (kind === 'cases') return S.state.cases.filter(function (c) { return c.status === 'مفتوحة'; }).length;
    if (kind === 'pending') return S.state.records.filter(function (r) { return r.degree >= 3 && !r.approved; }).length;
    return 0;
  };
  const roleName = function () {
    const r = R.roles.find(function (x) { return x.id === S.ui.role; });
    return r ? r.name : S.ui.role;
  };
  const defaultView = function (role) {
    if (role === 'student') return 'studentPortal';
    if (role === 'parent') return 'parentPortal';
    return 'dashboard';
  };

  /* ---------- الشاشات ---------- */
  function renderLogin() {
    $('#app').hidden = true;
    const el = $('#login-screen');
    el.style.display = 'block';
    const loginRoles = R.roles.filter(function (r) { return r.id !== 'student'; });
    el.innerHTML = '<div class="login-topbar">' +
      '<div class="lt-school">مدرسة محمد بن راشد - بنين</div>' +
      '<div class="lt-left"><button type="button" class="lang-btn" data-action="lang-toggle">English</button>' +
      '<span class="lt-orb">◎</span></div></div>' +
      '<main class="login-main">' +
      '<header class="login-title"><h1>تسجيل الدخول</h1><p>اختر نوع الحساب وأدخل بياناتك</p></header>' +
      '<section class="supervision-card"><h3>الإشراف</h3><ul>' +
      '<li>المدرسة: أ. عبدالله عيسى</li>' +
      '<li>المرشد الأكاديمي: أ. أحمد المغاوري</li>' +
      '<li>تصميم وتطوير: أ. علاء محمد عبدالسميع (معلم الذكاء الاصطناعي والتكنولوجيا)</li>' +
      '</ul></section>' +
      '<section class="login-panel"><h2>الدخول للنظام</h2><p>أدخل بياناتك للوصول إلى منصة سلوكي</p>' +
      '<form data-form="login">' +
      '<label class="login-label">نوع الحساب</label>' +
      '<div class="account-types">' + loginRoles.map(function (r) {
        return '<button type="button" class="account-type ' + (S.ui.loginRole === r.id ? 'active' : '') + '" ' +
          'data-action="login-pick" data-role="' + r.id + '"><span class="at-ico">' + icon(r.icon, 18) + '</span>' +
          '<span>' + esc(r.name) + '</span></button>';
      }).join('') + '</div>' +
      '<button type="button" class="mini-register" data-action="login-mini">+ تسجيل ولي أمر جديد</button>' +
      '<div class="staff-fields staff-only">' +
      '<div class="login-field"><div class="lf-head"><label>البريد الإلكتروني</label></div>' +
      '<input name="email" type="email" placeholder="your.name@moe.sch.ae"></div>' +
      '<div class="login-field"><div class="lf-head"><label>كلمة المرور</label>' +
      '<a class="forgot" data-action="forgot">نسيت كلمة المرور؟</a></div>' +
      '<input name="password" type="password" placeholder="••••••••"></div>' +
      '</div>' +
      '<div class="login-field parent-only" hidden><div class="lf-head"><label>رقم الطالب</label></div>' +
      '<input name="studentNo" type="text" placeholder="مثال: MBR-1001" autocomplete="off">' +
      '<div class="hint-text" style="margin-top:5px">أدخل الرقم المدرسي للابن لعرض مستواه السلوكي</div></div>' +
      '<label class="remember-row staff-only"><input type="checkbox" name="remember"> تذكرني</label>' +
      '<button class="login-submit" type="submit">تسجيل الدخول</button>' +
      '<p class="secure-note">جميع البيانات محمية، اتصال آمن ومشفر</p>' +
      '<button type="button" class="teacher-register" data-action="teacher-register">+ تسجيل معلم جديد</button>' +
      '</form></section></main>';
  }

  function renderSidebar() {
    const u = S.currentUser();
    let html = '<div class="brand"><div class="brand-mark">س</div><div class="brand-text"><strong>سلوكي</strong><small>إدارة السلوك المدرسي</small></div></div>';
    NAV.forEach(function (g) {
      const items = g.items.filter(allowed);
      if (!items.length) return;
      html += '<div class="nav-group"><div class="nav-label">' + esc(g.group) + '</div>' + items.map(function (it) {
        const n = it.badge ? badgeCount(it.badge) : 0;
        return '<button class="nav-item ' + (S.ui.view === it.id ? 'active' : '') + '" data-action="nav" data-view="' + it.id + '">' +
          icon(it.icon) + '<span>' + esc(it.label) + '</span>' + (n ? '<span class="count">' + n + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    });
    html += '<div class="sidebar-user"><strong>' + esc(u ? u.name : '') + '</strong><span>' + esc(roleName()) + '</span>' +
      '<div style="margin-top:8px;display:flex;gap:6px"><button class="btn btn-sm" data-action="switch-role" style="flex:1">تبديل الصلاحية</button>' +
      '<button class="btn btn-sm" data-action="logout">' + icon('logout', 13) + '</button></div></div>' +
      '<div class="sidebar-foot">النسخة 1.0 — بطاقة تقييم سلوكية</div>';
    $('#sidebar').innerHTML = html;
  }

  function renderTopbar() {
    const item = flat.find(function (x) { return x.id === S.ui.view; }) || flat[0];
    $('#topbar').innerHTML = '<h2>' + esc(item ? item.label : 'سلوكي') + '</h2>' +
      '<span class="crumb">الرئيسية / ' + esc(item ? item.label : '') + '</span><div class="topbar-spacer"></div>' +
      '<span class="top-chip">' + esc(roleName()) + '</span>' +
      '<span class="top-chip gold">' + esc(S.state.settings.year) + '</span>' +
      '<button class="btn btn-sm" data-action="switch-role">' + icon('users', 13) + ' تبديل</button>';
  }

  function render() {
    if (!S.ui.logged) return;
    $('#login-screen').style.display = 'none';
    $('#app').hidden = false;
    renderSidebar();
    renderTopbar();
    const fn = S.views[S.ui.view] || S.views.dashboard;
    try { $('#view').innerHTML = fn(); }
    catch (e) {
      $('#view').innerHTML = '<div class="card"><div class="empty"><span class="big">!</span>تعذر عرض هذه الصفحة: ' + esc(e.message) + '</div></div>';
    }
  }

  function captureDraft() {
    const f = $('[data-form]');
    if (!f) return;
    $$('[data-form-field]', f).forEach(function (el) { if (el.name) S.ui.draft[el.name] = el.value; });
  }

  /* ---------- تصدير ---------- */
  function exportStudents() {
    const rows = S.scopedStudents().map(function (s) {
      const c = S.counts(s.id);
      return [s.studentNo, s.name, s.className, s.balance, c.violations, c.points, s.parentName, s.parentPhone];
    });
    S.download('طلاب_سلوكي_' + S.today() + '.csv', S.toCSV(['الرقم المدرسي', 'الاسم', 'الصف', 'رصيد السلوك', 'المخالفات', 'النقاط الإيجابية', 'ولي الأمر', 'الهاتف'], rows), 'text/csv;charset=utf-8');
    S.toast('تم تصدير بيانات الطلاب');
  }
  function exportRecords() {
    const rows = S.state.records.filter(S.visibleRecord).map(function (r) {
      const st = S.findStudent(r.studentId) || {};
      return [S.fmtDate(r.date), r.time, st.name, st.className, r.type === 'violation' ? 'مخالفة' : 'إيجابي',
        r.type === 'violation' ? R.degrees[r.degree].title : '', r.itemText, r.points, r.teacher, r.notified ? 'نعم' : 'لا', r.approved ? 'نعم' : 'لا'];
    });
    S.download('سجلات_سلوكي_' + S.today() + '.csv', S.toCSV(['التاريخ', 'الوقت', 'الطالب', 'الصف', 'النوع', 'الدرجة', 'البند', 'النقاط', 'المسجل', 'تم الإخطار', 'معتمد'], rows), 'text/csv;charset=utf-8');
    S.toast('تم تصدير السجلات');
  }
  function exportCases() {
    const rows = S.state.cases.map(function (c) {
      const st = S.findStudent(c.studentId) || {};
      return [S.fmtDate(c.openedAt), st.name, st.className, c.reason, c.status, c.decision, c.notes];
    });
    S.download('حالات_دراسة_سلوكي_' + S.today() + '.csv', S.toCSV(['التاريخ', 'الطالب', 'الصف', 'السبب', 'الحالة', 'القرار', 'ملاحظات'], rows), 'text/csv;charset=utf-8');
    S.toast('تم تصدير حالات الدراسة');
  }
  function exportJSON() {
    S.download('سلوكي_نسخة_احتياطية_' + S.today() + '.json', JSON.stringify(S.state, null, 2), 'application/json');
    S.toast('تم إنشاء النسخة الاحتياطية');
  }

  /* ---------- الأحداث: النقر ---------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;

    if (a === 'login-pick') {
      S.ui.loginRole = el.dataset.role;
      $$('.account-type').forEach(function (b) { b.classList.toggle('active', b.dataset.role === S.ui.loginRole); });
      const isParent = S.ui.loginRole === 'parent';
      $$('.staff-only').forEach(function (x) { x.hidden = isParent; });
      $$('.parent-only').forEach(function (x) { x.hidden = !isParent; });
      return;
    }
    if (a === 'lang-toggle') { S.toast('النسخة الإنجليزية ستكون متاحة في الإصدار القادم'); return; }
    if (a === 'forgot' || a === 'login-mini' || a === 'teacher-register') {
      S.toast('سيتم تفعيل هذه الخدمة مع ربط النظام بالحسابات الرسمية');
      return;
    }
    if (a === 'login-role') {
      S.closeModal();
      S.ui.role = el.dataset.role;
      S.ui.view = defaultView(S.ui.role);
      S.ui.logged = true;
      S.ui.portalStudentId = (S.state.students[0] || {}).id;
      render();
      S.toast('مرحباً بك في منصة سلوكي', 'success');
      return;
    }
    if (a === 'logout') { S.ui.logged = false; renderLogin(); return; }
    if (a === 'switch-role') {
      S.openModal('تغيير الصلاحية', '<p style="font-size:12px;color:var(--muted)">اختر الدور الذي تريد العمل به. البيانات نفسها مشتركة على هذا الجهاز.</p><div class="role-grid">' +
        R.roles.map(function (r) {
          return '<button class="role-card" data-action="login-role" data-role="' + r.id + '"><div class="role-icon">' + icon(r.icon, 22) + '</div>' +
            '<strong>' + esc(r.name) + '</strong><small>' + esc(r.holder) + '</small></button>';
        }).join('') + '</div>');
      return;
    }
    if (a === 'nav') {
      S.closeModal();
      S.ui.view = el.dataset.view;
      S.ui.draft = {};
      render();
      return;
    }
    if (a === 'close-modal') { S.closeModal(); return; }
    if (a === 'pick-degree') {
      captureDraft();
      S.ui.draft.degree = el.dataset.degree;
      S.ui.draft.itemIndex = 0;
      render();
      return;
    }
    if (a === 'board-tab') { S.ui.boardTab = el.dataset.tab; render(); return; }
    if (a === 'add-student') { S.modals.studentForm(); return; }
    if (a === 'edit-student') { S.modals.studentForm(id); return; }
    if (a === 'delete-student') { S.modals.confirmDelete(id); return; }
    if (a === 'confirm-delete-student') {
      S.state.students = S.state.students.filter(function (s) { return s.id !== id; });
      S.state.records = S.state.records.filter(function (r) { return r.studentId !== id; });
      S.state.notifications = S.state.notifications.filter(function (n) { return n.studentId !== id; });
      S.state.cases = S.state.cases.filter(function (c) { return c.studentId !== id; });
      S.saveState(); S.closeModal(); render(); S.toast('تم حذف الطالب وسجلاته');
      return;
    }
    if (a === 'view-file') { S.modals.studentFile(id); return; }
    if (a === 'record-detail') { S.modals.recordDetail(id); return; }
    if (a === 'compose-notification') { S.modals.composeNotification(el.dataset.record ? null : id, el.dataset.record ? id : null); return; }
    if (a === 'copy-notification') {
      const n = S.state.notifications.find(function (x) { return x.id === id; });
      if (n) {
        if (navigator.clipboard) navigator.clipboard.writeText(n.message).then(function () { S.toast('تم نسخ الرسالة', 'success'); });
        else S.toast('النسخ غير مدعوم في هذا المتصفح');
      }
      return;
    }
    if (a === 'mark-notified') {
      const n = S.state.notifications.find(function (x) { return x.id === id; });
      if (n) { n.status = 'تم الإرسال'; const r = S.state.records.find(function (x) { return x.id === n.recordId; }); if (r) r.notified = true; S.saveState(); render(); S.toast('تم تحديث حالة الإشعار', 'success'); }
      return;
    }
    if (a === 'approve-record' || a === 'reject-record') {
      const r = S.state.records.find(function (x) { return x.id === id; });
      if (!r) return;
      if (a === 'approve-record') { r.approved = true; S.toast('تم اعتماد العقوبة', 'success'); }
      else {
        S.state.records = S.state.records.filter(function (x) { return x.id !== id; });
        S.recalcAll(); S.toast('تم رفض العقوبة وإلغاء خصمها');
      }
      S.saveState(); S.closeModal(); render();
      return;
    }
    if (a === 'resolve-case') { S.modals.resolveCase(id); return; }
    if (a === 'issue-warning') { S.docs.warning(id); return; }
    if (a === 'issue-certificate') { S.docs.certificate(id); return; }
    if (a === 'print-student-file') { S.docs.studentFile(id); return; }
    if (a === 'print-parent-report') { S.docs.parentReport(id); return; }
    if (a === 'print-report') { S.docs.report(); return; }
    if (a === 'print-regulation') { S.docs.regulation(); return; }
    if (a === 'print-leaderboard') { S.docs.leaderboard(); return; }
    if (a === 'export-students') { exportStudents(); return; }
    if (a === 'export-records') { exportRecords(); return; }
    if (a === 'export-cases') { exportCases(); return; }
    if (a === 'export-json') { exportJSON(); return; }
    if (a === 'import-json') { S.modals.importForm(); return; }
    if (a === 'reset-data') { S.modals.confirmReset(); return; }
    if (a === 'confirm-reset') {
      S.setState(S.seedState()); S.closeModal(); S.ui.view = 'dashboard'; render();
      S.toast('تمت إعادة الضبط', 'success');
      return;
    }
  });

  /* ---------- الأحداث: تغيير الحقول ---------- */
  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    const k = el.dataset.change;
    if (k === 'filter') { S.ui.filters[el.dataset.key] = el.value; render(); return; }
    if (k === 'student-search') { captureDraft(); S.ui.draft.studentSearch = el.value; render(); return; }
    if (k === 'positive-category') { captureDraft(); S.ui.draft.category = el.value; S.ui.draft.positiveIndex = 0; render(); return; }
    if (k === 'portal-student') { S.ui.portalStudentId = el.value; render(); return; }
  });

  /* ---------- الأحداث: النماذج ---------- */
  document.addEventListener('submit', function (e) {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    const form = f.dataset.form;
    const fd = new FormData(f);
    const get = function (k) { return String(fd.get(k) == null ? '' : fd.get(k)).trim(); };

    if (form === 'login') {
      const role = S.ui.loginRole || 'counselor';
      if (role === 'parent') {
        const no = get('studentNo').trim();
        const st = S.state.students.find(function (s) {
          return String(s.studentNo || '').trim().toLowerCase() === no.toLowerCase();
        });
        if (!st) { S.toast('رقم الطالب غير صحيح، يرجى المراجعة', 'error'); return; }
        S.ui.portalStudentId = st.id;
      } else {
        S.ui.portalStudentId = (S.state.students[0] || {}).id;
      }
      S.ui.role = role;
      S.ui.view = defaultView(S.ui.role);
      S.ui.logged = true;
      render();
      S.toast(role === 'parent' ? 'مرحباً بك، تم عرض مستوى ابنك' : 'تم تسجيل الدخول بنجاح', 'success');
      return;
    }

    if (form === 'student') {
      const name = get('name');
      if (!name) { S.toast('يرجى إدخال اسم الطالب', 'error'); return; }
      const data = {
        name: name, studentNo: get('studentNo'), className: get('className'),
        parentName: get('parentName'), parentPhone: get('parentPhone'), note: get('note')
      };
      if (f.dataset.id) Object.assign(S.findStudent(f.dataset.id), data);
      else {
        S.state.students.push(Object.assign({ id: S.uid('st'), balance: R.thresholds.scaleStart }, data));
      }
      S.saveState(); S.closeModal(); render();
      S.toast(f.dataset.id ? 'تم تحديث بيانات الطالب' : 'تمت إضافة الطالب', 'success');
      return;
    }

    if (form === 'violation') {
      captureDraft();
      const deg = Number(get('degree') || S.ui.draft.degree || 1);
      const itemIdx = Number(get('item'));
      const st = S.findStudent(get('studentId'));
      if (!st) { S.toast('يرجى اختيار الطالب', 'error'); return; }
      const item = R.violations[deg][itemIdx];
      if (!item) { S.toast('يرجى اختيار بند المخالفة', 'error'); return; }
      const rec = {
        id: S.uid('rec'), studentId: st.id, type: 'violation', degree: deg, itemText: item,
        points: R.degrees[deg].points, date: get('date') || S.today(), time: get('time') || S.nowTime(),
        teacher: get('teacher') || S.currentUser().name, note: get('note'), notified: false,
        approved: deg <= 2, escalated: false, createdAt: new Date().toISOString()
      };
      S.state.records.push(rec);
      const cse = S.checkEscalation(rec);
      S.recalcBalance(st); S.saveState();
      S.ui.draft = { degree: String(deg), studentId: st.id, teacher: rec.teacher };
      render();
      S.toast('تم تسجيل المخالفة وخصم ' + rec.points + ' درجة' + (cse ? ' — فُتحت حالة دراسة' : ''), 'success');
      return;
    }

    if (form === 'positive') {
      captureDraft();
      const cat = get('category');
      const catObj = R.positiveCategories.find(function (c) { return c.title === cat; }) || R.positiveCategories[0];
      const item = catObj.items[Number(get('item'))];
      const st = S.findStudent(get('studentId'));
      if (!st || !item) { S.toast('يرجى اختيار الطالب والسلوك', 'error'); return; }
      const pts = Math.max(1, Number(get('points')) || S.state.settings.positivePoints);
      S.state.records.push({
        id: S.uid('rec'), studentId: st.id, type: 'positive', degree: 0, itemText: item,
        points: pts, date: get('date') || S.today(), time: S.nowTime(),
        teacher: get('teacher') || S.currentUser().name, note: get('note'),
        notified: false, approved: true, escalated: false, createdAt: new Date().toISOString()
      });
      S.recalcBalance(st); S.saveState();
      S.ui.draft = { category: cat, studentId: st.id, teacher: get('teacher') };
      render(); S.toast('تمت إضافة ' + pts + ' نقطة إيجابية للطالب', 'success');
      return;
    }

    if (form === 'message') {
      const st = S.findStudent(get('studentId'));
      const channel = get('channel');
      const text = get('message');
      if (!st || !text) { S.toast('يرجى اختيار الطالب وكتابة الرسالة', 'error'); return; }
      const n = {
        id: S.uid('ntf'), recordId: get('recordId') || null, studentId: st.id, channel: channel,
        message: text, date: S.today(), status: channel === 'واتساب' ? 'تم الإرسال' : 'جاهز للإرسال'
      };
      S.state.notifications.unshift(n);
      if (n.recordId) { const r = S.state.records.find(function (x) { return x.id === n.recordId; }); if (r) r.notified = true; }
      S.saveState(); S.closeModal(); render();
      if (channel === 'واتساب') {
        const w = window.open(S.whatsappLink(st.parentPhone, text), '_blank', 'noopener');
        if (!w) S.toast('تم حفظ الإشعار — افتح صفحة الإشعارات لإرساله', 'error');
        else S.toast('تم فتح واتساب لإرسال الإشعار', 'success');
      } else S.toast('تم حفظ الإشعار', 'success');
      return;
    }

    if (form === 'settings') {
      const s = S.state.settings;
      ['school', 'year', 'principal', 'counselor', 'counselorPhone', 'whatsapp', 'sms'].forEach(function (k) { s[k] = get(k); });
      s.positivePoints = Math.max(1, Number(get('positivePoints')) || 2);
      s.leadershipPoints = Math.max(1, Number(get('leadershipPoints')) || 3);
      S.saveState(); render(); S.toast('تم حفظ الإعدادات', 'success');
      return;
    }

    if (form === 'case') {
      const c = S.state.cases.find(function (x) { return x.id === f.dataset.id; });
      if (!c) return;
      c.decision = get('decision'); c.notes = get('notes'); c.status = get('status');
      S.saveState(); S.closeModal(); render(); S.toast('تم حفظ قرار الحالة', 'success');
      return;
    }

    if (form === 'import') {
      const file = fd.get('file');
      if (!file || !file.name) { S.toast('يرجى اختيار ملف', 'error'); return; }
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const obj = JSON.parse(reader.result);
          if (!obj.students || !obj.records) throw new Error('ملف غير صالح');
          obj.settings = Object.assign(S.defaultState().settings, obj.settings || {});
          S.setState(obj); S.closeModal(); S.ui.view = 'dashboard'; render();
          S.toast('تمت استعادة النسخة الاحتياطية', 'success');
        } catch (err) { S.toast('تعذرت قراءة الملف: ' + err.message, 'error'); }
      };
      reader.readAsText(file);
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') S.closeModal();
  });

  /* ---------- التهيئة ---------- */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderLogin);
  else renderLogin();
})();
