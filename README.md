# 小程序跳转调试工具（miniprogram-navigator）

一个轻量级微信小程序学习与调试工具，基于微信官方 [`wx.navigateToMiniProgram`](https://developers.weixin.qq.com/miniprogram/dev/api/navigate/wx.navigateToMiniProgram.html) API 封装，用于在学习跨小程序跳转、路由参数传递与前端入口测试时快速发起跳转并记录历史。

---

## 快速导入与运行

1. 打开 **微信开发者工具**，选择 **导入项目**。
2. 项目目录选择本文件夹：`miniprogram-navigator`。
3. **AppID** 填入你在微信公众平台自己注册的小程序 AppID（不要一直使用默认的 `touristappid`，否则无法真机预览）。
4. 点击导入即可编译运行。

> [!IMPORTANT]
> **避坑提醒：必须在手机端真实测试！**
> PC 端「微信开发者工具」内置的模拟器**不会真正打开目标小程序**（只会触发 `success` 回调并打印日志）。
> 要看到真实的弹窗确认与跳转效果，请点击开发者工具顶部的 **「预览」** 或 **「真机调试」**，用手机微信扫码后再点击「发起跳转」。

---

## 参数说明

| 参数 | 是否必填 | 说明 |
| :--- | :---: | :--- |
| **AppID** | 必填 | 目标小程序的 AppID（`wx` 开头的 18 位字符），例如 `wx1234567890abcdef` |
| **path** | 选填 | 目标小程序具体页面路径及 Query 参数，例如 `pages/detail/detail?id=100`；留空默认打开目标首页 |
| **envVersion** | 必选 | 打开版本：`release`（正式版，默认）、`trial`（体验版）、`develop`（开发版）。注意打开体验版/开发版需要你自身账号具备目标小程序对应成员权限 |
| **extraData** | 选填 | 需要传递给目标小程序的 JSON 对象，例如 `{"from":"debug"}`。目标小程序可在 `App.onLaunch` / `App.onShow` 的 `options.referrerInfo.extraData` 中读取 |

此外，本项目的 [app.js](app.js) 中也自带了 `onLaunch` / `onShow` 参数日志打印逻辑，方便你双向调试观察接收方收到的参数结构。

---

## 常见问题排查

- **提示 `fail cancel`**：你在跳转确认弹窗里点击了“取消”。
- **提示无权限 / 打不开 `trial` 或 `develop`**：你的微信号不在目标小程序的体验者或开发者名单中，请切回 `release`（正式版）。
- **目标已暂停服务或未发布**：即使知道 AppID，未发布过正式版或已被暂停服务/注销的小程序也无法打开。
- **为什么不需要在 `app.json` 里配 `navigateToMiniProgramAppIdList`？** 微信官方已于 2020 年 4 月取消该白名单配置限制，直接调用 `wx.navigateToMiniProgram` 即可，但仍必须由用户点击按钮触发（不能页面加载自动跳）。

---

## 合规与使用规范

- 本项目仅限**个人本地开发学习、自建靶场调试及已获得明确授权的安全测试（如 SRC 授权项目）**使用。
- 请勿将此类纯跳转工具提交审核或公开发布为面向公众的“小程序盒子 / 导航引流平台”，微信平台运营规范禁止无实质内容的恶意导流与小程序盒子应用。
