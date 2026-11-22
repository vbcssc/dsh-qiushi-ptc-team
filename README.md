# dsh-qiushi-ptc-team

求是 PTC Team 模式：`dsh-zcode-ptc-team` 的呈现与单一委派通道之上，把求是方法论提炼成一段常驻提示词。

- 呈现：模型只直接调用 `run_code`，其余工具在程序内以 `await tools.<name>()` 触达（继承自 `dsh-zcode-ptc`）。
- 委派：`subagent` 系列五行全部关闭，只留 `spawn_teammate` 一条通道（继承自 `dsh-zcode-ptc-team`）。
- 新增：一段 order 为 `-400` 的提示词节 `qiushi:methodology`，在 persona 之前渲染。

不改动 Harness 源码，不替换任何上游行。

安装：从桌面版的插件管理里选本地目录，路径填 `D:/docker_and_big_models/开源仓库-分析区/dsh-qiushi-ptc-team`。装之前先确认 profile 的 `node_modules` 里没有同名残留，否则 pnpm 会报 `ERR_PNPM_ENOENT`——细节和复现见 [INSTALL.md](INSTALL.md)。

## 为什么是提示词，而不是把这套 skill 装进来

上游 [`qiushi-skill`](https://github.com/) 是十个 skill 加两个子代理。skill 是按需加载的：

- 到达一个 skill 要一次工具调用、一次文件读、一次上下文切换；
- 它发生在模型**已经决定要做什么之后**；
- 而这五条规则（先事实后判断、主要矛盾、集中兵力、实践循环、自我批评）是**决策规则**，必须在决定之前就在场。

所以这里不复刻 skill 树，只把每条规则的**可操作内核**（判据、模板、停止条件）压进一段 6 KB 的常驻正文，丢掉十份 `original-texts.md` 引文、逐 skill 的完整模板、`investigator` / `self-critic` 两个子代理（本预设已有委派通道），以及让模型“点名调用某个 skill”的路由表。

## 这五条规则各自改变什么行为

| 规则 | 一行说清 | 它挡住的失败 |
|---|---|---|
| 先事实后判断 | 断言之前先查；把「已核实 / 推断 / 未知」三类陈述分开写 | 一句猜测在三段之后变成事实 |
| 主要矛盾 | 多个问题竞争时先点名**一个**主要矛盾，用因果 / 根源 / 阶段三条判据筛 | 什么都做一点，什么都没解决 |
| 集中兵力 | 同一时间只有一个主攻目标，其余显式推迟 | 新活一来就换靶 |
| 实践循环 | 跑之前先写下预期与**停止条件** | 反复试错、把失败记成运气 |
| 自我批评 | 复盘时重读产物而不是自己的叙述；问题按必改 / 应改 / 建议分栏 | 报告里把已知问题放在最后 |

正文里另有一条纪律：**方法不能为了显得严谨而跑**，不会改变下一步动作就不跑；用户直接指令高于本节。这与求是 skill 自己的“宿主已有 plan / review / todo 时按宿主流程办，把方法论吸收进去”一致——本预设不新建一套平行模板。

## 目录

```
text/methodology.md      五条规则正文；要改内容只改这个文件
src/methodology.js       把它注册成一段 prompt section（SECTION_NAME / SECTION_ORDER）
src/index.js             包的入口，只导出 {}；内容是 patch 文档
scripts/make-preset.mjs  唯一写 cordis.patch.yml 的地方
scripts/check-patch.mjs  静态门：身份、行位置、正文规则齐全、体积上限、字节幂等
scripts/unit-methodology.mjs  真实 Cordis 上下文里挂载一次，验证顺序与作用域隔离
cordis.patch.yml         生成物，勿手改
```

## 生成与校验

```sh
npm run preset   # 重写 cordis.patch.yml
npm run check    # 40 项静态断言
npm run unit     # 6 项挂载断言（含销毁后注册被移除）
```

`npm run verify`（真实 `dsh` 启动校验）没有放进这个包：它需要一个可解析的 `dsh` 安装锚点（`DSH_INSTALL_ANCHOR`），本机不满足，脚本会在启动前就报错。父包 `dsh-zcode-ptc-team` 保留该脚本，安装到有锚点的机器上时可以直接借用。

## 与父预设的关系

`render()` 直接复用 `dsh-zcode-ptc-team` 的 `render()`，后者复用 `dsh-zcode-ptc` 的、再复用 `dsh-zcode` 的。父级那些断言（委派行门控缩进、persona `prefix:` 约束、shell 门控、loader 标签数、顶层 id 集合）仍然针对本包的输入跑一遍，而不是在这里重述第四遍。本包只加三步，每步都有折返证明（折返后必须逐字节还原输入）：

1. `renamePreset` —— 重盖预设身份，顺手把 `order` 从继承来的 6 改成 7，避免与父预设并列。
2. `appendMethodologyRow` —— 在 catalog 行之后插入本包唯一那一行。
3. `annotateHeader` —— 在生成文件头部说明这一行的正文来自哪个文件。

## 已知边界

- 本包**不**安装 `qiushi-skill` 本身。想在别的预设里也能用这套 skill，需要另行安装该 skill 树。
- 正文是英文。与上游 `dsh-zcode` 系列 persona 一致，避免在同一份提示词里两种语言交错。
- 这段正文为每次请求固定增加约 6 KB。若觉得过重，先删 `text/methodology.md` 里最不改变行为的那一节，再跑 `npm run check`——体积上限断言会一起提醒。
