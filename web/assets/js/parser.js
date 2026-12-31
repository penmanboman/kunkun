/* ==========================================================================
 * 智链网络科技 · PureDriver 验机单解析（6项白名单脱敏） & Web Crypto SHA-256 校验器
 * 单一数据源：仅从 window.ZHILIAN_HARDWARE_DATA 检索硬件参考区间，严禁硬编码第二套价表
 * ========================================================================== */
window.ZhilianParser = (function () {
    "use strict";

    var MAX_BROWSER_HASH_BYTES = 100 * 1024 * 1024; // 100 MB 上限

    function stripSensitiveIdentifiers(line) {
        if (!line) return "";
        return String(line)
            .replace(/\|\s*(UUID|SN|PN|FW|MAC)\s*=\s*[^|\r\n]*/gi, "")
            .replace(/\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g, "[MAC已脱敏]")
            .replace(/[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}/gi, "[UUID已脱敏]")
            .replace(/\s{2,}/g, " ")
            .trim();
    }

    function normalizeMatchKey(text) {
        return String(text || "")
            .toLowerCase()
            .replace(/intel|amd|nvidia|core|ryzen|geforce|radeon|\(r\)|\(tm\)|cpu|@/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function matchHardwareItem(rawText, categoryFilter) {
        var catalog = (window.ZHILIAN_HARDWARE_DATA && window.ZHILIAN_HARDWARE_DATA.items) || [];
        var src = String(rawText || "").toLowerCase();
        if (!src) return null;

        var best = null;
        var bestScore = 0;
        for (var i = 0; i < catalog.length; i++) {
            var item = catalog[i];
            if (categoryFilter && item.category !== categoryFilter) continue;
            var modelTokens = normalizeMatchKey(item.name).split(" ").filter(function (t) {
                return t.length >= 3;
            });
            if (modelTokens.length === 0) continue;

            var hits = 0;
            for (var j = 0; j < modelTokens.length; j++) {
                if (src.indexOf(modelTokens[j]) > -1) hits++;
            }
            if (hits === modelTokens.length && modelTokens.length >= bestScore) {
                best = item;
                bestScore = modelTokens.length;
            }
        }
        return best;
    }

    function parseReport(rawText) {
        var text = String(rawText || "").trim();
        if (!text) {
            return { ok: false, error: "请先粘贴 PureDriver 首页复制的「配置晒单版」或「深度验机详单」。" };
        }

        var lines = text.split(/\r?\n/);
        var parsed = {
            model: "",
            os: "",
            cpu: "",
            board: "",
            ram: "",
            gpu: "",
            disks: []
        };
        var mode = "";
        var redactedCount = 0;
        var ignoredSensitiveLines = 0;
        var looseSensitive = /(序列号|串号|(?:^|\s)(?:SN|S\/N|PN|FW|UUID|MAC)\s*[:=]|\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b|[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12})/i;

        for (var i = 0; i < lines.length; i++) {
            var rawLine = lines[i];
            var line = rawLine.trim();
            if (!line) continue;

            var isWhitelisted = /^(机型|系统|CPU|主板(BIOS)?|内存总览|内存|显卡|硬盘|物理硬盘|显示器|声卡|网卡)\s*:/i.test(line)
                || (mode === "disks" && line.indexOf("-") === 0);
            if (!isWhitelisted && looseSensitive.test(line)) {
                ignoredSensitiveLines++;
                redactedCount++;
                continue;
            }

            if (/^UUID\s*:/i.test(line)) {
                redactedCount++;
                continue;
            }
            if (/\|\s*(SN|PN|FW|MAC)=/i.test(line) || /\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/.test(line)) {
                redactedCount++;
            }

            if (/^物理硬盘\s*:/.test(line)) { mode = "disks"; continue; }
            if (/^显示器\s*:/.test(line)) { mode = "monitors"; continue; }
            if (/^内存总览\s*:/.test(line)) {
                mode = "ram";
                parsed.ram = stripSensitiveIdentifiers(line.replace(/^内存总览\s*:\s*/, ""));
                continue;
            }

            if (/^机型\s*:/.test(line)) { parsed.model = stripSensitiveIdentifiers(line.replace(/^机型\s*:\s*/, "")); mode = ""; continue; }
            if (/^系统\s*:/.test(line)) { parsed.os = stripSensitiveIdentifiers(line.replace(/^系统\s*:\s*/, "")); mode = ""; continue; }
            if (/^CPU\s*:/i.test(line)) { parsed.cpu = stripSensitiveIdentifiers(line.replace(/^CPU\s*:\s*/i, "")); mode = ""; continue; }
            if (/^主板(BIOS)?\s*:/.test(line)) { parsed.board = stripSensitiveIdentifiers(line.replace(/^主板(BIOS)?\s*:\s*/, "")); mode = ""; continue; }
            if (/^内存\s*:/.test(line)) { parsed.ram = stripSensitiveIdentifiers(line.replace(/^内存\s*:\s*/, "")); mode = ""; continue; }
            if (/^显卡\s*:/.test(line)) { parsed.gpu = stripSensitiveIdentifiers(line.replace(/^显卡\s*:\s*/, "")); mode = ""; continue; }
            if (/^硬盘\s*:/.test(line)) {
                parsed.disks.push(stripSensitiveIdentifiers(line.replace(/^硬盘\s*:\s*/, "")));
                mode = "";
                continue;
            }
            if (/^(声卡|网卡)\s*:/.test(line)) { mode = ""; continue; }

            if (mode === "disks" && line.indexOf("-") === 0) {
                parsed.disks.push(stripSensitiveIdentifiers(line.replace(/^-\s*/, "")));
            }
        }

        if (!parsed.cpu && !parsed.gpu && !parsed.board && !parsed.model) {
            return {
                ok: false,
                error: "未能识别到标准 PureDriver 验机字段（请完整粘贴从 CPU / 主板 / 显卡 开始的验机内容）。"
            };
        }

        var cpuHit = matchHardwareItem(parsed.cpu, "cpu");
        var gpuHit = matchHardwareItem(parsed.gpu, "gpu");
        var diskHit = parsed.disks.length > 0 ? matchHardwareItem(parsed.disks.join(" "), "ssd") : null;

        var estLow = 0;
        var estHigh = 0;
        var matchedNotes = [];
        if (cpuHit && cpuHit.usedRange) {
            estLow += cpuHit.usedRange[0];
            estHigh += cpuHit.usedRange[1];
            matchedNotes.push("CPU 匹配 [" + cpuHit.name + "] 二手参考 ¥" + cpuHit.usedRange[0] + "~" + cpuHit.usedRange[1]);
        }
        if (gpuHit && gpuHit.usedRange) {
            estLow += gpuHit.usedRange[0];
            estHigh += gpuHit.usedRange[1];
            matchedNotes.push("显卡 匹配 [" + gpuHit.name + "] 二手参考 ¥" + gpuHit.usedRange[0] + "~" + gpuHit.usedRange[1]);
        }
        if (diskHit && diskHit.usedRange) {
            estLow += diskHit.usedRange[0];
            estHigh += diskHit.usedRange[1];
            matchedNotes.push("硬盘 匹配 [" + diskHit.name + "] 二手参考 ¥" + diskHit.usedRange[0] + "~" + diskHit.usedRange[1]);
        }

        var warnings = [];
        var diskJoined = parsed.disks.join(" ");
        var tempMatch = diskJoined.match(/温度=(\d+)\s*°?C/i);
        if (tempMatch && parseInt(tempMatch[1], 10) >= 60) {
            warnings.push("硬盘检测温度偏高 (" + tempMatch[1] + "°C)，建议加装散热马甲或清灰。");
        }
        var wearMatch = diskJoined.match(/损耗=(\d+)\s*%/i);
        if (wearMatch && parseInt(wearMatch[1], 10) >= 35) {
            warnings.push("固态写入损耗已达 " + wearMatch[1] + "%，建议备份重要数据后更换新盘。");
        }

        var safeLines = [
            "【PureDriver 脱敏摘要 · 已剔除 UUID/SN/PN/FW/MAC】",
            "1. 机型: " + (parsed.model || "未标明"),
            "2. 系统: " + (parsed.os || "未标明"),
            "3. CPU : " + (parsed.cpu || "未识别"),
            "4. 主板: " + (parsed.board || "未识别"),
            "5. 内存: " + (parsed.ram || "未识别"),
            "6. 显卡与硬盘: " + (parsed.gpu || "核显/未识别") + (parsed.disks.length ? " | " + parsed.disks.slice(0, 2).join(" ; ") : ""),
            "7. 报价口径: 以上估值为参考区间，以门店当日实盘与当面验机结论为准（先检测后报价）。"
        ];

        return {
            ok: true,
            parsed: parsed,
            redactedCount: redactedCount,
            ignoredSensitiveLines: ignoredSensitiveLines,
            matchedCpu: cpuHit,
            matchedGpu: gpuHit,
            estLow: estLow,
            estHigh: estHigh,
            matchedNotes: matchedNotes,
            warnings: warnings,
            safeTicketText: safeLines.join("\n")
        };
    }

    function computeFileSha256(file, expectedHash) {
        return new Promise(function (resolve) {
            if (!file) {
                resolve({ ok: false, status: "err", message: "请先选择本地下载文件。" });
                return;
            }
            if (!window.isSecureContext || !window.crypto || !window.crypto.subtle) {
                resolve({
                    ok: false,
                    status: "warn",
                    message: "当前处于 file:// 或非 HTTPS 环境，浏览器安全策略已限制 Web Crypto API。请改用 PowerShell 执行：Get-FileHash 文件名 -Algorithm SHA256"
                });
                return;
            }
            if (file.size > MAX_BROWSER_HASH_BYTES) {
                var mb = (file.size / (1024 * 1024)).toFixed(1);
                resolve({
                    ok: false,
                    status: "warn",
                    message: "所选文件体积为 " + mb + " MB（超过浏览器安全校验上限 100 MB）。大型 ISO/WIM 镜像请勿卡死浏览器内存，直接复制官方 PowerShell 命令校验：Get-FileHash \"" + file.name + "\" -Algorithm SHA256"
                });
                return;
            }

            var reader = new FileReader();
            reader.onerror = function () {
                resolve({ ok: false, status: "err", message: "读取本地文件失败，请确认文件未被占用。" });
            };
            reader.onload = function () {
                window.crypto.subtle.digest("SHA-256", reader.result).then(function (digest) {
                    var bytes = new Uint8Array(digest);
                    var hex = "";
                    for (var i = 0; i < bytes.length; i++) {
                        hex += bytes[i].toString(16).padStart(2, "0");
                    }
                    hex = hex.toUpperCase();
                    var target = String(expectedHash || "").trim().toUpperCase();
                    if (target && /^[0-9A-F]{64}$/.test(target)) {
                        var matched = (hex === target);
                        resolve({
                            ok: true,
                            matched: matched,
                            status: matched ? "ok" : "err",
                            hash: hex,
                            message: matched
                                ? "校验通过：文件 SHA-256 与官方发布指纹完全一致（未被篡改或损坏）。"
                                : "警告：SHA-256 不一致！实算值 " + hex + " 与官方指纹不符，请勿运行并重新下载。"
                        });
                    } else {
                        resolve({
                            ok: true,
                            matched: null,
                            status: "ok",
                            hash: hex,
                            message: "本地计算完成 SHA-256: " + hex
                        });
                    }
                }).catch(function () {
                    resolve({ ok: false, status: "err", message: "浏览器 Web Crypto 计算异常。" });
                });
            };
            reader.readAsArrayBuffer(file);
        });
    }

    return {
        parseReport: parseReport,
        computeFileSha256: computeFileSha256
    };
})();
