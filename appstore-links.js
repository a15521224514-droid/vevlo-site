(function (root) {
  "use strict";

  var APP_ID = "id6801074298";
  var PROVIDER_TOKEN = "129304318";
  var DEFAULT_CT = "website";

  var ALLOWED_SOURCES = Object.create(null);
  ALLOWED_SOURCES.website = "website";
  ALLOWED_SOURCES.x = "x";
  ALLOWED_SOURCES.youtube = "youtube";
  ALLOWED_SOURCES.ph = "producthunt";
  ALLOWED_SOURCES.reddit = "reddit";

  var TIMEZONE_STOREFRONTS = Object.create(null);
  [
    ["Asia/Shanghai", "cn"], ["Asia/Chongqing", "cn"], ["Asia/Chungking", "cn"],
    ["Asia/Harbin", "cn"], ["Asia/Urumqi", "cn"], ["Asia/Kashgar", "cn"], ["PRC", "cn"],
    ["Asia/Seoul", "kr"], ["ROK", "kr"],
    ["Asia/Tokyo", "jp"], ["Japan", "jp"],
    ["America/New_York", "us"], ["America/Detroit", "us"], ["America/Chicago", "us"],
    ["America/Denver", "us"], ["America/Boise", "us"], ["America/Phoenix", "us"],
    ["America/Los_Angeles", "us"], ["America/Anchorage", "us"], ["America/Juneau", "us"],
    ["America/Sitka", "us"], ["America/Metlakatla", "us"], ["America/Yakutat", "us"],
    ["America/Nome", "us"], ["America/Adak", "us"], ["Pacific/Honolulu", "us"],
    ["America/Kentucky/Louisville", "us"], ["America/Kentucky/Monticello", "us"],
    ["America/Indiana/Indianapolis", "us"], ["America/Indiana/Vincennes", "us"],
    ["America/Indiana/Winamac", "us"], ["America/Indiana/Marengo", "us"],
    ["America/Indiana/Petersburg", "us"], ["America/Indiana/Vevay", "us"],
    ["America/Indiana/Tell_City", "us"], ["America/Indiana/Knox", "us"],
    ["America/Menominee", "us"], ["America/North_Dakota/Center", "us"],
    ["America/North_Dakota/New_Salem", "us"], ["America/North_Dakota/Beulah", "us"],
    ["Europe/Berlin", "de"], ["Europe/Busingen", "de"],
    ["Europe/Paris", "fr"],
    ["Europe/Madrid", "es"], ["Africa/Ceuta", "es"], ["Atlantic/Canary", "es"],
    ["Europe/London", "gb"],
    ["America/Toronto", "ca"], ["America/Vancouver", "ca"], ["America/Edmonton", "ca"],
    ["America/Winnipeg", "ca"], ["America/Halifax", "ca"], ["America/St_Johns", "ca"],
    ["America/Regina", "ca"], ["America/Montreal", "ca"],
    ["Asia/Hong_Kong", "hk"], ["Hongkong", "hk"],
    ["Asia/Taipei", "tw"], ["ROC", "tw"],
    ["Asia/Macau", "mo"], ["Asia/Macao", "mo"],
    ["Asia/Singapore", "sg"], ["Singapore", "sg"],
    ["Europe/Rome", "it"], ["Europe/Amsterdam", "nl"], ["Europe/Zurich", "ch"],
    ["Europe/Vienna", "at"], ["Europe/Brussels", "be"], ["Europe/Stockholm", "se"],
    ["Europe/Oslo", "no"], ["Europe/Copenhagen", "dk"], ["Europe/Helsinki", "fi"],
    ["Europe/Dublin", "ie"], ["Europe/Lisbon", "pt"], ["Europe/Warsaw", "pl"],
    ["Europe/Prague", "cz"], ["Asia/Kolkata", "in"], ["Asia/Calcutta", "in"],
    ["Asia/Bangkok", "th"], ["Asia/Jakarta", "id"], ["Asia/Kuala_Lumpur", "my"],
    ["Asia/Manila", "ph"], ["Asia/Ho_Chi_Minh", "vn"], ["Asia/Saigon", "vn"],
    ["Pacific/Auckland", "nz"], ["America/Sao_Paulo", "br"], ["America/Mexico_City", "mx"],
    ["America/Argentina/Buenos_Aires", "ar"], ["America/Bogota", "co"],
    ["America/Santiago", "cl"], ["Asia/Dubai", "ae"], ["Asia/Riyadh", "sa"],
    ["Asia/Jerusalem", "il"], ["Europe/Istanbul", "tr"], ["Africa/Johannesburg", "za"]
  ].forEach(function (pair) {
    TIMEZONE_STOREFRONTS[pair[0]] = pair[1];
  });

  var VALID_STOREFRONTS = Object.create(null);
  (
    "ae,ar,at,au,be,bg,br,ca,ch,cl,cn,co,cz,de,dk,eg,es,fi,fr,gb,gr,hk,hr,hu,id,ie,il,in,it,jp,kr," +
    "kz,lu,mo,mx,my,ng,nl,no,nz,pe,ph,pk,pl,pt,qa,ro,ru,sa,se,sg,sk,th,tr,tw,ua,us,vn,za"
  ).split(",").forEach(function (code) {
    VALID_STOREFRONTS[code] = true;
  });

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function resolveCampaignToken(search) {
    var params = new URLSearchParams(search || "");
    var src = (params.get("src") || "").trim().toLowerCase();
    if (src && hasOwn(ALLOWED_SOURCES, src)) {
      return ALLOWED_SOURCES[src];
    }
    return DEFAULT_CT;
  }

  function isIOSDevice(nav) {
    var ua = (nav && nav.userAgent) || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    if (nav && nav.platform === "MacIntel" && typeof nav.maxTouchPoints === "number" && nav.maxTouchPoints > 1) {
      return true;
    }
    return false;
  }

  function storefrontFromTimeZone(tz) {
    if (!tz || typeof tz !== "string") return "";
    if (hasOwn(TIMEZONE_STOREFRONTS, tz)) return TIMEZONE_STOREFRONTS[tz];
    if (tz.indexOf("US/") === 0) return "us";
    if (tz.indexOf("Canada/") === 0) return "ca";
    if (tz.indexOf("Australia/") === 0) return "au";
    return "";
  }

  function explicitLocaleStorefront(locales, allowUS) {
    if (!locales || !locales.length) return "";
    for (var i = 0; i < locales.length; i++) {
      var raw = locales[i];
      if (!raw || typeof raw !== "string") continue;
      var parts = raw.trim().split(/[-_]/);
      for (var j = 1; j < parts.length; j++) {
        if (/^[A-Za-z]{2}$/.test(parts[j])) {
          var region = parts[j].toLowerCase();
          if (hasOwn(VALID_STOREFRONTS, region)) {
            if (allowUS || region !== "us") return region;
          }
        }
      }
      var lang = (parts[0] || "").toLowerCase();
      if (lang === "ko") return "kr";
      if (lang === "ja") return "jp";
    }
    return "";
  }

  function resolveDesktopStorefront(options) {
    var locales = (options && options.languages) || [];
    // 1. Explicit non-US primary browser locale (e.g. zh-CN, ko-KR, ja-JP, zh-TW, de-DE, en-GB)
    //    takes precedence over ambiguous shared-offset timezones (e.g. UTC+8 Asia/Taipei on zh-CN systems).
    var explicitNonUS = locales.length ? explicitLocaleStorefront([locales[0]], false) : "";
    if (explicitNonUS) return explicitNonUS;

    // 2. For default en-US or bare-language browsers, use IANA timezone (e.g. English UI in Seoul/Tokyo/Shanghai/Berlin).
    var tz = options && options.timeZone;
    if (!tz) {
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch (e) {
        tz = "";
      }
    }
    var fromTz = storefrontFromTimeZone(tz);
    if (fromTz) return fromTz;

    // 3. Final fallback to explicit en-US locale if present, else country-neutral.
    return explicitLocaleStorefront(locales, true);
  }

  function buildAppStoreURL(options) {
    var ct = resolveCampaignToken(options && options.search);
    var nav = options && options.navigator;
    var prefix = "";
    if (!isIOSDevice(nav)) {
      var locales = (options && options.languages) ||
        (nav && (Array.isArray(nav.languages) && nav.languages.length ? nav.languages : (nav.language ? [nav.language] : []))) ||
        [];
      var storefront = resolveDesktopStorefront({
        timeZone: options && options.timeZone,
        languages: locales
      });
      if (storefront && hasOwn(VALID_STOREFRONTS, storefront)) {
        prefix = "/" + storefront;
      }
    }
    return (
      "https://apps.apple.com" +
      prefix +
      "/app/apple-store/" +
      APP_ID +
      "?pt=" +
      PROVIDER_TOKEN +
      "&ct=" +
      encodeURIComponent(ct) +
      "&mt=8"
    );
  }

  function applyAppStoreLinks() {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    var target = buildAppStoreURL({
      search: window.location.search,
      navigator: window.navigator
    });
    var links = document.querySelectorAll("a[data-appstore-link]");
    for (var i = 0; i < links.length; i++) {
      links[i].setAttribute("href", target);
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      resolveCampaignToken: resolveCampaignToken,
      isIOSDevice: isIOSDevice,
      resolveDesktopStorefront: resolveDesktopStorefront,
      buildAppStoreURL: buildAppStoreURL
    };
  } else if (root && typeof document !== "undefined") {
    applyAppStoreLinks();
  }
})(typeof window !== "undefined" ? window : globalThis);
