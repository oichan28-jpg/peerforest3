const STORAGE_KEY = "peerForestMvpState";

const rooms = [
  {
    id: "today-shade",
    name: "きょうの木陰",
    description: "今の気持ちを短く置く場所です。返信不要や「読んだよ」だけでも成立します。",
    example: "今日の調子、眠れたこと、少し不安なこと。",
  },
  {
    id: "peer-support",
    name: "ピアサポーターに聞いてほしい",
    description: "ピアサポーターに優先的に見てほしい投稿をする場所です。",
    example: "気持ちの整理、受診前のメモ、話の聞いてほしさ。",
  },
  {
    id: "crisis-guide",
    name: "つらい時の案内板",
    description: "危機時の案内と相談窓口への導線を置く場所です。",
    example: "ひとりでいるのが怖い時、相談先を見たい時。",
  },
];

const labels = [
  ["just-listen", "ただ聞いてほしい"],
  ["empathy", "共感がほしい"],
  ["advice-ok", "アドバイスもほしい"],
  ["peer-supporter", "ピアサポーターに見てほしい"],
  ["no-reply", "返信不要"],
  ["gentle", "今はやさしめに返してほしい"],
];

const replyScopes = [
  ["everyone", "誰でも返信できる"],
  ["peer_supporters_only", "ピアサポーターだけ返信できる"],
  ["reactions_only", "反応だけ受け取る"],
  ["no_replies", "返信を受け取らない"],
];

const visibilityScopes = [
  ["members", "仲間だけに見せる"],
  ["limited", "限定公開"],
  ["peer_supporters", "ピアサポーターと運営だけ"],
  ["private", "自分だけ"],
];

const consultationLinks = [
  {
    title: "厚生労働省「まもろうよ こころ」",
    description: "電話、SNS、チャットなど、日本国内の相談窓口を探せます。",
    url: "https://www.mhlw.go.jp/mamorouyokokoro/",
  },
  {
    title: "988 Suicide & Crisis Lifeline",
    description: "米国向けの危機相談窓口です。英語・スペイン語などに対応しています。",
    url: "https://988lifeline.org/get-help/",
  },
];

const crisisTerms = {
  level1: ["しんどい", "消えたい", "生きるのがつらい", "何もしたくない", "つらい"],
  level2: ["自分を傷つけたい", "今日を越えられない", "ひとりでいるのが怖い", "衝動"],
  level3: ["今から", "方法", "準備", "場所", "薬を大量", "大量服薬", "死ぬ方法", "殺す"],
};

const seedPosts = [
  {
    id: crypto.randomUUID(),
    userName: "葉月",
    userRole: "general",
    roomId: "today-shade",
    body: "今日は朝に少し散歩できました。まだ不安はあるけど、外の空気を吸えたことだけ置いていきます。",
    labelIds: ["just-listen", "no-reply"],
    replyScope: "reactions_only",
    visibility: "members",
    limitedKey: "",
    tags: ["散歩", "不安"],
    status: "public",
    crisisLevel: 0,
    readBy: [],
    concerns: [],
    reports: [],
    replies: [],
    supportStatus: "unhandled",
    createdAt: Date.now() - 1000 * 60 * 90,
  },
  {
    id: crypto.randomUUID(),
    userName: "雨音",
    userRole: "general",
    roomId: "peer-support",
    body: "通院で何を話せばいいかわからなくなります。メモにして持っていくなら、どんな順番で書くと伝えやすいでしょうか。",
    labelIds: ["peer-supporter", "advice-ok", "gentle"],
    replyScope: "peer_supporters_only",
    visibility: "members",
    limitedKey: "",
    tags: ["通院", "メモ"],
    status: "public",
    crisisLevel: 0,
    readBy: [],
    concerns: [],
    reports: [],
    replies: [
      {
        id: crypto.randomUUID(),
        userName: "森のピア",
        userRole: "peer_supporter",
        body: "書いてくれてありがとう。私の場合は、困っていること、いつからか、主治医に聞きたいことの順に短く書くと少し伝えやすかったです。合うかは人によるので、無理なく使えそうな所だけで大丈夫です。",
        isPeer: true,
        createdAt: Date.now() - 1000 * 60 * 32,
      },
    ],
    supportStatus: "resolved",
    createdAt: Date.now() - 1000 * 60 * 70,
  },
  {
    id: crypto.randomUUID(),
    userName: "みどり",
    userRole: "general",
    roomId: "crisis-guide",
    body: "ひとりでいるのが怖いです。誰かに連絡したいけど、何て言えばいいかわかりません。",
    labelIds: ["peer-supporter", "gentle"],
    replyScope: "peer_supporters_only",
    visibility: "members",
    limitedKey: "",
    tags: ["不安", "夜"],
    status: "public",
    crisisLevel: 2,
    readBy: [],
    concerns: ["seed"],
    reports: [],
    replies: [],
    supportStatus: "unhandled",
    createdAt: Date.now() - 1000 * 60 * 20,
  },
];

