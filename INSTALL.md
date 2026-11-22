# 安装

## 装进哪个 profile

**`desktop`**。本机只有 `C:\Users\Administrator\.dsh\profiles\desktop\package.json` 的
`dsh.profile.bundles` 里选了 `@deepseek-ai/dsh-experimental-agent-team-profile`。

本 preset **不挂载** Team 运行时（`agent-team` / `tool-agent-team`），它沿用父预设的组合：
把五行子代理工具门控掉、把 persona 的委派段换掉、只留 `spawn_teammate` 一条委派通道，
再额外挂一段求是方法论的提示词。装在没选该 bundle 的 profile 上，preset 仍会出现、仍可选，
但没有 `spawn_teammate`，提示词会如实说明本部署没有委派机制。

## 从桌面版界面安装（推荐）

打开「插件管理」，选择从本地目录安装，路径填本包的绝对路径：

```
D:/docker_and_big_models/开源仓库-分析区/dsh-qiushi-ptc-team
```

正斜杠或反斜杠都行。装完重启，模式选择里出现 **「求是 PTC Team 模式」** 即成功。

**装之前先确认 profile 的 `node_modules` 里没有同名残留**，否则会报：

```
[ERR_PNPM_ENOENT] [importPackage ...\node_modules\dsh-qiushi-ptc-team] ENOENT:
scandir '...\node_modules\dsh-qiushi-ptc-team_tmp_52480_1\node_modules'
```

这个报错与 profile 被 Electron 独占、与 `file:`/`link:` 的选择都无关——实测复现了它：
在一个干净目录里先建一个同名 junction，再 `pnpm add file:<同一路径>`，报的正是上面这条；把那个
junction 删掉、同一条命令原样重跑，就成功了。原因是 pnpm 用 `<name>_tmp_<pid>_<n>` 作中转
目录，而目标位置已被一个目录占住，中转目录建不起来。

检查与清理：

```sh
ls -la ~/.dsh/profiles/desktop/node_modules | grep qiushi        # 有输出就是残留
rm ~/.dsh/profiles/desktop/node_modules/dsh-qiushi-ptc-team      # 它是指向本包的 junction，删链接不动源目录
```

然后回界面重装。

## 命令行安装（同样可行）

```sh
dsh plugin --profile desktop add file:D:/docker_and_big_models/开源仓库-分析区/dsh-qiushi-ptc-team
```

桌面版界面走的也是这条 pnpm 通路，所以上面的残留检查对两种装法都适用。

本包注册的是**另一个预设**（`qiushi-ptc-team`，行 id `preset-qiushi-ptc-team`，order 7）：
它和 `zcode-ptc-team`（order 6）各有自己的 bundle 与 preset 行，可以同时装、同时存在于一个
profile，互不覆盖。

## 最后手段：手工两步

界面安装和命令行都被 pnpm 挡住时才用。**代价是**：第 1 步造出的 junction 正是上面那条
`ERR_PNPM_ENOENT` 的成因，所以哪天改成从界面装，得先把它删掉。

**1. 让 profile 能解析到包。** 本机兄弟 bundle 都是以 junction 挂在 profile 的 `node_modules` 里，
本包照做：

```bat
cd %USERPROFILE%\.dsh\profiles\desktop
MSYS2_ARG_CONV_EXCL=* cmd /c "mklink /J node_modules\dsh-qiushi-ptc-team D:\docker_and_big_models\开源仓库-分析区\dsh-qiushi-ptc-team"
```

Git Bash 里必须带 `MSYS2_ARG_CONV_EXCL=*`，否则 `node_modules\...` 的反斜杠参数会被当成路径改写；
也不要用 `ln -s`——在本机它静默不生成任何东西。

**2. 把包名加进 `bundles`。** 编辑 `~/.dsh/profiles/desktop/package.json`：

```json
{
  "dsh": {
    "profile": {
      "bundles": [
        "…现有条目…",
        "dsh-zcode",
        "dsh-zcode-ptc",
        "dsh-zcode-ptc-team",
        "dsh-qiushi-ptc-team",
        "@deepseek-ai/dsh-experimental-agent-team-profile"
      ]
    }
  }
}
```

顺序有依赖：本包生成时复用 `dsh-zcode-ptc-team` 的 render，运行时那一行的模块
（`dsh-qiushi-ptc-team/methodology`）由本包自己解析，但组合里其余行来自 `dsh-zcode` /
`dsh-zcode-ptc` / `dsh-zcode-ptc-team`，所以必须排在这三个之后。Team bundle 也必须在——它提供
`spawn_teammate`。

## 确认装上了

最直接的确认是界面：模式按钮里出现 **「求是 PTC Team 模式」**。

命令行校验在 `desktop` profile 上不可用——它由 Electron 应用独占，`--dump-config` 直接回
`profile "desktop" is managed exclusively by the Electron application`。要在命令行核组合，
就复制一份 profile 再查（不影响桌面应用）：

```sh
cp -r ~/.dsh/profiles/desktop ~/.dsh/profiles/qiushi-check   # node_modules 可以链接，不必复制
cd deepseek-harness && dsh --profile qiushi-check --dump-config | grep -n "qiushi"
```

应看到两处：预设行 `preset-qiushi-ptc-team` / 预设 id `qiushi-ptc-team`，以及插件行
`qiushi-methodology` → `dsh-qiushi-ptc-team/methodology`。

再确认父预设的组合仍然在位——五个门控：

```sh
dsh --profile desktop --dump-config | grep -A2 "id: tool-subagent" | grep -c "disabled: true"
```

应为 `5`。以及 Team 工具行：

```sh
dsh --profile desktop --dump-config | grep -c "id: agent-team-tools"
```

## 使用

启动 dsh，新建会话，点输入框上方的模式按钮，选 **「求是 PTC Team 模式」**。

可选性可以先用一条不调工具的消息确认：让模型复述它的委派选项。注意 PTC 下模型只看得到
静态 `functions` 数组（本包是 `run_code`），**不要**问"你有哪些工具"——它会断言
`spawn_teammate` 不存在。要验证就用功能探针，让它真的在 `run_code` 里调。

方法论是否生效，看它在一项有多个候选方案的任务里是否先点名一个主要矛盾、是否在报告里把
「已核实 / 推断 / 未知」分开写。这两点是最容易观察的落地痕迹。

## 改正文

只改 `text/methodology.md`，然后：

```sh
npm run preset && npm run check && npm run unit
```

`check` 会断言十三条规则关键字仍在、正文不超过 8 KB、生成物字节幂等；少一条或超预算都会
FAIL 并给出是哪一条。

## 卸载

删掉 `bundles` 里那一行、删掉 junction 即可。本包不写 profile 的 `cordis.patch.yml`——它的
patch 只以 bundle 形式参与组合，profile 那层的 patch 完全没被本包动过。
