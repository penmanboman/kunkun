/* ==========================================================================
 * 智链网络科技 (ZhiLian Tech) — 官网全链路交互中枢 (v3.2 · 终端版式 + 全功能还原)
 * 版式 1:1 对齐参考模板；功能、数据、文案 100% 对齐原站 v2
 * 约束：严格 script-src 'self'，零内联事件，单一数据源，单页限流 12 行 DOM，
 *       工单纯本地生成与一键复制（零外发、零假成功）
 * ========================================================================== */
(function () {
    "use strict";

    document.documentElement.classList.add("js-ready");

    var PAGE_SIZE = 12;
    var siteData = window.ZHILIAN_SITE_DATA || {};
    var releaseRoot = window.ZHILIAN_RELEASE_DATA || { releases: [], verifyGuide: [], servicePolicy: {}, officialDomains: [] };
    var hwRoot = window.ZHILIAN_HARDWARE_DATA || { updatedAt: "-", disclaimer: "", items: [] };
    var hwItems = hwRoot.items || [];
    var aiDraftText = "";

    var state = {
        cat: "all",
        gen: "all",
        query: "",
        compatTargetCpu: null,
        page: 1,
        cart: []
    };

    var searchDebounceTimer = null;
    var lastParsedSafeTicket = "";
    var spotlightList = [];
    var spotlightIndex = 0;

    function $(id) { return document.getElementById(id); }

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    function showToast(msg) {
        var el = $("toast");
        if (!el) return;
        el.textContent = msg;
        el.classList.add("show");
        clearTimeout(showToast._t);
        showToast._t = setTimeout(function () { el.classList.remove("show"); }, 2800);
    }

    function copyText(text, okMsg, sourceEl) {
        var fallbackCopy = function () {
            var target = sourceEl || document.activeElement;
            var copied = false;
            if (target && /^(TEXTAREA|INPUT)$/.test(target.tagName)) {
                try { target.focus(); target.select(); copied = document.execCommand("copy"); } catch (e) { copied = false; }
            }
            showToast(copied ? (okMsg || "已复制到剪贴板") : "浏览器未授予剪贴板权限，请手动全选复制上方文本");
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                showToast(okMsg || "已复制到剪贴板");
            }).catch(fallbackCopy);
        } else {
            fallbackCopy();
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

    /* ==================== 0. 模板原生动效与导航 ==================== */
    function initReveal() {
        var reveals = document.querySelectorAll(".reveal");
        var sections = document.querySelectorAll(".section");
        if (!("IntersectionObserver" in window)) {
            for (var i = 0; i < reveals.length; i++) reveals[i].classList.add("active");
            for (var k = 0; k < sections.length; k++) sections[k].classList.add("in-view");
            return;
        }
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.01, rootMargin: '0px 0px -24px 0px' });
        for (var j = 0; j < reveals.length; j++) observer.observe(reveals[j]);
        var sectionObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    sectionObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.02 });
        for (var s = 0; s < sections.length; s++) sectionObserver.observe(sections[s]);
    }

    function initMotionBudget() {
        var hero = document.querySelector(".hero");
        if (hero && "IntersectionObserver" in window) {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    document.body.classList.toggle("hero-off", !entry.isIntersecting);
                });
            }, { threshold: 0 });
            observer.observe(hero);
        }
        /* 页面切到后台时暂停全部循环动画；回到前台恢复，避免离屏空转 */
        var syncVisibility = function () { document.body.classList.toggle("motion-idle", document.hidden); };
        document.addEventListener("visibilitychange", syncVisibility);
        syncVisibility();
    }

    /* v4.0 hero macro video: poster first, src on idle; pause offscreen/hidden, skip save-data & reduced-motion */
    function initHeroVideo() {
        var video = $("heroBgVideo");
        if (!video) return;
        var src = video.getAttribute("data-src");
        if (!src) return;
        var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        var saveData = !!(conn && (conn.saveData || /2g/.test(conn.effectiveType || "")));
        var failKey = "zhilian_hero_video_fail";
        var readVideoFail = function () { try { return sessionStorage.getItem(failKey) === "1"; } catch (e) { return false; } };
        var writeVideoFail = function (failed) {
            try { if (failed) sessionStorage.setItem(failKey, "1"); else sessionStorage.removeItem(failKey); } catch (e) {}
        };
        /* Session-level failure memory: a stalled cross-border link must not retry on every navigation */
        if (readVideoFail()) {
            video.dataset.fallback = "1";
            video.removeAttribute("data-src");
            return;
        }
        if (reduceMotion || saveData) {
            video.removeAttribute("data-src");
            return;
        }
        var loaded = false;
        var inView = true;
        var watchdog = 0;
        var clearWatchdog = function () { if (watchdog) { window.clearTimeout(watchdog); watchdog = 0; } };
        /* Cross-border CDN stalls must not leave a hanging media request: abort after 8s, poster + radar stay alive */
        var armWatchdog = function () {
            clearWatchdog();
            watchdog = window.setTimeout(function () {
                if (video.readyState < 2) {
                    video.pause();
                    video.removeAttribute("src");
                    video.load();
                    video.dataset.fallback = "1";
                    writeVideoFail(true);
                }
            }, 8000);
        };
        video.addEventListener("loadeddata", function () {
            clearWatchdog();
            video.dataset.fallback = "";
            writeVideoFail(false);
        });
        var loadAndPlay = function () {
            if (document.hidden || !inView || video.dataset.fallback === "1") return;
            if (!loaded) {
                loaded = true;
                video.src = src;
                video.removeAttribute("data-src");
                armWatchdog();
            }
            var p = video.play();
            if (p && typeof p.catch === "function") p.catch(function () { /* 自动播放受限时保留 poster */ });
        };
        var schedule = window.requestIdleCallback
            ? function (fn) { window.requestIdleCallback(fn, { timeout: 1200 }); }
            : function (fn) { window.setTimeout(fn, 350); };
        schedule(loadAndPlay);
        if ("IntersectionObserver" in window) {
            var hero = document.querySelector(".hero");
            if (hero) {
                new IntersectionObserver(function (entries) {
                    inView = entries[0].isIntersecting;
                    if (inView) loadAndPlay(); else video.pause();
                }, { threshold: 0.01 }).observe(hero);
            }
        }
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) video.pause(); else loadAndPlay();
        });
    }

    function initNavigation() {
        var navbar = document.querySelector(".navbar");
        var navLinks = $("nav-links");
        if (navbar) {
            var spyRaf = 0;
            var progress = $("scrollProgress");
            var sync = function () {
                navbar.classList.toggle("scrolled", window.scrollY > 50);
                if (progress) {
                    var scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                    var ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
                    progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
                }
                if (!navLinks) return;
                var anchors = navLinks.querySelectorAll(".nav-item");
                var activeId = "";
                var probe = window.scrollY + 160;
                for (var i = 0; i < anchors.length; i++) {
                    var id = (anchors[i].getAttribute("href") || "").replace(/^#/, "");
                    var sec = id ? $(id) : null;
                    if (sec && sec.getBoundingClientRect().top + window.scrollY <= probe) activeId = id;
                }
                for (var j = 0; j < anchors.length; j++) {
                    var on = activeId && anchors[j].getAttribute("href") === "#" + activeId;
                    anchors[j].classList.toggle("active", !!on);
                    if (on) anchors[j].setAttribute("aria-current", "location");
                    else anchors[j].removeAttribute("aria-current");
                }
            };
            window.addEventListener("scroll", function () {
                if (spyRaf) return;
                spyRaf = window.requestAnimationFrame(function () { spyRaf = 0; sync(); });
            }, { passive: true });
            window.addEventListener("resize", sync, { passive: true });
            sync();
        }

        var hamburger = $("mobileMenuBtn");
        var drawer = $("mobileDrawer");
        function closeMenus() {
            if (hamburger) hamburger.setAttribute("aria-expanded", "false");
            if (drawer) drawer.classList.remove("open");
        }
        /* 移动端仅使用独立抽屉导航，杜绝抽屉与下拉菜单双开重叠 */
        if (hamburger && drawer) {
            hamburger.addEventListener("click", function () {
                var opened = drawer.classList.toggle("open");
                hamburger.setAttribute("aria-expanded", opened ? "true" : "false");
            });
        }
        if (navLinks) {
            var navAnchors = navLinks.querySelectorAll("a");
            for (var i = 0; i < navAnchors.length; i++) navAnchors[i].addEventListener("click", closeMenus);
        }
        if (drawer) {
            var drawerItems = drawer.querySelectorAll("a, button");
            for (var k = 0; k < drawerItems.length; k++) drawerItems[k].addEventListener("click", closeMenus);
        }
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") closeMenus();
        });

        var topBtn = $("backToTopBtn");
        if (topBtn) {
            topBtn.addEventListener("click", function () {
                if ("scrollBehavior" in document.documentElement.style) {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    return;
                }
                document.documentElement.scrollTop = 0;
                document.body.scrollTop = 0;
            });
        }
    }

    /* ==================== 1. 统一百度网盘下载绑定与模态框降级 ==================== */
    var lastFocusedBeforeModal = null;
    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function openModal(id) {
        var m = $(id);
        if (!m) return null;
        /* 任意时刻只允许一个模态框处于打开状态，避免弹窗叠加与焦点陷阱失效 */
        if (document.querySelector(".modal-overlay.open")) closeAllModals();
        lastFocusedBeforeModal = document.activeElement;
        m.classList.add("open");
        var first = m.querySelector(FOCUSABLE);
        if (first) first.focus();
        return m;
    }
    function closeModal(m) {
        if (!m || !m.classList.contains("open")) return;
        m.classList.remove("open");
        if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
            lastFocusedBeforeModal.focus();
        }
        lastFocusedBeforeModal = null;
    }
    function closeAllModals() {
        var list = document.querySelectorAll(".modal-overlay.open");
        for (var i = 0; i < list.length; i++) closeModal(list[i]);
    }

    function initModalFocusTrap() {
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Tab") return;
            var open = document.querySelector(".modal-overlay.open");
            if (!open) return;
            var focusables = open.querySelectorAll(FOCUSABLE);
            if (!focusables.length) return;
            var first = focusables[0], last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault(); last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault(); first.focus();
            }
        });
    }

    function getPanUrl(filename, category) {
        var links = siteData.BAIDU_PAN_LINKS || {};
        var map = siteData.BAIDU_PAN_FILE_MAP || {};
        var cat = category || (filename && map[filename]);
        return (cat && links[cat]) || siteData.BAIDU_PAN_URL || "https://pan.baidu.com/s/1CwPr4PzPYbVhdHefcFYi0Q?pwd=8888";
    }

    function openAltChannelModal(filename) {
        var modal = $("altChannelModal");
        if (!modal) return;
        var fileMap = siteData.BAIDU_PAN_FILE_MAP || {};
        var panUrl = fileMap[filename] ? getPanUrl(filename) : "";
        var base = siteData.R2_BASE_URL || "https://dl.mir.wang/";
        var readyMap = siteData.R2_ASSET_READY || {};
        var notes = (siteData.DOWNLOAD_NOTES && siteData.DOWNLOAD_NOTES[filename]) || {};
        var hasR2 = !!readyMap[filename];
        var r2Url = base + encodeURIComponent(filename);

        $("altModalTitle").textContent = notes.title || filename;
        var panRow = $("altModalPanRow");
        var copyUrlBtn = $("altModalCopyUrlBtn");
        if (panUrl) {
            $("altModalDesc").textContent = (notes.desc || "请通过对应分类的百度网盘通道获取资源。") +
                " 提取码 8888；若链接失效或需离线整包，请加 QQ 793360638 / 微信 136 6688 9707 获取。";
            panRow.classList.remove("hidden");
            $("altModalPanLink").setAttribute("href", panUrl);
            $("altModalPanLink").textContent = panUrl;
            copyUrlBtn.dataset.copyValue = panUrl;
            copyUrlBtn.classList.remove("hidden");
        } else {
            $("altModalDesc").textContent = (notes.desc || "该资源暂未开放公开网盘下载。") +
                " 请联系门店工程师按机型定向获取：QQ 793360638 / 微信 136 6688 9707。";
            panRow.classList.add("hidden");
            delete copyUrlBtn.dataset.copyValue;
            copyUrlBtn.classList.add("hidden");
        }

        var r2Row = $("altModalR2Row");
        var r2Link = $("altModalR2Link");
        if (hasR2) {
            r2Row.classList.remove("hidden");
            r2Link.setAttribute("href", r2Url);
            r2Link.textContent = r2Url;
        } else {
            r2Row.classList.add("hidden");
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
        openModal("altChannelModal");
    }

    function initDownloads() {
        var defaultPanUrl = getPanUrl(null, "01_PE系统");
        var primaryLinks = document.querySelectorAll("[data-r2-file]");
        for (var i = 0; i < primaryLinks.length; i++) {
            var el = primaryLinks[i];
            el.setAttribute("href", getPanUrl(el.getAttribute("data-r2-file"), el.getAttribute("data-pan-cat")));
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
            el.removeAttribute("download");
        }
        var catLinks = document.querySelectorAll("a[data-pan-cat]");
        for (var c = 0; c < catLinks.length; c++) {
            catLinks[c].setAttribute("href", getPanUrl(null, catLinks[c].getAttribute("data-pan-cat")));
        }
        $("altModalPanLink").setAttribute("href", defaultPanUrl);
        $("altModalPanLink").textContent = defaultPanUrl;

        var altBtns = document.querySelectorAll("[data-alt-download]");
        for (var j = 0; j < altBtns.length; j++) {
            altBtns[j].addEventListener("click", function () {
                openAltChannelModal(this.getAttribute("data-alt-download"));
            });
        }

        var copyShaBtn = $("copyPureDriverShaBtn");
        if (copyShaBtn) {
            copyShaBtn.addEventListener("click", function () {
                var sha = ($("puredriver-sha256") && $("puredriver-sha256").textContent || "").trim();
                var cmd = "官方 SHA-256: " + sha + "\n" +
                    'PowerShell 校验命令: Get-FileHash ".\\PureDriver_v1.0_x64.zip" -Algorithm SHA256  # 官方指纹: ' + sha;
                copyText(cmd, "已复制 PureDriver SHA-256 指纹与 PowerShell 校验命令");
            });
        }

        var copyUrlBtn = $("altModalCopyUrlBtn");
        if (copyUrlBtn) {
            copyUrlBtn.addEventListener("click", function () {
                copyText(copyUrlBtn.dataset.copyValue || defaultPanUrl, "已复制对应分类的百度网盘下载链接");
            });
        }
    }

    /* ==================== 2. 硬件目录分页、筛选与配机防呆 ==================== */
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
                var hay = item.name + " " + item.specs + " " + item.gen + " " +
                    (item.socket || "") + " " + (item.memoryType || "") + " " + item.note;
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
        if (!state.compatTargetCpu) { banner.classList.add("hidden"); return; }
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

        /* 空列自适应：当前页全无新件价时收起散片/盒装列，把宽度让给二手区间与避坑说明 */
        var hasTray = pageItems.some(function (x) { return Array.isArray(x.trayRange) && x.trayRange.length > 0; });
        var hasBox = pageItems.some(function (x) { return Array.isArray(x.boxRange) && x.boxRange.length > 0; });
        var table = $("hwPriceTable");
        if (table) {
            var ths = table.querySelectorAll("thead th[data-col]");
            for (var c = 0; c < ths.length; c++) {
                var col = ths[c].getAttribute("data-col");
                ths[c].classList.toggle("col-empty", col === "tray" ? !hasTray : !hasBox);
            }
            var activeCols = [];
            if (hasTray) activeCols.push("tray");
            if (hasBox) activeCols.push("box");
            table.setAttribute("data-price-cols", activeCols.join(",") || "none");
        }
        var trayCls = "price-cell price-tray" + (hasTray ? "" : " col-empty");
        var boxCls = "price-cell price-box" + (hasBox ? "" : " col-empty");

        if (pageItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="' + (4 + (hasTray ? 1 : 0) + (hasBox ? 1 : 0)) + '">未匹配到符合条件的硬件 SKU，请尝试清空筛选或直接联系客服人工核价（QQ: 793360638）。</td></tr>';
        } else {
            var rowsHtml = "";
            pageItems.forEach(function (item) {
                var compatTag = [];
                if (item.socket) compatTag.push(item.socket);
                if (item.memoryType) compatTag.push(item.memoryType);
                var subLine = escapeHtml(item.gen) + (compatTag.length ? " · " + escapeHtml(compatTag.join(" / ")) : "");
                var calibBadge = item.calibrated === true
                    ? '<span class="calib-badge calib-ok">已校准</span>'
                    : '<span class="calib-badge calib-ref">参考区间</span>';
                var btns = '<button type="button" class="btn-compact btn-accent" data-add-cart="' + escapeHtml(item.id) + '">加入配机单</button>';
                if (item.category === "cpu") {
                    btns += '<button type="button" class="btn-compact" data-match-mb="' + escapeHtml(item.id) + '">筛选兼容主板</button>';
                }
                rowsHtml += "<tr>" +
                    '<td><div class="sku-name">' + escapeHtml(item.name) + '</div><div class="sku-sub">' + subLine + " " + calibBadge + "</div></td>" +
                    '<td data-label="核心规格参数">' + escapeHtml(item.specs) + "</td>" +
                    '<td class="' + trayCls + '" data-col="tray" data-label="散片/渠道参考">' + escapeHtml(formatRange(item.trayRange)) + "</td>" +
                    '<td class="' + boxCls + '" data-col="box" data-label="国行盒装参考">' + escapeHtml(formatRange(item.boxRange)) + "</td>" +
                    '<td class="price-cell price-used" data-label="二手流通区间">' + escapeHtml(formatRange(item.usedRange)) + "</td>" +
                    '<td data-label="极客避坑与操作"><div class="sku-note">' + escapeHtml(item.note) + '</div><div class="sku-actions">' + btns + "</div></td>" +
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
            if (existing) existing.qty++;
            else state.cart.push({ item: item, qty: 1 });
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
        var html = "", totalLow = 0, totalHigh = 0, selCpu = null, selMb = null, selRam = null;
        state.cart.forEach(function (entry) {
            var it = entry.item;
            if (it.category === "cpu") selCpu = it;
            if (it.category === "mb") selMb = it;
            if (it.category === "ram") selRam = it;
            var r = pickBestPriceRange(it);
            totalLow += r[0] * entry.qty;
            totalHigh += r[1] * entry.qty;
            var multiAllowed = (it.category === "ram" || it.category === "ssd");
            html += '<div class="cart-chip"><span>' + escapeHtml(it.name) +
                (entry.qty > 1 ? " ×" + entry.qty : "") + " (" + escapeHtml(formatRange(r)) + ")</span>" +
                (multiAllowed
                    ? '<button type="button" class="cart-qty-btn" data-cart-dec="' + escapeHtml(it.id) + '">-</button>' +
                      '<button type="button" class="cart-qty-btn" data-cart-inc="' + escapeHtml(it.id) + '">+</button>'
                    : "") +
                '<button type="button" class="cart-qty-btn" data-cart-del="' + escapeHtml(it.id) + '" title="移除">×</button></div>';
        });
        box.innerHTML = html;
        $("cartTotalPrice").textContent = "¥" + totalLow.toLocaleString("zh-CN") + " ~ ¥" + totalHigh.toLocaleString("zh-CN");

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
        var totalLow = 0, totalHigh = 0;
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
        openModal("quoteContactModal");
    }

    function initHardwareCatalog() {
        var calibratedCount = hwItems.filter(function (x) { return x.calibrated === true; }).length;
        var refCount = Math.max(0, hwItems.length - calibratedCount);
        if ($("baselineDate")) $("baselineDate").textContent = hwRoot.updatedAt || "待校准";
        if ($("catalogUpdatedAt")) {
            $("catalogUpdatedAt").textContent = "行情基准更新时间：" + (hwRoot.updatedAt || "待校准") + " | 共有 " + hwItems.length + " 个跨代核心 SKU";
        }
        if ($("calibrationStats")) {
            $("calibrationStats").textContent = "共 " + hwItems.length + " 项 · " + calibratedCount + " 项已校准 · " + refCount + " 项为参考区间";
        }
        if ($("catalogDisclaimer")) $("catalogDisclaimer").textContent = hwRoot.disclaimer || "";

        var catBtns = document.querySelectorAll("[data-hw-cat]");
        for (var i = 0; i < catBtns.length; i++) {
            catBtns[i].addEventListener("click", function () {
                for (var j = 0; j < catBtns.length; j++) catBtns[j].classList.remove("active");
                this.classList.add("active");
                state.cat = this.getAttribute("data-hw-cat");
                state.gen = "all";
                state.compatTargetCpu = null;
                state.page = 1;
                renderHardwareTable();
            });
        }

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
            if (addBtn) { addToCart(addBtn.getAttribute("data-add-cart")); return; }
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
                for (var k = 0; k < catBtns.length; k++) {
                    catBtns[k].classList.toggle("active", catBtns[k].getAttribute("data-hw-cat") === "mb");
                }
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

        $("clearCartBtn").addEventListener("click", function () { state.cart = []; renderCart(); });
        $("lockQuoteBtn").addEventListener("click", function () { openQuoteModal(); });
        $("quoteCopyBtn").addEventListener("click", function () {
            copyText($("quotePayloadText").value, "已复制配置清单，可直接粘贴到微信或 QQ：793360638");
        });

        var qParam = new URLSearchParams(window.location.search).get("q");
        if (qParam) {
            state.query = qParam.trim().toLowerCase();
            if ($("hwSearchInput")) $("hwSearchInput").value = qParam;
            state.page = 1;
        }
        renderHardwareTable();
        renderCart();
    }

    /* ==================== 3. 标签页、残值测算、避坑诊断、验机解析与 SHA 校验 ==================== */
    function calculateResidual() {
        var cpu = parseInt($("calcCpu").value, 10) || 0;
        var gpu = parseInt($("calcGpu").value, 10) || 0;
        var ram = parseInt($("calcRam").value, 10) || 0;
        var disk = parseInt($("calcDisk").value, 10) || 0;
        var total = Math.max(100, cpu + gpu + ram + disk + 180);
        $("calcPriceDisplay").textContent = "¥ " + Math.round(total * 0.9) + " ~ " + Math.round(total * 1.15);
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
        $("calcAdviceText").textContent = advice + " 以上为二手流通参考区间，以门店当日实盘与当面验机结论为准。";
    }

    function renderCompatDiag() {
        var sel = $("compatCpuSelect");
        var grid = $("diagResultGrid");
        if (!sel || !grid) return;
        var rows = (siteData.COMPAT_MATRIX && siteData.COMPAT_MATRIX[sel.value]) || [];
        grid.innerHTML = rows.map(function (r) {
            var cls = r.level === "ok" ? "badge-ok" : (r.level === "warn" ? "badge-warn" : "badge-err");
            return '<div class="diag-card"><div class="diag-head"><strong>' + escapeHtml(r.os) + "</strong>" +
                '<span class="badge-tag ' + cls + '">' + escapeHtml(r.badge) + "</span></div>" +
                "<p>" + escapeHtml(r.desc) + "</p></div>";
        }).join("");
    }

    function initHwSubTabsAndTools() {
        var tabBtns = document.querySelectorAll("[data-hw-tab]");
        var panes = document.querySelectorAll(".hw-tab-pane");
        for (var i = 0; i < tabBtns.length; i++) {
            tabBtns[i].addEventListener("click", function () {
                var target = this.getAttribute("data-hw-tab");
                for (var j = 0; j < tabBtns.length; j++) tabBtns[j].classList.remove("active");
                for (var k = 0; k < panes.length; k++) panes[k].classList.remove("active");
                this.classList.add("active");
                var pane = $(target);
                if (pane) pane.classList.add("active");
            });
        }

        ["calcCpu", "calcGpu", "calcRam", "calcDisk"].forEach(function (id) {
            if ($(id)) $(id).addEventListener("change", calculateResidual);
        });
        calculateResidual();

        $("copyEvalBtn").addEventListener("click", function () {
            var text = "【智链整机残值估算参考】\n" +
                "CPU: " + $("calcCpu").options[$("calcCpu").selectedIndex].text + "\n" +
                "显卡: " + $("calcGpu").options[$("calcGpu").selectedIndex].text + "\n" +
                "内存: " + $("calcRam").options[$("calcRam").selectedIndex].text + "\n" +
                "硬盘: " + $("calcDisk").options[$("calcDisk").selectedIndex].text + "\n" +
                "参考残值: " + $("calcPriceDisplay").textContent;
            copyText(text, "已复制整机估价单");
        });
        $("evalQuoteBtn").addEventListener("click", function () {
            var text = "我想评估二手整机置换/回收：\n" +
                $("calcCpu").options[$("calcCpu").selectedIndex].text + " / " +
                $("calcGpu").options[$("calcGpu").selectedIndex].text + "（参考 " + $("calcPriceDisplay").textContent + "）";
            openQuoteModal(text);
        });

        $("compatCpuSelect").addEventListener("change", renderCompatDiag);
        renderCompatDiag();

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
                var lines = [res.safeTicketText, "",
                    "隐私脱敏日志：已自动拦截并剥离 " + res.redactedCount + " 处序列号/UUID/PN/FW/MAC 敏感硬件指纹。"];
                if (res.ignoredSensitiveLines > 0) {
                    lines.push("另有 " + res.ignoredSensitiveLines + " 行非标准格式敏感内容已整行忽略，未进入摘要与工单。");
                }
                if (res.matchedNotes.length > 0) {
                    lines.push("单库智能估价匹配（读取自 window.ZHILIAN_HARDWARE_DATA）：");
                    res.matchedNotes.forEach(function (n) { lines.push("  * " + n); });
                    lines.push("  => 识别硬件二手参考合计：¥" + res.estLow + " ~ ¥" + res.estHigh);
                    lines.push("  => 参考区间，以门店当日实盘与当面验机结论为准（先检测后报价）。");
                } else {
                    lines.push("提示：未在核心常用表中自动命中完整价格，可导入工单由工程师人工估价（以门店当日实盘为准）。");
                }
                if (res.warnings.length > 0) lines.push("健康预警：" + res.warnings.join(" | "));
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
                    resBox.classList.toggle("is-ok", r.status === "ok");
                    resBox.classList.toggle("is-err", r.status === "err");
                });
            });
        }
    }

    /* ==================== 4. 主板热键速查表 + sticky 控制台 ==================== */
    function initCheatsheet() {
        var tbody = $("cheatsheetBody");
        var inp = $("brandSearch");
        if (!tbody) return;
        var rows = siteData.CHEATSHEET || [];

        function renderRows(keyword) {
            var q = String(keyword || "").trim().toLowerCase();
            var list = rows.filter(function (r) {
                if (!q) return true;
                return (r.brand + " " + r.boot + " " + r.bios + " " + r.tip).toLowerCase().indexOf(q) > -1;
            });
            if (list.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4">未匹配到对应品牌，可尝试输入“华硕”“微星”“联想”等关键词。</td></tr>';
                return;
            }
            tbody.innerHTML = list.map(function (r) {
                return "<tr><td class=\"sku-name\">" + escapeHtml(r.brand) + "</td>" +
                    '<td><span class="badge-key">' + escapeHtml(r.boot) + "</span></td>" +
                    '<td><span class="badge-key">' + escapeHtml(r.bios) + "</span></td>" +
                    "<td>" + escapeHtml(r.tip) + "</td></tr>";
            }).join("");
        }
        if (inp) inp.addEventListener("input", function () { renderRows(inp.value); });
        renderRows("");

        var files = document.querySelectorAll(".faq-file");
        var consoleTitle = $("console-title");
        var consoleText = $("console-text");
        if (!files.length || !consoleTitle || !consoleText) return;
        var typeTimer = null;
        function typeWriter(element, text, speed) {
            element.textContent = "";
            clearTimeout(typeTimer);
            var i = 0;
            function type() {
                if (i < text.length) {
                    element.textContent += text.charAt(i);
                    i++;
                    typeTimer = setTimeout(type, speed || 5);
                }
            }
            type();
        }
        for (var i = 0; i < files.length; i++) {
            files[i].addEventListener("click", function () {
                for (var j = 0; j < files.length; j++) files[j].classList.remove("active");
                this.classList.add("active");
                var data = rows[Number(this.getAttribute("data-id"))];
                if (!data) return;
                consoleTitle.textContent = data.brand;
                typeWriter(consoleText,
                    "启动菜单热键：" + data.boot + " ｜ BIOS / UEFI 热键：" + data.bios + "\n" +
                    "维保实战建议：" + data.tip, 5);
            });
        }
    }

    /* ==================== 5. 全局 Spotlight 检索（含方向键/Enter 选择） ==================== */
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
                type: "hw", id: it.id, title: it.name,
                desc: it.gen + (it.socket ? " · " + it.socket : "") + " · 参考 " + formatRange(r) + " · " + it.specs,
                badge: it.brand, target: "#hardware-section"
            });
        });
        (siteData.CHEATSHEET || []).forEach(function (c) {
            pool.push({
                type: "static", title: c.brand,
                desc: "启动热键: " + c.boot + " | BIOS: " + c.bios,
                badge: "主板热键", target: "#cheatsheet-section"
            });
        });
        return pool;
    }

    function chooseSpotlight(idx) {
        var picked = spotlightList[idx];
        if (!picked) return;
        closeAllModals();
        if (picked.type === "hw") {
            state.cat = "all"; state.gen = "all"; state.compatTargetCpu = null;
            state.query = picked.title.toLowerCase();
            state.page = 1;
            var catBtns = document.querySelectorAll("[data-hw-cat]");
            for (var k = 0; k < catBtns.length; k++) {
                catBtns[k].classList.toggle("active", catBtns[k].getAttribute("data-hw-cat") === "all");
            }
            if ($("hwSearchInput")) $("hwSearchInput").value = picked.title;
            renderHardwareTable();
            if ((window.location.protocol === "https:" || window.location.protocol === "http:") && window.history && window.history.replaceState) {
                window.history.replaceState(null, "", "?q=" + encodeURIComponent(picked.title) + "#hardware-section");
            }
        }
        var sec = document.querySelector(picked.target);
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
        showToast("已定位：" + picked.title);
    }

    function initSpotlight() {
        var overlay = $("spotlightOverlay");
        var input = $("spotlightInput");
        var resultsBox = $("spotlightResults");
        if (!overlay || !input || !resultsBox) return;
        var pool = buildSpotlightPool();

        function render(q) {
            var kw = String(q || "").trim();
            spotlightList = pool.filter(function (item) {
                if (!kw) return true;
                return fuzzyMatchQuery(item.title + " " + item.desc + " " + item.badge, kw);
            }).slice(0, 10);
            spotlightIndex = 0;
            if (spotlightList.length === 0) {
                resultsBox.innerHTML = '<div class="sku-sub">未检索到匹配型号或热键，可联系技术总监人工核价（136 6688 9707 / QQ 793360638）</div>';
                return;
            }
            resultsBox.innerHTML = spotlightList.map(function (it, idx) {
                return '<button type="button" class="spotlight-item' + (idx === 0 ? " selected" : "") + '" data-spot-idx="' + idx + '">' +
                    '<div><div class="spotlight-item-title">' + escapeHtml(it.title) + '</div>' +
                    '<div class="spotlight-item-desc">' + escapeHtml(it.desc) + "</div></div>" +
                    '<span class="badge-tag">' + escapeHtml(it.badge) + "</span></button>";
            }).join("");
            var btns = resultsBox.querySelectorAll("[data-spot-idx]");
            for (var i = 0; i < btns.length; i++) {
                btns[i].addEventListener("click", function () {
                    chooseSpotlight(Number(this.getAttribute("data-spot-idx")));
                });
            }
        }

        function syncSelection() {
            var btns = resultsBox.querySelectorAll("[data-spot-idx]");
            for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("selected", i === spotlightIndex);
            if (btns[spotlightIndex]) btns[spotlightIndex].scrollIntoView({ block: "nearest" });
        }

        function openSpot() {
            openModal("spotlightOverlay");
            input.value = "";
            render("");
            input.focus();
        }

        ["headerSearchBtn", "drawerSearchBtn"].forEach(function (id) {
            if ($(id)) $(id).addEventListener("click", openSpot);
        });
        input.addEventListener("input", function () { render(input.value); });
        input.addEventListener("keydown", function (e) {
            if (!spotlightList.length) return;
            if (e.key === "ArrowDown") {
                e.preventDefault();
                spotlightIndex = (spotlightIndex + 1) % spotlightList.length;
                syncSelection();
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                spotlightIndex = (spotlightIndex - 1 + spotlightList.length) % spotlightList.length;
                syncSelection();
            } else if (e.key === "Enter") {
                e.preventDefault();
                chooseSpotlight(spotlightIndex);
            }
        });
        document.addEventListener("keydown", function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (overlay.classList.contains("open")) closeAllModals();
                else openSpot();
            }
        });
    }

    /* ==================== 5b. 发行档案、验真指引与门店履约（单一真源） ==================== */
    function initReleaseArchiveAndPolicy() {
        var releases = releaseRoot.releases || [];
        var tbody = $("releaseLogBody");
        if (tbody && releases.length) {
            tbody.innerHTML = releases.map(function (r) {
                var shortSha = escapeHtml(r.sha256.slice(0, 16)) + "…";
                return "<tr>" +
                    '<td data-label="发行文件 / 版本"><div class="sku-name">' + escapeHtml(r.label) + '</div><div class="sku-sub mono">' + escapeHtml(r.file) + " · " + escapeHtml(r.version) + "</div></td>" +
                    '<td class="price-cell mono" data-label="构建日期">' + escapeHtml(r.date) + "</td>" +
                    '<td class="price-cell mono" data-label="真实大小">' + escapeHtml(r.sizeText) + "</td>" +
                    '<td data-label="更新要点"><div class="sku-note">' + escapeHtml(r.highlights) + "</div></td>" +
                    '<td data-label="官方 SHA-256（点击复制）"><button type="button" class="copy-sha-btn" data-copy-sha-file="' + escapeHtml(r.file) + '" title="点击复制完整 SHA-256 指纹">' + shortSha + "</button></td>" +
                    "</tr>";
            }).join("");
            tbody.addEventListener("click", function (e) {
                var btn = e.target.closest("[data-copy-sha-file]");
                if (!btn) return;
                var name = btn.getAttribute("data-copy-sha-file");
                var hit = releases.find(function (x) { return x.file === name; });
                if (hit) copyText(hit.sha256, "已复制 " + name + " 的官方 SHA-256 指纹");
            });
        }

        var shaSelect = $("shaExpectedSelect");
        if (shaSelect && releases.length) {
            releases.forEach(function (r) {
                if (r.file === "PureDriver_v1.0_x64.zip") return;
                var opt = document.createElement("option");
                opt.value = r.sha256;
                opt.textContent = r.file + "（" + r.sizeText.split(" ")[0] + "）";
                shaSelect.appendChild(opt);
            });
            var none = document.createElement("option");
            none.value = "";
            none.textContent = "仅计算本地文件 SHA-256（不自动比对）";
            shaSelect.appendChild(none);
        }

        if ($("officialDomainList") && (releaseRoot.officialDomains || []).length) {
            $("officialDomainList").textContent = releaseRoot.officialDomains.map(function (d) {
                return d.host + "（" + d.role + "）";
            }).join(" · ");
        }

        var guide = $("verifyGuideList");
        if (guide && (releaseRoot.verifyGuide || []).length) {
            guide.innerHTML = releaseRoot.verifyGuide.map(function (g) {
                return '<div class="diag-card"><div class="diag-head"><strong>' + escapeHtml(g.step + " · " + g.title) +
                    '</strong><span class="badge-tag badge-ok">VERIFY</span></div><p>' + escapeHtml(g.desc) + "</p></div>";
            }).join("");
        }

        var policy = releaseRoot.servicePolicy || {};
        if ($("servicePriceNotice") && policy.priceNotice) {
            $("servicePriceNotice").textContent = policy.priceNotice;
        }
        var flowGrid = $("serviceFlowGrid");
        if (flowGrid && (policy.flow || []).length) {
            flowGrid.innerHTML = policy.flow.map(function (f) {
                return '<div class="diag-card"><div class="diag-head"><strong>' + escapeHtml(f.step + " · " + f.title) +
                    '</strong><span class="badge-tag">SOP</span></div><p>' + escapeHtml(f.desc) + "</p></div>";
            }).join("");
        }
        var slotsBox = $("serviceSlotsBox");
        if (slotsBox && (policy.slots || []).length) {
            slotsBox.innerHTML = policy.slots.map(function (s) {
                return '<div class="slot-item"><span>' + escapeHtml(s.label) + '</span><strong>' + escapeHtml(s.value) + "</strong></div>";
            }).join("");
        }
    }

    /* ==================== 6. 工单提交与排障终端（纯本地 · 零假成功） ==================== */
    function saveTicketLocal(ticket) {
        var arr = [];
        try { arr = JSON.parse(localStorage.getItem("zhilian_tickets") || "[]"); }
        catch (e) { arr = []; showToast("本机工单缓存格式异常，已重置后重新记录"); }
        arr.push(ticket);
        if (arr.length > 30) arr = arr.slice(-30);
        try { localStorage.setItem("zhilian_tickets", JSON.stringify(arr)); }
        catch (e) { showToast("浏览器限制了本地存储，本条工单仅保留在当前页面，请立即复制发送"); }
    }

    function makeTicket(contact, service, demand) {
        var now = new Date();
        var pad = function (n) { return String(n).padStart(2, "0"); };
        return {
            ticketNo: "ZL-" + String(now.getFullYear()).slice(-2) + pad(now.getMonth() + 1) + pad(now.getDate()) + "-" + Math.floor(1000 + Math.random() * 9000),
            time: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + " " + pad(now.getHours()) + ":" + pad(now.getMinutes()),
            contact: contact, service: service, demand: demand
        };
    }

    function initFormsAndModals() {
        /* 纯静态站点无后端：阻止回车触发 form 默认 GET 提交，避免把联系方式写进 URL 与浏览历史 */
        var ticketForm = $("ticket-form");
        if (ticketForm) ticketForm.addEventListener("submit", function (e) { e.preventDefault(); });

        var overlays = document.querySelectorAll(".modal-overlay");
        for (var i = 0; i < overlays.length; i++) {
            overlays[i].addEventListener("click", function (e) {
                if (e.target === this) closeModal(this);
            });
        }
        var closeBtns = document.querySelectorAll("[data-close-modal]");
        for (var j = 0; j < closeBtns.length; j++) {
            closeBtns[j].addEventListener("click", function () {
                closeModal($(this.getAttribute("data-close-modal")));
            });
        }
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") closeAllModals();
        });

        var bookingBtn = $("submitBookingBtn");
        if (bookingBtn) {
            bookingBtn.addEventListener("click", function () {
                var contact = ($("contactInput") && $("contactInput").value || "").trim();
                var service = $("serviceType") ? $("serviceType").value : "";
                var desc = ($("descInput") && $("descInput").value || "").trim();
                var fbBox = $("bookingFallbackBox");
                if (!contact) { showToast("请先填写您的称呼与联系电话/微信"); return; }

                var t = makeTicket(contact, service, desc || "未补充详情");
                saveTicketLocal(t);
                var plain = "【智链门店工单草稿 #" + t.ticketNo + "】\n" +
                    "生成时间：" + t.time + "\n" +
                    "称呼/联系：" + t.contact + "\n" +
                    "服务：" + t.service + "\n" +
                    "详情：" + t.demand + "\n" +
                    "门店直连：微信/电话 136 6688 9707 ｜ QQ 793360638（09:00-21:00）";
                fbBox.classList.remove("hidden");
                fbBox.innerHTML = "<strong>本机草稿 #" + escapeHtml(t.ticketNo) + " 已生成（未自动发送给门店）。</strong>" +
                    "本站为纯静态页面，不上传您的联系信息；请点击下方按钮复制草稿，直接发微信 / QQ 或致电 136 6688 9707，确保消息真实触达门店。" +
                    '<textarea id="ticketPlainText" class="form-textarea ticket-plain" rows="6" readonly aria-label="本机生成的工单草稿">' + escapeHtml(plain) + '</textarea>' +
                    '<div class="fallback-actions"><button type="button" class="btn-primary btn-compact" id="copyTicketFallbackBtn">复制草稿并打开微信核价</button>' +
                    '<a href="tel:13666889707" class="btn-compact">直拨门店电话</a></div>';
                $("copyTicketFallbackBtn").addEventListener("click", function () {
                    copyText(plain, "已复制工单草稿，请粘贴发往微信或 QQ 793360638", $("ticketPlainText"));
                    openQuoteModal(plain);
                });
                showToast("已生成本机草稿，请复制并直发门店客服");
            });
        }

        var bookingWechatBtn = $("bookingWechatBtn");
        if (bookingWechatBtn) {
            bookingWechatBtn.addEventListener("click", function () { openModal("wechatModal"); });
        }
        var bookingQqBtn = $("bookingQqBtn");
        if (bookingQqBtn) {
            bookingQqBtn.addEventListener("click", function () {
                copyText("793360638", "已复制 QQ 号 793360638，请粘贴添加技术总监");
            });
        }

        var clearLocalDrafts = function () {
            try {
                var n = JSON.parse(localStorage.getItem("zhilian_tickets") || "[]").length;
                localStorage.removeItem("zhilian_tickets");
                showToast("已清除本机 " + n + " 条工单记录（不影响当前页面内容）");
            } catch (e) {
                showToast("本机暂无可清除的工单记录");
            }
        };
        var clearTicketsBtn = $("clearLocalTicketsBtn");
        if (clearTicketsBtn) clearTicketsBtn.addEventListener("click", clearLocalDrafts);
        var aiClearLocalBtn = $("aiClearLocalBtn");
        if (aiClearLocalBtn) aiClearLocalBtn.addEventListener("click", clearLocalDrafts);

        var aiModal = $("aiChatModal");
        var openAiBtn = $("openAiModalBtn");
        if (openAiBtn && aiModal) {
            openAiBtn.addEventListener("click", function () { openModal("aiChatModal"); });
        }
        $("openWechatModalBtn").addEventListener("click", function () { openModal("wechatModal"); });
        $("footerWechatBtn").addEventListener("click", function () { openModal("wechatModal"); });
        $("openHotlineModalBtn").addEventListener("click", function () { openQuoteModal(); });

        var aiClearBtn = $("aiClearBtn");
        var aiBody = $("aiChatBody");
        if (aiClearBtn && aiBody) {
            aiClearBtn.addEventListener("click", function () {
                aiBody.textContent = "";
                var welcome = document.createElement("div");
                welcome.className = "chat-bubble";
                welcome.textContent = "您好，这里是本机规则辅助的快速排障诊断，不联网、不上传信息。请描述故障现象或预算用途，系统会在本机生成工单草稿编号，请复制后发微信 / QQ 793360638 获取人工结论。";
                aiBody.appendChild(welcome);
                aiDraftText = "";
                showToast("对话记录已清空（本机历史草稿不受影响）");
            });
        }

        var aiSendBtn = $("aiSendBtn");
        if (aiSendBtn) {
            aiSendBtn.addEventListener("click", function () {
                var msgEl = $("aiUserMsg");
                var contactEl = $("aiUserContact");
                var body = $("aiChatBody");
                var demand = (msgEl.value || "").trim();
                if (!demand) { showToast("请先输入故障描述或装机预算需求"); return; }

                var uDiv = document.createElement("div");
                uDiv.className = "chat-bubble chat-bubble-user";
                uDiv.textContent = demand;
                body.appendChild(uDiv);

                var t = makeTicket((contactEl.value || "").trim() || "匿名访客", "快速排障诊断终端", demand);
                saveTicketLocal(t);
                aiDraftText = "【智链诊断工单草稿 #" + t.ticketNo + "】\n" +
                    "生成时间：" + t.time + "\n称呼：" + t.contact + "\n诉求：" + t.service + "\n症状/需求：" + t.demand + "\n" +
                    "门店直连：微信/电话 136 6688 9707 ｜ QQ 793360638";
                msgEl.value = "";

                var d = demand.toLowerCase();
                var reply = "已在本机生成诊断工单草稿 #" + t.ticketNo + "（未自动发送）。";
                if (d.indexOf("进水") > -1 || d.indexOf("不开机") > -1 || d.indexOf("短路") > -1) {
                    reply += " 硬件急救建议：立即断电拔电池切勿反复强启，优先排查待机 3.3V/5V 及核芯供电对地阻值，可预约浙江台州实体实验室检测。";
                } else if (d.indexOf("蓝屏") > -1 || d.indexOf("vmd") > -1 || d.indexOf("系统") > -1) {
                    reply += " 系统排障建议：0x7B 多为缺少 Intel VMD/NVMe 驱动，可使用本站智链 Win11 PE 部署纯净版系统并用 PureDriver 补全 WHQL 驱动。";
                } else {
                    reply += " 建议在下方硬件行情筛选兼容板U并加入配置单，或复制草稿发给微信/QQ 793360638 核算当日实价。";
                }
                reply += " 请点击下方『复制诊断草稿并联系客服』确保真实触达门店。";

                var bDiv = document.createElement("div");
                bDiv.className = "chat-bubble";
                bDiv.textContent = reply;
                body.appendChild(bDiv);
                var bubbles = body.querySelectorAll(".chat-bubble");
                while (bubbles.length > 21) {
                    body.removeChild(bubbles[1]);
                    bubbles = body.querySelectorAll(".chat-bubble");
                }
                body.scrollTop = body.scrollHeight;
            });
        }

        var aiCopyDraftBtn = $("aiCopyDraftBtn");
        if (aiCopyDraftBtn) {
            aiCopyDraftBtn.addEventListener("click", function () {
                if (!aiDraftText) { showToast("请先在上方输入症状或装机需求生成草稿"); return; }
                openQuoteModal(aiDraftText);
                copyText(aiDraftText, "已复制诊断工单草稿，请粘贴发往微信或 QQ 793360638", $("quotePayloadText"));
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initReveal();
        initMotionBudget();
        initHeroVideo();
        initModalFocusTrap();
        initNavigation();
        initDownloads();
        initReleaseArchiveAndPolicy();
        initHardwareCatalog();
        initHwSubTabsAndTools();
        initCheatsheet();
        initSpotlight();
        initFormsAndModals();
    });
})();
