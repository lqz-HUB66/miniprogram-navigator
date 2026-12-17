const HISTORY_STORAGE_KEY = 'jump_history';
const MAX_HISTORY_COUNT = 10;
const APPID_PATTERN = /^wx[a-zA-Z0-9]{16}$/;

const ENV_OPTIONS = [
  { value: 'release', label: '正式版' },
  { value: 'trial', label: '体验版' },
  { value: 'develop', label: '开发版' }
];

/**
 * 校验并解析可选的 extraData JSON 对象
 */
function parseExtraData(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return { ok: true, value: null, formatted: '' };
  }

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    return {
      ok: false,
      error: `extraData JSON 解析失败：${e.message}`
    };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'extraData 必须是一个 JSON 对象，例如 {"from":"debug"}'
    };
  }

  return { ok: true, value: parsed, formatted: trimmed };
}

/**
 * 根据 wx.navigateToMiniProgram 失败原因生成排查提示
 */
function interpretFailError(errMsg) {
  const msg = (errMsg || '').toLowerCase();

  if (msg.includes('cancel')) {
    return '用户主动取消了跳转确认弹窗。';
  }
  if (msg.includes('appid') || msg.includes('not found') || msg.includes('invalid')) {
    return '请检查 AppID 是否正确、是否存在，或目标小程序是否已完成发布。';
  }
  if (msg.includes('trial') || msg.includes('develop') || msg.includes('permission') || msg.includes('auth')) {
    return '打开体验版/开发版需要当前微信账号拥有目标小程序的体验者或开发者权限。';
  }
  if (msg.includes('ban') || msg.includes('suspend') || msg.includes('stop') || msg.includes('offline')) {
    return '目标小程序可能已暂停服务、被封禁或已注销。';
  }
  return '注意：PC 开发者工具模拟器不支持真正打开目标小程序，请使用真机预览/真机调试验证。';
}

Page({
  data: {
    appId: '',
    path: '',
    envVersion: 'release',
    extraDataText: '',
    envOptions: ENV_OPTIONS,
    statusType: '',
    statusTitle: '',
    statusDetail: '',
    statusHint: '',
    historyList: []
  },

  onLoad() {
    this.loadHistory();
  },

  loadHistory() {
    try {
      const saved = wx.getStorageSync(HISTORY_STORAGE_KEY);
      if (Array.isArray(saved)) {
        this.setData({ historyList: saved });
      }
    } catch (e) {
      console.warn('读取跳转历史失败:', e);
    }
  },

  saveHistoryItem(item) {
    const key = `${item.appId}|${item.path}|${item.envVersion}`;
    const entry = {
      key,
      appId: item.appId,
      path: item.path,
      envVersion: item.envVersion,
      extraDataText: item.extraDataText,
      updatedAt: Date.now()
    };

    const filtered = this.data.historyList.filter((it) => it.key !== key);
    const nextList = [entry, ...filtered].slice(0, MAX_HISTORY_COUNT);

    this.setData({ historyList: nextList });
    try {
      wx.setStorageSync(HISTORY_STORAGE_KEY, nextList);
    } catch (e) {
      console.warn('保存跳转历史失败:', e);
    }
  },

  onAppIdInput(e) {
    this.setData({ appId: e.detail.value });
  },

  onClearAppId() {
    this.setData({ appId: '' });
  },

  onPathInput(e) {
    this.setData({ path: e.detail.value });
  },

  onExtraDataInput(e) {
    this.setData({ extraDataText: e.detail.value });
  },

  onSelectEnv(e) {
    const value = e.currentTarget.dataset.value;
    if (value) {
      this.setData({ envVersion: value });
    }
  },

  onSelectHistory(e) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.historyList[index];
    if (!item) {
      return;
    }

    this.setData({
      appId: item.appId || '',
      path: item.path || '',
      envVersion: item.envVersion || 'release',
      extraDataText: item.extraDataText || ''
    });
    wx.showToast({
      title: '已回填参数',
      icon: 'none'
    });
  },

  onClearHistory() {
    this.setData({ historyList: [] });
    try {
      wx.removeStorageSync(HISTORY_STORAGE_KEY);
    } catch (e) {
      console.warn('清空跳转历史失败:', e);
    }
    wx.showToast({
      title: '历史已清空',
      icon: 'none'
    });
  },

  handleReset() {
    this.setData({
      appId: '',
      path: '',
      envVersion: 'release',
      extraDataText: '',
      statusType: '',
      statusTitle: '',
      statusDetail: '',
      statusHint: ''
    });
  },

  setStatus(type, title, detail, hint) {
    this.setData({
      statusType: type,
      statusTitle: title,
      statusDetail: detail || '',
      statusHint: hint || ''
    });
  },

  failValidation(toastText, detail, hint) {
    wx.showToast({
      title: toastText,
      icon: 'none'
    });
    this.setStatus('fail', toastText, detail, hint);
  },

  /**
   * 必须由用户点击事件直接触发 wx.navigateToMiniProgram
   */
  handleJump() {
    const appId = (this.data.appId || '').trim();
    const path = (this.data.path || '').trim();
    const envVersion = this.data.envVersion || 'release';

    if (!appId) {
      this.failValidation('请输入目标 AppID', 'appId 不能为空', '标准小程序 AppID 通常为 wx 开头的 18 位字符。');
      return;
    }

    if (!APPID_PATTERN.test(appId)) {
      this.failValidation(
        'AppID 格式不正确',
        `当前输入：${appId}`,
        '合法的小程序 AppID 格式为 wx + 16 位字母数字（共 18 位），例如 wx1234567890abcdef。'
      );
      return;
    }

    const extraCheck = parseExtraData(this.data.extraDataText);
    if (!extraCheck.ok) {
      this.failValidation('extraData 格式错误', extraCheck.error, '请检查引号、逗号是否符合标准 JSON 对象格式。');
      return;
    }

    const navOptions = {
      appId,
      envVersion,
      success: (res) => {
        this.saveHistoryItem({
          appId,
          path,
          envVersion,
          extraDataText: extraCheck.formatted
        });
        this.setStatus(
          'success',
          '跳转调用成功',
          res && res.errMsg ? res.errMsg : 'navigateToMiniProgram:ok',
          '若当前在 PC 模拟器中测试，模拟器仅返回调用成功回调，请在真机微信中查看实际打开效果。'
        );
      },
      fail: (err) => {
        const errMsg = (err && err.errMsg) || 'navigateToMiniProgram:fail';
        this.setStatus('fail', '跳转调用失败', errMsg, interpretFailError(errMsg));
      }
    };

    if (path) {
      navOptions.path = path;
    }
    if (extraCheck.value) {
      navOptions.extraData = extraCheck.value;
    }

    wx.navigateToMiniProgram(navOptions);
  }
});
