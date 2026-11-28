/* ============================================================
   سلوكي - واجهات اللائحة والإعدادات وبوابتي الطالب وولي الأمر
   ============================================================ */
(function () {
  'use strict';
  const S = window.S, R = S.R, esc = S.esc, icon = S.icon, fmt = S.fmtDate;
  S.views = S.views || {};
  const v = S.views;

  const head = function (title, sub, actions) {
    return '<div class="page-head"><div><h1>' + title + '</h1><p>' + sub + '</p></div>' +
      '<div class="toolbar no-print">' + (actions || '') + '</div></div>';
  };
  const stat = function (ico, value, label, kind) {
    return '<div class="stat ' + (kind || '') + '"><div class="stat-ico">' + icon(ico, 22) + '</div>' +
      '<div><div class="stat-val">' + value + '</div><div class="stat-label">' + label + '</div></div></div>';
  };

  /* ---------------- اللائحة ---------------- */
  v.regulation = function () {
    let html = head('لائحة إدارة سلوك الطلبة', 'النص المعتمد — ' + esc(S.state.settings.school),
      '<button class="btn" data-action="print-regulation">' + icon('print') + ' طباعة اللائحة</button>') +
      '<div class="inline-note"><strong>مقياس الرصيد السلوكي:</strong> يبدأ الطالب بـ 100 درجة. المستوى الإيجابي 80 درجة فأكثر، والمستوى غير المقبول 20 درجة أو أقل. يتم خصم الدرجات حسب درجة المخالفة، وتُضاف نقاط السلوك المتميز لرفع الرصيد.</div>' +
      '<div class="grid grid-2">';
    [1, 2, 3, 4].forEach(function (d) {
      const g = R.degrees[d];
      html += '<div class="card"><div class="card-head"><h3><span class="badge g' + d + '">' + esc(g.title) + '</span> ' + esc(g.action) + '</h3>' +
        '<span class="badge g' + d + '">خصم ' + g.points + '</span></div><div class="card-body reg-degree" style="border-right-color:' + g.color + '">' +
        '<div class="reg-meta">' + esc(g.note) + '</div><ol class="reg-list">' +
        R.violations[d].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div></div>';
    });
    html += '</div>';
    html += '<div class="card"><div class="card-head"><h3>' + icon('star') + ' معايير السلوك المتميز والإيجابي</h3><span class="badge ok">نقاط تعويضية</span></div><div class="card-body"><div class="grid grid-2">' +
      R.positiveCategories.map(function (c) {
        return '<div class="reg-cat"><h4>' + esc(c.title) + '</h4><ul class="reg-list">' +
          c.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div></div></div>';
    html += '<div class="card"><div class="card-head"><h3>' + icon('alert') + ' قواعد التصعيد ودراسة الحالة</h3></div><div class="card-body">' +
      '<div class="alert-item warning"><div class="meta"><strong>الدرجة الأولى</strong><small>إذا وصل إجمالي الحسم المتراكم بسبب تكرار مخالفات الدرجة الأولى من نوع أو أكثر إلى 10 درجات فأكثر، أو تكررت 3 مرات، يُفتح ملف دراسة حالة ويُخطر المرشد.</small></div><span class="badge g1">10 درجات</span></div>' +
      '<div class="alert-item warning"><div class="meta"><strong>الدرجة الثانية</strong><small>إذا وصل إجمالي الحسم المتراكم بسبب تكرار مخالفات الدرجة الثانية من نوع أو أكثر إلى 20 درجة فأكثر، يُفتح ملف دراسة حالة.</small></div><span class="badge g2">20 درجة</span></div>' +
      '<div class="alert-item critical"><div class="meta"><strong>الدرجة الثالثة والرابعة</strong><small>حسم الدرجة كاملة مع اتخاذ الإجراءات الواردة بالمادة 8، وأخذ تعهد من الطالب وولي الأمر، وتحويل فوري للمدير والمرشد الأكاديمي.</small></div><span class="badge g4">إجراءات المادة 8</span></div>' +
      '<div class="inline-note" style="margin-top:14px">' + esc(R.material8) + '</div></div></div>';
    return html;
  };

  /* ---------------- الإعدادات ---------------- */
  v.settings = function () {
    const s = S.state.settings;
    return head('إعدادات النظام', 'تخصيص البيانات العامة وقوالب الرسائل والنقاط',
      '<button class="btn" data-action="export-json">' + icon('download') + ' نسخة احتياطية</button>' +
      '<button class="btn" data-action="import-json">' + icon('upload') + ' استعادة نسخة</button>' +
      '<button class="btn btn-primary" data-action="import-data">' + icon('upload') + ' استيراد بيانات حقيقية</button>') +
      '<form data-form="settings"><div class="grid grid-2">' +
      '<div class="card"><div class="card-head"><h3>' + icon('settings') + ' البيانات العامة</h3></div><div class="card-body">' +
      '<div class="form-row one"><label class="field-label">اسم المدرسة</label><input name="school" value="' + esc(s.school) + '"></div>' +
      '<div class="form-row"><div><label class="field-label">العام الدراسي</label><input name="year" value="' + esc(s.year) + '"></div>' +
      '<div><label class="field-label">رقم المرشد للتواصل</label><input name="counselorPhone" value="' + esc(s.counselorPhone) + '"></div></div>' +
      '<div class="form-row"><div><label class="field-label">رقم الدعم الفني</label><input name="supportPhone" value="' + esc(s.supportPhone || '') + '"></div>' +
      '<div><label class="field-label">المطوّر</label><input value="' + esc(s.developer || 'الأستاذ علاء محمد عبدالسميع') + '" disabled></div></div>' +
      '<div class="form-row"><div><label class="field-label">مدير المدرسة</label><input name="principal" value="' + esc(s.principal) + '"></div>' +
      '<div><label class="field-label">المرشد الأكاديمي</label><input name="counselor" value="' + esc(s.counselor) + '"></div></div>' +
      '<div class="form-row"><div><label class="field-label">نقاط السلوك الإيجابي العادية</label><input type="number" name="positivePoints" min="1" max="20" value="' + esc(s.positivePoints) + '"></div>' +
      '<div><label class="field-label">نقاط الأدوار القيادية</label><input type="number" name="leadershipPoints" min="1" max="20" value="' + esc(s.leadershipPoints) + '"></div></div>' +
      '<button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الإعدادات</button></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('bell') + ' قوالب الرسائل</h3><span class="hint">المتغيرات: {student} {class} {date} {item} {action} {balance} {type}</span></div><div class="card-body">' +
      '<div class="form-row one"><label class="field-label">رسالة واتساب</label><textarea name="whatsapp" style="min-height:150px">' + esc(s.whatsapp) + '</textarea></div>' +
      '<div class="form-row one"><label class="field-label">رسالة نصية SMS</label><textarea name="sms" style="min-height:100px">' + esc(s.sms) + '</textarea></div>' +
      '<button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ القوالب</button></div></div></div></form>' +
      '<div class="card"><div class="card-head"><h3>' + icon('users') + ' الصفوف والمستخدمون</h3></div><div class="card-body">' +
      '<p style="font-size:12px;color:var(--muted)">الصفوف المعتمدة: ' + s.classes.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') + '</p>' +
      '<div class="table-wrap"><table><thead><tr><th>المستخدم</th><th>الصلاحية</th><th>الصف/المتابعة</th></tr></thead><tbody>' +
      S.state.users.map(function (u) {
        const r = R.roles.find(function (x) { return x.id === u.role; });
        return '<tr><td>' + esc(u.name) + '</td><td>' + esc(r ? r.name : u.role) + '</td><td>' + esc(u.className || 'الكل') + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('trash') + ' إدارة البيانات</h3></div><div class="card-body">' +
      '<div class="inline-note warn">تُحفظ البيانات محلياً في هذا المتصفح. استخدم "نسخة احتياطية" قبل مسح البيانات أو تغيير الجهاز.</div>' +
      '<div class="form-actions"><button class="btn" data-action="export-json">' + icon('download') + ' تصدير كل البيانات (JSON)</button>' +
      '<button class="btn" data-action="import-json">' + icon('upload') + ' استعادة من ملف</button>' +
      '<button class="btn btn-danger" data-action="reset-data">إعادة الضبط للبيانات الرسمية</button></div></div></div>';
  };

  /* ---------------- بوابة الطالب ---------------- */
  v.studentPortal = function () {
    const st = S.ui.portalStudentId ? S.findStudent(S.ui.portalStudentId) : null;
    if (!st) return head('بوابة الطالب', 'هذه البيانات خاصة بحسابك فقط') +
      '<div class="card"><div class="empty"><span class="big">🔒</span>يرجى تسجيل الدخول برقمك المدرسي أو رقم هاتف ولي الأمر لعرض بياناتك.</div></div>';
    S.ui.portalStudentId = st.id;
    const rs = S.studentRecords(st.id);
    const c = S.counts(st.id);
    const cls = S.balanceClass(st.balance);
    const quote = R.defaultMessages.motivation[new Date().getDate() % R.defaultMessages.motivation.length];
    const rank = S.state.students.slice().sort(function (a, b) { return (b.balance || 0) - (a.balance || 0); }).findIndex(function (x) { return x.id === st.id; }) + 1;
    return head('مرحباً ' + st.name, 'رصيدك السلوكي ومتابعة الأستاذ أحمد المغاوري',
      '<button class="btn" data-action="nav" data-view="regulation">' + icon('book') + ' اللائحة</button>') +
      '<div class="student-hero"><div class="av">' + esc(S.initials(st.name)) + '</div><div><h1>' + esc(st.name) + '</h1><p>الصف ' + esc(st.className) + ' — ' + esc(st.studentNo) + ' — ' + esc(S.state.settings.year) + '</p>' +
      '<span class="badge gold" style="margin-top:6px">ترتيبك في السلوك: ' + rank + '</span></div>' +
      '<div class="score"><b>' + st.balance + '</b><small>من 100 درجة سلوكية</small></div></div>' +
      (cls === 'low' ? '<div class="inline-note danger" style="margin-top:16px"><strong>تنبيه هام:</strong> رصيدك وصل إلى المستوى غير المقبول. يرجى مراجعة الأستاذ أحمد المغاوري (المرشد الأكاديمي) لوضع خطة تحسين.</div>' : '') +
      '<div class="grid grid-4" style="margin-top:16px">' +
      stat('alert', c.violations, 'مخالفات مسجلة', c.violations ? 'danger' : '') +
      stat('star', '+' + c.points, 'نقاط إيجابية', 'success') +
      stat('trophy', rank, 'ترتيبك في المدرسة', 'gold') +
      stat('heart', st.balance >= R.thresholds.positiveBalance ? 'مميز' : 'يحتاج تحسناً', 'مستوى السلوك', st.balance >= R.thresholds.positiveBalance ? 'success' : 'warn') + '</div>' +
      '<div class="grid grid-2" style="margin-top:16px"><div class="quote"><div>' + icon('spark', 26) + '</div><p>' + esc(quote) + '</p><small>رسالة تحفيزية من المرشد الأكاديمي</small></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('chart') + ' تقدمك السلوكي</h3></div><div class="card-body">' +
      '<div style="font-size:12px;color:var(--muted);margin-bottom:8px">الرصيد الحالي</div><div class="progress ' + (cls === 'high' ? '' : cls) + '" style="height:16px"><i style="width:' + st.balance + '%"></i></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:8px"><span>0 - خطر</span><span>80 - إيجابي</span><span>100 - متميز</span></div>' +
      '<div class="inline-note" style="margin-top:14px">النقاط الإيجابية ترفع رصيدك، والمخالفات تخصم منه. حافظ على انضباطك للوصول إلى لوحة الشرف.</div></div></div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('clock') + ' سجلك السلوكي</h3><span class="hint">آخر 12 حدثاً</span></div><div class="card-body"><div class="timeline">' +
      (rs.slice(0, 12).map(function (r) {
        const d = R.degrees[r.degree];
        return '<div class="tl-item ' + r.type + '"><div class="tl-head">' + esc(r.type === 'violation' ? (d && d.title) : 'سلوك إيجابي') +
          ' <span class="badge ' + (r.type === 'violation' ? 'g' + r.degree : 'ok') + '">' + (r.type === 'violation' ? '-' : '+') + r.points + '</span></div>' +
          '<div class="tl-sub">' + fmt(r.date) + ' — ' + esc(r.teacher) + '</div><div class="tl-text">' + esc(r.itemText) + '</div></div>';
      }).join('') || '<div class="empty">لا توجد أحداث مسجلة بعد — واصل التميز</div>') + '</div></div></div>';
  };

  /* ---------------- بوابة ولي الأمر ---------------- */
  v.parentPortal = function () {
    const st = S.ui.portalStudentId ? S.findStudent(S.ui.portalStudentId) : null;
    if (!st) return head('متابعة ابني', 'هذه البيانات خاصة بحسابك فقط') +
      '<div class="card"><div class="empty"><span class="big">🔒</span>يرجى تسجيل الدخول برقم الطالب المدرسي لعرض مستوى ابنك.</div></div>';
    S.ui.portalStudentId = st.id;
    const c = S.counts(st.id);
    const notes = S.state.notifications.filter(function (n) { return n.studentId === st.id; }).slice(0, 8);
    const week = S.studentRecords(st.id).filter(function (r) { return S.inDays(r.date, 7); });
    const cls = S.balanceClass(st.balance);
    return head('متابعة ابني', 'تحديثات مباشرة من الأستاذ أحمد المغاوري — المرشد الأكاديمي',
      '<span class="top-chip">' + icon('shield', 13) + ' بيانات ابنك فقط</span>') +
      '<div class="student-hero"><div class="av">' + esc(S.initials(st.name)) + '</div><div><h1>' + esc(st.name) + '</h1><p>الصف ' + esc(st.className) + ' — ' + esc(st.studentNo) + '</p></div>' +
      '<div class="score"><b>' + st.balance + '</b><small>رصيد السلوك من 100</small></div></div>' +
      '<div class="grid grid-4" style="margin-top:16px">' +
      stat('alert', c.violations, 'مخالفات خلال العام', c.violations ? 'danger' : '') +
      stat('star', '+' + c.points, 'نقاط إيجابية', 'success') +
      stat('clock', week.length, 'أحداث آخر 7 أيام', 'gold') +
      stat('heart', cls === 'high' ? 'إيجابي' : (cls === 'mid' ? 'يحتاج متابعة' : 'خطر'), 'تقييم السلوك', cls === 'high' ? 'success' : (cls === 'mid' ? 'warn' : 'danger')) + '</div>' +
      '<div class="grid grid-2" style="margin-top:16px"><div class="card"><div class="card-head"><h3>' + icon('bell') + ' الإشعارات المستلمة</h3></div><div class="card-body">' +
      (notes.map(function (n) {
        return '<div class="alert-item ' + (n.status === 'تم الإرسال' ? '' : 'warning') + '"><div class="meta"><strong>' + esc(n.channel) + '</strong><small>' + fmt(n.date) + ' — ' + esc(n.status) + '</small><div style="font-size:11.5px;margin-top:4px">' + esc(n.message).slice(0, 130) + '</div></div></div>';
      }).join('') || '<div class="empty">لا توجد إشعارات بعد</div>') + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('file') + ' التقرير الأسبوعي</h3><button class="btn btn-sm" data-action="print-parent-report" data-id="' + st.id + '">' + icon('print', 13) + ' طباعة</button></div><div class="card-body">' +
      '<div class="inline-note">خلال آخر 7 أيام: ' + week.filter(function (r) { return r.type === 'violation'; }).length + ' مخالفة، و' + week.filter(function (r) { return r.type === 'positive'; }).length + ' سلوك إيجابي.</div>' +
      '<div class="timeline">' + week.slice(0, 7).map(function (r) {
        return '<div class="tl-item ' + r.type + '"><div class="tl-head">' + esc(r.type === 'violation' ? R.degrees[r.degree].title : 'سلوك إيجابي') + '</div>' +
          '<div class="tl-sub">' + fmt(r.date) + '</div><div class="tl-text">' + esc(r.itemText) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="form-actions"><a class="btn btn-success" target="_blank" rel="noopener" href="' + esc(S.whatsappLink(S.state.settings.counselorPhone, 'السلام عليكم، أود متابعة مستوى سلوك ابني ' + st.name + ' في الصف ' + st.className)) + '">' + icon('phone', 13) + ' تواصل مع المرشد</a></div>' +
      '</div></div></div>';
  };
})();
