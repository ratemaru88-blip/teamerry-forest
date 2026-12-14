/*
 * TeaMerry Forest 共通環境モジュール（独立TEST v2 / 2026-12-14）
 *
 * v2 改善点:
 *  1. 天候スケジュール: 日付シードの決定的な「天候セグメント列」を生成し、
 *     一日の途中でも天候が変化する（晴れ→曇り→降雪→雪上がり等）。
 *     アクセスごとに再抽選しない。翌日・別施設でも連続性が保たれる。
 *  2. 積雪: 時間帯・降雪・積雪を独立管理。夜になっても積雪を失わない。
 *     降雪が一定時間続くと積もり、雪が止んだ後も残存期間だけ残る。
 *  3. セリフ: 履歴管理で同じセリフを繰り返さない。既存セリフ
 *     （モルトの weatherLines 等）を優先利用できる差し替え口を持つ。
 *     給仕・会話中は割り込まないためのゲート（busy 判定）付き。
 *  4. 設定: 天候出現比率・継続時間・積雪条件・雪粒子パラメータを
 *     設定オブジェクトとして外部から調整・保存・復元・初期化できる。
 *  5. 安全条件: 既存の昼夜・月・スーパームーン境界は v1 と同一。
 *     空の雲・星・月・降雪は独立レイヤーとして推奨表示状態を返す
 *     （既存WebMに雲が含まれる施設では雲レイヤーを切って二重表示を防ぐ）。
 *
 * 対象施設: 森メイン / 星風テラス / ボトルメール / まろうどティールーム
 * （温泉郷は今回の変更対象外。TBalance Coreには組み込まない）
 */
