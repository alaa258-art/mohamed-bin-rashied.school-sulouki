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
        { id: 'dashboard', label: 'لوحة التحكم', icon: 'home', roles: ['principal', 'counselor'] },
        { id: 'portal', label: 'بوابة الطالب وولي الأمر', icon: 'users', roles: ['portal'] },
        { id: 'approvals', label: 'اعتماد العقوبات', icon: 'shield', roles: ['principal'], badge: 'pending' }
      ]
    },
    {
      group: 'الطلاب والسلوك', items: [
        { id: 'students', label: 'إدارة الطلاب', icon: 'users', roles: ['principal', 'counselor'] },
        { id: 'newViolation', label: 'تسجيل مخالفة', icon: 'alert', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'positive', label: 'السلوك الإيجابي', icon: 'star', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'records', label: 'السجلات', icon: 'list', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'cases', label: 'دراسة حالة', icon: 'file', roles: ['principal', 'counselor'], badge: 'cases' },
        { id: 'notifications', label: 'الإشعارات', icon: 'bell', roles: ['principal', 'counselor', 'teacher'] },
        { id: 'leaderboard', label: 'لوحة الشرف', icon: 'trophy', roles: ['principal', 'counselor', 'teacher', 'portal'] }
      ]
    },
    {
      group: 'الأدوات والمرجع', items: [
        { id: 'reports', label: 'التقارير', icon: 'chart', roles: ['principal', 'counselor'] },
        { id: 'regulation', label: 'اللائحة', icon: 'book', roles: ['principal', 'counselor', 'teacher', 'portal'] },
        { id: 'settings', label: 'الإعدادات والنسخ', icon: 'settings', roles: [] }
      ]
    }
  ];
  const flat = NAV.reduce(function (a, g) { return a.concat(g.items); }, []);
  const isPortalRole = function (role) { return role === 'portal' || role === 'student' || role === 'parent'; };
  const isDeveloper = function () {
    const u = S.currentUser();
    if (!u || S.ui.role !== 'teacher') return false;
    const email = String(u.email || u.loginEmail || u.username || '').toLowerCase();
    return email === 'alaa.amoud@moe.sch.ae' || /علاء/.test(u.name || '') && /عبدالسميع/.test(u.name || '');
  };
  const allowed = function (item) {
    if (isDeveloper() && (item.id === 'dashboard' || item.id === 'students' || item.id === 'settings')) return true;
    return item.roles.indexOf(S.ui.role) >= 0;
  };
  const canonicalView = function (view) {
    return view === 'studentPortal' || view === 'parentPortal' ? 'portal' : view;
  };
  const badgeCount = function (kind) {
    if (kind === 'cases') return S.state.cases.filter(function (c) { return c.status === 'مفتوحة'; }).length;
    if (kind === 'pending') return S.state.records.filter(function (r) { return r.degree >= 3 && !r.approved; }).length;
    return 0;
  };
  const roleName = function () {
    const r = R.roles.find(function (x) { return x.id === S.ui.role; });
    return r ? r.name : S.ui.role;
  };
  const canManageRecordDecisions = function () {
    return S.ui.role === 'principal' || S.ui.role === 'counselor' || isDeveloper();
  };
  const decisionActorRole = function () { return isDeveloper() ? 'المصمم والمطور' : roleName(); };
  S.canManageRecordDecisions = canManageRecordDecisions;
  const defaultView = function (role) {
    if (isPortalRole(role)) return 'portal';
    if (role === 'teacher') return 'newViolation';
    return 'dashboard';
  };

  /* ---------- الشاشات ---------- */
  function renderLogin() {
    $('#app').hidden = true;
    document.body.classList.remove('nav-open');
    const el = $('#login-screen');
    el.style.display = 'block';
    let remembered = null;
    try { remembered = JSON.parse(localStorage.getItem('sulouki_remember') || 'null'); } catch (e) { remembered = null; }
    if (remembered && remembered.role) {
      S.ui.loginRole = isPortalRole(remembered.role) ? 'portal' : remembered.role;
      if (isPortalRole(remembered.role)) remembered.role = 'portal';
    }
    if (isPortalRole(S.ui.loginRole)) S.ui.loginRole = 'portal';
    const savedId = remembered && remembered.identifier ? remembered.identifier : '';
    const loginRoles = R.roles.slice();
    const isPortal = S.ui.loginRole === 'portal';
    el.innerHTML = '<div class="auth-shell">' +
      '<aside class="auth-aside">' +
        '<div class="auth-aside-top">' +
          '<div class="auth-brand"><div class="auth-crest">س</div><div class="auth-brand-text"><strong>سلوكي</strong>' +
          '<span>SULOKI · إدارة السلوك المدرسي</span></div></div>' +
          '<div class="auth-school"><span>مدرسة محمد بن راشد للتعليم الثانوي</span><small>بنين — الحلقة الثانية والثالثة</small></div>' +
        '</div>' +
        '<div class="auth-hero">' +
          '<span class="auth-eyebrow">منصة موحّدة للتربية والتوجيه</span>' +
          '<h1>سلوك واضح،<br>تقدّم مرئي،<br>شراكة حقيقية.</h1>' +
          '<p>وثّق المخالفات بعدل، احتفل بالإيجابي، وابعث لأولياء الأمور صورة صادقة عن كل طالب.</p>' +
          '<div class="auth-features">' +
            '<span class="feature-pill">' + icon('shield', 16) + ' لائحة معتمدة</span>' +
            '<span class="feature-pill">' + icon('spark', 16) + ' تعزيز إيجابي</span>' +
            '<span class="feature-pill">' + icon('bell', 16) + ' إشعارات فورية</span>' +
          '</div>' +
        '</div>' +
        '<div class="auth-stats"><div><b>' + S.state.students.length + '</b><span>عدد الطلاب</span></div>' +
          '<div><b>' + S.state.users.length + '</b><span>عدد المعلمين</span></div>' +
          '<div><b>' + S.state.settings.classes.length + '</b><span>عدد الفصول</span></div></div>' +
        '<div class="auth-supervision">' +
          '<h3>الإشراف والتصميم</h3>' +
          '<div class="supervision-row"><span>مدير المدرسة</span><strong>أ. عبدالله عيسى</strong></div>' +
          '<div class="supervision-row"><span>المرشد الأكاديمي</span><strong>أ. أحمد المغاوري</strong></div>' +
          '<div class="supervision-row"><span>التصميم والتطوير</span><strong><span>أ. علاء محمد عبدالسميع</span> — <span>معلم الذكاء الاصطناعي والتكنولوجيا</span></strong></div>' +
        '</div>' +
        '<div class="auth-aside-foot"><span>© 2026 مدرسة محمد بن راشد</span> — <span>تحت إشراف الأستاذ أحمد المغاوري</span></div>' +
      '</aside>' +
      '<main class="auth-main">' +
        '<div class="auth-tools">' +
          '<button type="button" class="auth-tool" data-action="lang-toggle">' + icon('book', 15) + ' ' + (S.ui.lang === 'ar' ? 'English' : 'العربية') + '</button>' +
          '<button type="button" class="auth-tool" data-action="theme-toggle">' + icon('settings', 15) + ' ' + (S.ui.dark ? 'الوضع النهاري' : 'الوضع الليلي') + '</button>' +
        '</div>' +
        '<section class="auth-card">' +
          '<header class="auth-card-head">' +
            '<span class="auth-kicker">مرحباً بعودتك إلى منصة سلوكي</span>' +
            '<h2>الدخول للنظام</h2>' +
            '<p>اختر نوع الحساب وأدخل بياناتك للمتابعة</p>' +
          '</header>' +
          '<form data-form="login" novalidate>' +
            '<div class="field-title">نوع الحساب</div>' +
            '<div class="role-picker">' + loginRoles.map(function (r) {
              return '<button type="button" class="role-option ' + (S.ui.loginRole === r.id ? 'active' : '') + '" ' +
                'data-action="login-pick" data-role="' + r.id + '">' +
                '<span class="ro-ico">' + icon(r.icon, 20) + '</span>' +
                '<span class="ro-text"><strong>' + esc(r.name) + '</strong><small>' + esc(r.desc) + '</small></span>' +
                '<span class="ro-check">' + icon('check', 13) + '</span></button>';
            }).join('') + '</div>' +
            '<div class="role-guide" id="role-guide">' + esc(window.I18N.t(loginGuide(S.ui.loginRole), S.ui.lang)) + '</div>' +
            '<div class="staff-fields staff-only"' + (isPortal ? ' hidden' : '') + '>' +
              '<div class="field"><div class="input-head"><label for="login-email">البريد الوزاري أو اسم المستخدم</label>' +
              '<a class="forgot" data-action="forgot">نسيت كلمة المرور؟</a></div>' +
              '<div class="input-shell">' + icon('mail', 17) + '<input id="login-email" name="email" type="email" placeholder="name@moe.sch.ae" autocomplete="username" value="' + esc(savedId) + '" data-change="login-live"></div>' +
              '<div class="field-error" data-error-for="email"></div></div>' +
              '<div class="field"><div class="input-head"><label for="login-pass">كلمة المرور</label></div>' +
              '<div class="input-shell">' + icon('lock', 17) +
                '<input id="login-pass" name="password" type="password" placeholder="••••••••" autocomplete="current-password" data-change="login-live">' +
                '<button type="button" class="input-toggle" data-action="toggle-password" aria-label="إظهار كلمة المرور">' + icon('user', 16) + '</button></div>' +
              '<div class="field-error" data-error-for="password"></div></div>' +
              '<label class="remember-row"><input type="checkbox" name="remember"' + (remembered ? ' checked' : '') + '> تذكرني على هذا الجهاز</label>' +
            '</div>' +
            '<div class="portal-fields portal-only"' + (isPortal ? '' : ' hidden') + '>' +
              '<div class="field"><div class="input-head"><label for="login-student">رقم الطالب أو هاتف ولي الأمر</label></div>' +
              '<div class="input-shell">' + icon('key', 17) +
                '<input id="login-student" name="studentNo" type="text" placeholder="رقم الطالب أو 05xxxxxxxx" autocomplete="off" value="' + esc(savedId) + '" data-change="login-live"></div>' +
              '<div class="field-error" data-error-for="studentNo"></div>' +
              '<div class="hint-text parent-hint">' + esc(window.I18N.t('أدخل رقم الطالب المدرسي أو رقم هاتف ولي الأمر لعرض بيانات الطالب فقط.', S.ui.lang)) + '</div></div>' +
            '</div>' +
            '<button class="auth-submit" type="submit"><span>تسجيل الدخول</span>' + icon('check', 18) + '</button>' +
            '<p class="secure-line">' + icon('shield', 13) + '<span>بياناتك محمية واتصالك آمن</span> — <span>الدعم الفني</span>: ' + esc(S.state.settings.supportPhone || '0506502620') + '</p>' +
            '<button type="button" class="teacher-register" data-action="teacher-register">+ تسجيل معلم جديد بالبريد الوزاري</button>' +
          '</form>' +
        '</section>' +
        '<p class="auth-copy"><span>التصميم والتطوير</span>: <span>الأستاذ علاء محمد عبدالسميع</span> — <span>معلم الذكاء الاصطناعي والتكنولوجيا</span></p>' +
      '</main>' +
    '</div>';
    applyLangAndTheme();
  }

  function loginGuide(role) {
    const guides = {
      principal: 'مدير المدرسة: يسجل الدخول باسم المستخدم admin وكلمة المرور المخصصة له.',
      counselor: 'المرشد الأكاديمي: يسجل الدخول بالبريد الوزاري وكلمة المرور المخصصة له.',
      teacher: 'المعلمون والموظفون: يسجلون بالبريد الوزاري (moe.sch.ae). يمكن تسجيل معلم جديد من الرابط أدناه.',
      portal: 'الطالب أو ولي الأمر: يدخل برقم الطالب المدرسي أو رقم هاتف ولي الأمر لعرض بيانات الطالب فقط.'
    };
    return guides[role] || guides.teacher;
  }

  const FOOTER_AR = '<span>منصة سلوكي © 2026 — مدرسة محمد بن راشد للتعليم الثانوي بنين</span>' +
    '<span>تحت إشراف الأستاذ عبدالله عيسى (مدير المدرسة) والأستاذ أحمد المغاوري (المرشد الأكاديمي) — التصميم والتطوير: الأستاذ علاء محمد عبدالسميع، معلم الذكاء الاصطناعي والتكنولوجيا</span>';

  function renderFooter() {
    const footer = $('.app-footer');
    if (footer) footer.innerHTML = FOOTER_AR;
  }

  function applyLangAndTheme() {
    document.documentElement.lang = S.ui.lang;
    document.documentElement.dir = S.ui.lang === 'en' ? 'ltr' : 'rtl';
    document.body.classList.toggle('dark', !!S.ui.dark);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = S.ui.dark ? '#102033' : '#0d2b45';
    document.title = S.ui.lang === 'en' ? 'Sulouki | School Behavior Management' : 'سلوكي | منصة إدارة السلوك المدرسي';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = S.ui.lang === 'en'
      ? 'Sulouki — student behavior management at Mohammed Bin Rashid Secondary School for Boys.'
      : 'منصة سلوكي لإدارة سلوك الطلبة في مدرسة محمد بن راشد - الحلقة الثانية والثالثة بنين';
    renderFooter();
    if (window.I18N) {
      I18N.translate($('#login-screen'), S.ui.lang);
      I18N.translate($('#app'), S.ui.lang);
    }
  }

  function renderSidebar() {
    const u = S.currentUser();
    let html = '<div class="brand"><div class="brand-mark">س</div><div class="brand-text"><strong>سلوكي</strong><small>إدارة السلوك المدرسي</small></div>' +
      '<button class="sidebar-close" type="button" data-action="nav-close" aria-label="إغلاق القائمة">' + icon('x', 17) + '</button></div>';
    NAV.forEach(function (g) {
      const items = g.items.filter(allowed);
      if (!items.length) return;
      html += '<div class="nav-group"><div class="nav-label">' + esc(g.group) + '</div>' + items.map(function (it) {
        const n = it.badge ? badgeCount(it.badge) : 0;
        return '<button class="nav-item ' + (S.ui.view === it.id ? 'active' : '') + '" data-action="nav" data-view="' + it.id + '">' +
          icon(it.icon) + '<span>' + esc(it.label) + '</span>' + (n ? '<span class="count">' + n + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    });
    const portalStudent = S.ui.portalStudentId ? S.findStudent(S.ui.portalStudentId) : null;
    const displayName = u ? u.name : (portalStudent ? portalStudent.name : '');
    const passwordButton = (!isPortalRole(S.ui.role) && isDeveloper()) ?
      '<button class="btn btn-sm" data-action="change-password" style="flex:1">' + icon('key', 13) + ' كلمة المرور</button>' : '';
    html += '<div class="sidebar-user"><strong>' + esc(displayName) + '</strong><span>' + esc(roleName()) + '</span>' +
      '<div style="margin-top:8px;display:flex;gap:6px">' + passwordButton +
      '<button class="btn btn-sm" data-action="logout" style="flex:1">' + icon('logout', 13) + ' تسجيل الخروج</button></div></div>' +
      '<div class="sidebar-foot">تصميم وتطوير: أ. علاء محمد عبدالسميع — معلم الذكاء الاصطناعي والتكنولوجيا</div>';
    $('#sidebar').innerHTML = html;
  }

  /* ---------- التنقل السريع على الموبايل ---------- */
  const TAB_LABELS = {
    dashboard: 'الرئيسية',
    students: 'الطلاب',
    newViolation: 'مخالفة',
    records: 'السجلات',
    positive: 'إيجابي',
    leaderboard: 'الشرف',
    portal: 'البوابة',
    regulation: 'اللائحة',
    approvals: 'الاعتماد',
    cases: 'دراسة حالة',
    notifications: 'الإشعارات'
  };

  function tabItems() {
    const pick = function (ids) {
      return ids.map(function (id) { return flat.find(function (x) { return x.id === id; }); })
        .filter(function (x) { return x && allowed(x); });
    };
    if (isPortalRole(S.ui.role)) return pick(['portal', 'leaderboard', 'regulation']);
    if (S.ui.role === 'teacher') return pick(['newViolation', 'positive', 'records', 'leaderboard']);
    return pick(['dashboard', 'students', 'newViolation', 'records']);
  }

  function renderTabbar() {
    const el = $('#tabbar');
    if (!el) return;
    const items = tabItems();
    const currentOnTab = items.some(function (it) { return it.id === S.ui.view; });
    el.style.gridTemplateColumns = 'repeat(' + (items.length + 1) + ', minmax(0, 1fr))';
    el.innerHTML = items.map(function (it) {
      const n = it.badge ? badgeCount(it.badge) : 0;
      const label = TAB_LABELS[it.id] || it.label;
      return '<button class="tab-item ' + (S.ui.view === it.id ? 'active' : '') + '" type="button" data-action="nav" data-view="' + it.id + '">' +
        icon(it.icon, 21) + '<span>' + esc(label) + '</span>' + (n ? '<span class="count">' + n + '</span>' : '') + '</button>';
    }).join('') +
      '<button class="tab-item ' + (currentOnTab ? '' : 'active') + '" type="button" data-action="nav-more" aria-label="كل الصفحات">' +
      icon('more', 21) + '<span>المزيد</span></button>';
  }

  function renderTopbar() {
    const item = flat.find(function (x) { return x.id === S.ui.view; }) || flat[0];
    $('#topbar').innerHTML = '<button class="btn btn-sm nav-toggle" type="button" data-action="nav-toggle" aria-label="فتح القائمة">' + icon('menu', 16) + '</button>' +
      '<h2>' + esc(item ? item.label : 'سلوكي') + '</h2>' +
      '<span class="crumb"><span>الرئيسية /</span> <span>' + esc(item ? item.label : '') + '</span></span><div class="topbar-spacer"></div>' +
      '<span class="top-chip credit-chip">إشراف: أ. عبدالله عيسى / أ. أحمد المغاوري — تصميم: أ. علاء عبدالسميع</span>' +
      '<span class="top-chip">' + esc(roleName()) + '</span>' +
      '<span class="top-chip gold">' + esc(S.state.settings.year) + '</span>' +
      '<button class="btn btn-sm" data-action="lang-toggle">' + (S.ui.lang === 'ar' ? 'EN' : 'ع') + '</button>' +
      '<button class="btn btn-sm" data-action="theme-toggle">' + icon('settings', 13) + '</button>';
  }

  function render() {
    if (!S.ui.logged) return;
    S.ui.view = canonicalView(S.ui.view);
    const current = flat.find(function (x) { return x.id === S.ui.view; });
    if (!current || !allowed(current)) S.ui.view = defaultView(S.ui.role);
    $('#login-screen').style.display = 'none';
    $('#app').hidden = false;
    renderSidebar();
    renderTopbar();
    renderTabbar();
    const fn = S.views[S.ui.view] || S.views.dashboard;
    try { $('#view').innerHTML = fn(); }
    catch (e) {
      $('#view').innerHTML = '<div class="card"><div class="empty"><span class="big">!</span>تعذر عرض هذه الصفحة: ' + esc(e.message) + '</div></div>';
    }
    S.labelTables($('#view'));
    applyLangAndTheme();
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
      return [S.fmtDate(r.date), r.term || S.termForDate(r.date), r.time, st.name, st.className, r.type === 'violation' ? 'مخالفة' : 'إيجابي',
        r.type === 'violation' ? R.degrees[r.degree].title : '', r.itemText, r.points, r.teacher, r.notified ? 'نعم' : 'لا', r.approved ? 'نعم' : 'لا'];
    });
    S.download('سجلات_سلوكي_' + S.today() + '.csv', S.toCSV(['التاريخ', 'الفصل الدراسي', 'الوقت', 'الطالب', 'الصف', 'النوع', 'الدرجة', 'البند', 'النقاط', 'المسجل', 'تم الإخطار', 'معتمد'], rows), 'text/csv;charset=utf-8');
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
  function exportExcel() {
    const headers = ['الرقم المدرسي', 'الاسم', 'الاسم الإنجليزي', 'الصف / الشعبة', 'رصيد السلوك', 'المخالفات', 'النقاط الإيجابية', 'هاتف ولي الأمر', 'هاتف الطالب', 'الجنسية'];
    const rows = S.scopedStudents().map(function (s) {
      const c = S.counts(s.id);
      return [s.studentNo, s.name, s.nameEn || '', S.classLabel(s.className), s.balance, c.violations, c.points, s.parentPhone || '', s.studentPhone || '', s.nationality || ''];
    });
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><table border="1">' +
      '<tr>' + headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</table></body></html>';
    S.download('طلاب_سلوكي_' + S.today() + '.xls', html, 'application/vnd.ms-excel;charset=utf-8');
    S.toast('تم تصدير ملف Excel');
  }
  function exportPDF() {
    const rows = S.scopedStudents().slice().sort(function (a, b) { return String(a.className).localeCompare(String(b.className)); });
    const html = S.printDocWrap('<h1>كشف أسماء الطلاب — ' + esc(S.state.settings.school) + '</h1>' +
      '<p style="text-align:center">العام الدراسي ' + esc(S.state.settings.year) + ' — إجمالي الطلاب: ' + rows.length + '</p>' +
      '<table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr><th>م</th><th>الطالب</th><th>الصف / الشعبة</th><th>الرقم المدرسي</th><th>الرصيد</th></tr></thead><tbody>' +
      rows.map(function (s, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td>' + esc(S.classLabel(s.className)) + '</td><td>' + esc(s.studentNo) + '</td><td>' + s.balance + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p style="margin-top:30px;text-align:center;font-size:11px">تصميم وتطوير: أ. علاء محمد عبدالسميع — معلم الذكاء الاصطناعي والتكنولوجيا</p>');
    S.printWindow(html);
    S.toast('افتح نافذة الطباعة واختر "حفظ كملف PDF"');
  }

  function parseSchoolCSV(text) {
    const lines = String(text || '').replace(/^\ufeff/, '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    const parse = function (line) {
      if (line.length > 1 && line.charAt(0) === '"' && line.charAt(line.length - 1) === '"') line = line.slice(1, -1);
      return line.split(',');
    };
    const rows = lines.map(parse);
    const head = rows[0] || [];
    const idx = function (names) {
      for (let i = 0; i < names.length; i++) { const p = head.indexOf(names[i]); if (p >= 0) return p; }
      return -1;
    };
    const iNo = idx(['رقم_الطالب', 'رقم الطالب', 'studentNo']);
    const iName = idx(['إسم_الطالب', 'اسم الطالب', 'name']);
    const iEn = idx(['Name_En', 'nameEn']);
    const iGrade = idx(['الصف', 'grade']);
    const iSec = idx(['الشعبة', 'section']);
    const iId = idx(['الهوية', 'emiratesId']);
    const iParent = idx(['هاتف_ولي_الأمر', 'parentPhone']);
    const iStPhone = idx(['هاتف_الطالب', 'studentPhone']);
    const iNat = idx(['الجنسية', 'nationality']);
    if (iNo < 0) throw new Error('لم يتم العثور على عمود رقم الطالب');
    const students = [];
    const classes = {};
    rows.slice(1).forEach(function (r) {
      const no = String(r[iNo] || '').trim();
      if (!no) return;
      const grade = iGrade >= 0 ? String(r[iGrade] || '').trim() : '';
      const sec = iSec >= 0 ? String(r[iSec] || '').trim() : '';
      if (sec) classes[sec] = sec;
      students.push({
        studentNo: no,
        name: iName >= 0 ? String(r[iName] || '').trim() : no,
        nameEn: iEn >= 0 ? String(r[iEn] || '').trim() : '',
        className: sec,
        gradeAr: grade,
        emiratesId: iId >= 0 ? String(r[iId] || '').trim() : '',
        parentPhone: iParent >= 0 ? String(r[iParent] || '').trim() : '',
        studentPhone: iStPhone >= 0 ? String(r[iStPhone] || '').trim() : '',
        nationality: iNat >= 0 ? String(r[iNat] || '').trim() : ''
      });
    });
    return { students: students, classes: Object.keys(classes) };
  }

  /* ---------- الأحداث: النقر ---------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;

    if (a === 'login-pick') {
      S.ui.loginRole = el.dataset.role;
      renderLogin();
      return;
    }
    if (a === 'lang-toggle') {
      const wasModalOpen = !$('#modal-root').hidden;
      if (wasModalOpen) S.closeModal();
      S.ui.lang = S.ui.lang === 'ar' ? 'en' : 'ar';
      S.state.lang = S.ui.lang; S.saveState();
      if (S.ui.logged) render(); else renderLogin();
      applyLangAndTheme();
      if (wasModalOpen) {
        S.rerenderModal();
        if (window.I18N) I18N.translate($('#modal-root'), S.ui.lang);
      }
      return;
    }
    if (a === 'theme-toggle') {
      S.ui.dark = !S.ui.dark;
      S.state.dark = S.ui.dark; S.saveState();
      applyLangAndTheme();
      if (S.ui.logged) { render(); } else { renderLogin(); }
      return;
    }
    if (a === 'toggle-password') {
      const shell = el.closest ? el.closest('.input-shell') : null;
      const input = (shell && shell.querySelector('input')) || $('#login-pass');
      const btn = el;
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
      btn.classList.toggle('visible', show);
      return;
    }
    if (a === 'forgot') { openForgotModal(); return; }
    if (a === 'login-mini') { openParentHelpModal(); return; }
    if (a === 'teacher-register') { openTeacherRegisterModal(); return; }
    if (a === 'change-password') { if (isDeveloper()) openChangePasswordModal(); else S.toast('إعادة تعيين كلمة المرور من صلاحية المطوّر فقط', 'error'); return; }
    if (a === 'edit-parent-phone') { if (isDeveloper()) openParentPhoneModal(id); else S.toast('هذه الصلاحية للمطوّر فقط', 'error'); return; }
    if (a === 'import-data') { openImportModal(); return; }
    if (a === 'logout') {
      if (S.cloud && S.cloud.enabled) S.cloud.signOut();
      S.ui.logged = false; S.ui.userId = null; S.ui.portalStudentId = null; S.ui.view = 'dashboard';
      renderLogin(); return;
    }
    if (a === 'nav-toggle') { document.body.classList.toggle('nav-open'); return; }
    if (a === 'nav-close') { document.body.classList.remove('nav-open'); return; }
    if (a === 'nav-more') { document.body.classList.add('nav-open'); return; }
    if (a === 'nav') {
      S.closeModal();
      const target = flat.find(function (x) { return x.id === canonicalView(el.dataset.view); });
      if (!target || !allowed(target)) { S.toast('هذه الصفحة غير متاحة لحسابك', 'error'); return; }
      document.body.classList.remove('nav-open');
      S.ui.view = canonicalView(el.dataset.view);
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
    if (a === 'add-student') { if (isDeveloper()) S.modals.studentForm(); else S.toast('هذه الصلاحية للمطوّر فقط', 'error'); return; }
    if (a === 'edit-student') { if (isDeveloper()) S.modals.studentForm(id); else S.toast('هذه الصلاحية للمطوّر فقط', 'error'); return; }
    if (a === 'delete-student') { if (isDeveloper()) S.modals.confirmDelete(id); else S.toast('هذه الصلاحية للمطوّر فقط', 'error'); return; }
    if (a === 'confirm-delete-student') {
      if (!isDeveloper()) { S.toast('هذه الصلاحية للمطوّر فقط', 'error'); return; }
      S.state.students = S.state.students.filter(function (s) { return s.id !== id; });
      S.state.records = S.state.records.filter(function (r) { return r.studentId !== id; });
      S.state.notifications = S.state.notifications.filter(function (n) { return n.studentId !== id; });
      S.state.cases = S.state.cases.filter(function (c) { return c.studentId !== id; });
      S.saveState(); S.closeModal(); render(); S.toast('تم حذف الطالب وسجلاته');
      return;
    }
    if (a === 'view-file') { S.modals.studentFile(id); return; }
    if (a === 'record-detail') { S.modals.recordDetail(id); return; }
    if (a === 'delete-record') {
      if (!canManageRecordDecisions()) { S.toast('هذا القرار غير متاح لحسابك', 'error'); return; }
      S.modals.confirmRecordDelete(id); return;
    }
    if (a === 'decision-log') {
      if (!canManageRecordDecisions()) { S.toast('هذا القرار غير متاح لحسابك', 'error'); return; }
      S.modals.decisionLog(); return;
    }
    if (a === 'print-decision-log') {
      if (!canManageRecordDecisions()) { S.toast('هذا القرار غير متاح لحسابك', 'error'); return; }
      S.docs.decisionLog(); return;
    }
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
    if (a === 'export-excel') { exportExcel(); return; }
    if (a === 'export-pdf') { exportPDF(); return; }
    if (a === 'export-json') { exportJSON(); return; }
    if (a === 'import-json') { S.modals.importForm(); return; }
    if (a === 'reset-data') { S.modals.confirmReset(); return; }
    if (a === 'recover-previous') { S.modals.confirmRecover(); return; }
    if (a === 'delete-user') {
      if (!(S.cloud && S.cloud.enabled && S.cloud.status && S.cloud.status().developer)) {
        S.toast('حذف الحسابات من صلاحية المطوّر فقط', 'error'); return;
      }
      openDeleteUserModal(el.dataset.email || '', el.dataset.name || '');
      return;
    }
    if (a === 'admin-password') {
      if (!(S.cloud && S.cloud.enabled && S.cloud.status && S.cloud.status().developer)) {
        S.toast('تغيير كلمات مرور المستخدمين من صلاحية المطوّر فقط', 'error'); return;
      }
      openAdminPasswordModal(el.dataset.email || '', el.dataset.name || '');
      return;
    }
    if (a === 'confirm-recover') {
      const res = S.recoverPrevious();
      S.closeModal();
      if (!res.ok) { S.toast(res.msg, 'error'); return; }
      S.ui.view = 'settings'; render();
      S.toast('تمت استعادة ' + res.records + ' سجل من النسخة السابقة', 'success');
      return;
    }
    if (a === 'confirm-reset') {
      const fresh = S.seedState();
      fresh.lang = S.ui.lang; fresh.dark = S.ui.dark;
      S.setState(fresh); S.closeModal(); S.ui.view = 'dashboard'; render();
      S.toast(window.I18N.t('تمت إعادة الضبط', S.ui.lang), 'success');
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
    if (k === 'student-class') { captureDraft(); S.ui.draft.studentClass = el.value; render(); return; }
    if (k === 'positive-category') { captureDraft(); S.ui.draft.category = el.value; S.ui.draft.positiveIndex = 0; render(); return; }
    if (k === 'portal-student') { S.ui.portalStudentId = el.value; render(); return; }
    if (k === 'violation-class' || k === 'positive-class') {
      captureDraft(); S.ui.draft.filterClass = el.value; S.ui.draft.studentId = ''; render(); return;
    }
    if (k === 'login-live') { validateLoginField(el); return; }
    if (k === 'register-live') { validateRegisterField(el); return; }
  });

  document.addEventListener('input', function (e) {
    const el = e.target.closest('[data-change]');
    if (!el) return;
    if (el.dataset.change === 'login-live') validateLoginField(el);
    if (el.dataset.change === 'register-live') validateRegisterField(el);
  });

  function setFieldError(input, message) {
    const box = input && input.parentNode && input.parentNode.parentNode
      ? input.parentNode.parentNode.querySelector('[data-error-for="' + input.name + '"]') : null;
    if (box) box.textContent = message ? window.I18N.t(message, S.ui.lang) : '';
    if (input) input.classList.toggle('invalid', !!message);
  }

  function validateLoginField(input) {
    const v = String(input.value || '').trim();
    if (!v) { setFieldError(input, ''); return; }
    if (input.name === 'email') {
      const ok = S.ui.loginRole !== 'teacher' || /@/.test(v);
      setFieldError(input, ok ? '' : 'أدخل بريداً وزارياً صحيحاً');
    } else if (input.name === 'studentNo') {
      const found = S.findStudentByIdentifier(v, true);
      setFieldError(input, found ? '' : 'الرقم غير موجود');
    } else setFieldError(input, '');
  }

  function passwordScore(v) {
    let s = 0;
    if (String(v).length >= 6) s++;
    if (/[A-Za-z]/.test(v) && /\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v) || String(v).length >= 10) s++;
    return s;
  }

  function validateRegisterField(input) {
    const v = String(input.value || '').trim();
    if (input.name === 'regEmail' && v) {
      setFieldError(input, S.isOfficialEmail(v) ? '' : 'استخدم البريد الوزاري المؤسسي — البريدات المجانية غير مسموحة');
    }
    if (input.name === 'regPassword' || input.name === 'regConfirm') {
      const form = input.closest('form');
      const pass = form && form.querySelector('[name="regPassword"]');
      const confirm = form && form.querySelector('[name="regConfirm"]');
      const bar = form && form.querySelector('.strength-fill');
      const label = form && form.querySelector('.strength-label');
      const score = passwordScore(pass ? pass.value : '');
      if (bar) { bar.style.width = (score * 33.3) + '%'; bar.className = 'strength-fill s' + score; }
      if (label) label.textContent = score >= 3 ? 'قوي' : (score === 2 ? 'متوسط' : (score === 1 ? 'ضعيف' : '—'));
      if (input.name === 'regConfirm' && confirm && pass && confirm.value && confirm.value !== pass.value) {
        setFieldError(input, 'كلمتا المرور غير متطابقتين');
      } else setFieldError(input, '');
    }
  }

  /* ---------- الأحداث: النماذج ---------- */
  document.addEventListener('submit', function (e) {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    const form = f.dataset.form;
    const fd = new FormData(f);
    const get = function (k) { return String(fd.get(k) == null ? '' : fd.get(k)).trim(); };

    if (form === 'login') {
      const role = isPortalRole(S.ui.loginRole) ? 'portal' : (S.ui.loginRole || 'teacher');
      const identifier = role === 'portal' ? get('studentNo') : get('email');
      /* البوابة تعتمد على رقم الطالب/هاتف ولي الأمر فقط؛ كلمة المرور الافتراضية تُستخدم داخلياً */
      const password = role === 'portal' ? 'alaa1234' : get('password');
      const rememberEl = f.querySelector('[name="remember"]');
      const remember = !!(rememberEl && rememberEl.checked);
      const btn = f.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      const finish = function (result) {
        if (btn) btn.disabled = false;
        if (!result.ok) { S.toast(result.msg, 'error'); return; }
        try {
          if (remember) localStorage.setItem('sulouki_remember', JSON.stringify({ role: role, identifier: identifier }));
          else localStorage.removeItem('sulouki_remember');
        } catch (e) { /* تخزين غير متاح */ }
        S.ui.role = role;
        S.ui.userId = result.user ? result.user.id : null;
        S.ui.portalStudentId = result.studentId || null;
        S.ui.view = defaultView(role);
        S.ui.logged = true;
        render();
        S.toast(S.cloud && S.cloud.enabled ? 'تم تسجيل الدخول ومزامنة البيانات' : 'تم تسجيل الدخول بنجاح', 'success');
      };
      if (S.cloud && S.cloud.enabled) {
        S.cloud.signIn(role, identifier, password).then(finish).catch(function (e) {
          if (btn) btn.disabled = false;
          S.toast('تعذر تسجيل الدخول: ' + String(e.message || e), 'error');
        });
      } else {
        finish(S.authenticate(role, identifier, password));
      }
      return;
    }

    if (form === 'teacherRegister') {
      const payload = { name: get('regName'), email: get('regEmail'), password: get('regPassword'), phone: get('regPhone') };
      const apply = function (result) {
        if (!result.ok) { S.toast(result.msg, 'error'); return; }
        S.closeModal();
        S.ui.loginRole = 'teacher';
        renderLogin();
        S.toast('تم إنشاء حسابك. سجل الدخول بالبريد الوزاري وكلمة المرور', 'success');
      };
      if (S.cloud && S.cloud.enabled) {
        S.cloud.registerTeacher(payload).then(apply).catch(function (e) { S.toast(String(e.message || e), 'error'); });
      } else apply(S.registerTeacher(payload));
      return;
    }

    if (form === 'confirmDeleteUser') {
      const email = get('email');
      const apply = function (result) {
        if (!result.ok) { S.toast(result.msg, 'error'); return; }
        S.closeModal();
        S.toast(result.msg, 'success');
        render();
      };
      if (S.cloud && S.cloud.enabled && S.cloud.deleteUser) {
        S.cloud.deleteUser(email).then(apply).catch(function (e) { S.toast(String(e.message || e), 'error'); });
      } else apply({ ok: false, msg: 'حذف الحسابات متاح فقط في الوضع السحابي' });
      return;
    }

    if (form === 'adminSetPassword') {
      const email = get('adminEmail');
      const next = get('adminNewPassword');
      const confirm = get('adminConfirmPassword');
      if (next.length < 6) { S.toast('كلمة المرور يجب ألا تقل عن 6 أحرف', 'error'); return; }
      if (next !== confirm) { S.toast('تأكيد كلمة المرور غير مطابق', 'error'); return; }
      const apply = function (result) {
        if (!result.ok) { S.toast(result.msg, 'error'); return; }
        S.closeModal();
        S.toast(result.msg + ' — أبلغ المعلم بالكلمة الجديدة', 'success');
      };
      if (S.cloud && S.cloud.enabled && S.cloud.adminSetPassword) {
        S.cloud.adminSetPassword(email, next).then(apply).catch(function (e) { S.toast(String(e.message || e), 'error'); });
      } else apply({ ok: false, msg: 'تغيير كلمات مرور المستخدمين متاح فقط في الوضع السحابي' });
      return;
    }

    if (form === 'changePassword') {
      const payload = { userId: S.ui.userId, current: get('currentPassword'), next: get('newPassword') };
      const apply = function (result) {
        if (!result.ok) { S.toast(result.msg, 'error'); return; }
        S.closeModal();
        S.toast(result.msg, 'success');
      };
      if (S.cloud && S.cloud.enabled) {
        S.cloud.changePassword(payload.userId, payload.current, payload.next).then(apply).catch(function (e) { S.toast(String(e.message || e), 'error'); });
      } else apply(S.changePassword(payload.userId, payload.current, payload.next));
      return;
    }

    if (form === 'parentPhone') {
      const st = S.findStudent(f.dataset.id);
      if (!st) { S.toast('الطالب غير موجود', 'error'); return; }
      st.parentPhone = get('parentPhone');
      st.parentName = get('parentName') || st.parentName;
      st.studentPhone = get('studentPhone') || st.studentPhone;
      S.saveState(); S.closeModal(); render();
      S.toast('تم تحديث بيانات التواصل مع ولي الأمر', 'success');
      return;
    }

    if (form === 'record-delete') {
      if (!canManageRecordDecisions()) { S.toast('هذا القرار غير متاح لحسابك', 'error'); return; }
      const rec = S.state.records.find(function (x) { return x.id === f.dataset.id && x.type === 'violation'; });
      if (!rec) { S.toast('المخالفة غير موجودة', 'error'); return; }
      const reason = get('reason');
      if (!reason) { S.toast('يرجى كتابة سبب الحذف ورد النقاط', 'error'); return; }
      const st = S.findStudent(rec.studentId);
      const before = st ? st.balance : null;
      const after = S.projectedBalanceWithout(rec);
      const actor = S.currentUser() || {};
      const decidedAt = new Date().toISOString();
      S.state.decisionLog.unshift({
        id: S.uid('dec'), action: 'حذف مخالفة ورد نقاط', recordId: rec.id,
        studentId: rec.studentId, studentName: st ? st.name : '', className: st ? st.className : '',
        itemText: rec.itemText, degree: rec.degree, points: Number(rec.points) || 0,
        recordedBy: rec.teacher, recordedAt: rec.date + (rec.time ? ' ' + rec.time : ''),
        actorId: actor.id || null, actorName: actor.name || '—', actorRole: decisionActorRole(),
        reason: reason, balanceBefore: before, balanceAfter: after, decidedAt: decidedAt
      });
      S.state.cases.forEach(function (c) {
        if (Array.isArray(c.recordIds) && c.recordIds.indexOf(rec.id) >= 0) {
          c.recordIds = c.recordIds.filter(function (rid) { return rid !== rec.id; });
          const note = 'حُذفت المخالفة ورُدّت النقاط بقرار ' + (actor.name || 'إدارة المدرسة') + ': ' + reason;
          c.notes = c.notes ? c.notes + '\n' + note : note;
        }
      });
      S.state.records = S.state.records.filter(function (x) { return x.id !== rec.id; });
      S.state.notifications = S.state.notifications.filter(function (n) { return n.recordId !== rec.id; });
      S.recalcAll(); S.saveState(); S.closeModal(); render();
      S.toast('تم حذف المخالفة ورد النقاط للطالب', 'success');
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
      const date = get('date') || S.today();
      const rec = {
        id: S.uid('rec'), studentId: st.id, type: 'violation', degree: deg, itemText: item,
        points: R.degrees[deg].points, date: date, term: get('term') || S.termForDate(date),
        time: get('time') || S.nowTime(),
        teacher: get('teacher') || S.currentUser().name, note: get('note'), notified: false,
        created_by: S.ui.userId || null,
        approved: deg <= 2, escalated: false, createdAt: new Date().toISOString()
      };
      S.state.records.push(rec);
      const cse = S.checkEscalation(rec);
      S.recalcBalance(st); S.saveState();
      S.ui.draft = { degree: String(deg), studentId: st.id, teacher: rec.teacher, term: rec.term, date: rec.date };
      render();
      S.toast('تم تسجيل المخالفة وخصم ' + rec.points + ' درجة' + (cse ? ' — فُتحت دراسة حالة' : ''), 'success');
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
      const date = get('date') || S.today();
      const term = get('term') || S.termForDate(date);
      S.state.records.push({
        id: S.uid('rec'), studentId: st.id, type: 'positive', degree: 0, itemText: item,
        points: pts, date: date, term: term, time: S.nowTime(),
        teacher: get('teacher') || S.currentUser().name, note: get('note'),
        created_by: S.ui.userId || null,
        notified: false, approved: true, escalated: false, createdAt: new Date().toISOString()
      });
      S.recalcBalance(st); S.saveState();
      S.ui.draft = { category: cat, studentId: st.id, teacher: get('teacher'), term: term, date: date };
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
      ['school', 'year', 'principal', 'counselor', 'counselorPhone', 'supportPhone', 'whatsapp', 'sms'].forEach(function (k) { if (get(k)) s[k] = get(k); });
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

    if (form === 'importData') {
      const file = fd.get('file');
      if (!file || !file.name) { S.toast('يرجى اختيار ملف', 'error'); return; }
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const text = String(reader.result || '').replace(/^\ufeff/, '');
          const payload = /\.json$/i.test(file.name) ? JSON.parse(text) : parseSchoolCSV(text);
          const added = S.applyImported(payload);
          S.closeModal(); render();
          S.toast('تم الاستيراد: ' + added.students + ' طالب، ' + added.staff + ' موظف، ' + added.classes + ' فصل', 'success');
        } catch (err) { S.toast('تعذر استيراد الملف: ' + err.message, 'error'); }
      };
      reader.readAsText(file, 'utf-8');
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
          const normalized = typeof S.migrate === 'function' ? S.migrate(obj) : obj;
          normalized.settings = Object.assign(S.defaultState().settings, normalized.settings || {});
          S.setState(normalized); S.closeModal(); S.ui.view = 'dashboard'; render();
          S.toast('تمت استعادة النسخة الاحتياطية', 'success');
        } catch (err) { S.toast('تعذرت قراءة الملف: ' + err.message, 'error'); }
      };
      reader.readAsText(file);
      return;
    }
  });

  function openTeacherRegisterModal() {
    S.openModal('تسجيل معلم جديد',
      '<div class="inline-note">استخدم بريدك الوزاري الرسمي (@moe.sch.ae). البريدات المجانية مثل Gmail وYahoo غير مسموحة.</div>' +
      '<form data-form="teacherRegister" novalidate>' +
      '<div class="form-row"><div><label class="field-label">اسم المعلم</label><input name="regName" type="text" placeholder="الاسم الكامل" data-change="register-live"></div>' +
      '<div><label class="field-label">رقم الهاتف</label><input name="regPhone" type="tel" placeholder="05xxxxxxxx"></div></div>' +
      '<div class="field"><label class="field-label">البريد الوزاري</label><input name="regEmail" type="email" placeholder="name@moe.sch.ae" data-change="register-live">' +
      '<div class="field-error" data-error-for="regEmail"></div></div>' +
      '<div class="form-row"><div><label class="field-label">كلمة المرور</label><input name="regPassword" type="password" value="alaa1234" data-change="register-live">' +
      '<div class="strength"><div class="strength-track"><i class="strength-fill s0"></i></div><span class="strength-label">—</span></div></div>' +
      '<div><label class="field-label">تأكيد كلمة المرور</label><input name="regConfirm" type="password" value="alaa1234" data-change="register-live">' +
      '<div class="field-error" data-error-for="regConfirm"></div></div></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">Create account / إنشاء الحساب</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  function openForgotModal() {
    S.openModal('استعادة كلمة المرور',
      '<p>لأسباب أمنية، تتم إعادة تعيين كلمة المرور من قبل المطوّر فقط، ولا يستطيع المدير أو المرشد الأكاديمي القيام بذلك.</p>' +
      '<div class="inline-note warn">تواصل مع المطوّر أ. علاء محمد عبدالسميع: 0507199534، أو الدعم الفني: 0506502620.</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="button" data-action="close-modal">حسناً</button></div>');
  }

  function openParentHelpModal() {
    S.openModal('دليل ولي الأمر',
      '<p>لا يلزم إنشاء حساب منفصل لولي الأمر. اختر «ولي أمر» ثم أدخل <strong>الرقم المدرسي للابن</strong> كما يظهر في كشف الطلاب.</p>' +
      '<div class="inline-note">لتعديل رقم الهاتف أو إضافته، يرجى التواصل مع المطوّر من شاشة إدارة الطلاب.</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="button" data-action="close-modal">حسناً</button></div>');
  }

  function openDeleteUserModal(email, name) {
    S.openModal('حذف حساب مستخدم نهائياً',
      '<form data-form="confirmDeleteUser">' +
      '<input type="hidden" name="email" value="' + esc(email) + '">' +
      '<p>ستتم إزالة الحساب التالي من نظام الدخول وقاعدة البيانات بشكل نهائي:</p>' +
      '<div class="inline-note danger"><strong>' + esc(name || '—') + '</strong><br><span dir="ltr">' + esc(email) + '</span></div>' +
      '<div class="inline-note warn">لا يمكن التراجع عن هذا الإجراء. ستبقى السجلات الخاصة بهذا المستخدم محفوظة، لكنه لن يستطيع الدخول مجدداً. سيُدوَّن الحذف في سجل التدقيق.</div>' +
      '<div class="form-actions"><button class="btn btn-danger" type="submit">تأكيد الحذف النهائي</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  function openAdminPasswordModal(email, name) {
    S.openModal('تغيير كلمة مرور مستخدم',
      '<form data-form="adminSetPassword" novalidate>' +
      '<input type="hidden" name="adminEmail" value="' + esc(email) + '">' +
      '<p>سيتم تغيير كلمة مرور الحساب التالي فوراً:</p>' +
      '<div class="inline-note"><strong>' + esc(name || '—') + '</strong><br><span dir="ltr">' + esc(email) + '</span></div>' +
      '<div class="field"><label class="field-label">كلمة المرور الجديدة</label><input name="adminNewPassword" type="password" placeholder="6 أحرف على الأقل"></div>' +
      '<div class="field"><label class="field-label">تأكيد كلمة المرور</label><input name="adminConfirmPassword" type="password" placeholder="أعد كتابة كلمة المرور"></div>' +
      '<div class="inline-note warn">كلمات المرور مخزّنة كتجزئة في Supabase ولا يمكن عرضها، لكن يمكنك تعيين كلمة جديدة هنا في أي وقت. سيُدوَّن التغيير في سجل التدقيق.</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">تغيير كلمة المرور</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  function openChangePasswordModal() {
    S.openModal('تغيير كلمة المرور',
      '<form data-form="changePassword" novalidate>' +
      '<div class="field"><label class="field-label">كلمة المرور الحالية</label><input name="currentPassword" type="password" placeholder="••••••••"></div>' +
      '<div class="field"><label class="field-label">كلمة المرور الجديدة</label><input name="newPassword" type="password" placeholder="6 أحرف على الأقل"></div>' +
      '<div class="inline-note warn">احتفظ بكلمة المرور الجديدة ولا تشاركها مع أي شخص.</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">حفظ كلمة المرور</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  function openParentPhoneModal(studentId) {
    const st = S.findStudent(studentId);
    if (!st) { S.toast('يرجى اختيار الطالب أولاً', 'error'); return; }
    S.openModal('بيانات التواصل مع ولي الأمر — ' + esc(st.name),
      '<form data-form="parentPhone" data-id="' + esc(st.id) + '">' +
      '<div class="form-row"><div><label class="field-label">اسم ولي الأمر</label><input name="parentName" value="' + esc(st.parentName || '') + '"></div>' +
      '<div><label class="field-label">هاتف ولي الأمر</label><input name="parentPhone" value="' + esc(st.parentPhone || '') + '" placeholder="05xxxxxxxx"></div></div>' +
      '<div class="field"><label class="field-label">هاتف الطالب</label><input name="studentPhone" value="' + esc(st.studentPhone || '') + '"></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">حفظ البيانات</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  function parseSimpleCSV(text) {
    return String(text || '').split(/\r?\n/).map(function (line) {
      line = line.trim();
      if (!line) return null;
      if (line[0] === '"' && line[line.length - 1] === '"') line = line.slice(1, -1);
      return line.split(',');
    }).filter(Boolean);
  }

  function openImportModal() {
    S.openModal('استيراد بيانات حقيقية',
      '<div class="inline-note">يدعم الملفات: CSV للطلاب، أو JSON يحتوي على students / staff / classes. سيتم تجاهل السجلات المكررة.</div>' +
      '<form data-form="importData">' +
      '<div class="field"><label class="field-label">ملف البيانات</label><input name="file" type="file" accept=".csv,.json,text/csv,application/json"></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">استيراد</button>' +
      '<button class="btn" type="button" data-action="close-modal">إلغاء</button></div></form>');
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.body.classList.contains('nav-open')) { document.body.classList.remove('nav-open'); return; }
      S.closeModal();
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 800) document.body.classList.remove('nav-open');
  });

  /* ---------- التهيئة ---------- */
  function boot() {
    if (S.cloud && S.cloud.enabled && S.cloud.restore) {
      S.cloud.restore().then(function (r) {
        if (r.ok) {
          S.ui.role = r.role;
          S.ui.userId = r.userId;
          S.ui.portalStudentId = r.studentId || null;
          S.ui.view = defaultView(r.role);
          S.ui.logged = true;
          render();
          S.toast('تم استعادة الجلسة ومزامنة البيانات', 'success');
          return;
        }
        renderLogin();
      }).catch(function () { renderLogin(); });
      return;
    }
    renderLogin();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.addEventListener('sulouki:remote-update', function () {
    if (S.ui.logged) render();
  });

  /* تنبيه مبكر إذا فقدت السجلات أو تعذرت قراءة التخزين */
  setTimeout(function () {
    if (typeof S.storageInfo !== 'function') return;
    const info = S.storageInfo();
    if (info.loadIssue) S.toast(info.loadIssue, 'error');
    else if (!info.records && info.prev && info.prev.records) {
      S.toast('لا توجد سجلات حالياً، لكن نسخة سابقة تحتوي على ' + info.prev.records + ' سجل — يمكن استعادتها من الإعدادات', 'error');
    }
  }, 900);
})();
