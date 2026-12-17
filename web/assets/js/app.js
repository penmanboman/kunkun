/* ==========================================================================
 * 智链网络科技 (ZhiLian Tech) — 官网全链路交互中枢 (Phase 2.0-A)
 * 约束：严格 script-src 'self'，零内联事件，单数据源，单页限流 12 行 DOM
 * ========================================================================== */
(function () {
    "use strict";

    var PAGE_SIZE = 12;
    var siteData = window.ZHILIAN_SITE_DATA || {};
    var hwRoot = window.ZHILIAN_HARDWARE_DATA || { updatedAt: "-", disclaimer: "", items: [] };
    var hwItems = hwRoot.items || [];

    var state = {
        cat: "all",
        gen: "all",
        query: "",
        compatTargetCpu: null,
        page: 1,
        cart: [] // { item, qty }
    };

    var searchDebounceTimer = null;
    var lastParsedSafeTicket = "";

    function $(id) {
        return document.getElementById(id);
    }

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function showToast(msg) {
        var el = $("toast");
        if (!el) return;
        el.textContent = msg;
        el.classList.add("show");
        clearTimeout(showToast._t);
        showToast._t = setTimeout(function () {
            el.classList.remove("show");
        }, 2800);
    }

    function copyText(text, okMsg) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                showToast(okMsg || "已复制到剪贴板");
            }).catch(function () {
                showToast("浏览器未授予剪贴板权限，请手动全选复制");
            });
        } else {
            showToast("当前环境不支持一键复制，请手动复制文本");
        }
    }

    function formatRange(r) {
        if (!r || r.length < 2) return "—";
        if (r[0] === r[1]) return "¥" + r[0].toLocaleString("zh-CN");
        return "¥" + r[0].toLocaleString("zh-CN") + "~" + r[1].toLocaleString("zh-CN");
    }

    function pickBestPriceRange(item) {
        return item.trayRange || item.boxRange || item.usedRange || [0, 0];
    }

    function normSearch(text) {
        return String(text || "").toLowerCase().replace(/[\s\-_]+/g, "");
    }

    function fuzzyMatchQuery(haystackRaw, queryRaw) {
        var qRaw = String(queryRaw || "").trim().toLowerCase();
        if (!qRaw) return true;
        var hayRaw = String(haystackRaw || "").toLowerCase();
        var hayNorm = normSearch(hayRaw);
        var qNorm = normSearch(qRaw);
        if (qNorm && hayNorm.indexOf(qNorm) > -1) return true;

        var tokens = qRaw.split(/\s+/).filter(Boolean);
        if (tokens.length > 1) {
            return tokens.every(function (tok) {
                var tn = normSearch(tok);
                return hayNorm.indexOf(tn) > -1 || hayRaw.indexOf(tok) > -1;
            });
        }
        return false;
    }

    // ==================== 1. 移动端抽屉 & 基础导航 / 右侧悬浮栏 ====================
    function initNavigation() {
        var mobileBtn = $("mobileMenuBtn");
        var drawer = $("mobileDrawer");
        if (mobileBtn && drawer) {
            mobileBtn.addEventListener("click", function () {
                drawer.classList.toggle("open");
            });
            drawer.querySelectorAll("a, button").forEach(function (el) {
                el.addEventListener("click", function () {
                    drawer.classList.remove("open");
                });
            });
        }

        var topBtn = $("backToTopBtn");
        if (topBtn) {
            topBtn.addEventListener("click", function () {
                if ("scrollBehavior" in document.documentElement.style) {
                    try {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        return;
                    } catch (e) {}
                }
                document.documentElement.scrollTop = 0;
                document.body.scrollTop = 0;
            });

            var onScroll = function () {
                var y = window.pageYOffset || document.documentElement.scrollTop || 0;
                topBtn.classList.toggle("is-visible", y > 240);
            };
            window.addEventListener("scroll", onScroll, { passive: true });
            onScroll();
        }
    }

    // ==================== 2. R2 下载绑定与模态框降级 ====================
    function openAltChannelModal(filename) {
        var modal = $("altChannelModal");
        if (!modal) return;
        var base = siteData.R2_BASE_URL || "https://dl.mir.wang/";
        var readyMap = siteData.R2_ASSET_READY || {};
        var notes = (siteData.DOWNLOAD_NOTES && siteData.DOWNLOAD_NOTES[filename]) || {};
        var hasR2 = !!readyMap[filename];
        var r2Url = base + encodeURIComponent(filename);

        $("altModalTitle").textContent = notes.title || filename;
        $("altModalDesc").textContent = notes.desc || "请联系门店客服获取网盘提取码或离线整包指引。";

        var r2Row = $("altModalR2Row");
        var r2Link = $("altModalR2Link");
        var copyUrlBtn = $("altModalCopyUrlBtn");
        if (hasR2) {
            r2Row.classList.remove("hidden");
            r2Link.setAttribute("href", r2Url);
            r2Link.textContent = r2Url;
            copyUrlBtn.dataset.copyValue = r2Url;
            copyUrlBtn.classList.remove("hidden");
        } else {
            r2Row.classList.add("hidden");
            copyUrlBtn.classList.add("hidden");
        }

        var shaRow = $("altModalShaRow");
        if (filename === "PureDriver_v1.0_x64.zip") {
            var domSha = ($("puredriver-sha256") && $("puredriver-sha256").textContent || "").trim();
            var domSize = ($("puredriver-size") && $("puredriver-size").textContent || "").trim();
            shaRow.classList.remove("hidden");
            $("altModalShaText").textContent = domSize + " | SHA-256: " + domSha;
        } else {
            shaRow.classList.add("hidden");
        }

        modal.classList.add("open");
    }

    function initDownloads() {
        var base = siteData.R2_BASE_URL || "https://dl.mir.wang/";
        var readyMap = siteData.R2_ASSET_READY || {};

        document.querySelectorAll("[data-r2-file]").forEach(function (el) {
            var fname = el.getAttribute("data-r2-file");
            if (!fname) return;
            if (readyMap[fname]) {
                el.setAttribute("href", base + encodeURIComponent(fname));
                el.setAttribute("download", fname);
            } else {
                el.setAttribute("href", "#download-channel");
                el.removeAttribute("download");
                el.addEventListener("click", function (e) {
                    e.preventDefault();
                    openAltChannelModal(fname);
                });
            }
        });

        document.querySelectorAll("[data-alt-download]").forEach(function (btn) {
            btn.addEventListener("click", function (e) {
                e.preventDefault();
                openAltChannelModal(btn.getAttribute("data-alt-download"));
            });
        });

        var copyShaBtn = $("copyPureDriverShaBtn");
        if (copyShaBtn) {
            copyShaBtn.addEventListener("click", function () {
                var sha = ($("puredriver-sha256") && $("puredriver-sha256").textContent || "").trim();
                var cmd = "Get-FileHash .\\PureDriver_v1.0_x64.zip -Algorithm SHA256  # 官方指纹: " + sha;
                copyText(cmd, "已复制 PureDriver SHA-256 指纹与 PowerShell 校验命令");
            });
        }

        var copyUrlBtn = $("altModalCopyUrlBtn");
        if (copyUrlBtn) {
            copyUrlBtn.addEventListener("click", function () {
                copyText(copyUrlBtn.dataset.copyValue || "", "已复制 R2 加速直链");
            });
        }
    }

    // ==================== 3. 硬件目录分页、筛选与配单防呆 ====================
    function getCategoryFilteredItems() {
        return hwItems.filter(function (item) {
            if (state.compatTargetCpu && item.category === "mb") {
                if (item.socket !== state.compatTargetCpu.socket) return false;
                var cpuMem = state.compatTargetCpu.memoryType || "";
                if (cpuMem && item.memoryType && cpuMem.indexOf(item.memoryType) === -1) return false;
            } else if (state.cat === "intel-cpu") {
                if (!(item.category === "cpu" && item.brand === "Intel")) return false;
            } else if (state.cat === "amd-cpu") {
                if (!(item.category === "cpu" && item.brand === "AMD")) return false;
            } else if (state.cat === "mb") {
                if (item.category !== "mb") return false;
            } else if (state.cat === "gpu") {
                if (item.category !== "gpu") return false;
            } else if (state.cat === "ram-ssd") {
                if (item.category !== "ram" && item.category !== "ssd") return false;
            }

            if (state.gen !== "all" && item.gen !== state.gen) return false;

            if (state.query) {
                var hay = item.name + " " + item.specs + " " + item.gen + " " + (item.socket || "") + " " + (item.memoryType || "") + " " + item.note;
                if (!fuzzyMatchQuery(hay, state.query)) return false;
            }
            return true;
        });
    }

    function renderGenPills() {
        var container = $("genFilterPills");
        if (!container) return;
        var gens = [];
        hwItems.forEach(function (item) {
            if (state.cat === "intel-cpu" && !(item.category === "cpu" && item.brand === "Intel")) return;
            if (state.cat === "amd-cpu" && !(item.category === "cpu" && item.brand === "AMD")) return;
            if (state.cat === "mb" && item.category !== "mb") return;
            if (state.cat === "gpu" && item.category !== "gpu") return;
            if (state.cat === "ram-ssd" && item.category !== "ram" && item.category !== "ssd") return;
            if (gens.indexOf(item.gen) === -1) gens.push(item.gen);
        });

        if (state.cat === "all" && !state.compatTargetCpu) {
            container.innerHTML = "";
            container.classList.add("hidden");
            return;
        }
        container.classList.remove("hidden");
        var html = '<button type="button" class="filter-pill' + (state.gen === "all" ? " active" : "") + '" data-gen="all">全部代际</button>';
        gens.forEach(function (g) {
            html += '<button type="button" class="filter-pill' + (state.gen === g ? " active" : "") + '" data-gen="' + escapeHtml(g) + '">' + escapeHtml(g) + "</button>";
        });
        container.innerHTML = html;
    }

    function renderCompatBanner() {
        var banner = $("compatFilterBanner");
        if (!banner) return;
        if (!state.compatTargetCpu) {
            banner.classList.add("hidden");
            return;
        }
        banner.classList.remove("hidden");
        $("compatBannerText").textContent =
            "已按 [" + state.compatTargetCpu.name + "] 精确过滤兼容主板：仅显示插槽 " +
            state.compatTargetCpu.socket + " · 内存支持 " + state.compatTargetCpu.memoryType;
    }

    function renderHardwareTable() {
        var tbody = $("hwTableBody");
        if (!tbody) return;

        renderCompatBanner();
        renderGenPills();

        var filtered = getCategoryFilteredItems();
        var total = filtered.length;
        var totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (state.page > totalPages) state.page = totalPages;

        var start = (state.page - 1) * PAGE_SIZE;
        var pageItems = filtered.slice(start, start + PAGE_SIZE);

        if (pageItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">未匹配到符合条件的硬件 SKU，请尝试清空筛选或直接联系客服人工核价（QQ: 793360638）。</td></tr>';
        } else {
            var rowsHtml = "";
            pageItems.forEach(function (item) {
                var compatTag = [];
                if (item.socket) compatTag.push(item.socket);
                if (item.memoryType) compatTag.push(item.memoryType);
                var subLine = escapeHtml(item.gen) + (compatTag.length ? " · " + escapeHtml(compatTag.join(" / ")) : "");

                var btns = '<button type="button" class="btn btn-primary btn-sm" data-add-cart="' + escapeHtml(item.id) + '">加入配机单</button>';
                if (item.category === "cpu") {
                    btns += '<button type="button" class="btn btn-outline btn-sm" data-match-mb="' + escapeHtml(item.id) + '">筛选兼容主板</button>';
                }

                rowsHtml += "<tr>" +
                    '<td><div class="sku-name">' + escapeHtml(item.name) + '</div><div class="sku-sub">' + subLine + "</div></td>" +
                    "<td>" + escapeHtml(item.specs) + "</td>" +
                    '<td class="price-cell price-tray">' + escapeHtml(formatRange(item.trayRange)) + "</td>" +
                    '<td class="price-cell price-box">' + escapeHtml(formatRange(item.boxRange)) + "</td>" +
                    '<td class="price-cell price-used">' + escapeHtml(formatRange(item.usedRange)) + "</td>" +
                    '<td><div>' + escapeHtml(item.note) + '</div><div class="sku-actions">' + btns + "</div></td>" +
                    "</tr>";
            });
            tbody.innerHTML = rowsHtml;
        }

        $("hwPageInfo").textContent = "第 " + state.page + " / " + totalPages + " 页 · 匹配 " + total + " / 总库 " + hwItems.length + " 项（每页限流 " + PAGE_SIZE + " 行）";
        $("hwPrevBtn").disabled = state.page <= 1;
        $("hwNextBtn").disabled = state.page >= totalPages;
    }

    function addToCart(itemId) {
        var item = hwItems.find(function (x) { return x.id === itemId; });
        if (!item) return;

        var singleSlots = ["cpu", "mb", "gpu"];
        if (singleSlots.indexOf(item.category) > -1) {
            state.cart = state.cart.filter(function (c) { return c.item.category !== item.category; });
            state.cart.push({ item: item, qty: 1 });
            showToast("已将 [" + item.name + "] 设为配置单对应组件");
        } else {
            var existing = state.cart.find(function (c) { return c.item.id === item.id; });
            if (existing) {
                existing.qty++;
            } else {
                state.cart.push({ item: item, qty: 1 });
            }
            showToast("已加入配置单：" + item.name);
        }
        renderCart();
    }

    function renderCart() {
        var box = $("buildCartItems");
        if (!box) return;
        if (state.cart.length === 0) {
            box.innerHTML = '<span class="sku-sub">暂未加入配件：可在上方表格点击任意硬件「加入配机单」，CPU/主板/显卡自动防误叠单槽替换，内存/固态支持叠加数量。</span>';
            $("cartTotalPrice").textContent = "¥0";
            $("cartCompatAlert").classList.add("hidden");
            return;
        }

        var html = "";
        var totalLow = 0;
        var totalHigh = 0;
        var selCpu = null;
        var selMb = null;
        var selRam = null;

        state.cart.forEach(function (entry) {
            var it = entry.item;
            if (it.category === "cpu") selCpu = it;
            if (it.category === "mb") selMb = it;
            if (it.category === "ram") selRam = it;

            var r = pickBestPriceRange(it);
            totalLow += r[0] * entry.qty;
            totalHigh += r[1] * entry.qty;

            var multiAllowed = (it.category === "ram" || it.category === "ssd");
            html += '<div class="cart-chip">' +
                "<span>" + escapeHtml(it.name) + (entry.qty > 1 ? " ×" + entry.qty : "") + " (" + escapeHtml(formatRange(r)) + ")</span>" +
                (multiAllowed
                    ? '<button type="button" class="cart-qty-btn" data-cart-dec="' + escapeHtml(it.id) + '">-</button>' +
                      '<button type="button" class="cart-qty-btn" data-cart-inc="' + escapeHtml(it.id) + '">+</button>'
                    : "") +
                '<button type="button" class="cart-qty-btn" data-cart-del="' + escapeHtml(it.id) + '" title="移除">×</button>' +
                "</div>";
        });

        box.innerHTML = html;
        $("cartTotalPrice").textContent = "¥" + totalLow.toLocaleString("zh-CN") + " ~ ¥" + totalHigh.toLocaleString("zh-CN");

        // CPU / 主板 / 内存 防呆兼容性检查
        var alertEl = $("cartCompatAlert");
        var issues = [];
        if (selCpu && selMb) {
            if (selCpu.socket !== selMb.socket) {
                issues.push("插槽不兼容：" + selCpu.name + " (" + selCpu.socket + ") 与 " + selMb.name + " (" + selMb.socket + ") 无法装入！");
            } else if (selMb.memoryType && selCpu.memoryType && selCpu.memoryType.indexOf(selMb.memoryType) === -1) {
                issues.push("内存制式冲突：所选主板为 " + selMb.memoryType + "，不适配该处理器。");
            }
        }
        if (selMb && selRam && selMb.memoryType && selRam.memoryType && selMb.memoryType !== selRam.memoryType) {
            issues.push("内存插槽不匹配：主板为 " + selMb.memoryType + "，所选内存为 " + selRam.memoryType + "。");
        }

        if (issues.length > 0) {
            alertEl.textContent = "防呆预警：" + issues.join(" ");
            alertEl.classList.remove("hidden");
        } else {
            alertEl.classList.add("hidden");
        }
    }

    function buildCartSummaryText() {
        if (state.cart.length === 0) return "";
        var lines = ["【mir.wang 智链预估装机配置单】"];
        var totalLow = 0;
        var totalHigh = 0;
        state.cart.forEach(function (entry) {
            var r = pickBestPriceRange(entry.item);
            totalLow += r[0] * entry.qty;
            totalHigh += r[1] * entry.qty;
            lines.push("- " + entry.item.name + " ×" + entry.qty + "（参考 " + formatRange(r) + "）");
        });
        lines.push("参考汇总区间：¥" + totalLow.toLocaleString("zh-CN") + " ~ ¥" + totalHigh.toLocaleString("zh-CN"));
        lines.push("请技术总监帮我核算今日真实拿货到手价（QQ: 793360638 / 热线: 136 6688 9707）");
        return lines.join("\n");
    }

    function openQuoteModal(customText) {
        var modal = $("quoteContactModal");
        if (!modal) return;
        var summary = customText || buildCartSummaryText() || "我想咨询最新装机报价 / 硬件升级 / 芯片级维修，请联系我核算当日实价。";
        $("quotePayloadText").value = summary;
        modal.classList.add("open");
    }

    function initHardwareCatalog() {
        if ($("catalogUpdatedAt")) {
            $("catalogUpdatedAt").textContent = "行情基准更新时间：" + (hwRoot.updatedAt || "待校准") + " | 共有 " + hwItems.length + " 个跨代核心 SKU";
        }
        if ($("catalogDisclaimer")) {
            $("catalogDisclaimer").textContent = hwRoot.disclaimer || "";
        }

        document.querySelectorAll("[data-hw-cat]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                document.querySelectorAll("[data-hw-cat]").forEach(function (b) { b.classList.remove("active"); });
                btn.classList.add("active");
                state.cat = btn.getAttribute("data-hw-cat");
                state.gen = "all";
                state.compatTargetCpu = null;
                state.page = 1;
                renderHardwareTable();
            });
        });

        var genContainer = $("genFilterPills");
        if (genContainer) {
            genContainer.addEventListener("click", function (e) {
                var btn = e.target.closest("[data-gen]");
                if (!btn) return;
                state.gen = btn.getAttribute("data-gen");
                state.page = 1;
                renderHardwareTable();
            });
        }

        var searchInp = $("hwSearchInput");
        if (searchInp) {
            searchInp.addEventListener("input", function () {
                clearTimeout(searchDebounceTimer);
                searchDebounceTimer = setTimeout(function () {
                    state.query = searchInp.value.trim().toLowerCase();
                    state.page = 1;
                    renderHardwareTable();
                }, 150);
            });
        }

        var clearCompatBtn = $("clearCompatBtn");
        if (clearCompatBtn) {
            clearCompatBtn.addEventListener("click", function () {
                state.compatTargetCpu = null;
                state.page = 1;
                renderHardwareTable();
            });
        }

        $("hwPrevBtn").addEventListener("click", function () {
            if (state.page > 1) { state.page--; renderHardwareTable(); }
        });
        $("hwNextBtn").addEventListener("click", function () {
            state.page++;
            renderHardwareTable();
        });

        $("hwTableBody").addEventListener("click", function (e) {
            var addBtn = e.target.closest("[data-add-cart]");
            if (addBtn) {
                addToCart(addBtn.getAttribute("data-add-cart"));
                return;
            }
            var mbBtn = e.target.closest("[data-match-mb]");
            if (mbBtn) {
                var cpuId = mbBtn.getAttribute("data-match-mb");
                var cpu = hwItems.find(function (x) { return x.id === cpuId; });
                if (!cpu) return;
                state.compatTargetCpu = cpu;
                state.cat = "mb";
                state.gen = "all";
                state.query = "";
                if ($("hwSearchInput")) $("hwSearchInput").value = "";
                state.page = 1;
                document.querySelectorAll("[data-hw-cat]").forEach(function (b) {
                    b.classList.toggle("active", b.getAttribute("data-hw-cat") === "mb");
                });
                renderHardwareTable();
                showToast("已筛选适配 " + cpu.name + " 的合规主板");
            }
        });

        $("buildCartItems").addEventListener("click", function (e) {
            var inc = e.target.closest("[data-cart-inc]");
            var dec = e.target.closest("[data-cart-dec]");
            var del = e.target.closest("[data-cart-del]");
            if (inc) {
                var it1 = state.cart.find(function (c) { return c.item.id === inc.getAttribute("data-cart-inc"); });
                if (it1) it1.qty++;
                renderCart();
            } else if (dec) {
                var id2 = dec.getAttribute("data-cart-dec");
                var it2 = state.cart.find(function (c) { return c.item.id === id2; });
                if (it2) {
                    it2.qty--;
                    if (it2.qty <= 0) state.cart = state.cart.filter(function (c) { return c.item.id !== id2; });
                }
                renderCart();
            } else if (del) {
                var id3 = del.getAttribute("data-cart-del");
                state.cart = state.cart.filter(function (c) { return c.item.id !== id3; });
                renderCart();
            }
        });

        $("clearCartBtn").addEventListener("click", function () {
            state.cart = [];
            renderCart();
        });
        $("lockQuoteBtn").addEventListener("click", function () {
            openQuoteModal();
        });
        $("quoteCopyBtn").addEventListener("click", function () {
            copyText($("quotePayloadText").value, "已复制配置清单，可直接粘贴到微信或 QQ：793360638");
        });

        renderHardwareTable();
        renderCart();
    }

    // ==================== 4. 标签页、残值测算、避坑诊断 & 验机单解析 ====================
    function calculateResidual() {
        var cpu = parseInt($("calcCpu").value, 10) || 0;
        var gpu = parseInt($("calcGpu").value, 10) || 0;
        var ram = parseInt($("calcRam").value, 10) || 0;
        var disk = parseInt($("calcDisk").value, 10) || 0;
        var total = Math.max(100, cpu + gpu + ram + disk + 180);
        var low = Math.round(total * 0.9);
        var high = Math.round(total * 1.15);
        $("calcPriceDisplay").textContent = "¥ " + low + " ~ " + high;

        var advice = "";
        if (gpu >= 1200 && cpu >= 1000) {
            advice = "核心配置仍属中高端主力，无硬件暗病不建议折损换机，定期清灰换硅脂与重装纯净系统即可满血。";
        } else if (cpu <= 220) {
            advice = "平台架构较老（仅建议保留作轻办公），升级单颗老U性价比低，推荐参加实体店以旧换新折抵升级 12400F / 7500F。";
        } else if (disk < 100) {
            advice = "存在硬盘/容量瓶颈，优先加装致态 TiPlus7100 1TB 固态并扩至 16G 内存，流畅度提升最明显。";
        } else {
            advice = "整机均衡实用；如需精确评估二手成色或置换折抵，建议粘贴 PureDriver 验机单或加微信核价。";
        }
        $("calcAdviceText").textContent = advice;
    }

    function renderCompatDiag() {
        var sel = $("compatCpuSelect");
        var grid = $("diagResultGrid");
        if (!sel || !grid) return;
        var rows = (siteData.COMPAT_MATRIX && siteData.COMPAT_MATRIX[sel.value]) || [];
        var html = "";
        rows.forEach(function (r) {
            var cls = r.level === "ok" ? "badge-ok" : (r.level === "warn" ? "badge-warn" : "badge-err");
            html += '<div class="panel-inset feature-box">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                "<strong>" + escapeHtml(r.os) + "</strong>" +
                '<span class="badge-tag ' + cls + '">' + escapeHtml(r.badge) + "</span>" +
                "</div>" +
                "<p>" + escapeHtml(r.desc) + "</p>" +
                "</div>";
        });
        grid.innerHTML = html;
    }

    function initHwSubTabsAndTools() {
        document.querySelectorAll("[data-hw-tab]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var target = btn.getAttribute("data-hw-tab");
                document.querySelectorAll("[data-hw-tab]").forEach(function (b) { b.classList.remove("active"); });
                document.querySelectorAll(".hw-tab-pane").forEach(function (p) { p.classList.remove("active"); });
                btn.classList.add("active");
                var pane = $(target);
                if (pane) pane.classList.add("active");
            });
        });

        ["calcCpu", "calcGpu", "calcRam", "calcDisk"].forEach(function (id) {
            if ($(id)) $(id).addEventListener("change", calculateResidual);
        });
        calculateResidual();

        if ($("copyEvalBtn")) {
            $("copyEvalBtn").addEventListener("click", function () {
                var text = "【智链整机残值估算参考】\n" +
                    "CPU: " + $("calcCpu").options[$("calcCpu").selectedIndex].text + "\n" +
                    "显卡: " + $("calcGpu").options[$("calcGpu").selectedIndex].text + "\n" +
                    "内存: " + $("calcRam").options[$("calcRam").selectedIndex].text + "\n" +
                    "硬盘: " + $("calcDisk").options[$("calcDisk").selectedIndex].text + "\n" +
                    "参考残值: " + $("calcPriceDisplay").textContent;
                copyText(text, "已复制整机估价单");
            });
        }
        if ($("evalQuoteBtn")) {
            $("evalQuoteBtn").addEventListener("click", function () {
                var text = "我想评估二手整机置换/回收：\n" +
                    $("calcCpu").options[$("calcCpu").selectedIndex].text + " / " +
                    $("calcGpu").options[$("calcGpu").selectedIndex].text + "（参考 " + $("calcPriceDisplay").textContent + "）";
                openQuoteModal(text);
            });
        }

        if ($("compatCpuSelect")) {
            $("compatCpuSelect").addEventListener("change", renderCompatDiag);
            renderCompatDiag();
        }

        // PureDriver 验机单解析与 6 项白名单脱敏导入
        var parseBtn = $("parseReportBtn");
        var importBtn = $("importReportTicketBtn");
        if (parseBtn && window.ZhilianParser) {
            parseBtn.addEventListener("click", function () {
                var raw = $("reportPasteInput").value;
                var res = window.ZhilianParser.parseReport(raw);
                var outBox = $("parserResultBox");
                outBox.classList.remove("hidden");
                if (!res.ok) {
                    outBox.textContent = res.error;
                    importBtn.classList.add("hidden");
                    lastParsedSafeTicket = "";
                    return;
                }
                lastParsedSafeTicket = res.safeTicketText;
                var lines = [
                    res.safeTicketText,
                    "",
                    "隐私脱敏日志：已自动拦截并剥离 " + res.redactedCount + " 处序列号/UUID/PN/FW/MAC 敏感硬件指纹。"
                ];
                if (res.matchedNotes.length > 0) {
                    lines.push("单库智能估价匹配（读取自 window.ZHILIAN_HARDWARE_DATA）：");
                    res.matchedNotes.forEach(function (n) { lines.push("  * " + n); });
                    lines.push("  => 识别硬件二手参考合计：¥" + res.estLow + " ~ ¥" + res.estHigh);
                } else {
                    lines.push("提示：未在核心常用表中自动命中完整价格，可导入工单由工程师人工估价。");
                }
                if (res.warnings.length > 0) {
                    lines.push("健康预警：" + res.warnings.join(" | "));
                }
                outBox.textContent = lines.join("\n");
                importBtn.classList.remove("hidden");
            });
        }
        if (importBtn) {
            importBtn.addEventListener("click", function () {
                if (!lastParsedSafeTicket) return;
                var desc = $("descInput");
                if (desc) {
                    desc.value = lastParsedSafeTicket;
                    desc.scrollIntoView({ behavior: "smooth", block: "center" });
                    showToast("已将脱敏后的 6 项硬件白名单摘要填入预约工单");
                }
            });
        }

        // Web Crypto SHA-256 校验器 (<= 100MB 边界保护)
        var shaBtn = $("shaRunBtn");
        if (shaBtn && window.ZhilianParser) {
            shaBtn.addEventListener("click", function () {
                var fileInp = $("shaFileInput");
                var file = fileInp && fileInp.files && fileInp.files[0];
                var expectedSel = $("shaExpectedSelect").value;
                var expectedHash = "";
                if (expectedSel === "puredriver") {
                    expectedHash = ($("puredriver-sha256") && $("puredriver-sha256").textContent || "").trim();
                } else if (expectedSel) {
                    expectedHash = expectedSel;
                }
                var resBox = $("shaVerifyResult");
                resBox.classList.remove("hidden");
                resBox.textContent = "正在本地计算 SHA-256...";
                window.ZhilianParser.computeFileSha256(file, expectedHash).then(function (r) {
                    resBox.textContent = r.message;
                });
            });
        }
    }

    // ==================== 5. 主板热键速查表 ====================
    function initCheatsheet() {
        var tbody = $("cheatsheetBody");
        var inp = $("brandSearch");
        if (!tbody) return;

        function renderRows(keyword) {
            var q = String(keyword || "").trim().toLowerCase();
            var rows = (siteData.CHEATSHEET || []).filter(function (row) {
                if (!q) return true;
                return (row.brand + " " + row.boot + " " + row.bios + " " + row.tip).toLowerCase().indexOf(q) > -1;
            });
            if (rows.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4">未匹配到对应品牌，可尝试输入“华硕”“微星”“联想”等关键词。</td></tr>';
                return;
            }
            tbody.innerHTML = rows.map(function (r) {
                return "<tr>" +
                    '<td class="sku-name">' + escapeHtml(r.brand) + "</td>" +
                    '<td><span class="badge-key">' + escapeHtml(r.boot) + "</span></td>" +
                    '<td><span class="badge-key">' + escapeHtml(r.bios) + "</span></td>" +
                    "<td>" + escapeHtml(r.tip) + "</td>" +
                    "</tr>";
            }).join("");
        }

        if (inp) {
            inp.addEventListener("input", function () {
                renderRows(inp.value);
            });
        }
        renderRows("");
    }

    // ==================== 6. 全局 Spotlight 检索 (单一数据源直达) ====================
    function buildSpotlightPool() {
        var pool = [];
        var domSize = ($("puredriver-size") && $("puredriver-size").textContent || "").trim();
        var domSha = ($("puredriver-sha256") && $("puredriver-sha256").textContent || "").trim();
        (siteData.SPOTLIGHT_STATIC || []).forEach(function (s) {
            var desc = s.desc;
            if (s.target === "#puredriver-section" && domSize && domSha) {
                desc = desc + " | 实测大小: " + domSize + " | SHA-256: " + domSha.slice(0, 12) + "...";
            }
            pool.push({ type: "static", title: s.title, desc: desc, badge: s.badge, target: s.target });
        });
        hwItems.forEach(function (it) {
            var r = pickBestPriceRange(it);
            pool.push({
                type: "hw",
                id: it.id,
                title: it.name,
                desc: it.gen + (it.socket ? " · " + it.socket : "") + " · 参考 " + formatRange(r) + " · " + it.specs,
                badge: it.brand,
                target: "#hardware-section"
            });
        });
        (siteData.CHEATSHEET || []).forEach(function (c) {
            pool.push({
                type: "static",
                title: c.brand,
                desc: "启动热键: " + c.boot + " | BIOS: " + c.bios,
                badge: "主板热键",
                target: "#cheatsheet-section"
            });
        });
        return pool;
    }

    function initSpotlight() {
        var overlay = $("spotlightOverlay");
        var input = $("spotlightInput");
        var resultsBox = $("spotlightResults");
        if (!overlay || !input || !resultsBox) return;

        var pool = buildSpotlightPool();

        function render(q) {
            var kw = String(q || "").trim();
            var list = pool.filter(function (item) {
                if (!kw) return true;
                return fuzzyMatchQuery(item.title + " " + item.desc + " " + item.badge, kw);
            }).slice(0, 10);

            if (list.length === 0) {
                resultsBox.innerHTML = '<div class="sku-sub">未检索到匹配型号或热键，可联系技术总监人工核价（136 6688 9707 / QQ 793360638）</div>';
                return;
            }
            resultsBox.innerHTML = list.map(function (it, idx) {
                return '<button type="button" class="spotlight-item" data-spot-idx="' + idx + '">' +
                    '<div><div class="spotlight-item-title">' + escapeHtml(it.title) + "</div>" +
                    '<div class="spotlight-item-desc">' + escapeHtml(it.desc) + "</div></div>" +
                    '<span class="badge-tag">' + escapeHtml(it.badge) + "</span></button>";
            }).join("");

            resultsBox.querySelectorAll("[data-spot-idx]").forEach(function (btn) {
                btn.addEventListener("click", function () {
                    var picked = list[parseInt(btn.getAttribute("data-spot-idx"), 10)];
                    overlay.classList.remove("open");
                    if (picked.type === "hw") {
                        state.cat = "all";
                        state.gen = "all";
                        state.compatTargetCpu = null;
                        state.query = picked.title.toLowerCase();
                        state.page = 1;
                        document.querySelectorAll("[data-hw-cat]").forEach(function (b) {
                            b.classList.toggle("active", b.getAttribute("data-hw-cat") === "all");
                        });
                        if ($("hwSearchInput")) $("hwSearchInput").value = picked.title;
                        renderHardwareTable();
                    }
                    var sec = document.querySelector(picked.target);
                    if (sec) sec.scrollIntoView({ behavior: "smooth" });
                    showToast("已定位：" + picked.title);
                });
            });
        }

        function openSpot() {
            overlay.classList.add("open");
            input.value = "";
            render("");
            setTimeout(function () { input.focus(); }, 40);
        }

        ["headerSearchBtn", "drawerSearchBtn"].forEach(function (id) {
            if ($(id)) $(id).addEventListener("click", openSpot);
        });
        input.addEventListener("input", function () { render(input.value); });
        document.addEventListener("keydown", function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (overlay.classList.contains("open")) overlay.classList.remove("open");
                else openSpot();
            }
        });
    }

    // ==================== 7. 工单提交与 AI 排障终端（零假成功降级） ====================
    function saveTicketLocal(ticket) {
        try {
            var arr = JSON.parse(localStorage.getItem("zhilian_tickets") || "[]");
            arr.push(ticket);
            localStorage.setItem("zhilian_tickets", JSON.stringify(arr));
        } catch (e) {}
    }

    function sendTicketRemote(ticket) {
        var cfg = siteData.STORE_CONTACT || {};
        if (!window.navigator.onLine || window.location.protocol === "file:") {
            return Promise.resolve({ delivered: false, reason: "当前处于离线或本地 file:// 预览环境，已跳过远端直连直接切换一键复制" });
        }
        var ctrl = typeof AbortController === "function" ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 6000) : null;
        var opts = {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
                _subject: "【智链网站工单 #" + ticket.ticketNo + "】",
                ticket_no: ticket.ticketNo,
                customer: ticket.contact,
                service: ticket.service || "在线工单",
                demand: ticket.demand,
                timestamp: ticket.time
            })
        };
        if (ctrl) opts.signal = ctrl.signal;
        return fetch("https://formsubmit.co/ajax/" + cfg.email, opts).then(function (resp) {
            if (timer) clearTimeout(timer);
            if (!resp.ok) return { delivered: false, reason: "远端工单网关返回 HTTP " + resp.status };
            return resp.json().then(function (data) {
                var ok = data && (data.success === "true" || data.success === true);
                return { delivered: !!ok, reason: ok ? "" : "网关未确认接收（可能首次待激活邮件）" };
            }).catch(function () {
                return { delivered: false, reason: "远端响应格式异常" };
            });
        }).catch(function () {
            if (timer) clearTimeout(timer);
            return { delivered: false, reason: "请求超时(6s)或跨域受限" };
        });
    }

    function makeTicket(contact, service, demand) {
        var now = new Date();
        var pad = function (n) { return String(n).padStart(2, "0"); };
        return {
            ticketNo: "ZL-" + String(now.getFullYear()).slice(-2) + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" + Math.floor(1000 + Math.random() * 9000),
            time: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + " " + pad(now.getHours()) + ":" + pad(now.getMinutes()),
            contact: contact,
            service: service,
            demand: demand
        };
    }

    function initFormsAndModals() {
        document.querySelectorAll(".modal-overlay").forEach(function (ov) {
            ov.addEventListener("click", function (e) {
                if (e.target === ov) ov.classList.remove("open");
            });
        });
        document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var m = $(btn.getAttribute("data-close-modal"));
                if (m) m.classList.remove("open");
            });
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                document.querySelectorAll(".modal-overlay.open").forEach(function (m) { m.classList.remove("open"); });
            }
        });

        var bookingBtn = $("submitBookingBtn");
        if (bookingBtn) {
            bookingBtn.addEventListener("click", function () {
                var contact = ($("contactInput") && $("contactInput").value || "").trim();
                var service = $("serviceType") ? $("serviceType").value : "";
                var desc = ($("descInput") && $("descInput").value || "").trim();
                var fbBox = $("bookingFallbackBox");
                if (!contact) {
                    showToast("请先填写您的称呼与联系电话/微信");
                    return;
                }
                var t = makeTicket(contact, service, desc || "未补充详情");
                saveTicketLocal(t);
                bookingBtn.disabled = true;
                bookingBtn.textContent = "正在提交...";

                sendTicketRemote(t).then(function (res) {
                    bookingBtn.disabled = false;
                    bookingBtn.textContent = "提交预约工单";
                    var plain = "【工单编号 " + t.ticketNo + "】\n称呼/联系：" + t.contact + "\n服务：" + t.service + "\n详情：" + t.demand;
                    if (res.delivered) {
                        fbBox.classList.remove("hidden");
                        fbBox.innerHTML = "<strong>工单 #" + escapeHtml(t.ticketNo) + " 已通过在线通道送达</strong>，技术总监将尽快联系您；如属急件也可加微信或 QQ 793360638。";
                        showToast("工单提交成功");
                    } else {
                        fbBox.classList.remove("hidden");
                        fbBox.innerHTML = "<strong>诚实提示（" + escapeHtml(res.reason) + "）：在线邮件通道当前未能直连，您的工单草稿 #" + escapeHtml(t.ticketNo) + " 已保存至本机浏览器。</strong><br>请点击下方按钮一键复制工单内容，直接发往 QQ（793360638）或微信/电话 136 6688 9707，确保消息绝不漏单。" +
                            '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">' +
                            '<button type="button" class="btn btn-primary btn-sm" id="copyTicketFallbackBtn">复制工单并发给客服</button>' +
                            "</div>";
                        $("copyTicketFallbackBtn").addEventListener("click", function () {
                            copyText(plain, "已复制工单内容");
                            openQuoteModal(plain);
                        });
                        showToast("在线通道受阻，请一键复制工单直发客服");
                    }
                });
            });
        }

        // AI 诊断终端弹窗
        var aiModal = $("aiChatModal");
        var openAiBtn = $("openAiModalBtn");
        if (openAiBtn && aiModal) {
            openAiBtn.addEventListener("click", function () { aiModal.classList.add("open"); });
        }
        var openWechatBtn = $("openWechatModalBtn");
        if (openWechatBtn) {
            openWechatBtn.addEventListener("click", function () { openQuoteModal(); });
        }
        var openHotlineBtn = $("openHotlineModalBtn");
        if (openHotlineBtn) {
            openHotlineBtn.addEventListener("click", function () { openQuoteModal(); });
        }

        var aiSendBtn = $("aiSendBtn");
        if (aiSendBtn) {
            aiSendBtn.addEventListener("click", function () {
                var msgEl = $("aiUserMsg");
                var contactEl = $("aiUserContact");
                var body = $("aiChatBody");
                var demand = (msgEl.value || "").trim();
                if (!demand) {
                    showToast("请先输入故障描述或装机预算需求");
                    return;
                }
                var uDiv = document.createElement("div");
                uDiv.className = "chat-bubble chat-bubble-user";
                uDiv.textContent = demand;
                body.appendChild(uDiv);

                var t = makeTicket((contactEl.value || "").trim() || "匿名访客", "AI诊断终端", demand);
                saveTicketLocal(t);
                msgEl.value = "";

                var d = demand.toLowerCase();
                var reply = "已记录工单 #" + t.ticketNo + "。";
                if (d.indexOf("进水") > -1 || d.indexOf("不开机") > -1 || d.indexOf("短路") > -1) {
                    reply += " 硬件急救建议：立即断电拔电池切勿反复强启，优先排查待机 3.3V/5V 及核芯供电对地阻值，可预约浙江台州实体实验室检测。";
                } else if (d.indexOf("蓝屏") > -1 || d.indexOf("vmd") > -1 || d.indexOf("系统") > -1) {
                    reply += " 系统排障建议：0x7B 多为缺少 Intel VMD/NVMe 驱动，可使用本站智链 Win11 PE 部署纯净版系统并用 PureDriver 补全 WHQL 驱动。";
                } else {
                    reply += " 建议在下方硬件行情筛选兼容板U并加入配置单，或直接复制发给微信/QQ 793360638 核算当日实价。";
                }

                sendTicketRemote(t).then(function (r) {
                    var bDiv = document.createElement("div");
                    bDiv.className = "chat-bubble";
                    bDiv.textContent = reply + (r.delivered ? " [工单已同步]" : " [" + r.reason + "，请加客服微信/QQ 793360638 确保直达]");
                    body.appendChild(bDiv);
                    body.scrollTop = body.scrollHeight;
                });
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initNavigation();
        initDownloads();
        initHardwareCatalog();
        initHwSubTabsAndTools();
        initCheatsheet();
        initSpotlight();
        initFormsAndModals();
    });
})();
