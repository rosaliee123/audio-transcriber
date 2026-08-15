const STORAGE_KEY = 'podscribe_settings_v1';
const RESULT_KEY = 'podscribe_result_v1';
const PREFS_KEY = 'podscribe_preferences_v1';

const PRESETS = {
  openai_openai: {
    sttBaseUrl: 'https://api.openai.com/v1',
    sttModel: 'whisper-1',
    llmBaseUrl: 'https://api.openai.com/v1',
    llmModel: 'gpt-4o-mini',
  },
  openai_doubao: {
    sttBaseUrl: 'https://api.openai.com/v1',
    sttModel: 'whisper-1',
    llmBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    llmModel: 'doubao-seed-1-6',
  },
};

const state = {
  selectedFile: null,
  transcript: '',
  summary: '',
  recommendation: '',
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
  storageState: document.getElementById('storageState'),
  statusBadge: document.getElementById('statusBadge'),
  statusText: document.getElementById('statusText'),
  progressBar: document.getElementById('progressBar'),
  logPanel: document.getElementById('logPanel'),
  sttBaseUrl: document.getElementById('sttBaseUrl'),
  sttModel: document.getElementById('sttModel'),
  sttApiKey: document.getElementById('sttApiKey'),
  llmBaseUrl: document.getElementById('llmBaseUrl'),
  llmModel: document.getElementById('llmModel'),
  llmApiKey: document.getElementById('llmApiKey'),
  toast: document.getElementById('toast'),
};

function getPreferences() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY)) || {};
  } catch {
    return {};
  }
}

function savePreferences(prefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

function showToast(message) {
  if (!els.toast) return;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  state.toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2200);
}

