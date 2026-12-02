(() => {
  "use strict";

  const isKazakh = tag => /^(kk|kaz)(-|$)/i.test(tag || "");
  const terms = text => (text.toLocaleLowerCase("kk").match(/[\p{L}\d]+/gu) || []);
  const stopWords = new Set(["тарихы", "тарих", "туралы", "және", "мен", "пен", "арқылы", "бейне", "оқиғасы"]);

  function languageScore(snippet) {
    if (snippet.defaultAudioLanguage) return isKazakh(snippet.defaultAudioLanguage) ? 4 : 0;
    if (snippet.defaultLanguage) return isKazakh(snippet.defaultLanguage) ? 3 : 0;
    const title = snippet.title.toLowerCase();
    const words = terms(title + " " + (snippet.description || "").slice(0, 350));
    const distinctive = new Set(words.filter(word => /[әғқңөұүһі]/u.test(word)));
    return /қазақша|қазақ тілінде/u.test(title) || distinctive.size >= 4 ? 2 : 0;
  }

  function relevance(queryTerms, snippet) {
    const words = terms(snippet.title + " " + (snippet.description || "").slice(0, 400));
    const matched = queryTerms.filter(term => {
      const stem = term.length > 5 ? term.slice(0, Math.max(4, term.length - 2)) : term;
      return words.some(word => word.startsWith(stem));
    });
    return matched.length / queryTerms.length;
  }

  function messageFor(status, reason) {
    if (/quota|dailyLimit|rateLimit/i.test(reason) || status === 429) return "YouTube іздеу лимиті таусылды. Кейінірек қайталап көріңіз.";
    if (/key|referer|forbidden|accessNotConfigured|serviceDisabled/i.test(reason) || status === 403) return "API кілтін, сайт мекенжайына берілген рұқсатты және YouTube Data API v3 қосылғанын тексеріңіз.";
    return "YouTube деректерін алу мүмкін болмады. Кейінірек қайталап көріңіз.";
  }

  async function request(resource, params, key, signal) {
    const url = new URL(resource, "https://www.googleapis.com/youtube/v3/");
    url.search = new URLSearchParams({ ...params, key });
    let response;
    try {
      response = await fetch(url, { signal, cache: "no-store", referrerPolicy: "strict-origin-when-cross-origin" });
    } catch (err) {
      if (signal?.aborted || err.name === "AbortError") throw err;
      throw new Error("YouTube-пен байланыс үзілді. Интернетті тексеріп, қайталап көріңіз.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(data.items)) {
      const reason = [data.error?.errors?.[0]?.reason, data.error?.details?.[0]?.reason].join(" ");
      throw new Error(messageFor(response.status, reason));
    }
    return data.items;
  }

  async function search(query, key, signal) {
    if (!key?.trim()) throw new Error("Видео іздеу үшін YouTube Data API v3 кілтін енгізіңіз.");
    const queryTerms = [...new Set(terms(query).filter(word => !stopWords.has(word)))];
    if (!queryTerms.length) return [];
    const found = await request("search", {
      part: "snippet", type: "video", q: query + " қазақша тарих", relevanceLanguage: "kk",
      regionCode: "KZ", safeSearch: "strict", videoEmbeddable: "true", videoSyndicated: "true",
      maxResults: "25", fields: "items(id/videoId)"
    }, key.trim(), signal);
    const ids = [...new Set(found.map(item => item.id?.videoId).filter(id => /^[A-Za-z0-9_-]{11}$/.test(id)))];
    if (!ids.length) return [];
    const details = await request("videos", {
      part: "snippet,status,contentDetails", id: ids.join(","),
      fields: "items(id,snippet(title,description,channelTitle,defaultAudioLanguage,defaultLanguage,liveBroadcastContent),status(privacyStatus,embeddable,uploadStatus),contentDetails(regionRestriction,contentRating/ytRating))"
    }, key.trim(), signal);
    const accepted = [];
    for (const video of details) {
      const { id, snippet, status, contentDetails } = video;
      const region = contentDetails?.regionRestriction;
      if (!ids.includes(id) || !snippet?.title || !status?.embeddable || status.privacyStatus !== "public" ||
          status.uploadStatus !== "processed" || snippet.liveBroadcastContent === "upcoming" ||
          region?.blocked?.includes("KZ") || (region?.allowed && !region.allowed.includes("KZ")) ||
          contentDetails?.contentRating?.ytRating === "ytAgeRestricted") continue;
      const language = languageScore(snippet);
      const topic = relevance(queryTerms, snippet);
      if (language && topic >= 0.5) {
        accepted.push({ id, title: snippet.title, channel: snippet.channelTitle, score: topic * 5 + language, rank: ids.indexOf(id) });
      }
    }
    return accepted.sort((a, b) => b.score - a.score || a.rank - b.rank)
      .slice(0, 8).map(({ id, title, channel }) => ({ id, title, channel }));
  }
  window.HistoryYouTube = { search };
})();
