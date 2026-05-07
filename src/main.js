import { supabase } from './supabase.js'

// ===== DOM refs =====
const authScreen = document.getElementById('auth-screen')
const mainScreen = document.getElementById('main-screen')
const authForm = document.getElementById('auth-form')
const authError = document.getElementById('auth-error')
const authSubmitBtn = document.getElementById('auth-submit-btn')
const emailInput = document.getElementById('email')
const passwordInput = document.getElementById('password')
const usernameInput = document.getElementById('username')
const usernameField = document.getElementById('username-field')
const tabBtns = document.querySelectorAll('.tab-btn')
const logoutBtn = document.getElementById('logout-btn')
const headerUsername = document.getElementById('header-username')
const postInput = document.getElementById('post-input')
const postBtn = document.getElementById('post-btn')
const charCount = document.getElementById('char-count')
const timeline = document.getElementById('timeline')

let currentUser = null
let currentTab = 'login'

// ===== Auth tab switch =====
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    currentTab = btn.dataset.tab
    tabBtns.forEach(b => b.classList.remove('active'))
    btn.classList.add('active')
    authError.classList.add('hidden')
    authError.textContent = ''

    if (currentTab === 'register') {
      usernameField.classList.remove('hidden')
      authSubmitBtn.textContent = '新規登録'
    } else {
      usernameField.classList.add('hidden')
      authSubmitBtn.textContent = 'ログイン'
    }
  })
})

// ===== Auth form submit =====
authForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  authError.classList.add('hidden')
  authSubmitBtn.disabled = true
  authSubmitBtn.textContent = currentTab === 'login' ? 'ログイン中...' : '登録中...'

  const email = emailInput.value.trim()
  const password = passwordInput.value

  try {
    if (currentTab === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    } else {
      const username = usernameInput.value.trim()
      if (!username) throw new Error('ユーザー名を入力してな')
      if (username.length < 2) throw new Error('ユーザー名は2文字以上にしてな')

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } }
      })
      if (error) throw error

      // プロフィール作成
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          username,
          updated_at: new Date().toISOString()
        })
      }
    }
  } catch (err) {
    showAuthError(err.message)
  } finally {
    authSubmitBtn.disabled = false
    authSubmitBtn.textContent = currentTab === 'login' ? 'ログイン' : '新規登録'
  }
})

function showAuthError(msg) {
  const msgMap = {
    'Invalid login credentials': 'メールアドレスかパスワードが違うで',
    'User already registered': 'このメールアドレスはもう登録されてるで',
    'Password should be at least 6 characters': 'パスワードは6文字以上にしてな',
  }
  authError.textContent = msgMap[msg] || msg
  authError.classList.remove('hidden')
}

// ===== Session management =====
supabase.auth.onAuthStateChange(async (event, session) => {
  if (session?.user) {
    currentUser = session.user
    await showMainScreen(session.user)
  } else {
    currentUser = null
    showAuthScreen()
  }
})

async function showMainScreen(user) {
  // プロフィール取得
  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single()

  const username = profile?.username || user.user_metadata?.username || user.email.split('@')[0]
  headerUsername.textContent = `@${username}`

  authScreen.classList.add('hidden')
  mainScreen.classList.remove('hidden')

  await loadTimeline()
  subscribeToNewPosts()
}

function showAuthScreen() {
  mainScreen.classList.add('hidden')
  authScreen.classList.remove('hidden')
  authForm.reset()
}

// ===== Logout =====
logoutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut()
})

// ===== Post input =====
postInput.addEventListener('input', () => {
  const remaining = 280 - postInput.value.length
  charCount.textContent = remaining
  charCount.className = 'char-count'
  if (remaining <= 20) charCount.classList.add('danger')
  else if (remaining <= 50) charCount.classList.add('warning')

  postBtn.disabled = postInput.value.trim().length === 0
})

// ===== Post submit =====
postBtn.addEventListener('click', async () => {
  const content = postInput.value.trim()
  if (!content || !currentUser) return

  postBtn.disabled = true
  postBtn.textContent = '投稿中...'

  const { error } = await supabase.from('posts').insert({
    user_id: currentUser.id,
    content
  })

  if (!error) {
    postInput.value = ''
    charCount.textContent = '280'
    charCount.className = 'char-count'
  }

  postBtn.disabled = false
  postBtn.textContent = 'ポストする'
})

// ===== Timeline =====
async function loadTimeline() {
  timeline.innerHTML = '<div class="loading">読み込み中...</div>'

  const { data: posts, error } = await supabase
    .from('posts_with_profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    timeline.innerHTML = '<div class="loading">読み込みに失敗したで…</div>'
    return
  }

  renderTimeline(posts)
}

function renderTimeline(posts) {
  if (!posts || posts.length === 0) {
    timeline.innerHTML = `
      <div class="empty-state">
        <p>まだ投稿がないで</p>
        <p>最初のポストをしてみよう！</p>
      </div>
    `
    return
  }
  timeline.innerHTML = posts.map(renderPost).join('')
}

function renderPost(post) {
  const username = post.username || '匿名'
  const time = formatTime(post.created_at)
  const content = escapeHtml(post.content)

  return `
    <div class="post-card">
      <div class="avatar-placeholder"></div>
      <div class="post-content">
        <div class="post-header">
          <span class="post-username">@${escapeHtml(username)}</span>
          <span class="post-time">${time}</span>
        </div>
        <div class="post-text">${content}</div>
      </div>
    </div>
  `
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function formatTime(isoString) {
  const date = new Date(isoString)
  const now = new Date()
  const diff = Math.floor((now - date) / 1000)

  if (diff < 60) return `${diff}秒前`
  if (diff < 3600) return `${Math.floor(diff / 60)}分前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}時間前`

  return date.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })
}

// ===== Realtime subscription =====
let subscription = null

function subscribeToNewPosts() {
  if (subscription) subscription.unsubscribe()

  subscription = supabase
    .channel('public:posts')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async () => {
      await loadTimeline()
    })
    .subscribe()
}