(function (global) {
  "use strict";

  function jstParts(d){var x=new Date(d.getTime()+9*3600000);return {hour:x.getUTCHours(),minute:x.getUTCMinutes(),month:x.getUTCMonth()+1};}
  var WEATHERS = ["clear", "cloudy", "rain", "snow", "fog"];
  var WINDS = ["calm", "breeze", "strong"];
  var HOUR = 3600 * 1000;
  var DAY = 24 * HOUR;
  var ANCHOR = Date.UTC(2020, 0, 1); // スケジュール生成の起点（固定）

  var DEFAULT_CONFIG = {
    // 季節別 天候出現比率 [clear, cloudy, rain, snow, fog]（正規化して使う）
    weights: {
      spring: [0.50, 0.25, 0.15, 0.00, 0.10],
      summer: [0.55, 0.20, 0.20, 0.00, 0.05],
      autumn: [0.50, 0.25, 0.15, 0.00, 0.10],
      winter: [0.45, 0.25, 0.05, 0.20, 0.05]
    },
    // 天候ごとの継続時間（時間）[最小, 最大]
    durations: {
      clear: [6, 20], cloudy: [4, 12], rain: [3, 10], snow: [3, 12], fog: [2, 6]
    },
    // 積雪: 降雪が accumulateHours 以上続くと積もる。
    // 雪が止んでから persistDays 日間残る。雨が降ると meltOnRain で解ける。
    snowCover: { accumulateHours: 2, persistDays: 3, meltOnRain: true },
    // 雪粒子（描画側パラメータ）: 量・大きさ・速度・風向き（-1=左, 0=無風, 1=右）
    snowParticles: { amount: 26, size: 13, speed: 1.0, windDirection: 0 },
    // 既存WebMに雲が焼き込まれている施設では true にして雲レイヤーを切る
    backgroundHasClouds: false
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function seasonOf(month) {
    if (month >= 3 && month <= 5) return "spring";
    if (month >= 6 && month <= 8) return "summer";
    if (month >= 9 && month <= 11) return "autumn";
    return "winter";
  }

  // ---- 既存互換の境界（v1・既存施設と同一。変更しない） ----
  function forestBackgroundOf(minutes) {
    if (minutes >= 6 * 60 && minutes < 16 * 60 + 30) return "day";
    if (minutes >= 16 * 60 + 30 && minutes < 17 * 60 + 30) return "evening-a";
    if (minutes >= 17 * 60 + 30 && minutes < 18 * 60) return "evening-b";
    return "night";
  }
  function moonPhaseOf(minutes) {
    if (minutes >= 19 * 60 + 30 || minutes < 6 * 60) return "full";
    if (minutes >= 18 * 60) return "half";
    if (minutes >= 17 * 60 + 30) return "crescent";
    return "";
  }
  function observatoryNightOf(hour) { return hour < 6 || hour >= 18; }
  function timeOfDayOf(minutes) {
    if (minutes >= 5 * 60 && minutes < 10 * 60) return "morning";
    if (minutes >= 10 * 60 && minutes < 16 * 60 + 30) return "day";
    if (minutes >= 16 * 60 + 30 && minutes < 19 * 60) return "evening";
    return "night";
  }

  /*
   * 天候スケジュール:
   *  起点 ANCHOR から、シード付き疑似乱数の列で
   *  「天候セグメント（天候＋継続時間）」を順に生成する。
   *  遷移は自然な流れを優先する（晴れ→曇り、曇り→降雪、
   *  降雪→曇り/晴れ＝雪上がり、雨→曇り 等）。同じ天候の連続は避ける。
   *  生成は決定的なので、どの施設・どの訪問者・どのアクセスでも
   *  同じ時刻には同じ天候になる（再抽選なし、連続性あり）。
   */
  var TRANSITIONS = {
    clear:  { cloudy: 0.55, fog: 0.15, rain: 0.10, snow: 0.20 },
    cloudy: { clear: 0.35, rain: 0.25, snow: 0.30, fog: 0.10 },
    rain:   { cloudy: 0.60, clear: 0.25, fog: 0.15 },
    snow:   { cloudy: 0.50, clear: 0.40, fog: 0.10 },
    fog:    { clear: 0.50, cloudy: 0.50 }
  };

  function makeRng() {
    var x = 987654321 % 2147483647;
    return function () {
      x = (x * 16807) % 2147483647;
      return (x - 1) / 2147483646;
    };
  }

  function pickWeighted(rng, weights) {
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    if (total <= 0) return 0;
    var r = rng() * total, acc = 0;
    for (var i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (r < acc) return i;
    }
    return weights.length - 1;
  }

  // from〜to を覆うセグメント列を生成（キャッシュ付き）
  var segCache = { configKey: null, segments: [], coveredUntil: ANCHOR };
  function segmentsUntil(toMs, config) {
    var key = JSON.stringify([config.weights, config.durations]);
    if (segCache.configKey !== key) {
      segCache = { configKey: key, segments: [], coveredUntil: ANCHOR };
    }
    if (toMs <= segCache.coveredUntil) return segCache.segments;
    var rng = makeRng();
    var t = ANCHOR, prev = null, segs = [];
    // 既存キャッシュ分も同じ乱数列で再生成して延長する（決定的）
    while (t < toMs) {
      var d = new Date(t);
      var season = seasonOf(jstParts(d).month);
      var weather;
      if (prev === null) {
        weather = WEATHERS[pickWeighted(rng, config.weights[season])];
      } else {
        var trans = TRANSITIONS[prev];
        var names = Object.keys(trans);
        // 遷移確率 × 季節の出現比率で重み付け（雪は冬以外ほぼ出ない等）
        var ws = names.map(function (n) {
          return trans[n] * config.weights[season][WEATHERS.indexOf(n)];
        });
        weather = ws.reduce(function(a,b){return a+b},0)>0 ? names[pickWeighted(rng, ws)] : WEATHERS[pickWeighted(rng, config.weights[season])];
      }
      var dur = config.durations[weather];
      var hours = dur[0] + rng() * (dur[1] - dur[0]);
      var windRoll = rng();
      var wind = windRoll < 0.6 ? "calm" : (windRoll < 0.9 ? "breeze" : "strong");
      segs.push({ weather: weather, wind: wind, start: t, end: t + hours * HOUR });
      t += hours * HOUR;
      prev = weather;
    }
    segCache.segments = segs;
    segCache.coveredUntil = t;
    return segs;
  }

  function segmentAt(ms, config) {
    var segs = segmentsUntil(ms + (1+Math.max.apply(null,Object.values(config.durations).map(function(v){return v[1]}))) * HOUR, config);
    for (var i = 0; i < segs.length; i++) {
      if (ms >= segs[i].start && ms < segs[i].end) {
        return { seg: segs[i], next: segs[i + 1] || null, index: i, segments: segs };
      }
    }
    return null;
  }

  /*
   * 積雪判定（降雪・時間帯とは独立）:
   *  過去のセグメント列を遡り、降雪が accumulateHours 以上続いた時点で
   *  積雪開始。雪が止んだ後 persistDays 日間残る。雨で解ける設定なら
   *  雨セグメントで解消。夜になっても状態は変わらない。
   */
  function snowCoverAt(ms, config) {
    var lookback = (config.snowCover.persistDays + 2) * DAY;
    var segs = segmentsUntil(ms + 1, config);
    var covered = false, coverUntil = 0;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s.end < ms - lookback) continue;
      if (s.start > ms) break;
      if (s.weather === "snow") {
        var snowHours = (Math.min(s.end, ms) - s.start) / HOUR;
        if (snowHours >= config.snowCover.accumulateHours) {
          covered = true;
          coverUntil = s.end + config.snowCover.persistDays * DAY;
        }
      } else if (s.weather === "rain" && config.snowCover.meltOnRain && covered) {
        covered = false; coverUntil = 0;
      }
    }
    return covered && ms <= coverUntil;
  }

  function compute(date, override, config) {
    config = config || DEFAULT_CONFIG;
    var minutes = jstParts(date).hour * 60 + jstParts(date).minute;
    var season = seasonOf(jstParts(date).month);
    var ms = date.getTime();
    var found = segmentAt(ms, config);
    var seg = found ? found.seg : { weather: "clear", wind: "calm", start: ms, end: ms };
    var weather = seg.weather;
    var wind = seg.wind;
    var snowCover = snowCoverAt(ms, config);
    var timeOfDay = timeOfDayOf(minutes);
    var moonPhase = moonPhaseOf(minutes);

    var state = {
      date: date,
      season: season,
      timeOfDay: timeOfDay,
      forestBackground: forestBackgroundOf(minutes),
      observatoryNight: observatoryNightOf(jstParts(date).hour),
      moonPhase: moonPhase,
      weather: weather,
      weatherSince: new Date(seg.start),
      weatherUntil: new Date(seg.end),
      nextWeather: found && found.next ? found.next.weather : null,
      snowCover: snowCover,
      wind: wind,
      windDirection: config.snowParticles.windDirection,
      snowParticles: clone(config.snowParticles),
      // 独立レイヤーの推奨表示（雲・星・月・降雪）
      layers: {
        clouds: !config.backgroundHasClouds &&
          (weather === "cloudy" || weather === "rain" || weather === "snow"),
        stars: timeOfDay === "night" && weather === "clear",
        moon: moonPhase !== "" && weather !== "rain" && weather !== "snow",
        precipitation: weather === "rain" || weather === "snow",
        fog: weather === "fog"
      },
      source: override ? "override" : "clock"
    };

    if (override) {
      ["season", "weather", "wind"].forEach(function (k) {
        if (override[k]) state[k] = override[k];
      });
      if (typeof override.snowCover === "boolean") state.snowCover = override.snowCover;
      if (typeof override.windDirection === "number") state.windDirection = override.windDirection;
    }
    state.layers={clouds:!config.backgroundHasClouds&&['cloudy','rain','snow'].indexOf(state.weather)>=0,stars:state.observatoryNight&&state.weather==='clear',moon:state.moonPhase!==''&&state.weather!=='rain'&&state.weather!=='snow',precipitation:state.weather==='rain'||state.weather==='snow',fog:state.weather==='fog'};
    return state;
  }

  // 週間・月間の天候予定（セグメント列をそのまま返す）
  function schedule(fromDate, days, config) {
    config = config || DEFAULT_CONFIG;
    var from = fromDate.getTime(), to = from + days * DAY;
    var segs = segmentsUntil(to, config);
    return segs.filter(function (s) { return s.end > from && s.start < to; })
      .map(function (s) {
        return {
          weather: s.weather, wind: s.wind,
          start: new Date(Math.max(s.start, from)),
          end: new Date(Math.min(s.end, to)),
          snowCover: snowCoverAt(Math.min(s.end - 1, to - 1), config)
        };
      });
  }

  function create(initialConfig) {
    var config = clone(DEFAULT_CONFIG);
    if (initialConfig) mergeConfig(config, initialConfig);
    var override = null;
    var listeners = [];
    var timer = null;
    var lastWeather = null;

    function mergeConfig(base, patch) {
      Object.keys(patch).forEach(function (k) {
        if (patch[k] && typeof patch[k] === "object" && !Array.isArray(patch[k]) &&
            base[k] && typeof base[k] === "object") {
          mergeConfig(base[k], patch[k]);
        } else {
          base[k] = patch[k];
        }
      });
      return base;
    }

    function now() {
      var date = (override && override.date) ? new Date(override.date) : new Date();
      return compute(date, override, config);
    }
    function emit() {
      var s = now();
      var event = null;
      if (lastWeather !== null && lastWeather !== s.weather) {
        event = { type: "weather-change", from: lastWeather, to: s.weather, state: s };
      }
      lastWeather = s.weather;
      listeners.forEach(function (fn) {
        try { fn(s, event); } catch (e) { /* 施設側エラーで全体を止めない */ }
      });
    }
    return {
      now: now,
      subscribe: function (fn) {
        listeners.push(fn);
        var s = now(); lastWeather = s.weather;
        fn(s, null);
        return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
      },
      setOverride: function (o) { override = o; emit(); },
      getOverride: function () { return override; },
      // 設定の調整・保存・復元・初期化
      getConfig: function () { return clone(config); },
      setConfig: function (patch) { mergeConfig(config, patch); emit(); },
      restoreConfig: function (saved) { config = clone(DEFAULT_CONFIG); mergeConfig(config, saved || {}); emit(); },
      resetConfig: function () { config = clone(DEFAULT_CONFIG); emit(); },
      schedule: function (fromDate, days) { return schedule(fromDate, days, config); },
      startClock: function () {
        if (timer) return;
        timer = setInterval(emit, 60 * 1000);
      },
      stopClock: function () { clearInterval(timer); timer = null; }
    };
  }

  /*
   * セリフ選択 v2:
   *  - 既存セリフ（existingLines）を優先利用する。モルトの既存 weatherLines は
   *    { weather:'snow', ja:'…', en:'…' } 形式で渡す想定（差し替え口）。
   *  - 履歴管理: 同じセリフを繰り返さない。候補を出し尽くしたら履歴を
   *    リセットする（直前の1件だけは避ける）。
   *  - 給仕・会話中（busy=true）は割り込まない: null を返し、
   *    呼び出し側は会話終了後に再要求する（滞在中の天候変化対応の設計）。
   *  ※下記の追加プールは仮セリフ。採用はユーザー確認後。
   */
  var PROVISIONAL_LINES = {malt:[],mint:[],lilu:[]}; // 未承認文は接続TESTの候補から除外。受領原本はvendorに保存。

  function lineMatches(line, state) {
    var cond = line.cond || {};
    // 既存 weatherLines 形式 {weather:'snow'} も cond として扱う
    if (line.weather) cond = { weather: line.weather };
    var score = 0, keys = Object.keys(cond);
    for (var i = 0; i < keys.length; i++) {
      if (state[keys[i]] === cond[keys[i]]) score++;
      else return -1;
    }
    return score;
  }

  function createLinePicker(character, existingLines) {
    var history = []; // 使用済みセリフID（古い順）
    return {
      pick: function (state, lang, options) {
        options = options || {};
        if (options.busy) return null; // 給仕・会話中は割り込まない
        var pools = [
          { lines: existingLines || [], existing: true },   // 既存セリフを優先
          { lines: PROVISIONAL_LINES[character] || [], existing: false }
        ];
        for (var p = 0; p < pools.length; p++) {
          var candidates = [];
          pools[p].lines.forEach(function (line) {
            var score = lineMatches(line, state);
            if (score >= 0) candidates.push({ line: line, score: score });
          });
          if (!candidates.length) continue;
          var maxScore = Math.max.apply(null, candidates.map(function (c) { return c.score; }));
          candidates = candidates.filter(function (c) { return c.score === maxScore; });
          // 履歴にないものを優先。出し尽くしたら直前以外で再開
          var fresh = candidates.filter(function (c) { return history.indexOf(c.line.id) < 0; });
          if (!fresh.length) {
            var lastId = history[history.length - 1];
            fresh = candidates.filter(function (c) { return c.line.id !== lastId; });
            if (!fresh.length) fresh = candidates;
            history = history.filter(function (id) {
              return !candidates.some(function (c) { return c.line.id === id; });
            });
          }
          var chosen = fresh[Math.floor(Math.random() * fresh.length)].line;
          history.push(chosen.id);
          return {
            id: chosen.id,
            text: chosen[lang] || chosen.ja,
            provisional: !pools[p].existing,
            existing: pools[p].existing
          };
        }
        return null; // 条件一致なし → 既存の通常セリフプールに委ねる
      },
      history: function () { return history.slice(); },
      resetHistory: function () { history = []; }
    };
  }

  // 旧API互換（履歴なしの単発選択）
  function pickLine(character, state, lang) {
    return createLinePicker(character).pick(state, lang);
  }

  global.TeaMerryEnvironment = {
    create: create,
    compute: compute,
    schedule: schedule,
    pickLine: pickLine,
    createLinePicker: createLinePicker,
    PROVISIONAL_LINES: PROVISIONAL_LINES,
    DEFAULT_CONFIG: clone(DEFAULT_CONFIG),
    WEATHERS: WEATHERS,
    WINDS: WINDS
  };
})(typeof window !== "undefined" ? window : globalThis);
