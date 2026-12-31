/* ==========================================================================
 * 智链网络科技 · 发行档案、验真指引与服务履约单一真源
 * (window.ZHILIAN_RELEASE_DATA)
 * 1. releases[].sha256 与 web/SHA256SUMS.txt 由 scripts/verify_web.mjs 强一致校验；
 * 2. sizeBytes 取自 release_dist 真实文件，date 取自真实打包日期，禁止臆造版本号；
 * 3. 严禁使用 ES Module export，确保兼容 file:// 与严格 script-src 'self' CSP。
 * ========================================================================== */
window.ZHILIAN_RELEASE_DATA = {
    officialDomains: [
        { host: "mir.wang", role: "官网主域（Cloudflare Pages）" },
        { host: "dl.mir.wang", role: "Cloudflare R2 备用加速直链" }
    ],
    checksumFile: "/SHA256SUMS.txt",
    releases: [
        {
            file: "PureDriver_v1.0_x64.zip",
            label: "坤坤驱动 PureDriver v1.0 (x64 绿色便携版)",
            version: "v1.0（内含 V6.1 扫描引擎）",
            date: "2026-12-06",
            sizeBytes: 1283254,
            sizeText: "1.22 MB (1,283,254 bytes)",
            sha256: "9264953E9158EB6110D6DCA99509D1A8DA0A3F6BAC3EB06C3526E2988EF20773",
            highlights: "纯用户态硬件全检，零 WinRing0；微软 WHQL 目录与离线 .7z 驱动包双引擎安装回滚。"
        },
        {
            file: "01_KunKun_Win11_PE_x64.iso",
            label: "坤坤 Win11 PE x64 旗舰装机版",
            version: "2026-10-30 构建",
            date: "2026-10-30",
            sizeBytes: 994715648,
            sizeText: "948.7 MiB (994,715,648 bytes)",
            sha256: "59A0952BAC996C1DDAE5F85EABF5B4A7F295F756EA453705C0A55F91D1D9EE93",
            highlights: "Windows 11 24H2 核心；内置 Intel VMD / AMD RAID、DiskGenius、WinNTSetup 5.3、Victoria 5.37 与 KunKunSupport.exe；零锁页零推广。"
        },
        {
            file: "02_KunKun_Win10_PE_Mini.iso",
            label: "坤坤 Win10 PE Mini 轻量维护版",
            version: "2026-10-29 构建",
            date: "2026-10-29",
            sizeBytes: 416903168,
            sizeText: "397.5 MiB (416,903,168 bytes)",
            sha256: "2D5F6B067B6E29769B6F52B0D45CFA79E66C60D57837699686364F3D53ACC495",
            highlights: "面向 1GB 内存老机与低配笔记本；分区调整与 BCD 引导修复完备，启动快、占用低。"
        },
        {
            file: "坤坤软件.exe",
            label: "智链装机必备神器 v2.0",
            version: "v2.0（2026-10-30 构建）",
            date: "2026-10-30",
            sizeBytes: 4067328,
            sizeText: "3.88 MB (4,067,328 bytes)",
            sha256: "6A2590C26C7DA71A0C9D7BAF1316390043A0776D0A0E7EFBC8E9944312C5E12A",
            highlights: "C# WinForms 单文件绿色版；内置 WinRAR 7.13 离线包与 10 款官方纯净软件源，支持自定义路径防爆 C 盘。"
        },
        {
            file: "KunKunSupport.exe",
            label: "智链 Win32 独立远程协助",
            version: "2026-10-29 构建",
            date: "2026-10-29",
            sizeBytes: 8704,
            sizeText: "8.50 KB (8,704 bytes)",
            sha256: "6E2B65DC10AEA417D9B10BFEF05D43508C796D168A260A2FF65D72CD1FD3980F",
            highlights: "PE 环境内免 .NET 依赖的 Win32 远程协助组件，用于门店工程师当面/远程排查。"
        },
        {
            file: "03_MAXDOS_经典多功能维护工具箱.img",
            label: "MAXDOS 经典底层维护工具箱",
            version: "经典稳定版（2017-06-07 归档）",
            date: "2017-06-07",
            sizeBytes: 11875268,
            sizeText: "11.3 MB (11,875,268 bytes)",
            sha256: "E356ADF397A5BAFAA50B87EFDFE9DFD3EA1983C7CAEB622FB59D066F696579A6",
            highlights: "MHDD 磁盘底层坏道扫描、CMOS/BIOS 密码清除与工控机实模式维护。"
        }
    ],
    verifyGuide: [
        { step: "01", title: "只从官方域与官方网盘取件", desc: "官网仅使用 mir.wang、dl.mir.wang 与页面给出的百度网盘分享；任何论坛转存、网盘二次分享、加群私发文件一律不保证完整与纯净。" },
        { step: "02", title: "下载后先比对 SHA-256", desc: "小文件（<=100MB）直接用本站浏览器本地校验器；ISO/WIM 大镜像用 PowerShell Get-FileHash -Algorithm SHA256 计算，与 /SHA256SUMS.txt 逐字符一致方可使用。" },
        { step: "03", title: "正确理解 SmartScreen 与杀软提示", desc: "本司工具为无商业 EV 代码签名的绿色发行包，首次运行可能触发 Windows SmartScreen「未知发布者」蓝色提示；核对指纹无误后可选「更多信息 → 仍要运行」。若杀软报具体木马/后门名，请勿放行，先联系客服核验。" },
        { step: "04", title: "VirusTotal 判读原则", desc: "多引擎出现 1~2 家 heuristic / 通用启发式报毒且指纹与官方一致时，多为未签名加壳误报；若出现多家明确恶意家族命名，或 SHA-256 与官方不一致，立即停止使用并联系客服。" }
    ],
    servicePolicy: {
        priceNotice: "本站硬件报价与残值估算均为参考区间，门店不设线上口头一口价；所有维修与装机均执行「先检测后报价、确认后再施工、修好验收付款」，实际费用以当面检测与当日实盘确认为准，不设隐形加价。",
        flow: [
            { step: "01", title: "先检测", desc: "到店当面检测或发送 PureDriver 脱敏验机单，定位故障点与所需配件。" },
            { step: "02", title: "后报价", desc: "明确故障成因、配件清单与人工费用区间，经您确认后才开始施工。" },
            { step: "03", title: "验收交付", desc: "芯片级微焊与整机装机交付前执行 48H 双烤 / AIDA64 FPU + FurMark 压力验证（按服务类型）。" },
            { step: "04", title: "售后凭证", desc: "保留工单编号与维修记录，支持复检与质保咨询；同城到店、寄修与夜间预约急救均可安排。" }
        ],
        slots: [
            { label: "常规门店时段", value: "周一至周日 09:00 - 21:00（全年无休）" },
            { label: "夜间预约急救", value: "支持预约延长，请先微信/电话确认工程师到场时间" },
            { label: "联系与定位", value: "136 6688 9707（微信同号）｜QQ 793360638｜浙江·台州预约发送定位" }
        ]
    }
};