function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function saveResult() {
  const payload = {
    transcript: state.transcript,
    summary: state.summary,
    recommendation: state.recommendation,
    fileName: state.selectedFile?.name || '',
    audioUrl: els.audioUrlInput.value.trim(),
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(RESULT_KEY, JSON.stringify(payload));
  refreshStorageState();
}

function loadResult() {
  try {
    return JSON.parse(localStorage.getItem(RESULT_KEY)) || null;
  } catch {
    return null;
  }
}

function refreshStorageState() {
  const last = loadResult();
  if (!last?.updatedAt) {
    els.storageState.textContent = '未检测到最近结果';
    return;
  }
  els.storageState.textContent = `最近保存：${new Date(last.updatedAt).toLocaleString('zh-CN')}`;
}

function renderCachedResult() {
  const cached = loadResult();
  if (!cached) return;
  state.transcript = cached.transcript || '';
  state.summary = cached.summary || '';
  state.recommendation = cached.recommendation || '';
  els.transcriptOutput.value = state.transcript;
  els.summaryOutput.value = state.summary;
  els.recommendationOutput.value = state.recommendation;
  if (cached.audioUrl && !els.audioUrlInput.value) {
    els.audioUrlInput.value = cached.audioUrl;
  }
  els.transcriptMeta.textContent = cached.fileName ? `来自：${cached.fileName}` : '来自最近一次缓存';
  els.summaryMeta.textContent = cached.updatedAt ? `更新于 ${new Date(cached.updatedAt).toLocaleString('zh-CN')}` : '来自最近一次缓存';
  els.recommendationMeta.textContent = cached.recommendation ? '来自最近一次缓存' : '暂无结果';
}

function populatePreferencesForm() {
  const prefs = getPreferences();
  els.transcriptionLanguage.value = prefs.transcriptionLanguage || '';
  els.summaryStyle.value = prefs.summaryStyle || 'balanced';
  if (prefs.audioUrl) {
    els.audioUrlInput.value = prefs.audioUrl;
  }
}

function persistPreferences() {
  savePreferences({
    transcriptionLanguage: els.transcriptionLanguage.value.trim(),
    summaryStyle: els.summaryStyle.value,
    audioUrl: els.audioUrlInput.value.trim(),
  });
}

function populateSettingsForm() {
  const settings = getSettings();
  els.sttBaseUrl.value = settings.sttBaseUrl || '';
  els.sttModel.value = settings.sttModel || 'whisper-1';
  els.sttApiKey.value = settings.sttApiKey || '';
  els.llmBaseUrl.value = settings.llmBaseUrl || '';
  els.llmModel.value = settings.llmModel || 'doubao-seed-1-6';
  els.llmApiKey.value = settings.llmApiKey || '';
}

function openSettings() {
  populateSettingsForm();
  els.settingsModal.classList.remove('hidden');
}

function closeSettings() {
  els.settingsModal.classList.add('hidden');
}

function applyPreset(presetKey) {
  const preset = PRESETS[presetKey];
  if (!preset) return;
  els.sttBaseUrl.value = preset.sttBaseUrl;
  els.sttModel.value = preset.sttModel;
  els.llmBaseUrl.value = preset.llmBaseUrl;
  els.llmModel.value = preset.llmModel;
  log(`已应用预设：${presetKey}`);
  showToast('已填入预设，请补充 API Key');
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
  if (!value) {
    showToast('当前还没有可复制的内容。');
    return;
  }
  await navigator.clipboard.writeText(value);
  const labelMap = {
    transcriptOutput: '文字稿',
    summaryOutput: '总结',
    recommendationOutput: '推荐',
  };
  const label = labelMap[targetId] || '内容';
  log(`已复制${label}。`);
  showToast(`${label}已复制到剪贴板`);
}

function downloadText(target) {
  const config = {
    transcript: { value: els.transcriptOutput.value.trim(), prefix: 'audio-transcript', label: '文字稿' },
    summary: { value: els.summaryOutput.value.trim(), prefix: 'audio-summary', label: '总结' },
    recommendation: { value: els.recommendationOutput.value.trim(), prefix: 'audio-recommendation', label: '推荐' },
  }[target];

  if (!config?.value) {
    showToast(`当前还没有可下载的${config?.label || '内容'}。`);
    return;
  }

  const blob = new Blob([config.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const date = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.download = `${config.prefix}-${date}.txt`;
  link.click();
  URL.revokeObjectURL(url);
  log(`已下载${config.label}。`);
  showToast(`${config.label}已开始下载`);
}

async function fetchAudioAsBlob(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`下载音频失败：HTTP ${response.status}`);
  }
  const contentType = response.headers.get('content-type') || 'audio/mpeg';
  const blob = await response.blob();
  return new File([blob], `remote-audio.${guessExtension(contentType, url)}`, { type: contentType });
}

function guessExtension(contentType, url) {
  if (contentType.includes('wav')) return 'wav';
  if (contentType.includes('x-m4a') || contentType.includes('mp4') || url.includes('.m4a')) return 'm4a';
  if (contentType.includes('ogg')) return 'ogg';
  return 'mp3';
}

function normalizeBaseUrl(url, path) {
  const base = (url || '').trim().replace(/\/$/, '');
  if (!base) throw new Error('请先在设置中填写接口 Base URL。');
  return `${base}${path}`;
}

async function transcribeWithOpenAICompatible(file) {
  const settings = getSettings();
  if (!settings.sttApiKey || !settings.sttBaseUrl || !settings.sttModel) {
    throw new Error('请先填写完整的转录接口设置。');
  }

  const form = new FormData();
  form.append('file', file, file.name || 'audio.mp3');
  form.append('model', settings.sttModel);

  const language = els.transcriptionLanguage.value.trim();
  if (language) form.append('language', language);

  const endpoint = normalizeBaseUrl(settings.sttBaseUrl, '/audio/transcriptions');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.sttApiKey}` },
    body: form,
  });

  const text = await response.text();
  if (!response.ok) throw new Error(`转录失败：${text || response.status}`);

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('转录接口返回了无法解析的内容。');
  }

  const transcript = data.text || data.result || data.transcript;
  if (!transcript) throw new Error('接口返回成功，但没有拿到文字稿字段。');
  return transcript.trim();
}

function buildSummaryPrompt(transcript) {
  const style = els.summaryStyle.value;
  const styleMap = {
    balanced: '均衡、准确、适合回看长音频内容',
    executive: '结论优先、便于快速决策和提炼观点',
    creator: '更适合内容创作、选题拆解和标题灵感提炼',
    study: '更适合学习记录、知识点整理和框架归纳',
  };

  return `你是一名专业内容编辑，请基于下面的音频文字稿输出中文总结。总结风格：${styleMap[style] || styleMap.balanced}。

请严格按以下结构输出：
【核心观点摘要】
- 用 4 到 6 条要点总结关键信息

【主要话题列表】
- 列出 5 到 10 个主要话题，每个话题一句说明

【金句 / 精彩片段】
- 提取 5 条值得传播或有记忆点的原话或近似原话

要求：
1. 不要编造文字稿中没有的信息
2. 如果文字稿有明显口语赘述，可以帮忙压缩表达
3. 保留音频内容中有价值的观点冲突、数据、案例和方法论
4. 输出必须是简体中文

音频文字稿如下：
${transcript}`;
}

function buildRecommendationPrompt(transcript, summary) {
  return `你是一名熟悉中文播客生态的内容策展编辑。请根据以下音频文字稿和摘要，给出主题相似的播客推荐。

请严格按以下结构输出：
【主题判断】
- 用 3 条概括这段音频的核心主题、受众和内容风格

【相似单集推荐】
- 推荐 5 条可能相关的播客单集
- 每条包含：节目名｜单集标题｜推荐理由
- 如果你无法确认真实存在的具体单集，请明确标注“建议搜索方向”，不要伪造链接

【类似播客推荐】
- 推荐 5 档相似风格或相近主题的播客节目
- 每条包含：节目名｜适合原因｜适合继续收听的主题方向

要求：
1. 尽量给出真实、常见、合理的中文播客推荐
2. 如果某个具体单集无法百分百确认标题，请用“可搜索主题方向”形式表达，不要编造细节
3. 输出必须是简体中文
4. 推荐结果要紧扣当前音频主题，不要泛泛而谈

音频摘要：
${summary}

音频文字稿：
${transcript.slice(0, 12000)}`;
}

async function requestChatCompletion(prompt) {
  const settings = getSettings();
  if (!settings.llmApiKey || !settings.llmBaseUrl || !settings.llmModel) {
    throw new Error('请先填写完整的总结接口设置。');
  }

  const endpoint = normalizeBaseUrl(settings.llmBaseUrl, '/chat/completions');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.llmApiKey}`,
    },
    body: JSON.stringify({
      model: settings.llmModel,
      temperature: 0.3,
      messages: [
        { role: 'system', content: '你擅长把音频逐字稿整理成清晰、可复制、结构化的中文内容。' },
        { role: 'user', content: prompt },
      ],
    }),
  });

  const raw = await response.text();
  if (!response.ok) throw new Error(`总结失败：${raw || response.status}`);

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('总结接口返回了无法解析的内容。');
  }

  const content = data?.choices?.[0]?.message?.content || data?.output_text || '';
  if (!content) throw new Error('总结接口返回成功，但没有拿到内容。');
  return content.trim();
}

