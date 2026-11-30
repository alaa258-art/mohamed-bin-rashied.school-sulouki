/* ============================================================
   سلوكي — طبقة المزامنة السحابية (Supabase)
   تُحمّل بعد core.js وقبل app.js. تعمل فقط عند وجود إعدادات صالحة.
   ============================================================ */
(function () {
  'use strict';
  const S = window.S;
  if (!S) return;

  const CFG = window.SULOUKI_CLOUD || {};
  const BASE = String(CFG.url || '').replace(/\/$/, '');
  const KEY = String(CFG.key || '');
  if (!BASE || !KEY) return;

  const REST = BASE + '/rest/v1';
  const AUTH = BASE + '/auth/v1';
  const SESSION_KEY = 'sulouki_cloud_session';

  let session = null;
  let profile = null;
  let loading = false;
  let saving = false;
  let saveAgain = false;
  let baseline = null;
  let lastSignature = '';
  let lastError = null;
  let pollTimer = null;
  let remoteVersion = 0;

  const isPortalRole = function (r) { return r === 'portal' || r === 'student' || r === 'parent'; };
  const digits = function (v) { return String(v == null ? '' : v).replace(/\D/g, ''); };
  const isDeveloperProfile = function (p) {
    if (!p) return false;
    if (p.is_developer) return true;
    const email = String(p.email || (p.data && p.data.email) || '').toLowerCase();
    return email === 'alaa.amoud@moe.sch.ae';
  };

  function saveSession() {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* تخزين غير متاح */ }
  }
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function authHeaders() {
    return { apikey: KEY, 'Content-Type': 'application/json' };
  }
  function headers(extra) {
    return Object.assign({
      apikey: KEY,
      Authorization: 'Bearer ' + ((session && session.access_token) || KEY),
      'Content-Type': 'application/json'
    }, extra || {});
  }

  async function request(url, options) {
    const res = await fetch(url, options);
    const text = await res.text();
    if (!res.ok) {
      let msg = text;
      try {
        const j = JSON.parse(text);
        msg = j.msg || j.message || j.error_description || j.hint || text;
      } catch (e) { /* نص عادي */ }
      throw new Error(String(msg).slice(0, 300));
    }
    return text ? JSON.parse(text) : null;
  }
  async function rest(path, options) {
    const opts = options || {};
    return request(REST + path, {
      method: opts.method || 'GET',
      headers: headers(opts.headers),
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    });
  }
  async function auth(path, body) {
    return request(AUTH + path, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body || {})
    });
  }

  async function ensureSession() {
    if (!session) return false;
    if (session.expires_at && Date.now() > session.expires_at - 60000) {
      if (!session.refresh_token) return false;
      try {
        const data = await auth('/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
        session = {
          access_token: data.access_token,
          refresh_token: data.refresh_token || session.refresh_token,
          expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000
        };
        saveSession();
      } catch (e) {
        session = null; profile = null; saveSession();
        return false;
      }
    }
    return true;
  }

  /* بوابة الطالب/ولي الأمر: نشتق البريد من المدخل مباشرة، دون الاعتماد على
     النسخة المحلية (قد تكون محصورة في طالب واحد بعد دخول سابق). */
  function portalLogin(identifier) {
    const raw = String(identifier || '').trim();
    let d = digits(raw);
    if (!d) return null;
    if (d.length === 12 && d.indexOf('971') === 0) d = '0' + d.slice(3);
    else if (d.length === 9) d = '0' + d;
    if (d.charAt(0) === '0' && (d.length === 10 || d.length === 9)) {
      return { email: 'portal_p_' + d + '@sulouki.ae' };
    }
    return { email: 'portal_s_' + d + '@sulouki.ae' };
  }

  function emailForLogin(role, identifier) {
    const raw = String(identifier || '').trim();
    if (isPortalRole(role)) return portalLogin(raw);
    if (role === 'principal' && (raw.toLowerCase() === 'admin' || raw.toLowerCase() === 'admin@sulouki.ae')) {
      return { email: 'admin@sulouki.ae' };
    }
    if (raw.indexOf('@') >= 0) return { email: raw.toLowerCase() };
    const u = S.findUserByIdentifier(role, raw);
    return u ? { email: String(u.loginEmail || u.email || '').toLowerCase() } : null;
  }

  async function fetchProfile(userId) {
    const rows = await rest('/profiles?id=eq.' + encodeURIComponent(userId) + '&select=*');
    return rows && rows.length ? rows[0] : null;
  }
  function userFromProfile(p) {
    const u = Object.assign({}, p.data || {}, {
      id: p.id,
      role: p.role,
      email: p.email,
      loginEmail: p.email,
      cloud: true,
      isDeveloper: isDeveloperProfile(p)
    });
    delete u.password;
    return u;
  }

  /* ---------- تحميل الحالة من السحابة ---------- */
  async function loadRemote(quiet) {
    if (!(await ensureSession())) throw new Error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول again');
    loading = true;
    try {
      const tables = await Promise.all([
        rest('/app_settings?id=eq.1&select=data'),
        rest('/profiles?select=id,role,email,student_ids,is_developer,data'),
        rest('/students?select=data'),
        rest('/records?select=data,created_by'),
        rest('/notifications?select=data'),
        rest('/cases?select=data'),
        rest('/decision_logs?select=data')
      ]);
      const settingsRow = tables[0][0] || {};
      const profiles = tables[1];
      const staffProfiles = profiles.filter(function (p) { return p.role !== 'portal'; });
      const portalProfiles = profiles.filter(function (p) { return p.role === 'portal' && profile && p.id === profile.id; });
      const users = staffProfiles.concat(portalProfiles).map(userFromProfile);
      const next = S.migrate({
        version: 2,
        updatedAt: new Date().toISOString(),
        lang: S.ui.lang,
        dark: S.ui.dark,
        settings: settingsRow.data || S.state.settings,
        users: users,
        students: tables[2].map(function (x) { return x.data; }),
        records: tables[3].map(function (x) { return Object.assign({}, x.data, { created_by: x.created_by || null }); }),
        notifications: tables[4].map(function (x) { return x.data; }),
        cases: tables[5].map(function (x) { return x.data; }),
        decisionLog: tables[6].map(function (x) { return x.data; })
      });
      S.setState(next);
      baseline = snapshot();
      lastSignature = await remoteSignature();
      remoteVersion++;
      if (!quiet) {
        window.dispatchEvent(new CustomEvent('sulouki:remote-update', { detail: { source: 'cloud' } }));
      }
      return next;
    } finally {
      loading = false;
    }
  }

  async function remoteSignature() {
    const [rec, stu] = await Promise.all([
      rest('/records?select=id,updated_at&order=updated_at.desc&limit=1'),
      rest('/students?select=id,updated_at&order=updated_at.desc&limit=1')
    ]);
    const rc = (rec && rec[0] && rec[0].updated_at) || '';
    const sc = (stu && stu[0] && stu[0].updated_at) || '';
    return rc + '|' + sc + '|' + ((S.state.records || []).length);
  }

  /* ---------- حفظ الفروق فقط ---------- */
  const COLLECTIONS = {
    users: {
      table: 'profiles',
      pack: function (u) {
        const copy = Object.assign({}, u);
        delete copy.password;
        return {
          id: u.id,
          role: u.role || 'teacher',
          email: u.email || null,
          student_ids: u.studentIds || [],
          is_developer: !!u.isDeveloper,
          data: copy
        };
      }
    },
    students: {
      table: 'students',
      pack: function (s) {
        return {
          id: s.id, student_no: s.studentNo || null, class_name: s.className || null,
          parent_phone: s.parentPhone || null, balance: Number(s.balance) || 0, data: s
        };
      }
    },
    records: {
      table: 'records',
      pack: function (r) {
        return {
          id: r.id, student_id: r.studentId, type: r.type,
          degree: Number(r.degree) || 0, points: Number(r.points) || 0,
          date: r.date, term: r.term || null, data: r,
          created_by: r.created_by || (profile ? profile.id : null)
        };
      }
    },
    notifications: {
      table: 'notifications',
      pack: function (n) { return { id: n.id, student_id: n.studentId || null, data: n }; }
    },
    cases: {
      table: 'cases',
      pack: function (c) { return { id: c.id, data: c }; }
    },
    decisionLog: {
      table: 'decision_logs',
      pack: function (d) { return { id: d.id, record_id: d.recordId || null, decided_at: d.decidedAt || new Date().toISOString(), data: d }; }
    }
  };

  function snapshot() {
    const out = { settings: JSON.stringify(S.state.settings || {}) };
    Object.keys(COLLECTIONS).forEach(function (k) {
      out[k] = Object.create(null);
      (S.state[k] || []).forEach(function (item) {
        if (item && item.id) out[k][item.id] = JSON.stringify(item);
      });
    });
    return out;
  }
  function changedIds(now, before) {
    const added = [], removed = [];
    Object.keys(now).forEach(function (id) {
      if (before[id] !== now[id]) added.push(id);
    });
    Object.keys(before).forEach(function (id) {
      if (!(id in now)) removed.push(id);
    });
    return { added: added, removed: removed };
  }
  function inFilter(ids) {
    return '(' + ids.map(function (id) { return '"' + String(id).replace(/"/g, '') + '"'; }).join(',') + ')';
  }
  function permissions() {
    const role = profile ? profile.role : S.ui.role;
    const dev = isDeveloperProfile(profile);
    return {
      manage: role === 'principal' || role === 'counselor' || dev,
      staff: role === 'principal' || role === 'counselor' || role === 'teacher',
      dev: dev,
      role: role
    };
  }

  async function flush() {
    if (!profile || loading) return;
    if (!(await ensureSession())) return;
    if (saving) { saveAgain = true; return; }
    saving = true;
    lastError = null;
    const now = snapshot();
    const before = baseline || snapshot();
    const P = permissions();
    const errors = [];
    try {
      for (const key of Object.keys(COLLECTIONS)) {
        const def = COLLECTIONS[key];
        const diff = changedIds(now[key], before[key] || Object.create(null));
        if (!diff.added.length && !diff.removed.length) continue;

        const canWrite = key === 'users' ? P.dev
          : key === 'students' ? P.dev
          : key === 'records' ? (diff.removed.length || diff.added.some(function (id) {
              return (before[key] || {})[id];
            }) ? P.manage : P.staff)
          : P.manage;
        if (!canWrite) continue;

        const rows = diff.added.map(function (id) {
          const item = (S.state[key] || []).find(function (x) { return x && x.id === id; });
          return item ? def.pack(item) : null;
        }).filter(Boolean);
        if (rows.length) {
          await rest('/' + def.table + '?on_conflict=id', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: rows
          });
        }
        if (diff.removed.length) {
          await rest('/' + def.table + '?id=in.' + inFilter(diff.removed), {
            method: 'DELETE',
            headers: { Prefer: 'return=minimal' }
          });
        }
      }
      if (now.settings !== before.settings && P.dev) {
        await rest('/app_settings?id=eq.1', {
          method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { data: S.state.settings }
        });
      }
      baseline = snapshot();
      lastSignature = await remoteSignature().catch(function () { return lastSignature; });
    } catch (e) {
      errors.push(e.message || String(e));
      lastError = errors.join(' | ');
      try { S.toast('تعذرت المزامنة: ' + lastError, 'error'); } catch (e2) { /* تجاهل */ }
    } finally {
      saving = false;
      if (saveAgain) { saveAgain = false; setTimeout(flush, 400); }
    }
  }
  let flushTimer = null;
  function scheduleFlush() {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(function () { flushTimer = null; flush(); }, 350);
  }

  /* ---------- الدخول ---------- */
  async function signIn(role, identifier, password) {
    const mapped = emailForLogin(role, identifier);
    if (!mapped || !mapped.email) {
      return { ok: false, msg: isPortalRole(role)
        ? 'رقم الطالب أو هاتف ولي الأمر غير صحيح، يرجى المراجعة'
        : 'الحساب غير موجود، يرجى مراجعة البريد و نوع الحساب' };
    }
    try {
      const data = await auth('/token?grant_type=password', { email: mapped.email, password: password || '' });
      session = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000
      };
      saveSession();
      const p = await fetchProfile(data.user.id);
      if (!p) return { ok: false, msg: 'لم يتم العثور على صلاحية هذا الحساب' };
      const wanted = isPortalRole(role) ? 'portal' : role;
      if (p.role !== wanted) {
        return { ok: false, msg: 'نوع الحساب لا يطابق الصلاحية المختارة' };
      }
      profile = p;
      await loadRemote(true);
      startPolling();
      const user = userFromProfile(p);
      return {
        ok: true,
        user: user,
        studentId: mapped.studentId || (p.student_ids && p.student_ids[0]) || null,
        studentIds: mapped.studentIds || p.student_ids || []
      };
    } catch (e) {
      const msg = String(e.message || e);
      if (/invalid login|invalid credentials|email or password/i.test(msg)) {
        return { ok: false, msg: 'كلمة المرور غير صحيحة' };
      }
      return { ok: false, msg: 'تعذر تسجيل الدخول: ' + msg };
    }
  }

  async function restore() {
    session = readSession();
    if (!session) return { ok: false };
    try {
      if (!(await ensureSession())) return { ok: false };
      const data = await request(AUTH + '/user', { headers: headers(), cache: 'no-store' });
      const p = await fetchProfile(data.id);
      if (!p) return { ok: false };
      profile = p;
      await loadRemote(true);
      startPolling();
      return {
        ok: true,
        role: p.role,
        userId: p.id,
        studentId: (p.student_ids && p.student_ids[0]) || null
      };
    } catch (e) {
      session = null; profile = null; saveSession();
      return { ok: false };
    }
  }

  async function signOut() {
    try {
      if (session && session.access_token) {
        await request(AUTH + '/logout', {
          method: 'POST', headers: headers(), body: '{}'
        }).catch(function () { /* تجاهل */ });
      }
    } catch (e) { /* تجاهل */ }
    session = null; profile = null; baseline = null; lastSignature = '';
    saveSession();
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  /* ---------- تسجيل معلم جديد ---------- */
  async function registerTeacher(data) {
    const email = String(data.email || '').trim().toLowerCase();
    if (!S.isOfficialEmail(email)) {
      return { ok: false, msg: 'استخدم البريد الوزاري المؤسسي (moe.sch.ae) — البريدات المجانية غير مسموحة' };
    }
    if (String(data.password || '').length < 6) {
      return { ok: false, msg: 'كلمة المرور يجب ألا تقل عن 6 أحرف' };
    }
    let previousSession = session;
    try {
      const sign = await auth('/signup', { email: email, password: data.password });
      const uid = sign.user && sign.user.id;
      if (!uid) return { ok: false, msg: 'تعذر إنشاء الحساب' };
      /* تأكيد البريد يجب أن يكون معطلاً في Supabase حتى نحصل على رمز دخول
         ونتمكن من إدراج ملف المعلم بحماية RLS. */
      if (!sign.access_token) {
        return { ok: false, msg: 'فعّل تسجيل الدخول بدون تأكيد بريد في Supabase ثم أعد المحاولة' };
      }
      session = {
        access_token: sign.access_token,
        refresh_token: sign.refresh_token,
        expires_at: Date.now() + (Number(sign.expires_in) || 3600) * 1000
      };
      const user = {
        id: uid, name: String(data.name || '').trim() || email, role: 'teacher',
        roleTitle: 'معلم مسجل ذاتياً', email: email, loginEmail: email,
        phone: String(data.phone || ''), className: 'all', scope: 'all',
        selfRegistered: true, cloud: true
      };
      await rest('/profiles', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: { id: uid, role: 'teacher', email: email, student_ids: [], is_developer: false, data: user }
      });
      S.state.users.push(user);
      S.saveState();
      return { ok: true, user: user, msg: 'تم إنشاء حساب المعلم بنجاح' };
    } catch (e) {
      return { ok: false, msg: 'تعذر إنشاء الحساب: ' + String(e.message || e) };
    } finally {
      session = previousSession;
      saveSession();
    }
  }

  async function changePassword(userId, current, next) {
    if (!session) return { ok: false, msg: 'يجب تسجيل الدخول أولاً' };
    if (!isDeveloperProfile(profile)) {
      return { ok: false, msg: 'إعادة تعيين كلمة المرور من صلاحية المطوّر فقط' };
    }
    try {
      const mapped = { email: profile.email };
      await auth('/token?grant_type=password', { email: mapped.email, password: current });
      const res = await fetch(AUTH + '/user', {
        method: 'PUT', headers: headers(),
        body: JSON.stringify({ password: next })
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text.slice(0, 200));
      const data = await auth('/token?grant_type=password', { email: mapped.email, password: next });
      session = {
        access_token: data.access_token, refresh_token: data.refresh_token,
        expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000
      };
      saveSession();
      return { ok: true, msg: 'تم تغيير كلمة المرور بنجاح' };
    } catch (e) {
      return { ok: false, msg: 'كلمة المرور الحالية غير صحيحة أو تعذر التغيير' };
    }
  }

  /* حذف حساب كامل — المطوّر فقط، عبر دالة آمنة على الخادم */
  async function deleteUser(email) {
    if (!session) return { ok: false, msg: 'يجب تسجيل الدخول أولاً' };
    if (!isDeveloperProfile(profile)) {
      return { ok: false, msg: 'حذف الحسابات من صلاحية المطوّر فقط' };
    }
    const clean = String(email || '').trim().toLowerCase();
    if (!clean) return { ok: false, msg: 'البريد المطلوب غير صحيح' };
    if (clean === String(profile.email || '').toLowerCase()) {
      return { ok: false, msg: 'لا يمكن حذف الحساب الحالي' };
    }
    try {
      const res = await fetch(REST + '/rpc/sulouki_delete_user', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ p_email: clean }),
        cache: 'no-store'
      });
      const text = await res.text();
      if (!res.ok) {
        let msg = text;
        try { const j = JSON.parse(text); msg = j.message || j.msg || j.hint || text; } catch (e) { /* نص عادي */ }
        throw new Error(msg);
      }
      await loadRemote(true);
      return { ok: true, msg: 'تم حذف الحساب نهائياً: ' + clean };
    } catch (e) {
      return { ok: false, msg: 'تعذر حذف الحساب: ' + String(e.message || e).slice(0, 250) };
    }
  }

  /* تغيير كلمة مرور أي مستخدم — المطوّر فقط، عبر دالة آمنة على الخادم */
  async function adminSetPassword(email, newPassword) {
    if (!session) return { ok: false, msg: 'يجب تسجيل الدخول أولاً' };
    if (!isDeveloperProfile(profile)) {
      return { ok: false, msg: 'تغيير كلمات مرور المستخدمين من صلاحية المطوّر فقط' };
    }
    const clean = String(email || '').trim().toLowerCase();
    const next = String(newPassword || '');
    if (!clean) return { ok: false, msg: 'البريد المطلوب غير صحيح' };
    if (next.length < 6) return { ok: false, msg: 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف' };
    if (clean === String(profile.email || '').toLowerCase()) {
      return { ok: false, msg: 'استخدم زر تغيير كلمة المرور الخاصة بك' };
    }
    try {
      const res = await fetch(REST + '/rpc/sulouki_admin_set_password', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ p_email: clean, p_new_password: next }),
        cache: 'no-store'
      });
      const text = await res.text();
      if (!res.ok) {
        let msg = text;
        try { const j = JSON.parse(text); msg = j.message || j.msg || j.hint || text; } catch (e) { /* نص عادي */ }
        throw new Error(msg);
      }
      return { ok: true, msg: 'تم تغيير كلمة المرور: ' + clean };
    } catch (e) {
      return { ok: false, msg: 'تعذر تغيير كلمة المرور: ' + String(e.message || e).slice(0, 250) };
    }
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(async function () {
      if (!profile || loading || saving) return;
      try {
        const sig = await remoteSignature();
        if (sig === lastSignature) return;
        await flush();
        const sig2 = await remoteSignature();
        if (sig2 === lastSignature) return;
        await loadRemote(true);
        window.dispatchEvent(new CustomEvent('sulouki:remote-update', { detail: { source: 'cloud' } }));
        try { S.toast('تم تحديث البيانات من السحابة', 'success'); } catch (e) { /* تجاهل */ }
      } catch (e) { /* تجاهل مؤقت */ }
    }, 20000);
  }

  /* ربط الحفظ المحلي بالمزامنة */
  const localSave = S.saveState;
  S.saveState = function () {
    localSave();
    if (profile && !loading) scheduleFlush();
  };

  S.cloud = {
    enabled: true,
    provider: 'supabase',
    url: BASE,
    signIn: signIn,
    restore: restore,
    signOut: signOut,
    registerTeacher: registerTeacher,
    changePassword: changePassword,
    deleteUser: deleteUser,
    adminSetPassword: adminSetPassword,
    reload: function () { return loadRemote(false); },
    flush: flush,
    status: function () {
      return {
        connected: !!session,
        email: profile ? profile.email : null,
        role: profile ? profile.role : null,
        developer: isDeveloperProfile(profile),
        students: (S.state.students || []).length,
        records: (S.state.records || []).length,
        lastError: lastError,
        version: remoteVersion
      };
    }
  };
})();
