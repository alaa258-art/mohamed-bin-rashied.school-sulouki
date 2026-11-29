/* ============================================================
   سلوكي - النوافذ المنبثقة ومستندات الطباعة
   ============================================================ */
(function () {
  'use strict';
  const S = window.S, R = S.R, esc = S.esc, icon = S.icon, fmt = S.fmtDate;
  S.modals = S.modals || {};
  S.docs = S.docs || {};
  const m = S.modals, d = S.docs;

  const foot = function (extra) {
    return '<button type="button" class="btn" data-action="close-modal">إغلاق</button>' + (extra || '');
  };
  const field = function (label, input) {
    return '<div><label class="field-label">' + label + '</label>' + input + '</div>';
  };

  const decisionTime = function (value) {
    if (!value) return '—';
    try { return new Date(value).toLocaleTimeString('ar-AE', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return '—'; }
  };
  const decisionRows = function (list) {
    return '<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>الطالب</th><th>المخالفة المحذوفة</th><th>النقاط المردودة</th><th>الرصيد</th><th>صاحب القرار</th><th>السبب</th></tr></thead><tbody>' +
      (list.map(function (x) {
        const deg = R.degrees[x.degree];
        return '<tr><td>' + fmt(x.decidedAt) + '<span class="sub">' + esc(decisionTime(x.decidedAt)) + '</span></td>' +
          '<td><strong>' + esc(x.studentName || '—') + '</strong><span class="sub">' + esc(x.className || '—') + '</span></td>' +
          '<td>' + esc(deg ? deg.title : 'مخالفة') + '<span class="sub">' + esc(x.itemText || '—') + '</span><span class="sub">سُجّلت بواسطة: ' + esc(x.recordedBy || '—') + ' — ' + esc(x.recordedAt || '—') + '</span></td>' +
          '<td><span class="badge ok">+' + esc(x.points) + '</span></td>' +
          '<td>' + esc(x.balanceBefore == null ? '—' : x.balanceBefore) + ' ← ' + esc(x.balanceAfter == null ? '—' : x.balanceAfter) + '</td>' +
          '<td><strong>' + esc(x.actorName || '—') + '</strong><span class="sub">' + esc(x.actorRole || '—') + '</span></td>' +
          '<td>' + esc(x.reason || '—') + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">لا توجد قرارات حذف بعد</td></tr>') + '</tbody></table></div>';
  };
  const sortedDecisions = function () {
    return (S.state.decisionLog || []).slice().sort(function (a, b) { return String(b.decidedAt || '').localeCompare(String(a.decidedAt || '')); });
  };

  /* ---------- نموذج الطالب ---------- */
  m.studentForm = function (id) {
    const st = id ? S.findStudent(id) : null;
    const body = '<form data-form="student" data-id="' + (id || '') + '">' +
      '<div class="form-row"><div><label class="field-label">اسم الطالب</label><input name="name" required value="' + esc(st ? st.name : '') + '"></div>' +
      field('الرقم المدرسي', '<input name="studentNo" value="' + esc(st ? st.studentNo : 'MBR-' + (1001 + S.state.students.length)) + '">') + '</div>' +
      '<div class="form-row"><div><label class="field-label">الصف</label><select name="className">' +
      S.options(S.state.settings.classes.map(function (c) { return { v: c, l: S.classLabel(c) }; }), st ? st.className : S.state.settings.classes[0], 'v', 'l') + '</select></div>' +
      field('رقم هاتف ولي الأمر', '<input name="parentPhone" type="tel" value="' + esc(st ? st.parentPhone : '') + '" placeholder="+9715XXXXXXXX">') + '</div>' +
      '<div class="form-row one">' + field('اسم ولي الأمر', '<input name="parentName" value="' + esc(st ? st.parentName : '') + '">') + '</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ بيانات الطالب</button></div></form>';
    S.openModal(st ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد', body, foot());
  };

  /* ---------- إنشاء إشعار ---------- */
  m.composeNotification = function (studentId, recordId) {
    const rec = recordId ? S.state.records.find(function (r) { return r.id === recordId; }) : null;
    const sid = studentId || (rec ? rec.studentId : (S.state.students[0] || {}).id);
    const students = S.state.students.map(function (s) { return { id: s.id, label: s.name + ' - ' + S.classLabel(s.className) }; });
    const body = '<div class="inline-note">سيتم إرسال الإشعار لولي الأمر عبر القناة المختارة. يمكنك تعديل النص قبل الإرسال.</div>' +
      '<form data-form="message"><input type="hidden" name="recordId" value="' + esc(recordId || '') + '"><div class="form-row">' +
      field('الطالب', '<select name="studentId">' + S.options(students, sid, 'id', 'label') + '</select>') +
      field('قناة الإرسال', '<select name="channel">' + S.options(['واتساب', 'رسالة نصية SMS', 'إشعار داخل التطبيق']) + '</select>') + '</div>' +
      '<div class="form-row one">' + field('نص الرسالة', '<textarea name="message" style="min-height:170px">' + esc(rec ? S.messageFor(rec) : S.fillTemplate(S.state.settings.whatsapp, { type: 'مخالفة سلوكية', student: 'اسم الطالب', class: 'الصف', date: fmt(S.today()), item: 'بند المخالفة', action: 'الإجراء', balance: 'الرصيد' })) + '</textarea>') + '</div>' +
      '<div class="form-actions"><button class="btn btn-success" type="submit">' + icon('phone') + ' حفظ وإرسال</button></div></form>';
    S.openModal('إشعار ولي الأمر', body, foot());
  };

  /* ---------- تفاصيل سجل ---------- */
  m.recordDetail = function (id) {
    const r = S.state.records.find(function (x) { return x.id === id; });
    if (!r) return;
    const st = S.findStudent(r.studentId) || {};
    const dg = R.degrees[r.degree];
    const body = '<div class="inline-note ' + (r.type === 'violation' ? 'warn' : '') + '"><strong>' + esc(r.type === 'violation' ? dg.title + ' — ' + dg.action : 'سلوك إيجابي متميز') + '</strong></div>' +
      '<div class="table-wrap"><table><tbody>' +
      '<tr><th>الطالب</th><td>' + esc(st.name) + ' (' + esc(S.classLabel(st.className)) + ')</td></tr>' +
      '<tr><th>التاريخ والوقت</th><td>' + fmt(r.date) + ' — ' + esc(r.time) + '</td></tr>' +
      '<tr><th>الفصل الدراسي</th><td>' + esc(r.term || S.termForDate(r.date)) + '</td></tr>' +
      '<tr><th>البند</th><td>' + esc(r.itemText) + '</td></tr>' +
      '<tr><th>النقاط</th><td>' + (r.type === 'violation' ? 'خصم ' : 'إضافة ') + r.points + '</td></tr>' +
      '<tr><th>المعلم المسجّل</th><td>' + esc(r.teacher) + '</td></tr>' +
      '<tr><th>ملاحظات</th><td>' + esc(r.note || '—') + '</td></tr>' +
      '<tr><th>حالة الإخطار</th><td>' + (r.notified ? 'تم إخطار ولي الأمر' : 'لم يتم الإخطار') + '</td></tr>' +
      '<tr><th>حالة الاعتماد</th><td>' + (r.degree >= 3 ? (r.approved ? 'معتمد من المدير' : 'بانتظار اعتماد المدير') : 'لا يتطلب اعتماداً') + '</td></tr>' +
      '<tr><th>التصعيد</th><td>' + (r.escalated ? 'تم فتح ملف دراسة حالة' : 'لا يوجد تصعيد') + '</td></tr>' +
      '</tbody></table></div>' +
      '<div class="form-actions" style="margin-top:14px"><button class="btn btn-success" data-action="compose-notification" data-id="' + r.id + '" data-record="1">' + icon('bell', 13) + ' إشعار ولي الأمر</button>' +
      (S.ui.role === 'principal' && r.degree >= 3 && !r.approved ? '<button class="btn btn-primary" data-action="approve-record" data-id="' + r.id + '">اعتماد العقوبة</button>' : '') +
      (typeof S.canManageRecordDecisions === 'function' && S.canManageRecordDecisions() && r.type === 'violation' ? '<button class="btn btn-danger" data-action="delete-record" data-id="' + r.id + '">حذف المخالفة ورد النقاط</button>' : '') + '</div>';
    S.openModal('تفاصيل السجل', body, foot());
  };

  /* ---------- حذف مخالفة ورد النقاط ---------- */
  m.confirmRecordDelete = function (id) {
    const r = S.state.records.find(function (x) { return x.id === id && x.type === 'violation'; });
    if (!r) return;
    if (typeof S.canManageRecordDecisions !== 'function' || !S.canManageRecordDecisions()) {
      S.toast('هذا القرار غير متاح لحسابك', 'error'); return;
    }
    const st = S.findStudent(r.studentId) || {};
    const body = '<div class="inline-note warn">سيتم حذف هذه المخالفة نهائياً، وإعادة <strong>' + esc(r.points) + '</strong> نقطة إلى رصيد الطالب، وتسجيل القرار باسمك مع السبب.</div>' +
      '<div class="table-wrap" style="margin:12px 0"><table><tbody>' +
      '<tr><th>الطالب</th><td>' + esc(st.name || '—') + ' — ' + esc(S.classLabel(st.className)) + '</td></tr>' +
      '<tr><th>المخالفة</th><td>' + esc(R.degrees[r.degree] ? R.degrees[r.degree].title : 'مخالفة') + ' — ' + esc(r.itemText) + '</td></tr>' +
      '<tr><th>التاريخ والمسجّل</th><td>' + fmt(r.date) + ' — ' + esc(r.teacher) + '</td></tr>' +
      '<tr><th>الرصيد الحالي</th><td>' + esc(st.balance == null ? '—' : st.balance) + ' ← ' + esc(S.projectedBalanceWithout(r)) + ' بعد الرد</td></tr>' +
      '</tbody></table></div>' +
      '<form data-form="record-delete" data-id="' + r.id + '">' +
      field('سبب الحذف ورد النقاط *', '<textarea name="reason" required style="min-height:110px" placeholder="مثال: تم تصحيح خطأ في تسجيل المخالفة بعد مراجعة ولي الأمر"></textarea>') +
      '<div class="form-actions"><button class="btn btn-danger" type="submit">' + icon('x', 14) + ' تأكيد الحذف ورد النقاط</button></div></form>';
    S.openModal('تأكيد حذف المخالفة ورد النقاط', body, foot(), true);
  };

  /* ---------- سجل قرارات الحذف ---------- */
  m.decisionLog = function () {
    if (typeof S.canManageRecordDecisions !== 'function' || !S.canManageRecordDecisions()) {
      S.toast('هذا القرار غير متاح لحسابك', 'error'); return;
    }
    const list = sortedDecisions();
    const body = '<div class="inline-note">كل قرارات حذف المخالفات ورد النقاط موثقة باسم صاحب القرار والسبب والتغيّر في رصيد الطالب.</div>' +
      '<div style="margin-top:12px">' + decisionRows(list) + '</div>';
    S.openModal('سجل قرارات حذف المخالفات', body, foot('<button type="button" class="btn" data-action="print-decision-log">' + icon('download', 14) + ' طباعة السجل</button>'), true);
  };

  /* ---------- ملف الطالب ---------- */
  m.studentFile = function (id) {
    const st = S.findStudent(id);
    if (!st) return;
    const c = S.counts(st.id);
    const rs = S.studentRecords(st.id);
    const cs = S.state.cases.filter(function (x) { return x.studentId === st.id; });
    const body = '<div class="student-hero"><div class="av">' + esc(S.initials(st.name)) + '</div><div><h1>' + esc(st.name) + '</h1><p>' + esc(S.classLabel(st.className)) + ' — ' + esc(st.studentNo) + '</p></div><div class="score"><b>' + st.balance + '</b><small>من 100</small></div></div>' +
      '<div class="grid grid-3" style="margin-top:14px">' +
      '<div class="stat"><div class="stat-ico">' + icon('alert') + '</div><div><div class="stat-val">' + c.violations + '</div><div class="stat-label">مخالفات</div></div></div>' +
      '<div class="stat success"><div class="stat-ico">' + icon('star') + '</div><div><div class="stat-val">+' + c.points + '</div><div class="stat-label">نقاط إيجابية</div></div></div>' +
      '<div class="stat warn"><div class="stat-ico">' + icon('file') + '</div><div><div class="stat-val">' + cs.length + '</div><div class="stat-label">حالات دراسة</div></div></div></div>' +
      '<h4 style="color:var(--brand);margin:18px 0 8px">السجل الزمني</h4><div class="timeline">' +
      (rs.map(function (r) {
        return '<div class="tl-item ' + r.type + '"><div class="tl-head">' + esc(r.type === 'violation' ? R.degrees[r.degree].title : 'سلوك إيجابي') +
          ' <span class="badge ' + (r.type === 'violation' ? 'g' + r.degree : 'ok') + '">' + (r.type === 'violation' ? '-' : '+') + r.points + '</span></div>' +
          '<div class="tl-sub">' + fmt(r.date) + ' — ' + esc(r.teacher) + '</div><div class="tl-text">' + esc(r.itemText) + '</div></div>';
      }).join('') || '<div class="empty">لا توجد أحداث</div>') + '</div>' +
      (cs.length ? '<h4 style="color:var(--brand);margin:10px 0 8px">حالات دراسة الحالة</h4>' + cs.map(function (x) {
        return '<div class="alert-item warning"><div class="meta"><strong>' + esc(x.reason) + '</strong><small>' + fmt(x.openedAt) + ' — ' + esc(x.status) + '</small></div></div>';
      }).join('') : '');
    S.openModal('الملف السلوكي للطالب', body,
      foot('<button class="btn" data-action="issue-warning" data-id="' + st.id + '">إنذار</button>' +
        '<button class="btn btn-gold" data-action="issue-certificate" data-id="' + st.id + '">شهادة تقدير</button>' +
        '<button class="btn btn-primary" data-action="print-student-file" data-id="' + st.id + '">طباعة الملف</button>'), true);
  };

  /* ---------- حسم حالة ---------- */
  m.resolveCase = function (id) {
    const c = S.state.cases.find(function (x) { return x.id === id; });
    if (!c) return;
    const st = S.findStudent(c.studentId) || {};
    const body = '<div class="inline-note warn"><strong>' + esc(st.name) + ':</strong> ' + esc(c.reason) + '</div>' +
      '<form data-form="case" data-id="' + id + '">' +
      '<div class="form-row one"><label class="field-label">قرار المرشد / الإدارة</label><input name="decision" required placeholder="مثال: خطة متابعة أسبوعية لمدة شهر"></div>' +
      '<div class="form-row one"><label class="field-label">ملاحظات ختامية</label><textarea name="notes">' + esc(c.notes || '') + '</textarea></div>' +
      '<div class="form-row one"><label class="field-label">حالة الحالة</label><select name="status">' +
      S.options(['تم الحسم', 'محالة للإدارة', 'مستمرة تحت المتابعة'], c.status === 'مفتوحة' ? 'تم الحسم' : c.status) + '</select></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ القرار</button></div></form>';
    S.openModal('حسم حالة دراسة', body, foot());
  };

  /* ---------- استعادة نسخة ---------- */
  m.importForm = function () {
    const body = '<div class="inline-note warn">سيتم استبدال البيانات الحالية بالكامل بالملف الذي تختاره. تأكد من أخذ نسخة احتياطية أولاً.</div>' +
      '<form data-form="import"><div class="form-row one"><label class="field-label">ملف النسخة الاحتياطية (JSON)</label><input type="file" name="file" accept="application/json,.json" required></div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('upload') + ' استعادة البيانات</button></div></form>';
    S.openModal('استعادة نسخة احتياطية', body, foot());
  };

  m.confirmDelete = function (id) {
    const st = S.findStudent(id);
    if (!st) return;
    S.openModal('تأكيد الحذف', '<p>سيتم حذف الطالب <strong>' + esc(st.name) + '</strong> وجميع سجلاته وإشعاراته. لا يمكن التراجع عن هذا الإجراء.</p>',
      '<button type="button" class="btn" data-action="close-modal">إلغاء</button><button type="button" class="btn btn-danger" data-action="confirm-delete-student" data-id="' + id + '">حذف نهائي</button>');
  };
  m.confirmReset = function () {
    S.openModal('تأكيد إعادة الضبط', '<p>سيتم مسح جميع البيانات والإشعارات الحالية والعودة إلى <strong>البيانات الرسمية</strong> المستخرجة من ملفات المدرسة (الطلاب، الصفوف، الهيئة الإدارية والتعليمية). يرجى أخذ نسخة احتياطية قبل المتابعة.</p>',
      '<button type="button" class="btn" data-action="close-modal">إلغاء</button><button type="button" class="btn btn-danger" data-action="confirm-reset">إعادة الضبط</button>');
  };
  m.confirmRecover = function () {
    const info = S.storageInfo();
    if (!info.prev) { S.toast('لا توجد نسخة سابقة متاحة', 'error'); return; }
    const when = info.prev.savedAt ? new Date(info.prev.savedAt).toLocaleString('ar-AE') : '—';
    S.openModal('تأكيد استعادة النسخة السابقة',
      '<p>تحتوي النسخة المحفوظة تلقائياً في هذا المتصفح على <strong>' + info.prev.records + ' سجل</strong>، وتاريخها <strong>' + esc(when) + '</strong>.</p>' +
      '<div class="inline-note warn">ستُستبدل البيانات الحالية بالكامل. صدّر نسخة احتياطية أولاً إذا لم تكن متأكداً.</div>',
      '<button type="button" class="btn" data-action="close-modal">إلغاء</button><button type="button" class="btn btn-primary" data-action="confirm-recover">استعادة النسخة السابقة</button>');
  };

  /* ---------- مستندات الطباعة ---------- */
  const docHead = function (title) {
    return '<div class="doc-head"><div><strong style="color:#0b3d66;font-size:16px">' + esc(S.state.settings.school) + '</strong><br><small>التعليم الثانوي - بنين</small></div>' +
      '<div class="doc-logo">س</div><div style="text-align:left"><small>العام الدراسي</small><br><strong>' + esc(S.state.settings.year) + '</strong></div></div>' +
      '<h1>' + esc(title) + '</h1>';
  };
  const signRow = function () {
    return '<div class="sign"><div>المرشد الأكاديمي<br><strong>' + esc(S.state.settings.counselor) + '</strong><br><br>التوقيع: …………………</div>' +
      '<div>مدير المدرسة<br><strong>' + esc(S.state.settings.principal) + '</strong><br><br>التوقيع: …………………</div></div>';
  };

  d.decisionLog = function () {
    if (typeof S.canManageRecordDecisions !== 'function' || !S.canManageRecordDecisions()) {
      S.toast('هذا القرار غير متاح لحسابك', 'error'); return;
    }
    S.printWindow(S.printDocWrap(docHead('سجل قرارات حذف المخالفات') + decisionRows(sortedDecisions()) + signRow()));
  };

  d.warning = function (id) {
    const st = S.findStudent(id); if (!st) return;
    const last = S.studentRecords(st.id).filter(function (r) { return r.type === 'violation'; })[0];
    S.printWindow(S.printDocWrap(docHead('إنذار سلوكي') +
      '<div class="doc-box"><strong>الطالب:</strong> ' + esc(st.name) + ' &nbsp;&nbsp; <strong>الصف:</strong> ' + esc(S.classLabel(st.className)) + ' &nbsp;&nbsp; <strong>الرقم المدرسي:</strong> ' + esc(st.studentNo) + '<br>' +
      '<strong>الرصيد السلوكي الحالي:</strong> ' + st.balance + ' من 100<br>' +
      '<strong>سبب الإنذار:</strong> ' + esc(last ? last.itemText : 'انخفاض الرصيد السلوكي') + '<br>' +
      '<strong>الإجراء:</strong> ' + esc(last && R.degrees[last.degree] ? R.degrees[last.degree].action : 'متابعة تربوية') + '<br>' +
      '<strong>التاريخ:</strong> ' + fmt(S.today()) + '</div>' +
      '<p>نأمل من ولي الأمر التعاون مع المدرسة لمتابعة سلوك ابنه، والعمل على تصحيحه خلال الفترة القادمة، مع إبداء أي ملاحظات للمرشد الأكاديمي.</p>' + signRow()));
  };

  d.certificate = function (id) {
    const st = S.findStudent(id); if (!st) return;
    const c = S.counts(st.id);
    S.printWindow(S.printDocWrap(docHead('شهادة تقدير للسلوك المتميز') +
      '<div style="text-align:center;font-size:18px;margin:26px 0">يشهد المرشد الأكاديمي في مدرسة محمد بن راشد بأن</div>' +
      '<div style="text-align:center;font-size:26px;color:#0b3d66;font-weight:800;margin:16px">' + esc(st.name) + '</div>' +
      '<div style="text-align:center;font-size:16px">من صف ' + esc(S.classLabel(st.className)) + ' قد حصل على هذه الشهادة تقديراً لسلوكه المتميز والتزامه بقيم المدرسة، حيث بلغ رصيده السلوكي <strong>' + st.balance + ' من 100</strong>، وله <strong>' + c.points + '</strong> نقطة سلوك إيجابي.</div>' +
      '<p style="margin-top:26px;text-align:center">مع التمنيات بالتوفيق والاستمرار في ممارسة السلوك الإيجابي.</p>' + signRow()));
  };

  d.studentFile = function (id) {
    const st = S.findStudent(id); if (!st) return;
    const rs = S.studentRecords(st.id);
    S.printWindow(S.printDocWrap(docHead('الملف السلوكي للطالب') +
      '<div class="doc-box"><strong>الطالب:</strong> ' + esc(st.name) + ' &nbsp;&nbsp; <strong>الصف:</strong> ' + esc(S.classLabel(st.className)) + ' &nbsp;&nbsp; <strong>الرقم:</strong> ' + esc(st.studentNo) + '<br>' +
      '<strong>ولي الأمر:</strong> ' + esc(st.parentName) + ' &nbsp;&nbsp; <strong>الهاتف:</strong> ' + esc(st.parentPhone) + '<br><strong>الرصيد الحالي:</strong> ' + st.balance + ' / 100</div>' +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th>التاريخ</th><th>النوع</th><th>الدرجة</th><th>البند</th><th>النقاط</th><th>المعلم</th></tr></thead><tbody>' +
      rs.map(function (r) {
        return '<tr><td>' + fmt(r.date) + '</td><td>' + (r.type === 'violation' ? 'مخالفة' : 'إيجابي') + '</td><td>' + (r.type === 'violation' ? esc(R.degrees[r.degree].title) : '—') + '</td><td>' + esc(r.itemText) + '</td><td>' + (r.type === 'violation' ? '-' : '+') + r.points + '</td><td>' + esc(r.teacher) + '</td></tr>';
      }).join('') + '</tbody></table>' + signRow()));
  };

  d.report = function () {
    const f = S.ui.filters;
    const recs = S.state.records.filter(S.visibleRecord).filter(function (r) {
      return (f.period === 'all' || S.inDays(r.date, Number(f.period))) &&
        (f.term === 'all' || (r.term || S.termForDate(r.date)) === f.term) &&
        (f.className === 'all' || (S.findStudent(r.studentId) || {}).className === f.className);
    });
    const viol = recs.filter(function (r) { return r.type === 'violation'; });
    const pos = recs.filter(function (r) { return r.type === 'positive'; });
    const allForCompare = S.state.records.filter(S.visibleRecord).filter(function (r) {
      return f.className === 'all' || (S.findStudent(r.studentId) || {}).className === f.className;
    });
    const termRows = R.terms.map(function (term) {
      const tr = allForCompare.filter(function (r) { return (r.term || S.termForDate(r.date)) === term; });
      const tv = tr.filter(function (r) { return r.type === 'violation'; });
      const tp = tr.filter(function (r) { return r.type === 'positive'; });
      return {
        term: term, violations: tv.length, positives: tp.length,
        deducted: tv.reduce(function (a, r) { return a + Number(r.points || 0); }, 0),
        added: tp.reduce(function (a, r) { return a + Number(r.points || 0); }, 0)
      };
    });
    const maxV = Math.max.apply(null, termRows.map(function (x) { return x.violations; }).concat([0]));
    const minV = Math.min.apply(null, termRows.map(function (x) { return x.violations; }).concat([0]));
    const bestNames = termRows.filter(function (x) { return x.violations === minV; }).map(function (x) { return x.term; }).join(' + ');
    const worstNames = termRows.filter(function (x) { return x.violations === maxV; }).map(function (x) { return x.term; }).join(' + ');
    const students = f.className === 'all' ? S.scopedStudents() : S.scopedStudents().filter(function (s) { return s.className === f.className; });
    const avg = students.length ? Math.round(students.reduce(function (a, s) { return a + (s.balance || 0); }, 0) / students.length) : 0;
    const donutSegments = [
      { label: 'مخالفات', value: viol.length, color: '#cf4545' },
      { label: 'إيجابيات', value: pos.length, color: '#0f9f8f' }
    ];
    const degreeColors = { 1: '#d8a93b', 2: '#e07a45', 3: '#cf4545', 4: '#8e2424' };
    const degreeRows = [1, 2, 3, 4].map(function (dgr) {
      return {
        label: R.degrees[dgr].title.replace('الدرجة ', ''),
        value: viol.filter(function (r) { return r.degree === dgr; }).length,
        color: degreeColors[dgr]
      };
    });
    const areaSeries = [
      { name: 'مخالفات', color: '#cf4545', values: termRows.map(function (x) { return x.violations; }) },
      { name: 'إيجابيات', color: '#0f9f8f', values: termRows.map(function (x) { return x.positives; }) }
    ];
    const areaLabels = R.terms.map(function (term) { return term.replace('الفصل الدراسي ', ''); });
    const classes = S.state.settings.classes.filter(function (c) { return f.className === 'all' || c === f.className; });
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
    S.printWindow(S.printDocWrap(docHead('التقرير السلوكي المجمّع') +
      '<div class="doc-box"><strong>الفترة:</strong> ' + (f.period === 'all' ? 'كامل العام الدراسي' : 'آخر ' + f.period + ' يوماً') +
      ' &nbsp;&nbsp; <strong>الفصل الدراسي:</strong> ' + esc(f.term === 'all' || !f.term ? 'كل الفصول الدراسية' : f.term) +
      ' &nbsp;&nbsp; <strong>الصف:</strong> ' + esc(f.className === 'all' ? 'جميع الصفوف' : S.classLabel(f.className)) + '<br>' +
      '<strong>إجمالي المخالفات:</strong> ' + viol.length + ' &nbsp;&nbsp; <strong>السلوكيات الإيجابية:</strong> ' + pos.length + ' &nbsp;&nbsp; <strong>الدرجات المخصومة:</strong> ' + viol.reduce(function (a, r) { return a + r.points; }, 0) + '</div>' +
      '<h3>المؤشرات البصرية</h3>' +
      '<div class="chart-grid">' +
      '<div class="card"><div class="card-head"><h3>نسبة المخالفات إلى الإيجابيات</h3></div><div class="card-body">' +
      S.charts.donut(donutSegments, { center: viol.length + pos.length, centerLabel: 'إجمالي السجلات' }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>مؤشر متوسط الرصيد</h3></div><div class="card-body">' +
      S.charts.gauge(avg, { color: avg >= 80 ? '#0f9f8f' : (avg >= 40 ? '#d8a93b' : '#cf4545'), label: 'متوسط رصيد الطلاب' }) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>اتجاه الرصد عبر الفصول الدراسية</h3></div><div class="card-body">' +
      S.charts.area(areaSeries, areaLabels) + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>توزيع المخالفات حسب الدرجة</h3></div><div class="card-body">' +
      S.charts.vbars(degreeRows) + '</div></div></div>' +
      '<h3>خريطة حرارية: المخالفات حسب الصف والفصل</h3>' +
      (heatRows.length ? S.charts.heatmap(heatRows, areaLabels) : '<p>لا توجد بيانات لعرض الخريطة الحرارية</p>') +
      '<h3>مقارنة الفصول الدراسية (كامل العام الدراسي)</h3>' +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th>الفصل الدراسي</th><th>المخالفات</th><th>الدرجات المخصومة</th><th>الإيجابيات</th><th>النقاط المضافة</th></tr></thead><tbody>' +
      termRows.map(function (x) {
        return '<tr><td>' + esc(x.term) + '</td><td>' + x.violations + '</td><td>' + x.deducted + '</td><td>' + x.positives + '</td><td>+' + x.added + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (allForCompare.length ? '<p><strong>قراءة المقارنة:</strong> أقل فصل في رصد المخالفات: ' + esc(bestNames) + ' (' + minV + ') — أكثر فصل في رصد المخالفات: ' + esc(worstNames) + ' (' + maxV + ').</p>' : '') +
      '<h3>ملخص حسب الصف</h3>' +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th>الصف</th><th>المخالفات</th><th>الدرجات المخصومة</th><th>الإيجابيات</th></tr></thead><tbody>' +
      S.state.settings.classes.map(function (c) {
        const vv = viol.filter(function (r) { return (S.findStudent(r.studentId) || {}).className === c; });
        const pp = pos.filter(function (r) { return (S.findStudent(r.studentId) || {}).className === c; });
        if (!vv.length && !pp.length) return '';
        return '<tr><td>' + esc(S.classLabel(c)) + '</td><td>' + vv.length + '</td><td>' + vv.reduce(function (a, r) { return a + r.points; }, 0) + '</td><td>' + pp.length + '</td></tr>';
      }).join('') + '</tbody></table>' + signRow()));
  };

  d.leaderboard = function () {
    const list = S.scopedStudents().slice().sort(function (a, b) { return (b.balance || 0) - (a.balance || 0); }).slice(0, 20);
    S.printWindow(S.printDocWrap(docHead('لوحة الشرف - السلوك المتميز') +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th>الترتيب</th><th>الطالب</th><th>الصف</th><th>الرصيد</th><th>النقاط الإيجابية</th></tr></thead><tbody>' +
      list.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td>' + esc(S.classLabel(s.className)) + '</td><td>' + s.balance + '</td><td>+' + S.counts(s.id).points + '</td></tr>'; }).join('') +
      '</tbody></table>' + signRow()));
  };

  d.regulation = function () {
    let body = docHead('لائحة إدارة سلوك الطلبة');
    [1, 2, 3, 4].forEach(function (k) {
      body += '<h3 style="color:' + R.degrees[k].color + '">' + esc(R.degrees[k].title) + ' — ' + esc(R.degrees[k].action) + ' (خصم ' + R.degrees[k].points + ')</h3><ol>' +
        R.violations[k].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>';
    });
    body += '<h3 style="color:#1f9d6b">معايير السلوك المتميز</h3>' + R.positiveCategories.map(function (c) {
      return '<h4>' + esc(c.title) + '</h4><ol>' + c.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>';
    }).join('');
    body += '<h3>قواعد التصعيد</h3><p>10 درجات من مخالفات الدرجة الأولى أو 20 درجة من الدرجة الثانية تؤدي إلى فتح ملف دراسة حالة. الدرجة الثالثة والرابعة تحال للمدير والمرشد وتطبيق الإجراءات الواردة بالمادة 8.</p>' + signRow();
    S.printWindow(S.printDocWrap(body));
  };

  d.parentReport = function (id) {
    const st = S.findStudent(id); if (!st) return;
    const week = S.studentRecords(st.id).filter(function (r) { return S.inDays(r.date, 7); });
    S.printWindow(S.printDocWrap(docHead('تقرير أسبوعي للسلوك') +
      '<div class="doc-box"><strong>الطالب:</strong> ' + esc(st.name) + ' &nbsp;&nbsp; <strong>الصف:</strong> ' + esc(S.classLabel(st.className)) + '<br><strong>الرصيد:</strong> ' + st.balance + ' / 100 &nbsp;&nbsp; <strong>تاريخ التقرير:</strong> ' + fmt(S.today()) + '</div>' +
      '<table style="width:100%;border-collapse:collapse"><thead><tr><th>التاريخ</th><th>الحدث</th><th>النقاط</th></tr></thead><tbody>' +
      week.map(function (r) { return '<tr><td>' + fmt(r.date) + '</td><td>' + esc(r.itemText) + '</td><td>' + (r.type === 'violation' ? '-' : '+') + r.points + '</td></tr>'; }).join('') +
      '</tbody></table><p>لأي استفسار، يرجى التواصل مع الأستاذ أحمد المغاوري (المرشد الأكاديمي).</p>'));
  };
})();