async function summarizeWithOpenAICompatible(transcript) {
  return requestChatCompletion(buildSummaryPrompt(transcript));
}

async function recommendPodcasts(transcript, summary) {
  return requestChatCompletion(buildRecommendationPrompt(transcript, summary));
}

async function resolveAudioInput() {
  if (state.selectedFile) return state.selectedFile;
  const url = els.audioUrlInput.value.trim();
  if (!url) throw new Error('请先上传音频文件，或输入音频 URL。');
  log('正在下载远程音频...');
  return fetchAudioAsBlob(url);
}

async function handleTranscribe() {
  try {
    persistPreferences();
    setStatus('准备处理中...', '检查配置', 8);
    log('开始校验配置与输入。');
    const file = await resolveAudioInput();
    setStatus('音频已就绪，开始转录。', '转录中', 24);
    log(`已准备音频：${file.name}（${Math.round((file.size / 1024 / 1024) * 100) / 100} MB）`);

    const transcript = await transcribeWithOpenAICompatible(file);
    state.transcript = transcript;
    els.transcriptOutput.value = transcript;
    els.transcriptMeta.textContent = `${file.name} · ${transcript.length.toLocaleString('zh-CN')} 字符`;

    setStatus('转录完成，正在生成总结。', '总结中', 58);
    log('文字稿获取成功，开始调用大模型总结。');
    const summary = await summarizeWithOpenAICompatible(transcript);
    state.summary = summary;
    els.summaryOutput.value = summary;
    els.summaryMeta.textContent = `${summary.length.toLocaleString('zh-CN')} 字符`;

    setStatus('总结完成，正在生成播客推荐。', '推荐中', 82);
    log('开始基于音频主题生成相关播客推荐。');
    const recommendation = await recommendPodcasts(transcript, summary);
    state.recommendation = recommendation;
    els.recommendationOutput.value = recommendation;
    els.recommendationMeta.textContent = `${recommendation.length.toLocaleString('zh-CN')} 字符`;

    saveResult();
    setStatus('已完成文字稿、总结与推荐。', '完成', 100);
    log('本次任务完成，结果已写入 localStorage。');
    showToast('文字稿、总结和推荐已生成');
  } catch (error) {
    console.error(error);
    setStatus(error.message || '处理失败，请检查日志。', '失败', 100);
    log(error.message || '发生未知错误。');
    showToast(error.message || '处理失败，请检查配置与网络。');
  }
}

