App({
  onLaunch(options) {
    this.logLaunchOptions('onLaunch', options);
  },

  onShow(options) {
    this.logLaunchOptions('onShow', options);
  },

  /**
   * 打印小程序启动/切前台时的入口信息，方便观察跨小程序跳转参数
   */
  logLaunchOptions(hookName, options) {
    if (!options) {
      return;
    }

    const referrerInfo = options.referrerInfo || {};
    console.log(`[App.${hookName}]`, {
      scene: options.scene,
      path: options.path,
      query: options.query || {},
      referrerAppId: referrerInfo.appId || '',
      extraData: referrerInfo.extraData || null
    });
  }
});
