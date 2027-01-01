/* ==========================================================================
 * 智链网络科技 · R2 分发配置、系统热键库与兼容性静态数据 (window.ZHILIAN_SITE_DATA)
 * 严禁使用 ES Module export，确保兼容 file:// 与严格 script-src 'self' CSP
 * ========================================================================== */
window.ZHILIAN_SITE_DATA = {
    R2_BASE_URL: "https://dl.mir.wang/",
    BAIDU_PAN_URL: "https://pan.baidu.com/s/1CwPr4PzPYbVhdHefcFYi0Q?pwd=8888",
    BAIDU_PAN_LINKS: {
        "01_PE系统": "https://pan.baidu.com/s/1CwPr4PzPYbVhdHefcFYi0Q?pwd=8888",
        "02_装机软件": "https://pan.baidu.com/s/1QaIt2rCKjvEwK3ky3JFAvA?pwd=8888",
        "03_驱动工具": "https://pan.baidu.com/s/1XsbhlDknf9EhiZfhCnj6OQ?pwd=8888"
    },
    BAIDU_PAN_FILE_MAP: {
        "01_KunKun_Win11_PE_x64.iso": "01_PE系统",
        "02_KunKun_Win10_PE_Mini.iso": "01_PE系统",
        "03_MAXDOS_经典多功能维护工具箱.img": "01_PE系统",
        "坤坤软件.exe": "02_装机软件",
        "KunKunSupport.exe": "02_装机软件",
        "PureDriver_v1.0_x64.zip": "03_驱动工具"
    },
    R2_ASSET_READY: {
        "PureDriver_v1.0_x64.zip": true,
        "01_KunKun_Win11_PE_x64.iso": true,
        "02_KunKun_Win10_PE_Mini.iso": true,
        "03_MAXDOS_经典多功能维护工具箱.img": true,
        "坤坤软件.exe": true,
        "Win11_24H2_Pro_Zhilian_Clean_v4.wim": false,
        "Win10_22H2_Gaming_Zhilian_Clean_v3.wim": false,
        "Win7_SP1_NVMe_USB3_Zhilian_v2.esd": false
    },
    STORE_CONTACT: {
        brand: "智链网络科技（浙江·台州线下实体店）",
        qq: "793360638",
        email: "793360638@qq.com",
        hotline: "136 6688 9707",
        hours: "周一至周日 09:00 - 21:00（支持夜间预约急救）",
        locationHint: "浙江·台州线下实体店 · 预约发送定位"
    },
    DOWNLOAD_NOTES: {
        "PureDriver_v1.0_x64.zip": {
            title: "坤坤驱动 PureDriver v1.0 (x64 绿色便携版)",
            desc: "统一通过百度网盘通道分发，另保留 Cloudflare R2 加速直链备用。下载后请使用页面内置 SHA-256 校验器比对官方指纹。",
            shaAnchor: "puredriver-sha256"
        },
        "01_KunKun_Win11_PE_x64.iso": {
            title: "Win11 PE x64 旗舰装机版",
            desc: "948 MB 实测镜像，统一通过百度网盘通道下载；R2 加速直链作为备用分流。"
        },
        "02_KunKun_Win10_PE_Mini.iso": {
            title: "Win10 PE Mini 轻量维护版",
            desc: "398 MB 轻量版急救镜像，老旧笔记本推荐；统一走百度网盘通道下载。"
        },
        "03_MAXDOS_经典多功能维护工具箱.img": {
            title: "MAXDOS 经典底层维护箱",
            desc: "11.3 MB DOS 底层盘检与密码工具镜像，统一走百度网盘通道下载。"
        },
        "坤坤软件.exe": {
            title: "智链装机必备神器 v2.0",
            desc: "3.88 MB 原生 WinForms 单文件装机工具，内置 WinRAR 7.13 与 10 款官方纯净软件静默安装，统一走百度网盘通道下载。"
        },
        "Win11_24H2_Pro_Zhilian_Clean_v4.wim": {
            title: "Windows 11 24H2 极客旗舰纯净版 (6.2 GB)",
            desc: "大型系统镜像暂未开放公开网盘分发，按机型由门店定向提供；如需获取或离线驱动整包，请联系微信 136 6688 9707 或 QQ：793360638。"
        },
        "Win10_22H2_Gaming_Zhilian_Clean_v3.wim": {
            title: "Windows 10 22H2 极客电竞办公版 (5.1 GB)",
            desc: "大型系统封装镜像暂未开放公开网盘分发，按机型由门店定向提供；如需协助请联系微信 136 6688 9707 或 QQ：793360638。"
        },
        "Win7_SP1_NVMe_USB3_Zhilian_v2.esd": {
            title: "Windows 7 SP1 NVMe/USB3 怀旧兼容版 (3.8 GB)",
            desc: "大型系统封装镜像暂未开放公开网盘分发，按机型由门店定向提供；如需协助请联系微信 136 6688 9707 或 QQ：793360638。"
        }
    },
    CHEATSHEET: [
        { brand: "华硕主板 (ASUS)", boot: "F8", bios: "Del 或 F2", tip: "新主板若识别不到 NVMe，按 F7 进高级模式检查或关闭 VMD 控制器。" },
        { brand: "微星主板 (MSI)", boot: "F11", bios: "Del", tip: "开机点按 F11 出现启动盘菜单，选择 UEFI 开头的 U 盘选项。" },
        { brand: "技嘉主板 (GIGABYTE)", boot: "F12", bios: "Del", tip: "部分老款技嘉主板需先在 BIOS 开启 CSM Support 方可识别 Legacy 引导。" },
        { brand: "华擎主板 (ASRock)", boot: "F11", bios: "Del 或 F2", tip: "主流台式机选择带有 UEFI 标记的 Ventoy 启动盘项即可进入。" },
        { brand: "联想台式机 / 拯救者 (Lenovo)", boot: "F12", bios: "F2 或 Del", tip: "部分笔记本需同时按住 Fn + F12 触发启动选单。" },
        { brand: "戴尔台式机 / 外星人 (DELL)", boot: "F12", bios: "F2", tip: "开机按 F12 进启动菜单，自带官方硬件全面诊断 (Diagnostics)。" },
        { brand: "惠普台式机 / 暗影精灵 (HP)", boot: "F9", bios: "F10 或 Esc", tip: "开机轻按 Esc 弹出主控菜单，再按 F9 选择 Boot Device。" },
        { brand: "华为 / 荣耀笔记本 (MateBook)", boot: "F12", bios: "F2", tip: "开机瞬间轻点 F12，注意避免长按触发键盘保护提示。" },
        { brand: "小米 / Redmi 笔记本", boot: "F12", bios: "F2", tip: "需在 BIOS 中关闭 Secure Boot 后方可引导部分第三方 PE。" },
        { brand: "苹果电脑 (MacBook / iMac)", boot: "Option (Alt)", bios: "Command + R", tip: "Intel 核心长按 Option 显示 EFI Boot；Apple Silicon 芯片长按电源键。" }
    ],
    COMPAT_MATRIX: {
        "intel-ultra": [
            { os: "Windows 7", badge: "严禁安装", level: "err", desc: "LGA1851 / LGA1700 平台无官方核显与 USB/芯片组 Win7 驱动，强装会 0x7B 蓝屏且外设失灵。" },
            { os: "Windows 10", badge: "次选需驱动", level: "warn", desc: "可运行但大小核调度及 Arrow Lake 核显/NPU 支持不如 Win11，重装务必使用内置 VMD 的智链 PE。" },
            { os: "Windows 11 (24H2)", badge: "原生最佳匹配", level: "ok", desc: "Core Ultra 200S / 12~14代大小核线程调度器唯一满血环境，强烈推荐智链 Win11 24H2 纯净版。" }
        ],
        "intel-mid": [
            { os: "Windows 7", badge: "仅7代原生/8-9代魔改", level: "warn", desc: "7代(100/200系)支持 Win7；8~9代(300系)需魔改 USB/核显；10~11代强烈不建议 Win7。" },
            { os: "Windows 10 (22H2)", badge: "黄金主力系统", level: "ok", desc: "7~11代平台驱动最成熟、网游与办公稳定性巅峰选择，推荐智链 Win10 22H2 纯净版。" },
            { os: "Windows 11", badge: "8~11代原生支持", level: "ok", desc: "8~11代均具备完整 TPM 2.0 支持；7代可通过智链封装版无损绕过检测运行。" }
        ],
        "intel-old": [
            { os: "Windows 7 SP1", badge: "怀旧老机绝配", level: "ok", desc: "6代及更早芯片组原生支持 Win7，资源占用极低，适合老旧电脑与工控软件。" },
            { os: "Windows 10", badge: "需搭配固态", level: "ok", desc: "如需使用新版微信、Chrome 等现代软件，装 Win10 精简版务必配 SSD 固态硬盘防卡死。" },
            { os: "Windows 11", badge: "不建议强装", level: "err", desc: "缺少硬件指令集与 TPM 2.0 底座，运行体验卡顿且随时可能受大版本更新阻断。" }
        ],
        "amd-zen": [
            { os: "Windows 7", badge: "绝不推荐", level: "err", desc: "AM4 / AM5 现代芯片组缺少官方 Win7 USB 与核显驱动。" },
            { os: "Windows 10 (22H2)", badge: "稳定兼容", level: "ok", desc: "Zen 全大核架构在 Win10 表现稳健，适合习惯传统界面或特定工业软件用户。" },
            { os: "Windows 11 (24H2)", badge: "游戏性能最佳", level: "ok", desc: "Ryzen 5000 / 7000 / 9000X3D 在 Win11 24H2 获得专属分支预测优化，实测帧率表现更佳。" }
        ]
    },
    SPOTLIGHT_STATIC: [
        { title: "坤坤驱动 PureDriver v1.0 (零 WinRing0)", desc: "纯用户态硬件体检 + 微软 WHQL 目录 & .7z 离线驱动包安装回滚", badge: "核心引擎", target: "#puredriver-section" },
        { title: "智链 Win11 PE x64 旗舰装机版", desc: "基于 Win11 24H2 内核 / 内置 Intel VMD & AMD RAID / 无任何锁页推广", badge: "PE维护", target: "#pe-section" },
        { title: "Win11 24H2 / Win10 22H2 / Win7 SP1 纯净系统", desc: "原版提炼封装 / 集成全量 VC++ 运行库与 VMD 驱动", badge: "纯净系统", target: "#os-section" },
        { title: "智链装机必备神器 v2.0", desc: "3.88MB 单文件 / 防爆 C 盘自定义路径静默装 10 款官方软件", badge: "装机软件", target: "#software-section" },
        { title: "SHA-256 浏览器本地安全校验器", desc: "支持 <=100MB 下载包本地 Web Crypto 哈希比对官方指纹", badge: "安全校验", target: "#verifier-section" },
        { title: "PureDriver 验机单自动估价与隐私脱敏", desc: "粘贴晒单版/深度验机详单，自动剥离 UUID/SN/PN/FW/MAC 估价与排障", badge: "验机联动", target: "#parser-section" }
    ]
};
