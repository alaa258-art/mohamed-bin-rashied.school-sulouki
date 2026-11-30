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
    const info = typeof S.storageInfo === 'function' ? S.storageInfo() : { origin: '—', records: S.state.records.length, prev: null, loadIssue: null };
    const cloud = (S.cloud && S.cloud.enabled && S.cloud.status) ? S.cloud.status() : null;
    const storageInfoHTML = function () {
      const fmtTime = function (v) { return v ? new Date(v).toLocaleString('ar-AE') : '—'; };
      return '<div class="storage-status">' +
        '<div><span>آخر حفظ</span><strong>' + esc(fmtTime(info.savedAt)) + '</strong></div>' +
        '<div><span>السجلات الحالية</span><strong>' + info.records + '</strong></div>' +
        '<div><span>العنوان الحالي</span><strong dir="ltr">' + esc(info.origin || 'محلي') + '</strong></div>' +
        '<div><span>نسخة سابقة</span><strong>' + (info.prev ? esc(fmtTime(info.prev.savedAt)) + ' — ' + info.prev.records + ' سجل' : 'غير متوفرة') + '</strong></div>' +
        (cloud ? '<div><span>المزامنة السحابية</span><strong>' + (cloud.connected ? 'متصلة' : 'غير متصلة') + '</strong></div>' +
          '<div><span>الحساب السحابي</span><strong dir="ltr">' + esc(cloud.email || '—') + '</strong></div>' : '') +
        '</div>' + (info.loadIssue ? '<div class="inline-note warn">' + esc(info.loadIssue) + '</div>' : '') +
        (cloud ? '<div class="inline-note ' + (cloud.lastError ? 'danger' : '') + '">' +
          (cloud.lastError ? 'آخر خطأ مزامنة: ' + esc(cloud.lastError) :
            'البيانات مشتركة بين جميع الأجهزة والمتصفحات عبر Supabase. تُحدَّث اللوحات تلقائياً خلال 20 ثانية.') + '</div>' : '');
    };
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
      '<div class="table-wrap"><table><thead><tr><th>المستخدم</th><th>البريد</th>' +
      (cloud && cloud.developer ? '<th>كلمة المرور</th>' : '') +
      '<th>الصلاحية</th><th>الصف/المتابعة</th>' +
      (cloud && cloud.developer ? '<th>إجراء</th>' : '') + '</tr></thead><tbody>' +
      S.state.users.map(function (u) {
        const r = R.roles.find(function (x) { return x.id === u.role; });
        const email = String(u.email || u.loginEmail || '—');
        const self = !!(cloud && cloud.email && email.toLowerCase() === String(cloud.email).toLowerCase());
        const pass = (cloud && cloud.developer) ?
          (self ? '<span class="hint">حسابك</span>' : '<span class="hint" dir="ltr" title="مخزّنة كتجزئة — يمكن تغييرها">••••••••</span>') : '';
        const actions = !cloud || !cloud.developer ? '' :
          (self ? '<span class="hint">الحساب الحالي</span>' :
            '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            (email !== '—' ? '<button class="btn btn-sm btn-primary" data-action="admin-password" data-email="' + esc(email) + '" data-name="' + esc(u.name) + '">' +
              icon('key', 13) + ' تغيير كلمة المرور</button>' : '') +
            (email !== '—' ? '<button class="btn btn-sm btn-danger" data-action="delete-user" data-email="' + esc(email) + '" data-name="' + esc(u.name) + '">' +
              icon('trash', 13) + ' حذف الحساب</button>' : '') + '</div>');
        return '<tr><td>' + esc(u.name) + '</td><td dir="ltr" style="text-align:left">' + esc(email) + '</td>' +
          (cloud && cloud.developer ? '<td class="no-print">' + pass + '</td>' : '') +
          '<td>' + esc(r ? r.name : u.role) + '</td><td>' + esc(u.className || 'الكل') + '</td>' +
          (cloud && cloud.developer ? '<td class="no-print">' + actions + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      (cloud && cloud.developer ? '<div class="inline-note warn">كلمات المرور مخزّنة كتجزئة في Supabase ولا يمكن عرضها، لكن يمكنك تغيير كلمة مرور أي مستخدم في أي وقت؛ التغيير موثّق في سجل التدقيق. حذف الحساب نهائي ولا يمكن حذف الحساب الحالي.</div>' : '') +
      '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('trash') + ' إدارة البيانات وحالة الحفظ</h3></div><div class="card-body">' +
      storageInfoHTML() +
      (cloud ? '<div class="inline-note">النسخة المحلية هنا احتياطية فقط؛ المصدر الرسمي هو قاعدة البيانات السحابية المشتركة.</div>' :
        '<div class="inline-note warn">تُحفظ البيانات داخل هذا المتصفح وعلى هذا العنوان فقط. إذا فتحت التطبيق من رابط مختلف أو متصفح آخر أو وضع التصفح الخاص، فلن تظهر سجلاتك. صدّر نسخة احتياطية قبل تغيير الجهاز أو مسح بيانات الموقع.</div>') +
      '<div class="form-actions"><button class="btn" data-action="export-json">' + icon('download') + ' تصدير كل البيانات (JSON)</button>' +
      '<button class="btn" data-action="import-json">' + icon('upload') + ' استعادة من ملف</button>' +
      (info.prev && info.prev.records ? '<button class="btn btn-primary" data-action="recover-previous">' + icon('clock') + ' استعادة النسخة السابقة (' + info.prev.records + ' سجل)</button>' : '') +
      '<button class="btn btn-danger" data-action="reset-data">إعادة الضبط للبيانات الرسمية</button></div></div></div>';
  };

  /* ---------------- بوابة الطالب وولي الأمر الموحّدة ---------------- */
  v.portal = function () {
    const st = S.ui.portalStudentId ? S.findStudent(S.ui.portalStudentId) : null;
    if (!st) return head('بوابة الطالب وولي الأمر', 'هذه البيانات خاصة بالطالب المرتبط بحسابك فقط') +
      '<div class="card portal-empty"><div class="empty"><span class="big">🔒</span>' +
      'يرجى تسجيل الدخول برقم الطالب المدرسي أو رقم هاتف ولي الأمر لعرض بيانات الطالب فقط.</div></div>';
    S.ui.portalStudentId = st.id;
    const rs = S.studentRecords(st.id);
    const c = S.counts(st.id);
    const notes = S.state.notifications.filter(function (n) { return n.studentId === st.id; }).slice(0, 6);
    const week = rs.filter(function (r) { return S.inDays(r.date, 7); });
    const cls = S.balanceClass(st.balance);
    const clsName = S.classLabel(st.className);
    const quote = R.defaultMessages.motivation[new Date().getDate() % R.defaultMessages.motivation.length];
    const rank = S.state.students.slice().sort(function (a, b) { return (b.balance || 0) - (a.balance || 0); }).findIndex(function (x) { return x.id === st.id; }) + 1;
    const level = cls === 'high' ? 'إيجابي' : (cls === 'mid' ? 'يحتاج متابعة' : 'خطر');
    return head('بوابة الطالب وولي الأمر', 'تابع الرصيد والسجل والإشعارات — ' + esc(S.state.settings.school),
      '<span class="top-chip">' + icon('shield', 13) + ' بيانات الطالب فقط</span>' +
      '<button class="btn" data-action="nav" data-view="regulation">' + icon('book') + ' اللائحة</button>') +
      '<div class="portal-shell">' +
      '<div class="student-hero portal-hero"><div class="av">' + esc(S.initials(st.name)) + '</div>' +
      '<div class="portal-who"><span class="portal-kicker">ملف الطالب</span><h1>' + esc(st.name) + '</h1>' +
      '<p>' + esc(clsName) + ' — ' + esc(st.nameEn || '') + ' — ' + esc(st.studentNo) + ' — ' + esc(S.state.settings.year) + '</p>' +
      '<span class="badge gold">ترتيب السلوك: ' + rank + '</span></div>' +
      '<div class="score"><b>' + st.balance + '</b><small>من 100 درجة سلوكية</small></div></div>' +
      (cls === 'low' ? '<div class="inline-note danger portal-alert"><strong>تنبيه هام:</strong> الرصيد وصل إلى المستوى غير المقبول. يرجى التواصل مع الأستاذ أحمد المغاوري، المرشد الأكاديمي، لوضع خطة تحسين.</div>' : '') +
      '<div class="grid grid-4 portal-stats">' +
      stat('alert', c.violations, 'مخالفات خلال العام', c.violations ? 'danger' : '') +
      stat('star', '+' + c.points, 'نقاط إيجابية', 'success') +
      stat('clock', week.length, 'أحداث آخر 7 أيام', 'gold') +
      stat('heart', level, 'تقييم السلوك', cls === 'high' ? 'success' : (cls === 'mid' ? 'warn' : 'danger')) + '</div>' +
      '<div class="grid grid-2 portal-grid"><div class="quote portal-quote"><div>' + icon('spark', 26) + '</div><p>' + esc(quote) + '</p>' +
      '<small>رسالة تحفيزية من المرشد الأكاديمي</small></div>' +
      '<div class="card progress-card"><div class="card-head"><h3>' + icon('chart') + ' التقدم السلوكي</h3><span class="hint">' + esc(level) + '</span></div><div class="card-body">' +
      '<div style="font-size:12px;color:var(--muted);margin-bottom:8px">الرصيد الحالي</div>' +
      '<div class="progress ' + (cls === 'high' ? '' : cls) + '" style="height:16px"><i style="width:' + st.balance + '%"></i></div>' +
      '<div class="progress-scale"><span>0 — خطر</span><span>80 — إيجابي</span><span>100 — متميز</span></div>' +
      '<div class="inline-note" style="margin-top:14px">النقاط الإيجابية ترفع الرصيد، والمخالفات تخصم منه. حافظ على الانضباط للوصول إلى لوحة الشرف.</div></div></div></div>' +
      '<div class="grid grid-2 portal-grid"><div class="card"><div class="card-head"><h3>' + icon('clock') + ' السجل السلوكي</h3><span class="hint">آخر 12 حدثاً</span></div><div class="card-body"><div class="timeline">' +
      (rs.slice(0, 12).map(function (r) {
        const d = R.degrees[r.degree];
        return '<div class="tl-item ' + r.type + '"><div class="tl-head">' + esc(r.type === 'violation' ? (d && d.title) : 'سلوك إيجابي') +
          ' <span class="badge ' + (r.type === 'violation' ? 'g' + r.degree : 'ok') + '">' + (r.type === 'violation' ? '-' : '+') + r.points + '</span></div>' +
          '<div class="tl-sub">' + fmt(r.date) + ' — ' + esc(r.teacher) + '</div><div class="tl-text">' + esc(r.itemText) + '</div></div>';
      }).join('') || '<div class="empty">لا توجد أحداث مسجلة بعد — واصل التميز</div>') + '</div></div></div>' +
      '<div class="portal-side"><div class="card"><div class="card-head"><h3>' + icon('bell') + ' الإشعارات المستلمة</h3></div><div class="card-body portal-notes">' +
      (notes.map(function (n) {
        return '<div class="alert-item ' + (n.status === 'تم الإرسال' ? '' : 'warning') + '"><div class="meta"><strong>' + esc(n.channel) + '</strong><small>' + fmt(n.date) + ' — ' + esc(n.status) + '</small><div style="font-size:11.5px;margin-top:4px">' + esc(n.message).slice(0, 130) + '</div></div></div>';
      }).join('') || '<div class="empty">لا توجد إشعارات بعد</div>') + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>' + icon('file') + ' التقرير الأسبوعي</h3><button class="btn btn-sm" data-action="print-parent-report" data-id="' + st.id + '">' + icon('print', 13) + ' طباعة</button></div><div class="card-body">' +
      '<div class="inline-note">خلال آخر 7 أيام: ' + week.filter(function (r) { return r.type === 'violation'; }).length + ' مخالفة، و' + week.filter(function (r) { return r.type === 'positive'; }).length + ' سلوك إيجابي.</div>' +
      '<div class="form-actions"><a class="btn btn-success" target="_blank" rel="noopener" href="' + esc(S.whatsappLink(S.state.settings.counselorPhone, 'السلام عليكم، أود متابعة مستوى سلوك الطالب ' + st.name + ' في الصف ' + clsName)) + '">' + icon('phone', 13) + ' تواصل مع المرشد</a></div>' +
      '</div></div></div></div></div>';
  };
  v.studentPortal = v.portal;
  v.parentPortal = v.portal;
})();
