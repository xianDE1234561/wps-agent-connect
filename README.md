# WPS AI Agent 接入工具

用 WPS AI 助理的 API Key 换取短期 AccessToken，检查账号授权，并通过 GET 调用已授权的 WPS OpenAPI。项目使用 Node.js 内置的 fetch，无需安装 npm 依赖。

## 准备

- Node.js 22 或更新版本。
- 在 WPS 个人中心的「AI Agent 身份管理」创建 AI 助理，按需授权并复制密钥。接入步骤见 [WPS 官方接入指南](https://www.kdocs.cn/l/cpSf5NCLgM4i)。

## Windows 接入

在仓库目录打开 PowerShell，运行：

~~~powershell
powershell -NoProfile -File .\connect.ps1
~~~

首次运行会隐藏密钥输入。换取短期令牌成功后，脚本将密钥保存到 Windows 当前用户的环境变量 AGENT_API_KEY。重新打开终端后，新进程可以读取该变量。

再次验证已配置的密钥：

~~~powershell
powershell -NoProfile -File .\connect.ps1 -VerifyOnly
~~~

验证会分别显示令牌交换结果和当前用户接口的状态。如果令牌交换成功，但用户接口返回非零业务码，请检查该接口需要的权限。

## 只读调用

在已配置 AGENT_API_KEY 的终端执行：

~~~text
node wps-agent.mjs auth-check
node wps-agent.mjs get /v7/users/current
~~~

Node.js 命令可在 Windows、macOS 和 Linux 上使用。GET 命令会将接口返回内容输出到终端，使用账号数据时请留意日志的保存和分享范围。密钥与短期令牌请保留在本机，不要提交到仓库。

撤销接入时，可在 WPS 个人中心重置或删除该 AI 助理的密钥，并清除本机的 AGENT_API_KEY。
