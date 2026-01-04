// 核心配置
const STUDENT_ID = '239210124';
const API_BASE = `/${STUDENT_ID}/api`;

// 页面加载后强制执行（兼容所有情况）
window.onload = function() {
  // 立即加载留言（不依赖DOM事件）
  getMessages();
  // 绑定提交按钮（容错处理）
  const submitBtn = document.getElementById('submitBtn');
  if (submitBtn) {
    submitBtn.addEventListener('click', addMessage);
  } else {
    console.warn('提交按钮未找到，但不影响留言面板显示');
  }
};

/**
 * 获取留言列表（强制请求，禁用缓存）
 */
function getMessages() {
  const listEl = document.getElementById('messageList');
  // 先显示加载状态
  listEl.innerHTML = '<div class="empty-state">加载中... 🌀</div>';

  // fetch请求禁用缓存（核心解决304）
  fetch(`${API_BASE}/messages`, {
    method: 'GET',
    cache: 'no-cache', // 禁用请求缓存
    headers: {
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  })
    .then(response => {
      // 强制解析JSON，容错处理
      if (!response.ok) throw new Error(`接口返回${response.status}`);
      return response.json();
    })
    .then(data => {
      if (data && data.success) {
        renderMessages(data.data);
      } else {
        listEl.innerHTML = '<div class="empty-state">加载失败 😞：' + (data?.msg || '未知错误') + '</div>';
      }
    })
    .catch(error => {
      console.error('获取留言失败：', error);
      listEl.innerHTML = '<div class="empty-state">❌ 服务器未启动<br>请检查VS Code终端是否运行 node server.js</div>';
    });
}

/**
 * 渲染留言列表（强制显示，避免空白）
 */
function renderMessages(messages) {
  const listEl = document.getElementById('messageList');
  listEl.className = ''; // 移除空状态样式

  // 无数据时强制显示提示
  if (!messages || messages.length === 0) {
    listEl.innerHTML = '<div class="empty-state">✨ 暂无留言，快来发布第一条吧！</div>';
    return;
  }

  // 渲染留言（容错处理，避免单条数据错误导致全部不显示）
  let html = '';
  messages.forEach(item => {
    if (!item) return; // 跳过空数据
    html += `
      <div class="message-item">
        <h3>${item.nickname || '匿名用户'}</h3>
        <p>${item.content || '无内容'}</p>
        <button class="like-btn" onclick="likeMessage(${item.id || 0})">
          点赞 👍 ${item.likes || 0}
        </button>
      </div>
    `;
  });
  listEl.innerHTML = html;
}

/**
 * 提交留言（容错+反馈）
 */
function addMessage() {
  const nicknameEl = document.getElementById('nickname');
  const contentEl = document.getElementById('content');
  const nicknameError = document.getElementById('nicknameError');
  const contentError = document.getElementById('contentError');

  // 清空错误提示
  if (nicknameError) nicknameError.style.display = 'none';
  if (contentError) contentError.style.display = 'none';

  // 获取值（容错处理）
  const nickname = (nicknameEl?.value || '').trim();
  const content = (contentEl?.value || '').trim();

  // 校验
  if (!nickname && nicknameError) {
    nicknameError.style.display = 'block';
    return;
  }
  if (!content && contentError) {
    contentError.style.display = 'block';
    return;
  }

  // 提交请求（禁用缓存）
  fetch(`${API_BASE}/messages`, {
    method: 'POST',
    cache: 'no-cache',
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    },
    body: JSON.stringify({ nickname, content })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        alert('✅ 提交成功！');
        // 清空输入框
        if (nicknameEl) nicknameEl.value = '';
        if (contentEl) contentEl.value = '';
        // 重新加载留言
        getMessages();
      } else {
        alert('❌ 提交失败：' + (data.msg || '未知错误'));
      }
    })
    .catch(() => {
      alert('❌ 网络错误，请检查服务器是否运行！');
    });
}

/**
 * 点赞功能（容错+反馈）
 */
function likeMessage(id) {
  if (!id) {
    alert('❌ 留言ID无效');
    return;
  }

  fetch(`${API_BASE}/like`, {
    method: 'POST',
    cache: 'no-cache',
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    },
    body: JSON.stringify({ id })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        getMessages(); // 重新加载列表
      } else {
        alert('❌ 点赞失败：' + (data.msg || '未知错误'));
      }
    })
    .catch(() => {
      alert('❌ 网络错误！');
    });
}