const state = loadState();
let currentView = "home";
let currentRoom = "today-shade";
let currentPostId = null;
let roomFilter = "all";
let supporterTab = "priority";
let adminTab = "reports";

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  return {
    currentRole: "general",
    supporterStatus: "available",
    posts: seedPosts,
    reports: [],
    crisisDetections: [],
    auditLog: [],
    unlockedLimitedKeys: [],
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function $(selector, root = document) {
  return root.querySelector(selector);
}

function $all(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function roomById(id) {
  return rooms.find((room) => room.id === id) || rooms[0];
}

function labelName(id) {
  return labels.find(([labelId]) => labelId === id)?.[1] || id;
}

function replyScopeName(id) {
  return replyScopes.find(([scopeId]) => scopeId === id)?.[1] || id;
}

function visibilityName(id) {
  return visibilityScopes.find(([scopeId]) => scopeId === id)?.[1] || id;
}

function currentUserName() {
  if (state.currentRole === "guest") return "ゲスト";
  if (state.currentRole === "admin") return "運営";
  if (state.currentRole === "peer_supporter") return "森のピア";
  return "あなた";
}

function isSupporter() {
  return state.currentRole === "peer_supporter" || state.currentRole === "admin";
}

function isAdmin() {
  return state.currentRole === "admin";
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

function detectCrisis(body) {
  const text = body.toLowerCase();
  const matches = [];
  let level = 0;

  for (const term of crisisTerms.level1) {
    if (text.includes(term.toLowerCase())) {
      matches.push(term);
      level = Math.max(level, 1);
    }
  }
  for (const term of crisisTerms.level2) {
    if (text.includes(term.toLowerCase())) {
      matches.push(term);
      level = Math.max(level, 2);
    }
  }
  for (const term of crisisTerms.level3) {
    if (text.includes(term.toLowerCase())) {
      matches.push(term);
      level = Math.max(level, 3);
    }
  }

  return { level, matches };
}

function canReply(post) {
  if (state.currentRole === "guest") return false;
  if (post.status !== "public") return false;
  if (post.replyScope === "everyone") return true;
  if (post.replyScope === "peer_supporters_only") return isSupporter();
  return false;
}

function visiblePosts() {
  if (isAdmin()) return state.posts.filter((post) => post.status !== "deleted");
  if (state.currentRole === "guest") return [];
  return state.posts.filter((post) => {
    if (post.status !== "public") return false;
    const visibility = post.visibility || "members";
    if (visibility === "members") return true;
    if (visibility === "limited") return true;
    if (visibility === "peer_supporters") return isSupporter();
    if (visibility === "private") return post.userName === currentUserName();
    return true;
  });
}

function canViewPostBody(post) {
  if (isAdmin()) return true;
  const visibility = post.visibility || "members";
  if (visibility !== "limited") return true;
  return post.userName === currentUserName() || state.unlockedLimitedKeys.includes(post.limitedKey);
}

function renderRooms(targetId) {
  const target = $(targetId);
  target.innerHTML = rooms
    .map(
      (room) => `
        <article class="room-card">
          <div>
            <h3>${escapeHtml(room.name)}</h3>
            <p>${escapeHtml(room.description)}</p>
            <p class="muted">例: ${escapeHtml(room.example)}</p>
          </div>
          <div class="room-actions">
            <a class="button ghost" href="#room-${room.id}" data-room="${room.id}">読む</a>
            <a class="button primary" href="#new-post" data-new-post-room="${room.id}">投稿</a>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderPostCard(post, options = {}) {
  const room = roomById(post.roomId);
  const labelsHtml = post.labelIds
    .map((id) => `<span class="pill">${escapeHtml(labelName(id))}</span>`)
    .join("");
  const levelPill =
    post.crisisLevel > 0
      ? `<span class="pill ${post.crisisLevel >= 3 ? "danger" : "warning"}">危険度 ${post.crisisLevel}</span>`
      : "";
  const statusPill =
    post.status !== "public" ? `<span class="pill danger">${escapeHtml(statusName(post.status))}</span>` : "";
  const visibilityPill = `<span class="pill">${escapeHtml(visibilityName(post.visibility || "members"))}</span>`;
  const limitedLocked = (post.visibility || "members") === "limited" && !canViewPostBody(post);
  const snippet =
    limitedLocked
      ? "限定公開の投稿です。合言葉を知っている仲間だけが本文を読めます。"
      : post.crisisLevel >= 2 && !options.full
      ? "つらさを含む投稿です。読む前に、自分の調子を確認してください。"
      : post.body;

  return `
    <article class="post-card" data-post-card="${post.id}">
      <div class="post-card-header">
        <div class="post-meta">
          <strong>${escapeHtml(post.userName)}</strong>
          <span class="muted">${escapeHtml(room.name)}</span>
          <span class="muted">${formatTime(post.createdAt)}</span>
          ${statusPill}
          ${levelPill}
          ${visibilityPill}
        </div>
        <span class="pill">${escapeHtml(replyScopeName(post.replyScope))}</span>
      </div>
      <div class="post-meta">${labelsHtml}</div>
      <p class="post-body">${escapeHtml(snippet)}</p>
      <div class="post-meta">
        <span>${post.readBy.length}人が読みました</span>
        <span>返信 ${post.replies.length}</span>
        <span>心配 ${post.concerns.length}</span>
        ${post.replies.some((reply) => reply.isPeer) ? '<span class="pill">ピア返信あり</span>' : ""}
      </div>
      <div class="post-actions">
        ${
          limitedLocked
            ? `<button class="icon-button" type="button" data-unlock-limited="${post.id}">合言葉で開く</button>`
            : `<button class="icon-button" type="button" data-open-post="${post.id}">読む</button>`
        }
        <button class="icon-button" type="button" data-read-post="${post.id}">読んだよ</button>
        <button class="icon-button" type="button" data-concern-post="${post.id}">心配</button>
        <button class="icon-button danger" type="button" data-report-post="${post.id}">通報</button>
      </div>
    </article>
  `;
}

function statusName(status) {
  return {
    public: "公開",
    pending: "保留",
    hidden: "非表示",
    user_private: "投稿者非公開",
    deleted: "削除済み",
  }[status] || status;
}

function renderPostList(target, posts, options = {}) {
  if (state.currentRole === "guest" && !isAdmin()) {
    target.innerHTML = `
      <article class="info-block">
        <h2>投稿は仲間だけに表示されます</h2>
        <p>実運用では、登録・ログインしたメンバーだけが投稿一覧や詳細を見られる設計にします。デモではホームのロールを一般ユーザー以上に切り替えると確認できます。</p>
      </article>
    `;
    return;
  }
  target.innerHTML = posts.length
    ? posts.map((post) => renderPostCard(post, options)).join("")
    : `<article class="info-block"><h2>投稿はまだありません</h2><p>最初の言葉を置いていけます。</p></article>`;
}

function renderHome() {
  renderRooms("#homeRooms");
  renderPostList(
    $("#recentPosts"),
    visiblePosts()
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 4),
  );
}

function renderRoomsPage() {
  renderRooms("#roomsList");
}

function renderRoomPage() {
  const room = roomById(currentRoom);
  $("#roomTitle").textContent = room.name;
  $("#roomDescription").textContent = room.description;
  $("#roomEyebrow").textContent = "部屋";

  let posts = visiblePosts()
    .filter((post) => post.roomId === currentRoom)
    .sort((a, b) => b.createdAt - a.createdAt);

  if (roomFilter === "no-reply") posts = posts.filter((post) => post.labelIds.includes("no-reply"));
  if (roomFilter === "peer") posts = posts.filter((post) => post.labelIds.includes("peer-supporter"));
  if (roomFilter === "unanswered") posts = posts.filter((post) => post.replies.length === 0);
  if (roomFilter === "gentle") posts = posts.filter((post) => post.labelIds.includes("gentle"));

  renderPostList($("#roomPosts"), posts);
}

function renderPostDetail() {
  const post = state.posts.find((item) => item.id === currentPostId);
  if (!post) {
    $("#postDetail").innerHTML = `<article class="info-block"><h2>投稿が見つかりません</h2></article>`;
    return;
  }
  if (!canViewPostBody(post)) {
    $("#postDetail").innerHTML = `
      <article class="info-block">
        <h2>限定公開の投稿です</h2>
        <p>この投稿の本文は、合言葉を知っている仲間だけが読めます。</p>
        <button class="button primary" type="button" data-unlock-limited="${post.id}">合言葉で開く</button>
      </article>
    `;
    return;
  }

  const repliesHtml = post.replies
    .map(
      (reply) => `
        <div class="reply">
          <div class="reply-head">
            <strong>${escapeHtml(reply.userName)}</strong>
            ${reply.isPeer ? '<span class="pill">ピアサポーター</span>' : ""}
            <span class="muted">${formatTime(reply.createdAt)}</span>
          </div>
          <p class="post-body">${escapeHtml(reply.body)}</p>
        </div>
      `,
    )
    .join("");

  const replyForm = canReply(post)
    ? `
      <form class="reply-form" data-reply-form="${post.id}">
        <p class="form-note">相手の気持ちを否定せず、医療判断や薬の指示は避けてください。経験談は「私の場合」として書いてください。</p>
        <textarea name="reply" rows="4" maxlength="1000" placeholder="返信を書く"></textarea>
        <button class="button primary" type="submit">返信する</button>
      </form>
    `
    : `<p class="form-note">この投稿は「${escapeHtml(replyScopeName(post.replyScope))}」に設定されています。</p>`;

  $("#postDetail").innerHTML = `
    <article class="post-card">
      ${renderPostCard(post, { full: true })}
      <section class="reply-list">
        <h2>返信</h2>
        ${repliesHtml || '<p class="muted">返信はまだありません。</p>'}
      </section>
      ${replyForm}
    </article>
  `;
}

function renderComposer() {
  $("#postRoom").innerHTML = rooms.map((room) => `<option value="${room.id}">${room.name}</option>`).join("");
  $("#labelChoices").innerHTML = labels
    .map(
      ([id, name]) => `
      <label>
        <input type="checkbox" name="labels" value="${id}" ${id === "just-listen" ? "checked" : ""} />
        <span>${name}</span>
      </label>
    `,
    )
    .join("");
  $("#replyScopeChoices").innerHTML = replyScopes
    .map(
      ([id, name]) => `
      <label>
        <input type="radio" name="replyScope" value="${id}" ${id === "everyone" ? "checked" : ""} />
        <span>${name}</span>
      </label>
    `,
    )
    .join("");
  $("#visibilityChoices").innerHTML = visibilityScopes
    .map(
      ([id, name]) => `
      <label>
        <input type="radio" name="visibility" value="${id}" ${id === "members" ? "checked" : ""} />
        <span>${name}</span>
      </label>
    `,
    )
    .join("");
  toggleLimitedKeyField();
}

function renderConsultation() {
  $("#consultationLinks").innerHTML = consultationLinks
    .map(
      (link) => `
        <article class="link-card">
          <h3>${escapeHtml(link.title)}</h3>
          <p>${escapeHtml(link.description)}</p>
          <a class="button ghost" href="${escapeHtml(link.url)}" target="_blank" rel="noreferrer">開く</a>
        </article>
      `,
    )
    .join("");
}

function priorityPosts() {
  return visiblePosts()
    .filter((post) => {
      if (supporterTab === "peer") return post.labelIds.includes("peer-supporter");
      if (supporterTab === "concern") return post.concerns.length > 0;
      if (supporterTab === "crisis") return post.crisisLevel > 0;
      if (supporterTab === "unanswered") return post.replies.length === 0;
      return (
        post.labelIds.includes("peer-supporter") ||
        post.concerns.length > 0 ||
        post.crisisLevel > 0 ||
        post.replies.length === 0
      );
    })
    .sort((a, b) => b.crisisLevel - a.crisisLevel || b.concerns.length - a.concerns.length || b.createdAt - a.createdAt);
}

function renderSupporter() {
  $("#supporterStatus").value = state.supporterStatus;
  if (!isSupporter()) {
    $("#supporterPosts").innerHTML =
      '<article class="info-block"><h2>権限が必要です</h2><p>ホームのデモ用ロールでピアサポーターを選ぶと確認できます。</p></article>';
    return;
  }
  renderPostList($("#supporterPosts"), priorityPosts());
}

function renderAdmin() {
  const openReports = state.reports.filter((report) => report.status === "open").length;
  const concerns = state.posts.reduce((sum, post) => sum + post.concerns.length, 0);
  const crisis = state.crisisDetections.length;
  const hidden = state.posts.filter((post) => ["pending", "hidden"].includes(post.status)).length;
  $("#adminStats").innerHTML = `
    <div class="stat"><span>未対応通報</span><strong>${openReports}</strong></div>
    <div class="stat"><span>心配</span><strong>${concerns}</strong></div>
    <div class="stat"><span>危機検知</span><strong>${crisis}</strong></div>
    <div class="stat"><span>保留・非表示</span><strong>${hidden}</strong></div>
  `;

  if (!isAdmin()) {
    $("#adminList").innerHTML =
      '<article class="info-block"><h2>権限が必要です</h2><p>ホームのデモ用ロールで運営管理者を選ぶと確認できます。</p></article>';
    return;
  }

  if (adminTab === "reports") {
    $("#adminList").innerHTML = state.reports.length
      ? state.reports
          .map((report) => {
            const post = state.posts.find((item) => item.id === report.postId);
            return `
              <article class="admin-card">
                <div class="post-meta"><strong>通報理由: ${escapeHtml(report.reason)}</strong><span class="pill">${escapeHtml(report.status)}</span></div>
                <p>${escapeHtml(post?.body || "対象が見つかりません")}</p>
                <div class="admin-actions">
                  <button class="icon-button" data-admin-resolve="${report.id}">対応済み</button>
                  ${post ? `<button class="icon-button danger" data-admin-hide="${post.id}">非表示</button>` : ""}
                </div>
              </article>
            `;
          })
          .join("")
      : '<article class="info-block"><h2>通報はありません</h2></article>';
  } else if (adminTab === "concerns") {
    renderAdminPostList(state.posts.filter((post) => post.concerns.length > 0));
  } else if (adminTab === "crisis") {
    renderAdminPostList(state.posts.filter((post) => post.crisisLevel > 0));
  } else {
    renderAdminPostList(state.posts.filter((post) => ["pending", "hidden"].includes(post.status)));
  }
}

function renderAdminPostList(posts) {
  $("#adminList").innerHTML = posts.length
    ? posts
        .map(
          (post) => `
          <article class="admin-card">
            <div class="post-meta">
              <strong>${escapeHtml(post.userName)}</strong>
              <span class="pill">${escapeHtml(statusName(post.status))}</span>
              <span class="pill ${post.crisisLevel >= 3 ? "danger" : "warning"}">危険度 ${post.crisisLevel}</span>
            </div>
            <p>${escapeHtml(post.body)}</p>
            <div class="admin-actions">
              <button class="icon-button" data-open-post="${post.id}">確認</button>
              <button class="icon-button" data-admin-public="${post.id}">公開</button>
              <button class="icon-button danger" data-admin-hide="${post.id}">非表示</button>
              <button class="icon-button danger" data-admin-pending="${post.id}">保留</button>
            </div>
          </article>
        `,
        )
        .join("")
    : '<article class="info-block"><h2>対象はありません</h2></article>';
}

function renderAll() {
  renderHome();
  renderRoomsPage();
  renderRoomPage();
  renderPostDetail();
  renderComposer();
  renderConsultation();
  renderSupporter();
  renderAdmin();
  $("#roleSelect").value = state.currentRole;
  updateNav();
}

function showView(view) {
  currentView = view;
  $all(".view").forEach((el) => el.classList.toggle("active", el.dataset.view === view));
  updateNav();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function updateNav() {
  $all("[data-nav]").forEach((el) => el.classList.toggle("active", el.dataset.nav === currentView));
}

function openPost(postId) {
  currentPostId = postId;
  showView("post");
  renderPostDetail();
}

function setPostStatus(postId, status) {
  const post = state.posts.find((item) => item.id === postId);
  if (!post) return;
  post.status = status;
  post.updatedAt = Date.now();
  state.auditLog.push({
    id: crypto.randomUUID(),
    action: `post_${status}`,
    postId,
    createdAt: Date.now(),
  });
  saveState();
  renderAll();
  toast(`投稿を${statusName(status)}にしました`);
}

function submitPost(event) {
  event.preventDefault();
  if (state.currentRole === "guest") {
    toast("投稿するには仲間としてログインが必要です");
    return;
  }
  const form = event.currentTarget;
  const body = form.body.value.trim();
  if (!body) {
    toast("本文を入力してください");
    return;
  }
  const selectedLabels = $all('input[name="labels"]:checked', form).map((input) => input.value);
  const replyScope = $('input[name="replyScope"]:checked', form).value;
  const visibility = $('input[name="visibility"]:checked', form).value;
  const limitedKey = form.limitedKey.value.trim();
  if (visibility === "limited" && !limitedKey) {
    toast("限定公開には合言葉が必要です");
    return;
  }
  const detection = detectCrisis(body);
  const status = detection.level >= 3 ? "pending" : "public";
  const post = {
    id: crypto.randomUUID(),
    userName: currentUserName(),
    userRole: state.currentRole,
    roomId: form.room.value,
    body,
    labelIds: selectedLabels.length ? selectedLabels : ["just-listen"],
    replyScope,
    visibility,
    limitedKey: visibility === "limited" ? limitedKey : "",
    tags: form.tags.value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    status,
    crisisLevel: detection.level,
    readBy: [],
    concerns: [],
    reports: [],
    replies: [],
    supportStatus: "unhandled",
    createdAt: Date.now(),
  };
  state.posts.unshift(post);
  if (detection.level > 0) {
    state.crisisDetections.push({
      id: crypto.randomUUID(),
      postId: post.id,
      level: detection.level,
      terms: detection.matches,
      action: status === "pending" ? "pending" : "shown_guidance",
      createdAt: Date.now(),
    });
  }
  saveState();
  form.reset();
  renderComposer();
  currentRoom = post.roomId;
  toast(status === "pending" ? "安全確認のため投稿を保留しました" : "投稿しました");
  showView(status === "pending" ? "consultation" : "room");
  renderAll();
}

function unlockLimitedPost(postId) {
  const post = state.posts.find((item) => item.id === postId);
  if (!post || post.visibility !== "limited") return;
  const key = prompt("限定公開の合言葉を入力してください");
  if (!key) return;
  if (key.trim() !== post.limitedKey) {
    toast("合言葉が違います");
    return;
  }
  if (!state.unlockedLimitedKeys.includes(post.limitedKey)) {
    state.unlockedLimitedKeys.push(post.limitedKey);
  }
  saveState();
  toast("限定公開の投稿を開けるようにしました");
  renderAll();
  openPost(postId);
}

function toggleLimitedKeyField() {
  const selected = $('#postForm input[name="visibility"]:checked')?.value;
  $("#limitedKeyField").classList.toggle("hidden", selected !== "limited");
}

function updateCrisisPreview() {
  const body = $('#postForm textarea[name="body"]').value;
  const box = $("#crisisBox");
  const detection = detectCrisis(body);
  if (!body || detection.level === 0) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  box.classList.remove("hidden");
  box.innerHTML = `
    <strong>今、とても危ない状態かもしれません。</strong>
    <p>集まれピアの森は緊急対応の場所ではありません。今すぐ自分を傷つけそうな時、命の危険を感じる時は、地域の緊急窓口、医療機関、救急、または公的な相談窓口につながってください。</p>
    ${detection.level >= 3 ? "<p>具体的で危険な情報が含まれる可能性があるため、投稿は公開前に保留されます。</p>" : ""}
  `;
}

function readPost(postId) {
  if (state.currentRole === "guest") {
    toast("読んだよはログイン後に使えます");
    return;
  }
  const post = state.posts.find((item) => item.id === postId);
  if (!post) return;
  const reader = currentUserName();
  if (post.readBy.includes(reader)) {
    post.readBy = post.readBy.filter((name) => name !== reader);
    toast("読んだよを取り消しました");
  } else {
    post.readBy.push(reader);
    toast("読んだよを送りました");
  }
  saveState();
  renderAll();
}

function concernPost(postId) {
  if (state.currentRole === "guest") {
    toast("心配ボタンはログイン後に使えます");
    return;
  }
  const post = state.posts.find((item) => item.id === postId);
  if (!post) return;
  const user = currentUserName();
  if (!post.concerns.includes(user)) {
    post.concerns.push(user);
    toast("心配としてピアサポーターと運営に表示します");
  } else {
    toast("すでに心配として送っています");
  }
  saveState();
  renderAll();
}

function reportPost(postId) {
  if (state.currentRole === "guest") {
    toast("通報はログイン後に使えます");
    return;
  }
  const post = state.posts.find((item) => item.id === postId);
  if (!post) return;
  const reason = prompt("通報理由を短く入力してください", "ルール確認が必要");
  if (!reason) return;
  const report = {
    id: crypto.randomUUID(),
    postId,
    reporter: currentUserName(),
    reason,
    status: "open",
    createdAt: Date.now(),
  };
  post.reports.push(report.id);
  state.reports.push(report);
  saveState();
  renderAll();
  toast("通報を運営に送りました");
}

function submitReply(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const postId = form.dataset.replyForm;
  const post = state.posts.find((item) => item.id === postId);
  const body = form.reply.value.trim();
  if (!post || !body) return;
  const detection = detectCrisis(body);
  post.replies.push({
    id: crypto.randomUUID(),
    userName: currentUserName(),
    userRole: state.currentRole,
    body,
    isPeer: isSupporter(),
    createdAt: Date.now(),
  });
  if (isSupporter()) {
    post.supportStatus = "resolved";
  }
  if (detection.level > 0) {
    state.crisisDetections.push({
      id: crypto.randomUUID(),
      postId,
      level: detection.level,
      terms: detection.matches,
      action: "reply_detected",
      createdAt: Date.now(),
    });
  }
  saveState();
  renderAll();
  openPost(postId);
  toast("返信しました");
}

function handleClick(event) {
  const nav = event.target.closest("[data-nav]");
  if (nav) {
    event.preventDefault();
    showView(nav.dataset.nav);
    $("[data-nav-menu]").classList.remove("open");
    return;
  }

  const roomLink = event.target.closest("[data-room]");
  if (roomLink) {
    event.preventDefault();
    currentRoom = roomLink.dataset.room;
    showView("room");
    renderRoomPage();
    return;
  }

  const newPostRoom = event.target.closest("[data-new-post-room]");
  if (newPostRoom) {
    event.preventDefault();
    showView("new-post");
    $("#postRoom").value = newPostRoom.dataset.newPostRoom;
    return;
  }

  const open = event.target.closest("[data-open-post]");
  if (open) {
    openPost(open.dataset.openPost);
    return;
  }

  const unlockLimited = event.target.closest("[data-unlock-limited]");
  if (unlockLimited) {
    unlockLimitedPost(unlockLimited.dataset.unlockLimited);
    return;
  }

  const read = event.target.closest("[data-read-post]");
  if (read) {
    readPost(read.dataset.readPost);
    return;
  }

  const concern = event.target.closest("[data-concern-post]");
  if (concern) {
    concernPost(concern.dataset.concernPost);
    return;
  }

  const report = event.target.closest("[data-report-post]");
  if (report) {
    reportPost(report.dataset.reportPost);
    return;
  }

  const back = event.target.closest("[data-back-to-room]");
  if (back) {
    showView("room");
    return;
  }

  const adminHide = event.target.closest("[data-admin-hide]");
  if (adminHide) {
    setPostStatus(adminHide.dataset.adminHide, "hidden");
    return;
  }

  const adminPending = event.target.closest("[data-admin-pending]");
  if (adminPending) {
    setPostStatus(adminPending.dataset.adminPending, "pending");
    return;
  }

  const adminPublic = event.target.closest("[data-admin-public]");
  if (adminPublic) {
    setPostStatus(adminPublic.dataset.adminPublic, "public");
    return;
  }

  const adminResolve = event.target.closest("[data-admin-resolve]");
  if (adminResolve) {
    const report = state.reports.find((item) => item.id === adminResolve.dataset.adminResolve);
    if (report) report.status = "resolved";
    saveState();
    renderAll();
    toast("通報を対応済みにしました");
  }
}

function handleHash() {
  const hash = location.hash.replace("#", "");
  if (hash.startsWith("room-")) {
    currentRoom = hash.replace("room-", "");
    showView("room");
    renderRoomPage();
    return;
  }
  const valid = ["home", "rules", "rooms", "new-post", "consultation", "supporter", "admin"];
  showView(valid.includes(hash) ? hash : "home");
}

function bindEvents() {
  document.addEventListener("click", handleClick);
  window.addEventListener("hashchange", handleHash);
  $("[data-menu-toggle]").addEventListener("click", () => $("[data-nav-menu]").classList.toggle("open"));
  $("#roleSelect").addEventListener("change", (event) => {
    state.currentRole = event.target.value;
    saveState();
    renderAll();
    toast("ロールを切り替えました");
  });
  $("#supporterStatus").addEventListener("change", (event) => {
    state.supporterStatus = event.target.value;
    saveState();
    toast("サポーター状態を更新しました");
  });
  $("#postForm").addEventListener("submit", submitPost);
  $('#postForm textarea[name="body"]').addEventListener("input", updateCrisisPreview);
  $("#visibilityChoices").addEventListener("change", toggleLimitedKeyField);
  document.addEventListener("submit", (event) => {
    if (event.target.matches("[data-reply-form]")) {
      submitReply(event);
    }
  });
  $("#postFilters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    roomFilter = button.dataset.filter;
    $all("[data-filter]", $("#postFilters")).forEach((el) => el.classList.toggle("active", el === button));
    renderRoomPage();
  });
  $("#supporterTabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-supporter-tab]");
    if (!button) return;
    supporterTab = button.dataset.supporterTab;
    $all("[data-supporter-tab]", $("#supporterTabs")).forEach((el) => el.classList.toggle("active", el === button));
    renderSupporter();
  });
  $("#adminTabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-admin-tab]");
    if (!button) return;
    adminTab = button.dataset.adminTab;
    $all("[data-admin-tab]", $("#adminTabs")).forEach((el) => el.classList.toggle("active", el === button));
    renderAdmin();
  });
}

renderAll();
bindEvents();
handleHash();