async function handleSummarizeOnly() {
  try {
    persistPreferences();
    const transcript = els.transcriptOutput.value.trim();
    if (!transcript) throw new Error('当前没有可用于总结的文字稿，请先完成转录。');

    setStatus('正在重新总结...', '总结中', 56);
    log('开始基于现有文字稿重新生成总结。');
    const summary = await summarizeWithOpenAICompatible(transcript);
    state.transcript = transcript;
    state.summary = summary;
    els.summaryOutput.value = summary;
    els.summaryMeta.textContent = `${summary.length.toLocaleString('zh-CN')} 字符`;

    setStatus('总结完成，正在刷新播客推荐。', '推荐中', 84);
    log('开始刷新相关播客推荐。');
    const recommendation = await recommendPodcasts(transcript, summary);
    state.recommendation = recommendation;
    els.recommendationOutput.value = recommendation;
    els.recommendationMeta.textContent = `${recommendation.length.toLocaleString('zh-CN')} 字符`;

    saveResult();
    setStatus('总结与推荐已更新。', '完成', 100);
    log('总结与推荐刷新完成。');
    showToast('总结与推荐已刷新');
  } catch (error) {
    console.error(error);
    setStatus(error.message || '总结失败。', '失败', 100);
    log(error.message || '总结失败。');
    showToast(error.message || '总结失败，请检查配置。');
  }
}

function handleSaveSettings() {
  const payload = {
    sttBaseUrl: els.sttBaseUrl.value.trim(),
    sttModel: els.sttModel.value.trim(),
    sttApiKey: els.sttApiKey.value.trim(),
    llmBaseUrl: els.llmBaseUrl.value.trim(),
    llmModel: els.llmModel.value.trim(),
    llmApiKey: els.llmApiKey.value.trim(),
  };
  saveSettings(payload);
  persistPreferences();
  log('API 设置已保存到浏览器本地。');
  showToast('设置已保存');
  closeSettings();
  setStatus('设置已保存，可以开始处理音频。', '就绪', 12);
}

function fillPresets() {
  applyPreset('openai_doubao');
}

function clearCache() {
  if (!window.confirm('确认清空本地设置和缓存结果吗？')) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(RESULT_KEY);
  localStorage.removeItem(PREFS_KEY);
  state.selectedFile = null;
  state.transcript = '';
  state.summary = '';
  state.recommendation = '';
  els.audioFileInput.value = '';
  els.audioUrlInput.value = '';
  els.transcriptOutput.value = '';
  els.summaryOutput.value = '';
  els.recommendationOutput.value = '';
  els.transcriptionLanguage.value = '';
  els.summaryStyle.value = 'balanced';
  els.fileMeta.textContent = '当前未选择文件';
  els.transcriptMeta.textContent = '暂无结果';
  els.summaryMeta.textContent = '暂无结果';
  els.recommendationMeta.textContent = '暂无结果';
  refreshStorageState();
  setStatus('缓存已清空。', '待开始', 0);
  log('已清空 localStorage 中的设置和结果。');
  showToast('本地缓存已清空');
}

function bindEvents() {
  els.openSettingsBtn.addEventListener('click', openSettings);
  els.closeSettingsBtn.addEventListener('click', closeSettings);
  els.settingsModal.addEventListener('click', (event) => {
    if (event.target === els.settingsModal || event.target.classList.contains('modal-backdrop')) {
      closeSettings();
    }
  });
  els.saveSettingsBtn.addEventListener('click', handleSaveSettings);
  els.fillPresetBtn.addEventListener('click', fillPresets);
  els.clearCacheBtn.addEventListener('click', clearCache);
  els.transcribeBtn.addEventListener('click', handleTranscribe);
  els.summarizeBtn.addEventListener('click', handleSummarizeOnly);
  els.transcriptionLanguage.addEventListener('change', persistPreferences);
  els.summaryStyle.addEventListener('change', persistPreferences);
  els.audioUrlInput.addEventListener('change', persistPreferences);

  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => applyPreset(button.dataset.preset));
  });

  els.audioFileInput.addEventListener('change', (event) => {
    const [file] = event.target.files || [];
    state.selectedFile = file || null;
    if (file) {
      const sizeText = `${Math.round((file.size / 1024 / 1024) * 100) / 100} MB`;
      els.fileMeta.textContent = `已选择：${file.name} · ${sizeText}`;
      log(`已选择本地音频文件：${file.name}`);
      setStatus('音频文件已选择，等待开始。', '已选文件', 10);
      showToast('音频文件已就绪');
    } else {
      els.fileMeta.textContent = '当前未选择文件';
    }
  });

  document.querySelectorAll('[data-copy-target]').forEach((button) => {
    button.addEventListener('click', () => copyText(button.dataset.copyTarget));
  });

  document.querySelectorAll('[data-download-target]').forEach((button) => {
    button.addEventListener('click', () => downloadText(button.dataset.downloadTarget));
  });
}

function init() {
  bindEvents();
  refreshStorageState();
  populatePreferencesForm();
  renderCachedResult();
  populateSettingsForm();
  log('页面已加载，等待你开始。');
}

init();
