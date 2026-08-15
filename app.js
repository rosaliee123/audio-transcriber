const STORAGE_KEY = 'audioscribe_doubao_settings_v2';
const LEGACY_STORAGE_KEY = 'podscribe_settings_v1';
const RESULT_KEY = 'podscribe_result_v1';
const PREFS_KEY = 'podscribe_preferences_v1';

const DOUBAO_CHAT_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
const DOUBAO_CHAT_MODEL = 'doubao-seed-1-6';
const DOUBAO_ASR_SUBMIT_URL = 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/submit';
const DOUBAO_ASR_QUERY_URL = 'https://openspeech.bytedance.com/api/v3/auc/bigmodel/query';
const DOUBAO_ASR_RESOURCE_ID = 'volc.seedasr.auc';
const DOUBAO_ASR_MODEL = 'bigmodel';
const AUDIO_CHUNK_SIZE = 15 * 1024 * 1024;
const LARGE_FILE_THRESHOLD = 20 * 1024 * 1024;

const state = {
  selectedFile: null,
  transcript: '',
  summary: '',
  recommendation: '',
  recommendationData: null,
  toastTimer: null,
};

const els = {
  openSettingsBtn: document.getElementById('openSettingsBtn'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  fillPresetBtn: document.getElementById('fillPresetBtn'),
  clearCacheBtn: document.getElementById('clearCacheBtn'),
  audioFileInput: document.getElementById('audioFileInput'),
  audioUrlInput: document.getElementById('audioUrlInput'),
  fileMeta: document.getElementById('fileMeta'),
  transcriptionLanguage: document.getElementById('transcriptionLanguage'),
  summaryStyle: document.getElementById('summaryStyle'),
  transcribeBtn: document.getElementById('transcribeBtn'),
  summarizeBtn: document.getElementById('summarizeBtn'),
  transcriptOutput: document.getElementById('transcriptOutput'),
  summaryOutput: document.getElementById('summaryOutput'),
  recommendationOutput: document.getElementById('recommendationOutput'),
  transcriptMeta: document.getElementById('transcriptMeta'),
  summaryMeta: document.getElementById('summaryMeta'),
  recommendationMeta: document.getElementById('recommendationMeta'),
  knowledgeMapMeta: document.getElementById('knowledgeMapMeta'),
  episodesMeta: document.getElementById('episodesMeta'),
  podcastsMeta: document.getElementById('podcastsMeta'),
  gapMeta: document.getElementById('gapMeta'),
  knowledgeMapCanvas: document.getElementById('knowledgeMapCanvas'),
  episodeRecommendations: document.getElementById('episodeRecommendations'),
  podcastRecommendations: document.getElementById('podcastRecommendations'),
  gapAnalysisPanel: document.getElementById('gapAnalysisPanel'),
  storageState: document.getElementById('storageState'),
  statusBadge: document.getElementById('statusBadge'),
  statusText: document.getElementById('statusText'),
  progressBar: document.getElementById('progressBar'),
  logPanel: document.getElementById('logPanel'),
  doubaoApiKey: document.getElementById('doubaoApiKey'),
  toast: document.getElementById('toast'),
};

function safeJsonParse(value, fallback = null) {
  try {
    return JSON.parse(value) || fallback;
  } catch {
    return fallback;
  }
}

function getSettings() {
  const current = safeJsonParse(localStorage.getItem(STORAGE_KEY), {});
  if (current?.doubaoApiKey) return current;
  const legacy = safeJsonParse(localStorage.getItem(LEGACY_STORAGE_KEY), {});
  return { doubaoApiKey: legacy?.llmApiKey || legacy?.sttApiKey || '' };
}

function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function getApiKey() {
  const key = getSettings().doubaoApiKey?.trim();
  if (!key) throw new Error('请先在 API 设置中填写豆包 API Key。');
  return key;
}

function getPreferences() {
  return safeJsonParse(localStorage.getItem(PREFS_KEY), {});
}

function savePreferences(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

function showToast(message) {
  if (!els.toast) return;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  state.toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2200);
}

function saveResult() {
  localStorage.setItem(
    RESULT_KEY,
    JSON.stringify({
      transcript: state.transcript,
      summary: state.summary,
      recommendation: state.recommendation,
      recommendationData: state.recommendationData,
      fileName: state.selectedFile?.name || '',
      audioUrl: els.audioUrlInput.value.trim(),
      updatedAt: new Date().toISOString(),
    }),
  );
  refreshStorageState();
}

function loadResult() {
  return safeJsonParse(localStorage.getItem(RESULT_KEY), null);
}

function refreshStorageState() {
  const last = loadResult();
  els.storageState.textContent = last?.updatedAt ? `最近保存：${new Date(last.updatedAt).toLocaleString('zh-CN')}` : '未检测到最近结果';
}

function renderCachedResult() {
  const cached = loadResult();
  if (!cached) return;
  state.transcript = cached.transcript || '';
  state.summary = cached.summary || '';
  state.recommendation = cached.recommendation || '';
  state.recommendationData = cached.recommendationData || null;
  els.transcriptOutput.value = state.transcript;
  els.summaryOutput.value = state.summary;
  els.recommendationOutput.value = state.recommendation;
  if (cached.audioUrl && !els.audioUrlInput.value) els.audioUrlInput.value = cached.audioUrl;
  els.transcriptMeta.textContent = cached.fileName ? `来自：${cached.fileName}` : '来自最近一次缓存';
  els.summaryMeta.textContent = cached.updatedAt ? `更新于 ${new Date(cached.updatedAt).toLocaleString('zh-CN')}` : '来自最近一次缓存';
  els.recommendationMeta.textContent = cached.recommendation ? '来自最近一次缓存' : '暂无结果';
  if (state.recommendationData) renderRecommendationData(state.recommendationData);
}

function populatePreferencesForm() {
  const prefs = getPreferences();
  els.transcriptionLanguage.value = prefs.transcriptionLanguage || '';
  els.summaryStyle.value = prefs.summaryStyle || 'balanced';
  if (prefs.audioUrl) els.audioUrlInput.value = prefs.audioUrl;
}

function persistPreferences() {
  savePreferences({
    transcriptionLanguage: els.transcriptionLanguage.value.trim(),
    summaryStyle: els.summaryStyle.value,
    audioUrl: els.audioUrlInput.value.trim(),
  });
}

function populateSettingsForm() {
  els.doubaoApiKey.value = getSettings().doubaoApiKey || '';
}

function openSettings() {
  populateSettingsForm();
  els.settingsModal.classList.remove('hidden');
}

function closeSettings() {
  els.settingsModal.classList.add('hidden');
}

function log(message) {
  const line = document.createElement('div');
  line.className = 'rounded-2xl bg-white px-3 py-2 text-sm text-zinc-600';
  line.textContent = `${new Date().toLocaleTimeString('zh-CN', { hour12: false })} · ${message}`;
  els.logPanel.prepend(line);
}

function setStatus(text, badge, progress) {
  els.statusText.textContent = text;
  els.statusBadge.textContent = badge;
  els.progressBar.style.width = `${progress}%`;
}

async function copyText(targetId) {
  const value = els[targetId].value;
  if (!value) return showToast('当前还没有可复制的内容。');
  await navigator.clipboard.writeText(value);
  showToast('已复制到剪贴板');
}

function downloadText(target) {
  const config = {
    transcript: { value: els.transcriptOutput.value.trim(), prefix: 'audio-transcript' },
    summary: { value: els.summaryOutput.value.trim(), prefix: 'audio-summary' },
    recommendation: { value: els.recommendationOutput.value.trim(), prefix: 'audio-recommendation' },
  }[target];
  if (!config?.value) return showToast('当前还没有可下载的内容。');
  const blob = new Blob([config.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${config.prefix}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function getAudioFormat(fileName = '', mime = '') {
  const lower = `${fileName} ${mime}`.toLowerCase();
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('m4a') || lower.includes('mp4')) return 'm4a';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('flac')) return 'flac';
  if (lower.includes('aac')) return 'aac';
  return 'mp3';
}

async function fileToBase64(file) {
  const buffer = await file.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function makeRequestId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeAsrHeaders(apiKey, requestId) {
  return {
    'Content-Type': 'application/json',
    'X-Api-Key': apiKey,
    'X-Api-Resource-Id': DOUBAO_ASR_RESOURCE_ID,
    'X-Api-Request-Id': requestId,
    'X-Api-Sequence': '-1',
  };
}

function buildAsrPayload(audioSource) {
  return {
    user: { uid: 'audioscribe-web' },
    audio: audioSource,
    request: {
      model_name: DOUBAO_ASR_MODEL,
      enable_itn: true,
      enable_punc: true,
      show_utterances: true,
      result_type: 'full',
      language: els.transcriptionLanguage.value.trim() || undefined,
    },
  };
}

async function submitDoubaoAsr(audioSource) {
  const apiKey = getApiKey();
  const requestId = makeRequestId();
  const response = await fetch(DOUBAO_ASR_SUBMIT_URL, {
    method: 'POST',
    headers: makeAsrHeaders(apiKey, requestId),
    body: JSON.stringify(buildAsrPayload(audioSource)),
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`豆包转录提交失败：${raw || response.status}`);
  return requestId;
}

function extractTranscript(result) {
  if (!result) return '';
  if (typeof result === 'string') return result;
  const candidates = [
    result.text,
    result.result?.text,
    result.result?.transcript,
    result.result?.result?.text,
    result.result?.utterances?.map((item) => item.text).join('\n'),
    result.utterances?.map((item) => item.text).join('\n'),
  ].filter(Boolean);
  if (candidates[0]) return candidates[0].trim();
  return '';
}

async function queryDoubaoAsr(requestId) {
  const apiKey = getApiKey();
  for (let i = 0; i < 60; i += 1) {
    const response = await fetch(DOUBAO_ASR_QUERY_URL, {
      method: 'POST',
      headers: makeAsrHeaders(apiKey, requestId),
      body: JSON.stringify({}),
    });
    const raw = await response.text();
    if (!response.ok) throw new Error(`豆包转录查询失败：${raw || response.status}`);
    const data = safeJsonParse(raw, { raw });
    const status = `${data.status || data.result?.status || data.code || ''}`.toLowerCase();
    const transcript = extractTranscript(data);
    if (transcript && !['processing', 'running', 'queued'].includes(status)) return transcript;
    if (status.includes('fail') || status.includes('error')) throw new Error(`豆包转录失败：${raw}`);
    setStatus(`豆包转录中...（${i + 1}）`, '转录中', Math.min(52, 24 + i));
    await new Promise((resolve) => setTimeout(resolve, 2500));
  }
  throw new Error('豆包转录超时，请稍后重试。');
}

async function transcribeAudioSource(audioSource) {
  const requestId = await submitDoubaoAsr(audioSource);
  return queryDoubaoAsr(requestId);
}

function makeAudioChunk(file, index, start, end) {
  const blob = file.slice(start, end, file.type || 'application/octet-stream');
  const extension = getAudioFormat(file.name, file.type);
  return new File([blob], `${file.name || 'audio'}-part-${index + 1}.${extension}`, { type: file.type || 'application/octet-stream' });
}

async function transcribeFileInChunks(file) {
  const total = Math.ceil(file.size / AUDIO_CHUNK_SIZE);
  const transcripts = [];
  log(`大文件模式：将音频切为 ${total} 段处理。`);

  for (let index = 0; index < total; index += 1) {
    const start = index * AUDIO_CHUNK_SIZE;
    const end = Math.min(file.size, start + AUDIO_CHUNK_SIZE);
    const chunk = makeAudioChunk(file, index, start, end);
    const base64 = await fileToBase64(chunk);
    const audioSource = {
      data: base64,
      format: getAudioFormat(file.name, file.type),
    };
    const progress = Math.round(24 + (index / total) * 30);
    setStatus(`正在转录第 ${index + 1}/${total} 段。`, '分段转录中', progress);
    log(`提交第 ${index + 1}/${total} 段，大小 ${Math.round((chunk.size / 1024 / 1024) * 100) / 100} MB。`);
    const text = await transcribeAudioSource(audioSource);
    transcripts.push(`【第 ${index + 1} 段】\n${text}`);
  }

  return transcripts.join('\n\n');
}

async function transcribeWithDoubao(fileOrUrl) {
  if (typeof fileOrUrl === 'string') {
    return transcribeAudioSource({ url: fileOrUrl, format: getAudioFormat(fileOrUrl) });
  }

  if (fileOrUrl.size > LARGE_FILE_THRESHOLD) {
    return transcribeFileInChunks(fileOrUrl);
  }

  const base64 = await fileToBase64(fileOrUrl);
  return transcribeAudioSource({
    data: base64,
    format: getAudioFormat(fileOrUrl.name, fileOrUrl.type),
  });
}

function buildSummaryPrompt(transcript) {
  const styleMap = {
    balanced: '均衡、准确',
    executive: '结论优先',
    creator: '偏内容创作',
    study: '偏学习笔记',
  };
  return `基于下面音频文字稿输出中文总结。风格：${styleMap[els.summaryStyle.value] || styleMap.balanced}。

【核心观点摘要】
- 4 到 6 条

【主要话题列表】
- 5 到 10 个话题，每个话题一句说明

【金句 / 精彩片段】
- 5 条

要求：不编造，保留关键案例、数据、方法论。

文字稿：
${transcript}`;
}

function buildRecommendationPrompt(transcript, summary) {
  return `根据音频文字稿和摘要，输出 JSON，不要输出 Markdown，不要包裹代码块。结构如下：
{
  "knowledgeMap": {"center":"当前音频主题","nodes":[{"title":"知识点","type":"current|bridge|recommended","note":"一句说明"}],"links":[{"from":"节点标题","to":"节点标题","label":"关系"}]},
  "episodes": [{"title":"单集标题或搜索方向","show":"节目名","summary":"内容摘要","relation":"与当前音频的关系"}],
  "podcasts": [{"name":"播客节目名","summary":"节目内容摘要","why":"推荐原因"}],
  "gapAnalysis": {"covered":["已覆盖知识点"],"missing":["知识盲区"],"nextSteps":["延伸学习方向"]}
}

要求：推荐真实、常见、合理的中文播客；不确定具体单集时用“搜索方向”。

摘要：
${summary}

文字稿：
${transcript.slice(0, 12000)}`;
}

async function chatWithDoubao(prompt, temperature = 0.3) {
  const response = await fetch(`${DOUBAO_CHAT_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getApiKey()}`,
    },
    body: JSON.stringify({
      model: DOUBAO_CHAT_MODEL,
      temperature,
      messages: [
        { role: 'system', content: '你是专业音频内容编辑，输出简体中文。' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`豆包总结失败：${raw || response.status}`);
  const data = safeJsonParse(raw, {});
  const content = data?.choices?.[0]?.message?.content || data?.output_text || '';
  if (!content) throw new Error('豆包接口返回成功，但没有拿到内容。');
  return content.trim();
}

function parseJsonFromText(text) {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const direct = safeJsonParse(cleaned, null);
  if (direct) return direct;
  const match = cleaned.match(/\{[\s\S]*\}/);
  return match ? safeJsonParse(match[0], null) : null;
}

function escapeHtml(value = '') {
  return `${value}`.replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function renderList(container, items, renderItem) {
  if (!items?.length) {
    container.innerHTML = '<div class="empty-card">等待分析</div>';
    return;
  }
  container.innerHTML = items.map(renderItem).join('');
}

function renderRecommendationData(data) {
  const nodes = data?.knowledgeMap?.nodes || [];
  const links = data?.knowledgeMap?.links || [];
  els.knowledgeMapCanvas.innerHTML = nodes.length
    ? `<div class="map-node map-node-center">${escapeHtml(data.knowledgeMap?.center || '当前音频')}</div><div class="map-grid">${nodes.map((node) => `<div class="map-node"><strong>${escapeHtml(node.title)}</strong><span>${escapeHtml(node.note || node.type || '')}</span></div>`).join('')}</div><div class="map-links">${links.slice(0, 8).map((link) => `<span>${escapeHtml(link.from)} → ${escapeHtml(link.to)} · ${escapeHtml(link.label || '关联')}</span>`).join('')}</div>`
    : '<div class="knowledge-map-empty">等待分析</div>';
  renderList(els.episodeRecommendations, data?.episodes, (item) => `<article class="recommend-card"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.show || '')}</span><p>${escapeHtml(item.summary || '')}</p><em>${escapeHtml(item.relation || '')}</em></article>`);
  renderList(els.podcastRecommendations, data?.podcasts, (item) => `<article class="recommend-card"><strong>${escapeHtml(item.name)}</strong><p>${escapeHtml(item.summary || '')}</p><em>${escapeHtml(item.why || '')}</em></article>`);
  const gap = data?.gapAnalysis || {};
  els.gapAnalysisPanel.innerHTML = ['covered', 'missing', 'nextSteps']
    .map((key) => `<div class="gap-block"><strong>${{ covered: '已覆盖', missing: '知识盲区', nextSteps: '延伸点' }[key]}</strong><p>${escapeHtml((gap[key] || []).join(' / ') || '等待分析')}</p></div>`)
    .join('');
  els.knowledgeMapMeta.textContent = nodes.length ? `${nodes.length} 个节点` : '暂无结果';
  els.episodesMeta.textContent = data?.episodes?.length ? `${data.episodes.length} 条` : '暂无结果';
  els.podcastsMeta.textContent = data?.podcasts?.length ? `${data.podcasts.length} 档` : '暂无结果';
  els.gapMeta.textContent = gap?.missing?.length ? `${gap.missing.length} 个盲区` : '暂无结果';
}

async function buildRecommendation(transcript, summary) {
  const raw = await chatWithDoubao(buildRecommendationPrompt(transcript, summary), 0.2);
  const data = parseJsonFromText(raw);
  state.recommendation = raw;
  state.recommendationData = data;
  els.recommendationOutput.value = raw;
  els.recommendationMeta.textContent = `${raw.length.toLocaleString('zh-CN')} 字符`;
  if (data) renderRecommendationData(data);
  return raw;
}

async function resolveAudioInput() {
  if (state.selectedFile) return state.selectedFile;
  const url = els.audioUrlInput.value.trim();
  if (!url) throw new Error('请先上传音频文件，或输入音频 URL。');
  return url;
}

async function handleTranscribe() {
  try {
    persistPreferences();
    getApiKey();
    setStatus('准备处理中...', '检查配置', 8);
    const input = await resolveAudioInput();
    setStatus('开始豆包语音转写。', '转录中', 24);
    log('使用豆包语音转写接口。');
    const transcript = await transcribeWithDoubao(input);
    state.transcript = transcript;
    els.transcriptOutput.value = transcript;
    els.transcriptMeta.textContent = `${transcript.length.toLocaleString('zh-CN')} 字符`;
    setStatus('转录完成，正在总结。', '总结中', 60);
    const summary = await chatWithDoubao(buildSummaryPrompt(transcript));
    state.summary = summary;
    els.summaryOutput.value = summary;
    els.summaryMeta.textContent = `${summary.length.toLocaleString('zh-CN')} 字符`;
    setStatus('总结完成，正在生成知识地图。', '推荐中', 84);
    await buildRecommendation(transcript, summary);
    saveResult();
    setStatus('已完成。', '完成', 100);
    showToast('处理完成');
  } catch (error) {
    console.error(error);
    setStatus(error.message || '处理失败。', '失败', 100);
    log(error.message || '发生未知错误。');
    showToast(error.message || '处理失败。');
  }
}

async function handleSummarizeOnly() {
  try {
    persistPreferences();
    const transcript = els.transcriptOutput.value.trim();
    if (!transcript) throw new Error('当前没有可用于总结的文字稿。');
    setStatus('正在重新分析...', '分析中', 55);
    const summary = await chatWithDoubao(buildSummaryPrompt(transcript));
    state.transcript = transcript;
    state.summary = summary;
    els.summaryOutput.value = summary;
    els.summaryMeta.textContent = `${summary.length.toLocaleString('zh-CN')} 字符`;
    setStatus('正在生成知识地图。', '推荐中', 84);
    await buildRecommendation(transcript, summary);
    saveResult();
    setStatus('已完成。', '完成', 100);
    showToast('分析已刷新');
  } catch (error) {
    console.error(error);
    setStatus(error.message || '分析失败。', '失败', 100);
    log(error.message || '分析失败。');
    showToast(error.message || '分析失败。');
  }
}

function handleSaveSettings() {
  saveSettings({ doubaoApiKey: els.doubaoApiKey.value.trim() });
  persistPreferences();
  closeSettings();
  setStatus('设置已保存。', '就绪', 12);
  showToast('设置已保存');
}

function fillPresets() {
  showToast('已使用豆包全套默认配置，只需填写 API Key');
}

function clearCache() {
  if (!window.confirm('确认清空本地设置和缓存结果吗？')) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  localStorage.removeItem(RESULT_KEY);
  localStorage.removeItem(PREFS_KEY);
  state.selectedFile = null;
  state.transcript = '';
  state.summary = '';
  state.recommendation = '';
  state.recommendationData = null;
  els.audioFileInput.value = '';
  els.audioUrlInput.value = '';
  els.transcriptOutput.value = '';
  els.summaryOutput.value = '';
  els.recommendationOutput.value = '';
  els.doubaoApiKey.value = '';
  els.fileMeta.textContent = '当前未选择文件';
  refreshStorageState();
  setStatus('缓存已清空。', '待开始', 0);
  showToast('本地缓存已清空');
}

function bindEvents() {
  els.openSettingsBtn.addEventListener('click', openSettings);
  els.closeSettingsBtn.addEventListener('click', closeSettings);
  els.settingsModal.addEventListener('click', (event) => {
    if (event.target === els.settingsModal || event.target.classList.contains('modal-backdrop')) closeSettings();
  });
  els.saveSettingsBtn.addEventListener('click', handleSaveSettings);
  els.fillPresetBtn.addEventListener('click', fillPresets);
  els.clearCacheBtn.addEventListener('click', clearCache);
  els.transcribeBtn.addEventListener('click', handleTranscribe);
  els.summarizeBtn.addEventListener('click', handleSummarizeOnly);
  els.transcriptionLanguage.addEventListener('change', persistPreferences);
  els.summaryStyle.addEventListener('change', persistPreferences);
  els.audioUrlInput.addEventListener('change', persistPreferences);
  els.audioFileInput.addEventListener('change', (event) => {
    const [file] = event.target.files || [];
    state.selectedFile = file || null;
    els.fileMeta.textContent = file ? `已选择：${file.name} · ${Math.round((file.size / 1024 / 1024) * 100) / 100} MB` : '当前未选择文件';
    if (file) setStatus('音频文件已选择。', '已选文件', 10);
  });
  document.querySelectorAll('[data-copy-target]').forEach((button) => button.addEventListener('click', () => copyText(button.dataset.copyTarget)));
  document.querySelectorAll('[data-download-target]').forEach((button) => button.addEventListener('click', () => downloadText(button.dataset.downloadTarget)));
}

function init() {
  bindEvents();
  refreshStorageState();
  populatePreferencesForm();
  renderCachedResult();
  populateSettingsForm();
  log('页面已加载。');
}

init();
