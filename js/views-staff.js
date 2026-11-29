/* ============================================================
   سلوكي - واجهات الطاقم: لوحة التحكم، الطلاب، التسجيل، السجلات،
   الحالات، الإشعارات، لوحة الشرف، التقارير، الاعتمادات
   ============================================================ */
(function () {
  'use strict';
  const S = window.S, R = S.R, esc = S.esc, icon = S.icon, fmt = S.fmtDate;
  S.views = S.views || {};
  const v = S.views;

  const head = function (title, sub, actions, accent) {
    return '<div class="page-head ' + (accent || '') + '"><div><h1>' + title + '</h1><p>' + sub + '</p></div>' +
      '<div class="toolbar no-print">' + (actions || '') + '</div></div>';
  };
  const stat = function (ico, value, label, kind) {
    return '<div class="stat ' + (kind || '') + '"><div class="stat-ico">' + icon(ico, 22) + '</div>' +
      '<div><div class="stat-val">' + value + '</div><div class="stat-label">' + label + '</div></div></div>';
  };
  const classOptions = function (selected) {
    const list = [{ v: 'all', l: 'كل الصفوف والشعب' }].concat(S.state.settings.classes.map(function (c) {
      return { v: c, l: S.classLabel(c) };
    }));
    return S.options(list, selected || 'all', 'v', 'l');
  };
  const studentSelect = function (selected, className) {
    const list = S.scopedStudents().filter(function (s) {
      return !className || className === 'all' || s.className === className;
    });
    return S.options(list.map(function (s) {
      return { id: s.id, label: s.name + ' – ' + S.classLabel(s.className) + ' (' + s.studentNo + ')' };
    }), selected, 'id', 'label');
  };
  const teacherSelect = function () {
    const u = S.currentUser();
    const name = u ? u.name : '—';
    return S.options([name], name);
  };
  const canEditStudents = function () {
    const u = S.currentUser();
    if (!u) return false;
    const email = String(u.email || u.loginEmail || '').toLowerCase();
    return !!u.isDeveloper || email === 'alaa.amoud@moe.sch.ae';
  };
  const draftVal = function (key, def) {
    const x = S.ui.draft[key];
    return x == null || x === '' ? (def == null ? '' : def) : x;
  };
  const termLabel = function (name) {
    if (!window.I18N) return name;
    return String(name).split(' + ').map(function (x) { return window.I18N.t(x, S.ui.lang); }).join(' + ');
  };

  /* ---------------- لوحة التحكم ---------------- */
  v.dashboard = function () {
    const students = S.scopedStudents();
    const recs = S.state.records.filter(S.visibleRecord);
    const last30 = recs.filter(function (r) { return S.inDays(r.date, 30); });
    const viol = last30.filter(function (r) { return r.type === 'violation'; });
    const pos = last30.filter(function (r) { return r.type === 'positive'; });
    const openCases = S.state.cases.filter(function (c) {
      return c.status === 'مفتوحة' && students.some(function (s) { return s.id === c.studentId; });
    });
    const pending = recs.filter(function (r) { return r.degree >= 3 && !r.approved; });
    const avg = students.length ? Math.round(students.reduce(function (a, s) { return a + (s.balance || 100); }, 0) / students.length) : 0;
    const alerts = students.filter(function (s) { return s.balance < R.thresholds.positiveBalance; })
      .sort(function (a, b) { return a.balance - b.balance; }).slice(0, 6);
    const degRows = [1, 2, 3, 4].map(function (d) {
      return { label: R.degrees[d].title.replace('الدرجة ', ''), value: viol.filter(function (r) { return r.degree === d; }).length };
    });
    const classMap = {};
    viol.forEach(function (r) {
      const st = S.findStudent(r.studentId);
      const c = st ? st.className : '—';
      classMap[c] = (classMap[c] || 0) + 1;
    });
    const classRows = Object.keys(classMap).map(function (c) { return { label: c, value: classMap[c] }; })
      .sort(function (a, b) { return b.value - a.value; }).slice(0, 6);
    const quick = [
      { a: 'newViolation', i: 'alert', t: 'تسجيل مخالفة', s: 'بند من اللائحة مع خصم تلقائي' },
      { a: 'positive', i: 'star', t: 'سلوك إيجابي', s: 'رصد مبادرة وإضافة نقاط' },
      { a: 'notifications', i: 'bell', t: 'إشعار ولي الأمر', s: 'واتساب أو رسالة نصية' },
      { a: 'reports', i: 'chart', t: 'تقرير سلوكي', s: 'إحصاءات قابلة للطباعة' }
    ];
    return head('لوحة التحكم', 'نظرة شاملة على السلوك المدرسي — ' + S.state.settings.year,
      '<span class="top-chip">' + esc(S.currentUser().name) + '</span>') +
      '<div class="grid grid-4" style="margin-bottom:18px">' +
      stat('users', students.length, 'طلبة تحت المتابعة') +
      stat('alert', viol.length, 'مخالفات آخر 30 يوماً', 'danger') +
      stat('star', pos.length, 'سلوكيات إيجابية', 'success') +
      stat('file', openCases.length, 'حالات دراسة مفتوحة', 'warn') +
      '</div>' +
      '<div class="grid grid-4" style="margin-bottom:18px">' +
      stat('chart', avg + ' / 100', 'متوسط الرصيد السلوكي', 'gold') +
      stat('shield', pending.length, 'عقوبات بانتظار الاعتماد', pending.length ? 'warn' : '') +
      stat('heart', students.filter(function (s) { return s.balance < R.thresholds.positiveBalance; }).length, 'طلبة دون مستوى 80', 'warn') +
      stat('alert', students.filter(function (s) { return s.balance <= R.thresholds.unacceptableBalance; }).length, 'طلبة عند مستوى خطر', 'danger') +
      '</div>' +
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-head"><h3>' + icon('spark') + ' إجراءات سريعة</h3><span class="hint">أسهل طريق للمتابعة اليومية</span></div>' +
      '<div class="card-body"><div class="big-quick">' + quick.map(function (q) {
        return '<button class="quick-card" data-action="nav" data-view="' + q.a + '"><div class="qi">' + icon(q.i, 20) + '</div><strong>' + q.t + '</strong><small>' + q.s + '</small></button>';
      }).join('') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('bell') + ' تنبيهات تحتاج متابعة</h3><button class="btn btn-sm" data-action="nav" data-view="cases">كل الحالات</button></div>' +
      '<div class="card-body">' + (alerts.length ? alerts.map(function (s) {
        const cls = S.balanceClass(s.balance);
        return '<div class="alert-item ' + (cls === 'low' ? 'critical' : 'warning') + '"><div class="avatar">' + esc(S.initials(s.name)) + '</div>' +
          '<div class="meta"><strong>' + esc(s.name) + ' <span class="badge muted">' + esc(s.className) + '</span></strong>' +
          '<small>الرصيد: ' + s.balance + ' من 100 — ' + (cls === 'low' ? 'سلوك غير مقبول' : 'دون المستوى الإيجابي') + '</small></div>' +
          '<button class="btn btn-sm" data-action="view-file" data-id="' + s.id + '">الملف</button></div>';
      }).join('') : '<div class="empty"><span class="big">✓</span>لا توجد تنبيهات حالياً</div>') + '</div></div>' +
      '</div>' +
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' المخالفات حسب الدرجة</h3><span class="hint">آخر 30 يوماً</span></div><div class="card-body">' + S.barsHTML(degRows, 'red') + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' أكثر الصفوف تسجيلاً</h3><span class="hint">آخر 30 يوماً</span></div><div class="card-body">' + (classRows.length ? S.barsHTML(classRows, 'gold') : '<div class="empty">لا توجد بيانات كافية</div>') + '</div></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('list') + ' أحدث السجلات</h3><button class="btn btn-sm" data-action="nav" data-view="records">عرض كل السجلات</button></div>' +
      '<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الطالب</th><th>الصف</th><th>النوع</th><th>البند</th><th>النقاط</th><th>الحالة</th></tr></thead><tbody>' +
      (recs.slice().sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); }).slice(0, 8).map(function (r) {
        const st = S.findStudent(r.studentId) || {};
        const d = R.degrees[r.degree];
        return '<tr><td>' + fmt(r.date) + '</td><td><strong>' + esc(st.name) + '</strong><span class="sub">' + esc(r.teacher) + '</span></td><td>' + esc(st.className) + '</td>' +
          '<td>' + (r.type === 'violation' ? '<span class="badge g' + r.degree + '">' + esc(d && d.title) + '</span>' : '<span class="badge ok">سلوك إيجابي</span>') + '</td>' +
          '<td style="max-width:260px">' + esc(r.itemText).slice(0, 70) + (r.itemText.length > 70 ? '…' : '') + '</td>' +
          '<td>' + (r.type === 'violation' ? '-' : '+') + r.points + '</td><td>' + statusBadge(r) + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">لا توجد سجلات بعد</td></tr>') + '</tbody></table></div></div>';
  };
  const statusBadge = function (r) {
    if (r.type === 'violation' && r.degree >= 3) return r.approved ? '<span class="badge ok">معتمد</span>' : '<span class="badge pending">بانتظار الاعتماد</span>';
    if (r.notified) return '<span class="badge ok">تم الإخطار</span>';
    return '<span class="badge muted">داخلي</span>';
  };

  /* ---------------- الطلاب ---------------- */
  v.students = function () {
    const q = (S.ui.draft.studentSearch || '').trim().toLowerCase();
    const qc = S.ui.draft.studentClass || 'all';
    const list = S.scopedStudents().filter(function (s) {
      const nameOk = !q || (s.name + ' ' + s.nameEn + ' ' + s.studentNo).toLowerCase().indexOf(q) >= 0;
      const classOk = qc === 'all' || s.className === qc || S.classLabel(s.className).toLowerCase().indexOf(qc.toLowerCase()) >= 0;
      return nameOk && classOk;
    });
    return head('إدارة الطلاب', 'ملفات سلوكية لكل طالب — ' + esc(S.state.settings.school),
      (canEditStudents() ? '<button class="btn btn-primary" data-action="add-student">' + icon('plus') + ' إضافة طالب</button>' : '') +
      '<button class="btn" data-action="export-students">' + icon('download') + ' تصدير CSV</button>' +
      '<button class="btn" data-action="export-excel">' + icon('download') + ' تصدير Excel</button>' +
      '<button class="btn" data-action="export-pdf">' + icon('print') + ' تصدير PDF</button>' +
      '<button class="btn" data-action="import-data">' + icon('upload') + ' استيراد بيانات</button>' +
      '<div class="search-pair">' +
      '<input type="text" class="select-inline" style="width:210px" placeholder="بحث بالاسم أو الرقم" value="' + esc(q) + '" data-change="student-search">' +
      '<select class="select-inline" style="min-width:190px" data-change="student-class">' + classOptions(qc) + '</select></div>') +
      '<div class="card"><div class="card-head"><h3>' + icon('users') + ' قائمة الطلاب</h3><span class="hint">' + list.length + ' طالب</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>الرقم المدرسي</th><th>الصف</th><th>الرصيد</th><th>مخالفات</th><th>إيجابي</th><th>ولي الأمر</th><th>إجراءات</th></tr></thead><tbody>' +
      (list.map(function (s) {
        const c = S.counts(s.id);
        return '<tr><td><strong>' + esc(s.name) + '</strong>' + (s.nameEn ? '<span class="sub">' + esc(s.nameEn) + '</span>' : '') + '</td><td>' + esc(s.studentNo) + '</td><td>' + esc(S.classLabel(s.className)) + '</td>' +
          '<td style="min-width:120px">' + S.balanceBadge(s.balance) + '<div class="progress ' + (S.balanceClass(s.balance) === 'high' ? '' : S.balanceClass(s.balance)) + '"><i style="width:' + s.balance + '%"></i></div></td>' +
          '<td>' + c.violations + '</td><td><span class="badge ok">+' + c.points + '</span></td>' +
          '<td>' + esc(s.parentName) + '<span class="sub">' + esc(s.parentPhone || '—') + '</span></td>' +
          '<td class="no-print"><button class="btn btn-sm" data-action="view-file" data-id="' + s.id + '">الملف</button> ' +
          '<button class="btn btn-sm" data-action="compose-notification" data-id="' + s.id + '">إشعار</button> ' +
          (canEditStudents() ? '<button class="btn btn-sm" data-action="edit-parent-phone" data-id="' + s.id + '">هاتف ولي الأمر</button> ' +
          '<button class="btn btn-sm" data-action="edit-student" data-id="' + s.id + '">' + icon('edit', 13) + '</button> ' +
          '<button class="btn btn-sm btn-danger" data-action="delete-student" data-id="' + s.id + '">' + icon('trash', 13) + '</button>' : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="8" class="empty"><span class="big">⌕</span>لا يوجد طلاب مطابقون</td></tr>') + '</tbody></table></div></div>';
  };

  /* ---------------- تسجيل مخالفة ---------------- */
  v.newViolation = function () {
    const deg = Number(draftVal('degree', 1));
    const idx = Number(draftVal('itemIndex', 0));
    const d = R.degrees[deg];
    const items = R.violations[deg];
    return head('تسجيل مخالفة سلوكية', 'اختر الطالب والبند من اللائحة — يتم الخصم والإشعار تلقائياً',
      '<span class="top-chip gold">خصم ' + d.points + ' درجات</span>', 'accent-danger') +
      '<div class="grid grid-2"><div class="card form-card violation-theme"><div class="card-head"><h3>' + icon('alert') + ' بيانات المخالفة</h3><span class="hint">3 نقرات لتسجيل المخالفة</span></div><div class="card-body">' +
      '<div class="form-steps"><span><b>1</b> الصف / الشعبة</span><span><b>2</b> الطالب</span><span><b>3</b> بند اللائحة</span></div>' +
      '<div class="inline-note">تنبيه: يتم احتساب الخصم فور الحفظ، ويُفتح ملف دراسة حالة عند بلوغ 10 درجات من مخالفات الدرجة الأولى أو 20 درجة من الدرجة الثانية.</div>' +
      '<form data-form="violation">' +
      '<div class="form-row three"><div><label class="field-label">الصف / الشعبة</label><select name="filterClass" data-form-field data-change="violation-class">' + classOptions(draftVal('filterClass', 'all')) + '</select></div>' +
      '<div><label class="field-label">الطالب</label><select name="studentId" data-form-field>' + studentSelect(draftVal('studentId'), draftVal('filterClass', 'all')) + '</select></div>' +
      '<div><label class="field-label">المعلم المسجّل</label><select name="teacher" data-form-field>' + teacherSelect(draftVal('teacher')) + '</select></div></div>' +
      '<label class="field-label">درجة المخالفة</label><div class="toolbar">' + [1, 2, 3, 4].map(function (k) {
        return '<button type="button" class="btn ' + (k === deg ? 'btn-primary' : '') + '" data-action="pick-degree" data-degree="' + k + '">' + R.degrees[k].title + ' (' + R.degrees[k].points + ')</button>';
      }).join('') + '</div>' +
      '<div class="inline-note ' + (deg >= 3 ? 'danger' : '') + '"><strong>' + esc(d.title) + ' — ' + esc(d.action) + '</strong><br>' + esc(d.note) + '</div>' +
      '<label class="field-label">بند المخالفة من اللائحة (' + items.length + ' بنداً)</label>' +
      '<select name="item" size="7" data-form-field>' + items.map(function (t, i) {
        return '<option value="' + i + '"' + (i === idx ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(t) + '</option>';
      }).join('') + '</select>' +
      '<div class="form-row four" style="margin-top:14px"><div><label class="field-label">التاريخ</label><input type="date" name="date" data-form-field value="' + draftVal('date', S.today()) + '"></div>' +
      '<div><label class="field-label">الوقت</label><input type="time" name="time" data-form-field value="' + draftVal('time', S.nowTime()) + '"></div>' +
      '<div><label class="field-label">الفصل الدراسي</label><select name="term" data-form-field>' + S.options(R.terms, draftVal('term', S.termForDate(draftVal('date', S.today())))) + '</select></div>' +
      '<div><label class="field-label">النقاط المخصومة</label><input type="text" value="' + d.points + '" disabled></div></div>' +
      '<div class="inline-note">يُستخدم الفصل الدراسي في تقارير المقارنة بين الفصول الثلاثة لتحديد فترات القوة والضعف في رصد المخالفات.</div>' +
      '<div class="form-row one"><label class="field-label">ملاحظات (اختياري)</label><textarea name="note" data-form-field placeholder="سياق المخالفة، شهود، إجراء فوري…">' + esc(draftVal('note')) + '</textarea></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ المخالفة وتحديث الرصيد</button>' +
      '<button type="button" class="btn" data-action="nav" data-view="regulation">عرض اللائحة كاملة</button></div>' +
      '</form></div></div></div>' +
      '<div><div class="card"><div class="card-head"><h3>' + icon('info') + ' دليل الدرجات</h3></div><div class="card-body">' +
      [1, 2, 3, 4].map(function (k) {
        return '<div class="alert-item"><div class="avatar" style="background:' + R.degrees[k].light + ';color:' + R.degrees[k].color + '">' + k + '</div>' +
          '<div class="meta"><strong>' + esc(R.degrees[k].title) + '</strong><small>' + esc(R.degrees[k].action) + '</small></div>' +
          '<span class="badge g' + k + '">-' + R.degrees[k].points + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('clock') + ' آخر المخالفات المسجلة</h3></div><div class="card-body tight">' +
      (S.state.records.filter(function (r) { return r.type === 'violation' && S.visibleRecord(r); }).slice(-5).reverse().map(function (r) {
        const st = S.findStudent(r.studentId) || {};
        return '<div class="alert-item"><div class="meta"><strong>' + esc(st.name) + '</strong><small>' + fmt(r.date) + ' — ' + esc(r.teacher) + '</small></div><span class="badge g' + r.degree + '">-' + r.points + '</span></div>';
      }).join('') || '<div class="empty">لا توجد مخالفات مسجلة</div>') + '</div></div></div></div>';
  };

  /* ---------------- السلوك الإيجابي ---------------- */
  v.positive = function () {
    const cat = draftVal('category', R.positiveCategories[0].title);
    const catObj = R.positiveCategories.find(function (c) { return c.title === cat; }) || R.positiveCategories[0];
    const idx = Number(draftVal('positiveIndex', 0));
    const pts = draftVal('points', String(S.state.settings.positivePoints));
    return head('رصد السلوك المتميز', 'الإيجابيات ترفع الرصيد وتظهر في لوحة الشرف',
      '<span class="top-chip">النقاط المضافة: +' + esc(pts) + '</span>', 'accent-success') +
      '<div class="grid grid-2"><div class="card form-card positive-theme"><div class="card-head"><h3>' + icon('star') + ' تسجيل سلوك إيجابي</h3><span class="hint">خطوات قصيرة، أثر كبير</span></div><div class="card-body">' +
      '<div class="form-steps"><span><b>1</b> الصف / الشعبة</span><span><b>2</b> الطالب</span><span><b>3</b> السلوك المرصود</span></div>' +
      '<form data-form="positive"><div class="form-row three"><div><label class="field-label">الصف / الشعبة</label><select name="filterClass" data-form-field data-change="positive-class">' + classOptions(draftVal('filterClass', 'all')) + '</select></div>' +
      '<div><label class="field-label">الطالب</label><select name="studentId" data-form-field>' + studentSelect(draftVal('studentId'), draftVal('filterClass', 'all')) + '</select></div>' +
      '<div><label class="field-label">المعلم/المرشد</label><select name="teacher" data-form-field>' + teacherSelect(draftVal('teacher')) + '</select></div></div>' +
      '<div class="form-row"><div><label class="field-label">مجموعة السلوك</label><select name="category" data-form-field data-change="positive-category">' +
      S.options(R.positiveCategories.map(function (c) { return c.title; }), cat) + '</select></div>' +
      '<div><label class="field-label">النقاط المضافة</label><input type="number" name="points" min="1" max="20" data-form-field value="' + esc(pts) + '"></div></div>' +
      '<label class="field-label">السلوك المرصود من اللائحة</label><select name="item" size="7" data-form-field>' +
      catObj.items.map(function (t, i) { return '<option value="' + i + '"' + (i === idx ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(t) + '</option>'; }).join('') + '</select>' +
      '<div class="form-row three" style="margin-top:14px"><div><label class="field-label">التاريخ</label><input type="date" name="date" data-form-field value="' + draftVal('date', S.today()) + '"></div>' +
      '<div><label class="field-label">الفصل الدراسي</label><select name="term" data-form-field>' + S.options(R.terms, draftVal('term', S.termForDate(draftVal('date', S.today())))) + '</select></div>' +
      '<div><label class="field-label">ملاحظات</label><input type="text" name="note" data-form-field placeholder="مثال: مبادرة صفية مميزة"></div></div>' +
      '<div class="inline-note">اختر الفصل الدراسي ليظهر رصده ضمن مقارنة الإيجابيات والمخالفات بين الفصول الثلاثة في التقارير.</div>' +
      '<div class="form-actions"><button class="btn btn-success" type="submit">' + icon('check') + ' حفظ السلوك الإيجابي</button></div></form>' +
      '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('trophy') + ' لوحة الشرف</h3><button class="btn btn-sm" data-action="nav" data-view="leaderboard">عرض الكل</button></div><div class="card-body">' +
      S.scopedStudents().slice().sort(function (a, b) { return (b.balance || 0) - (a.balance || 0); }).slice(0, 6).map(function (s, i) {
        return '<div class="leader-row ' + (i === 0 ? 'top1' : '') + '"><div class="rank">' + (i + 1) + '</div><div class="who"><strong>' + esc(s.name) + '</strong><small>' + esc(s.className) + '</small></div><div class="pts">' + s.balance + '</div></div>';
      }).join('') + '</div></div></div>';
  };

  /* ---------------- السجلات ---------------- */
  v.records = function () {
    const f = S.ui.filters;
    let list = S.state.records.filter(S.visibleRecord).filter(function (r) {
      if (f.type !== 'all' && r.type !== f.type) return false;
      if (f.degree !== 'all' && String(r.degree) !== String(f.degree)) return false;
      if (f.term !== 'all' && (r.term || S.termForDate(r.date)) !== f.term) return false;
      if (f.className !== 'all') { const st = S.findStudent(r.studentId); if (!st || st.className !== f.className) return false; }
      if (f.period !== 'all' && !S.inDays(r.date, Number(f.period))) return false;
      return true;
    }).sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    return head('سجل المخالفات والسلوكيات', 'أرشيف إلكتروني كامل لكل الطلاب',
      (typeof S.canManageRecordDecisions === 'function' && S.canManageRecordDecisions() ?
        '<button class="btn" data-action="decision-log">' + icon('file', 14) + ' سجل القرارات</button> ' : '') +
      '<button class="btn" data-action="export-records">' + icon('download') + ' تصدير CSV</button>') +
      '<div class="card"><div class="card-head"><h3>' + icon('list') + ' السجلات</h3><span class="hint">' + list.length + ' سجل</span></div><div class="card-body tight">' +
      '<div class="toolbar">' +
      '<select class="select-inline" data-change="filter" data-key="type">' + S.options([{ v: 'all', l: 'كل الأنواع' }, { v: 'violation', l: 'مخالفات فقط' }, { v: 'positive', l: 'إيجابيات فقط' }], f.type, 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="degree">' + S.options([{ v: 'all', l: 'كل الدرجات' }, { v: '1', l: 'الدرجة الأولى' }, { v: '2', l: 'الدرجة الثانية' }, { v: '3', l: 'الدرجة الثالثة' }, { v: '4', l: 'الدرجة الرابعة' }], f.degree, 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="term">' + S.options([{ v: 'all', l: 'كل الفصول الدراسية' }].concat(R.terms.map(function (term) { return { v: term, l: term }; })), f.term || 'all', 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="className">' + S.options([{ v: 'all', l: 'كل الصفوف' }].concat(S.state.settings.classes.map(function (c) { return { v: c, l: S.classLabel(c) }; })), f.className, 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="period">' + S.options([{ v: '7', l: 'آخر 7 أيام' }, { v: '30', l: 'آخر 30 يوماً' }, { v: '90', l: 'آخر 90 يوماً' }, { v: 'all', l: 'كل الفصل' }], f.period, 'v', 'l') + '</select>' +
      '</div></div><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الفصل الدراسي</th><th>الطالب</th><th>الصف</th><th>النوع</th><th>البند</th><th>النقاط</th><th>المسجّل</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' +
      (list.slice(0, 200).map(function (r) {
        const st = S.findStudent(r.studentId) || {};
        const d = R.degrees[r.degree];
        return '<tr><td>' + fmt(r.date) + '<span class="sub">' + esc(r.time) + '</span></td>' +
          '<td><span class="badge muted">' + esc(r.term || S.termForDate(r.date)) + '</span></td><td><strong>' + esc(st.name) + '</strong></td><td>' + esc(st.className) + '</td>' +
          '<td>' + (r.type === 'violation' ? '<span class="badge g' + r.degree + '">' + esc(d && d.title) + '</span>' : '<span class="badge ok">إيجابي</span>') + '</td>' +
          '<td style="max-width:300px">' + esc(r.itemText) + (r.note ? '<span class="sub">' + esc(r.note) + '</span>' : '') + '</td>' +
          '<td>' + (r.type === 'violation' ? '-' : '+') + r.points + '</td><td>' + esc(r.teacher) + '</td><td>' + statusBadge(r) + '</td>' +
          '<td class="no-print">' + (S.ui.role === 'principal' && r.type === 'violation' && r.degree >= 3 && !r.approved ?
            '<button class="btn btn-sm btn-success" data-action="approve-record" data-id="' + r.id + '">اعتماد</button> ' : '') +
          (typeof S.canManageRecordDecisions === 'function' && S.canManageRecordDecisions() && r.type === 'violation' ?
            '<button class="btn btn-sm btn-danger" data-action="delete-record" data-id="' + r.id + '">حذف ورد النقاط</button> ' : '') +
          '<button class="btn btn-sm" data-action="record-detail" data-id="' + r.id + '">تفاصيل</button> ' +
          '<button class="btn btn-sm" data-action="compose-notification" data-id="' + r.id + '" data-record="1">إشعار</button></td></tr>';
      }).join('') || '<tr><td colspan="10" class="empty">لا توجد سجلات مطابقة للفلاتر</td></tr>') + '</tbody></table></div></div>';
  };

  /* ---------------- الحالات ---------------- */
  v.cases = function () {
    const list = S.state.cases.slice().sort(function (a, b) { return (b.openedAt || '').localeCompare(a.openedAt || ''); });
    return head('حالات دراسة السلوك', 'تُفتاح تلقائياً عند تكرار المخالفات أو عند الدرجة الثالثة والرابعة',
      '<button class="btn" data-action="export-cases">' + icon('download') + ' تصدير CSV</button>') +
      '<div class="grid grid-2">' + (list.map(function (c) {
        const st = S.findStudent(c.studentId) || {};
        return '<div class="card"><div class="card-head"><h3>' + icon('file') + ' ' + esc(st.name || 'طالب') + '</h3>' +
          '<span class="badge ' + (c.status === 'مفتوحة' ? 'pending' : 'ok') + '">' + esc(c.status) + '</span></div><div class="card-body">' +
          '<div class="inline-note warn"><strong>سبب فتح الحالة:</strong> ' + esc(c.reason) + '</div>' +
          '<p style="font-size:12px;color:var(--muted);margin:0 0 8px">تاريخ الفتح: ' + fmt(c.openedAt) + ' — الصف: ' + esc(st.className) + ' — الرصيد: ' + (st.balance != null ? st.balance : '—') + '</p>' +
          (c.notes ? '<p style="font-size:12px"><strong>ملاحظات المرشد:</strong> ' + esc(c.notes) + '</p>' : '') +
          (c.decision ? '<p style="font-size:12px"><strong>القرار:</strong> ' + esc(c.decision) + '</p>' : '') +
          '<div class="form-actions"><button class="btn btn-sm" data-action="view-file" data-id="' + c.studentId + '">ملف الطالب</button>' +
          (c.status === 'مفتوحة' ? '<button class="btn btn-sm btn-primary" data-action="resolve-case" data-id="' + c.id + '">حسم الحالة</button>' : '') +
          '<button class="btn btn-sm" data-action="issue-warning" data-id="' + c.studentId + '">إصدار إنذار</button></div></div></div>';
      }).join('') || '<div class="card"><div class="empty"><span class="big">✓</span>لا توجد حالات دراسة حالياً</div></div>') + '</div>';
  };

  /* ---------------- الإشعارات ---------------- */
  v.notifications = function () {
    const list = S.state.notifications.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    return head('إشعارات أولياء الأمور', 'سجل الرسائل المرسلة عبر واتساب أو الرسائل النصية',
      '<button class="btn btn-primary" data-action="compose-notification">' + icon('plus') + ' إنشاء إشعار</button>') +
      '<div class="card"><div class="card-head"><h3>' + icon('bell') + ' سجل الإشعارات</h3><span class="hint">' + list.length + ' إشعار</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الطالب</th><th>القناة</th><th>الرسالة</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' +
      (list.map(function (n) {
        const st = S.findStudent(n.studentId) || {};
        return '<tr><td>' + fmt(n.date) + '</td><td><strong>' + esc(st.name) + '</strong><span class="sub">' + esc(st.className) + '</span></td>' +
          '<td><span class="badge">' + esc(n.channel) + '</span></td><td style="max-width:420px">' + esc(n.message).slice(0, 130) + (n.message.length > 130 ? '…' : '') + '</td>' +
          '<td><span class="badge ' + (n.status === 'تم الإرسال' ? 'ok' : 'pending') + '">' + esc(n.status) + '</span></td>' +
          '<td class="no-print">' + (n.channel === 'واتساب' ? '<a class="btn btn-sm btn-success" target="_blank" rel="noopener" href="' + esc(S.whatsappLink(st.parentPhone, n.message)) + '">إرسال واتساب</a> ' : '') +
          '<button class="btn btn-sm" data-action="copy-notification" data-id="' + n.id + '">نسخ</button> ' +
          '<button class="btn btn-sm" data-action="mark-notified" data-id="' + n.id + '">تحديد كمرسل</button></td></tr>';
      }).join('') || '<tr><td colspan="6" class="empty">لا توجد إشعارات بعد — أنشئ إشعاراً جديداً</td></tr>') + '</tbody></table></div></div>';
  };

  /* ---------------- لوحة الشرف ---------------- */
  v.leaderboard = function () {
    const byBalance = S.scopedStudents().slice().sort(function (a, b) { return (b.balance || 0) - (a.balance || 0); }).slice(0, 15);
    const byPositive = S.scopedStudents().slice().map(function (s) { return { s: s, p: S.counts(s.id).points }; })
      .sort(function (a, b) { return b.p - a.p; }).slice(0, 15);
    const rows = S.ui.boardTab === 'positive' ? byPositive.map(function (x) { return { s: x.s, val: x.p, suffix: 'نقطة إيجابية' }; })
      : byBalance.map(function (s) { return { s: s, val: s.balance, suffix: '/ 100' }; });
    return head('لوحة الشرف', 'تكريم السلوك المتميز يرفع روح المنافسة الإيجابية',
      '<button class="btn btn-gold" data-action="print-leaderboard">' + icon('print') + ' طباعة اللوحة</button>') +
      '<div class="tabs">' +
      '<button class="tab ' + (S.ui.boardTab === 'balance' ? 'active' : '') + '" data-action="board-tab" data-tab="balance">الأعلى رصيداً</button>' +
      '<button class="tab ' + (S.ui.boardTab === 'positive' ? 'active' : '') + '" data-action="board-tab" data-tab="positive">الأكثر إيجابية</button></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('trophy') + ' ترتيب الطلاب</h3><span class="hint">العام الدراسي ' + esc(S.state.settings.year) + '</span></div>' +
      '<div class="card-body">' + rows.map(function (x, i) {
        return '<div class="leader-row ' + (i === 0 ? 'top1' : '') + '"><div class="rank">' + (i + 1) + '</div>' +
          '<div class="who"><strong>' + esc(x.s.name) + '</strong><small>' + esc(x.s.className) + ' — ' + esc(x.s.studentNo) + '</small></div>' +
          '<div class="pts">' + x.val + ' <small>' + x.suffix + '</small></div></div>';
      }).join('') + '</div></div>';
  };

  /* ---------------- التقارير ---------------- */
  v.reports = function () {
    const f = S.ui.filters;
    const recs = S.state.records.filter(S.visibleRecord).filter(function (r) {
      return (f.period === 'all' || S.inDays(r.date, Number(f.period))) &&
        (f.term === 'all' || (r.term || S.termForDate(r.date)) === f.term) &&
        (f.className === 'all' || (S.findStudent(r.studentId) || {}).className === f.className);
    });
    const viol = recs.filter(function (r) { return r.type === 'violation'; });
    const pos = recs.filter(function (r) { return r.type === 'positive'; });
    const students = f.className === 'all' ? S.scopedStudents() : S.scopedStudents().filter(function (s) { return s.className === f.className; });
    const avg = students.length ? Math.round(students.reduce(function (a, s) { return a + (s.balance || 0); }, 0) / students.length) : 0;
    const classes = S.state.settings.classes.filter(function (c) { return f.className === 'all' || c === f.className; });
    const byClass = classes.map(function (c) {
      const rs = viol.filter(function (r) { return (S.findStudent(r.studentId) || {}).className === c; });
      return { c: c, n: rs.length, pts: rs.reduce(function (a, r) { return a + r.points; }, 0) };
    }).filter(function (x) { return x.n > 0; });

    /* مقارنة الفصول: تعتمد على كل السجلات في الصف المحدد بغض النظر عن فلترة الفترة/الفصل */
    const allForCompare = S.state.records.filter(S.visibleRecord).filter(function (r) {
      return f.className === 'all' || (S.findStudent(r.studentId) || {}).className === f.className;
    });
    const totalViolations = allForCompare.filter(function (r) { return r.type === 'violation'; }).length;
    const termRows = R.terms.map(function (term) {
      const tr = allForCompare.filter(function (r) { return (r.term || S.termForDate(r.date)) === term; });
      const tv = tr.filter(function (r) { return r.type === 'violation'; });
      const tp = tr.filter(function (r) { return r.type === 'positive'; });
      return {
        term: term,
        short: term.replace('الفصل الدراسي ', ''),
        violations: tv.length,
        positives: tp.length,
        deducted: tv.reduce(function (a, r) { return a + Number(r.points || 0); }, 0),
        added: tp.reduce(function (a, r) { return a + Number(r.points || 0); }, 0),
        share: totalViolations ? Math.round(tv.length / totalViolations * 100) : 0
      };
    });
    const counts = termRows.map(function (x) { return x.violations; }).concat([0]);
    const maxV = Math.max.apply(null, counts);
    const minV = Math.min.apply(null, counts);
    const worstNames = termRows.filter(function (x) { return x.violations === maxV; }).map(function (x) { return x.term; }).join(' + ');
    const bestNames = termRows.filter(function (x) { return x.violations === minV; }).map(function (x) { return x.term; }).join(' + ');
    const statusBadge = function (x) {
      if (!x.violations || (minV < maxV && x.violations === minV)) return '<span class="badge ok">قوي</span>';
      if (minV < maxV && x.violations === maxV) return '<span class="badge pending">يحتاج متابعة</span>';
      return '<span class="badge muted">متوسط</span>';
    };

    /* بيانات الأشكال البصرية */
    const donutSegments = [
      { label: 'مخالفات', value: viol.length, color: '#cf4545' },
      { label: 'إيجابيات', value: pos.length, color: '#0f9f8f' }
    ];
    const balancePct = Math.max(0, Math.min(100, avg));
    const degreeColors = { 1: '#d8a93b', 2: '#e07a45', 3: '#cf4545', 4: '#8e2424' };
    const degreeRows = [1, 2, 3, 4].map(function (d) {
      return {
        label: R.degrees[d].title.replace('الدرجة ', ''),
        value: viol.filter(function (r) { return r.degree === d; }).length,
        color: degreeColors[d]
      };
    });
    const areaSeries = [
      { name: 'مخالفات', color: '#cf4545', values: termRows.map(function (x) { return x.violations; }) },
      { name: 'إيجابيات', color: '#0f9f8f', values: termRows.map(function (x) { return x.positives; }) }
    ];
    const areaLabels = termRows.map(function (x) { return termLabel(x.short); });
    const heatClasses = classes.filter(function (c) {
      return allForCompare.some(function (r) { return (S.findStudent(r.studentId) || {}).className === c; });
    });
    const heatRows = heatClasses.map(function (c) {
      return {
        label: S.classLabel(c),
        values: R.terms.map(function (term) {
          return allForCompare.filter(function (r) {
            return (S.findStudent(r.studentId) || {}).className === c && (r.term || S.termForDate(r.date)) === term;
          }).length;
        })
      };
    });

    return head('التقارير والإحصائيات', 'تقارير قابلة للطباعة والتصدير للإدارة وأولياء الأمور',
      '<button class="btn" data-action="export-records">' + icon('download') + ' تصدير CSV</button>' +
      '<button class="btn" data-action="export-excel">' + icon('download') + ' تصدير Excel</button>' +
      '<button class="btn" data-action="export-pdf">' + icon('print') + ' تصدير PDF</button>' +
      '<button class="btn btn-primary" data-action="print-report">' + icon('print') + ' طباعة التقرير</button>') +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' إعدادات التقرير</h3></div><div class="card-body tight"><div class="toolbar">' +
      '<select class="select-inline" data-change="filter" data-key="period">' + S.options([{ v: '7', l: 'آخر 7 أيام' }, { v: '30', l: 'آخر 30 يوماً' }, { v: '90', l: 'آخر 90 يوماً' }, { v: 'all', l: 'كل الفصل' }], f.period, 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="term">' + S.options([{ v: 'all', l: 'كل الفصول الدراسية' }].concat(R.terms.map(function (term) { return { v: term, l: term }; })), f.term || 'all', 'v', 'l') + '</select>' +
      '<select class="select-inline" data-change="filter" data-key="className">' + S.options([{ v: 'all', l: 'كل الصفوف' }].concat(S.state.settings.classes.map(function (c) { return { v: c, l: S.classLabel(c) }; })), f.className, 'v', 'l') + '</select>' +
      '</div></div></div>' +
      '<div class="grid grid-4" style="margin-bottom:18px">' +
      stat('users', students.length, 'عدد الطلاب') + stat('alert', viol.length, 'إجمالي المخالفات', 'danger') +
      stat('star', pos.length, 'السلوكيات الإيجابية', 'success') + stat('chart', avg, 'متوسط الرصيد', 'gold') + '</div>' +
      '<div class="chart-grid">' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' نسبة المخالفات إلى الإيجابيات</h3></div><div class="card-body">' +
      S.charts.donut(donutSegments, { center: viol.length + pos.length, centerLabel: 'إجمالي السجلات' }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('shield') + ' مؤشر متوسط الرصيد</h3></div><div class="card-body">' +
      S.charts.gauge(balancePct, { color: balancePct >= 80 ? '#0f9f8f' : (balancePct >= 40 ? '#d8a93b' : '#cf4545'), label: 'متوسط رصيد الطلاب' }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' اتجاه الرصد عبر الفصول الدراسية</h3></div><div class="card-body">' +
      S.charts.area(areaSeries, areaLabels) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('alert') + ' توزيع المخالفات حسب الدرجة</h3></div><div class="card-body">' +
      S.charts.vbars(degreeRows) + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('list') + ' خريطة حرارية: المخالفات حسب الصف والفصل</h3><span class="hint">كامل العام الدراسي</span></div><div class="card-body">' +
      (heatRows.length ? S.charts.heatmap(heatRows, areaLabels) + '<div class="heatmap-note"><span>أقل كثافة</span><i style="background:#f1f4f8"></i><i style="background:rgba(207,69,69,.3)"></i><i style="background:rgba(207,69,69,.6)"></i><i style="background:rgba(207,69,69,.88)"></i><span>أعلى كثافة</span></div>' : '<div class="empty">لا توجد بيانات لعرض الخريطة الحرارية</div>') + '</div></div>' +
      '<div class="grid grid-2"><div class="card"><div class="card-head"><h3>توزيع المخالفات حسب الدرجة</h3></div><div class="card-body">' +
      S.barsHTML([1, 2, 3, 4].map(function (d) { return { label: R.degrees[d].title.replace('الدرجة ', ''), value: viol.filter(function (r) { return r.degree === d; }).length }; }), 'red') + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>مقارنة إيجابي / سلبي</h3></div><div class="card-body">' +
      S.barsHTML([{ label: 'مخالفات', value: viol.length }, { label: 'إيجابيات', value: pos.length }], 'gold') + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' مقارنة الفصول الدراسية</h3><span class="hint">كامل العام الدراسي — ' + esc(f.className === 'all' ? 'كل الصفوف' : S.classLabel(f.className)) + '</span></div><div class="card-body">' +
      S.barsHTML(termRows.map(function (x) { return { label: x.short, value: x.violations }; }), 'red') +
      (allForCompare.length ? '<div class="inline-note"><strong>قراءة المقارنة:</strong> <span>أقل فصل في رصد المخالفات: </span><strong>' + esc(termLabel(bestNames)) + '</strong><span> (' + minV + ') — </span><span>أكثر فصل في رصد المخالفات: </span><strong>' + esc(termLabel(worstNames)) + '</strong><span> (' + maxV + ')</span></div>' : '') +
      '</div><div class="table-wrap"><table><thead><tr><th>الفصل الدراسي</th><th>المخالفات</th><th>الدرجات المخصومة</th><th>الإيجابيات</th><th>النقاط المضافة</th><th>نسبة من إجمالي المخالفات</th><th>المؤشر</th></tr></thead><tbody>' +
      termRows.map(function (x) {
        return '<tr><td><strong>' + esc(x.term) + '</strong></td><td>' + x.violations + '</td><td>' + x.deducted + '</td><td>' + x.positives + '</td><td>+' + x.added + '</td><td>' + x.share + '%</td><td>' + statusBadge(x) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('list') + ' ملخص حسب الصف</h3></div><div class="table-wrap"><table><thead><tr><th>الصف</th><th>عدد المخالفات</th><th>الدرجات المخصومة</th><th>نسبة من الإجمالي</th></tr></thead><tbody>' +
      (byClass.map(function (x) {
        return '<tr><td>' + esc(S.classLabel(x.c)) + '</td><td>' + x.n + '</td><td>' + x.pts + '</td><td>' + (viol.length ? Math.round(x.n / viol.length * 100) : 0) + '%</td></tr>';
      }).join('') || '<tr><td colspan="4" class="empty">لا توجد بيانات في الفترة المحددة</td></tr>') + '</tbody></table></div></div>';
  };

  /* ---------------- اعتماد العقوبات ---------------- */
  v.approvals = function () {
    const list = S.state.records.filter(function (r) { return r.type === 'violation' && r.degree >= 3 && !r.approved; });
    return head('اعتماد العقوبات', 'الدرجة الثالثة والرابعة تتطلب اعتماد مدير المدرسة',
      '<span class="top-chip gold">' + esc(S.state.settings.principal) + '</span>') +
      '<div class="card"><div class="card-head"><h3>' + icon('shield') + ' طلبات بانتظار الاعتماد</h3><span class="hint">' + list.length + ' طلب</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الطالب</th><th>الصف</th><th>الدرجة</th><th>البند</th><th>المعلم</th><th>قرار المدير</th></tr></thead><tbody>' +
      (list.map(function (r) {
        const st = S.findStudent(r.studentId) || {};
        return '<tr><td>' + fmt(r.date) + '</td><td>' + esc(st.name) + '</td><td>' + esc(st.className) + '</td>' +
          '<td><span class="badge g' + r.degree + '">' + esc(R.degrees[r.degree].title) + '</span></td><td>' + esc(r.itemText) + '</td><td>' + esc(r.teacher) + '</td>' +
          '<td class="no-print"><button class="btn btn-sm btn-success" data-action="approve-record" data-id="' + r.id + '">' + icon('check', 13) + ' اعتماد</button> ' +
          '<button class="btn btn-sm btn-danger" data-action="reject-record" data-id="' + r.id + '">' + icon('x', 13) + ' رفض</button></td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty"><span class="big">✓</span>لا توجد طلبات معلّقة</td></tr>') + '</tbody></table></div></div>';
  };
})();
