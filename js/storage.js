  function formatStorageBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderStoragePersistenceStatus() {
    const status = document.getElementById('storage-persistence-status');
    const details = document.getElementById('storage-persistence-details');
    const button = document.getElementById('storage-persistence-request-btn');
    const state = window.storagePersistenceState;
    if (!status || !details || !button || !state) return;

    status.className = 'storage-persistence-status';
    button.disabled = state.checking;
    button.textContent = state.checking ? '확인 중...' : '다시 요청';

    if (state.checking) {
      status.classList.add('is-checking');
      status.textContent = '영속 저장 상태 확인 중';
      details.textContent = 'Safari가 웹앱 데이터를 보존할 수 있는지 확인하고 있습니다.';
      return;
    }

    if (!state.supported) {
      status.classList.add('is-unavailable');
      status.textContent = '영속 저장 요청 미지원';
      details.textContent = '이 브라우저는 영속 저장 승인을 지원하지 않습니다. 정기 ZIP 백업을 사용하세요.';
      return;
    }

    if (state.error) {
      status.classList.add('is-unavailable');
      status.textContent = '영속 저장 확인 실패';
      details.textContent = '브라우저가 영속 저장 상태를 확인하지 못했습니다. 다시 요청한 뒤에도 실패하면 정기 ZIP 백업을 유지하세요.';
      return;
    }

    if (state.persisted) {
      status.classList.add('is-persisted');
      status.textContent = '영속 저장 승인됨';
      details.textContent = '브라우저가 저장 공간 부족 등으로 웹앱 데이터를 자동 회수하는 경우의 일부로부터 보호합니다.';
    } else {
      status.classList.add('is-not-persisted');
      status.textContent = '영속 저장 승인 안 됨';
      details.textContent = 'Safari가 요청을 거부했습니다. 자주 사용하거나 홈 화면 웹앱으로 실행한 뒤 다시 요청하고 ZIP 백업을 유지하세요.';
    }

    const usageText = formatStorageBytes(state.usage);
    const quotaText = formatStorageBytes(state.quota);
    if (usageText && quotaText) {
      details.textContent += ` 현재 사용량 ${usageText} / ${quotaText}.`;
    }
  }

  window.storagePersistenceState = {
    checking: true,
    supported: false,
    persisted: false,
    usage: null,
    quota: null,
    error: '',
  };

  async function requestPersistentStorage(options = {}) {
    const state = window.storagePersistenceState;
    const notify = options.notify === true;
    const storageManager = navigator.storage;
    const supported = !!storageManager
      && typeof storageManager.persisted === 'function'
      && typeof storageManager.persist === 'function';

    state.checking = true;
    state.supported = supported;
    state.error = '';
    renderStoragePersistenceStatus();

    if (!supported) {
      state.checking = false;
      renderStoragePersistenceStatus();
      if (notify) showToast('이 브라우저는 영속 저장 요청을 지원하지 않습니다', 'warning');
      return false;
    }

    try {
      let persisted = await storageManager.persisted();
      if (!persisted) persisted = await storageManager.persist();
      state.persisted = persisted === true;

      if (typeof storageManager.estimate === 'function') {
        try {
          const estimate = await storageManager.estimate();
          state.usage = Number.isFinite(estimate.usage) ? estimate.usage : null;
          state.quota = Number.isFinite(estimate.quota) ? estimate.quota : null;
        } catch (error) {
          console.warn('[Storage] 저장 용량 조회 실패:', error);
        }
      }

      if (notify) {
        showToast(
          state.persisted ? '브라우저 영속 저장이 승인되었습니다' : '영속 저장 요청이 거부되었습니다. 정기 백업을 유지하세요',
          state.persisted ? 'success' : 'warning'
        );
      }
    } catch (error) {
      state.persisted = false;
      state.error = error?.message || String(error);
      if (notify) showToast('영속 저장 상태를 확인하지 못했습니다', 'danger');
      console.error('[Storage] 영속 저장 요청 실패:', error);
    }

    state.checking = false;
    renderStoragePersistenceStatus();
    return state.persisted;
  }

  window.requestPersistentStorage = requestPersistentStorage;
  window.renderStoragePersistenceStatus = renderStoragePersistenceStatus;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const loaded = raw ? JSON.parse(raw) : [];
      prompts = loaded.map(normalizePrompt).filter(Boolean);
      synchronizeGlobalAssetIrps(prompts);
    } catch { prompts = []; }

    try {
      const rawComposed = localStorage.getItem(COMPOSED_STORAGE_KEY);
      const loadedComposed = rawComposed ? JSON.parse(rawComposed) : [];
      const composedSourceById = new Map(
        (Array.isArray(loadedComposed) ? loadedComposed : [])
          .filter(item => item?.id)
          .map(item => [String(item.id), item])
      );
      composedPrompts = (Array.isArray(loadedComposed) ? loadedComposed : [])
        .map(item => normalizeComposedPrompt(item, composedSourceById))
        .filter(Boolean);
    } catch { composedPrompts = []; }

    try {
      const rawCustomCombos = localStorage.getItem(CUSTOM_COMBO_STORAGE_KEY);
      const loadedCustomCombos = rawCustomCombos ? JSON.parse(rawCustomCombos) : [];
      customCombos = Array.isArray(loadedCustomCombos) ? loadedCustomCombos.filter(item => item && item.id).map(normalizeCustomCombo) : [];
    } catch { customCombos = []; }

    try {
      const rawHidden = localStorage.getItem(HIDDEN_MAIN_CATEGORIES_KEY);
      const loadedHidden = rawHidden ? JSON.parse(rawHidden) : [];
      hiddenMainCategories = new Set(Array.isArray(loadedHidden) ? loadedHidden.filter(Boolean) : []);
    } catch { hiddenMainCategories = new Set(); }

    try {
      const rawCategoryConfig = localStorage.getItem(CATEGORY_CONFIG_KEY);
      const parsed = rawCategoryConfig ? JSON.parse(rawCategoryConfig) : null;
      if (parsed && typeof parsed === 'object') {
        const mainOrder = Array.isArray(parsed.mainOrder) ? parsed.mainOrder.filter(Boolean) : [];
        const mains = parsed.mains && typeof parsed.mains === 'object' ? parsed.mains : {};
        categoryConfig = createDefaultCategoryConfig();
        categoryConfig.mainOrder = uniqueInOrder(mainOrder);
        Object.entries(mains).forEach(([key, value]) => {
          if (!key || !value || typeof value !== 'object') return;
          categoryConfig.mains[key] = {
            hiddenByDefault: !!value.hiddenByDefault,
            isPrivate: !!value.isPrivate,
            emoji: typeof value.emoji === 'string' ? value.emoji.trim() : '',
            subOrder: uniqueInOrder(Array.isArray(value.subOrder) ? value.subOrder.filter(Boolean) : []),
            subSettings: Object.fromEntries(
              Object.entries((value.subSettings && typeof value.subSettings === 'object') ? value.subSettings : {}).map(([subKey, subValue]) => [subKey, { ...(subValue || {}) }])
            ),
          };
        });
      } else {
        categoryConfig = createDefaultCategoryConfig();
      }
    } catch {
      categoryConfig = createDefaultCategoryConfig();
    }

    try {
      const rawComposedCategoryConfig = localStorage.getItem(COMPOSED_CATEGORY_CONFIG_KEY);
      const parsed = rawComposedCategoryConfig ? JSON.parse(rawComposedCategoryConfig) : null;
      if (parsed && typeof parsed === 'object') {
        const mains = parsed.mains && typeof parsed.mains === 'object' ? parsed.mains : {};
        composedCategoryConfig = createDefaultComposedCategoryConfig();
        Object.entries(mains).forEach(([key, value]) => {
          if (!key || !value || typeof value !== 'object') return;
          composedCategoryConfig.mains[key] = {
            editOnly: !!value.editOnly,
            isPrivate: !!value.isPrivate,
            emoji: typeof value.emoji === 'string' ? value.emoji.trim() : '',
            subSettings: Object.fromEntries(
              Object.entries((value.subSettings && typeof value.subSettings === 'object') ? value.subSettings : {}).map(([subKey, subValue]) => [subKey, { ...(subValue || {}) }])
            ),
          };
        });
      } else {
        composedCategoryConfig = createDefaultComposedCategoryConfig();
      }
    } catch {
      composedCategoryConfig = createDefaultComposedCategoryConfig();
    }

    try {
      const rawTagLayouts = localStorage.getItem(TAG_LAYOUT_STORAGE_KEY);
      const parsed = rawTagLayouts ? JSON.parse(rawTagLayouts) : {};
      promptTagLayouts = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      promptTagLayouts = {};
    }

    applyPromptDescriptionRules();
    ensureCategoryConfigConsistency();
    prompts = prompts.map(prompt => isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)
      ? prompt
      : { ...prompt, additionalInfo: {} });
    ensureComposedCategoryConfigConsistency();
    normalizeComposedPromptItemOrder();
    applyCategoryPrivacyRules();

  }

  function save() {
    synchronizeGlobalAssetIrps(prompts);
    const promptPayload = prompts.map(cleanPrompt);
    const composedPayload = composedPrompts.map(item => {
      const items = Array.isArray(item.items) ? sortPromptsByCategoryOrder(item.items) : [];
      return {
        id: item.id,
        mainCategory: item.mainCategory,
        subCategory: item.subCategory,
        isPrivate: !!item.isPrivate,
        category: item.category,
        items: items.map(cleanPrompt),
        content: items.map(prompt => prompt.content).join(', '),
        imageId: item.imageId || '',
        imageData: !item.imageId && item.imageData ? item.imageData : '',
        imageName: item.imageName || '',
        portraitImageId: item.portraitImageId || '',
        portraitImageData: !item.portraitImageId && item.portraitImageData ? item.portraitImageData : '',
        portraitImageName: item.portraitImageName || '',
        beforeImageId: item.beforeImageId || '',
        beforeImageData: !item.beforeImageId && item.beforeImageData ? item.beforeImageData : '',
        beforeImageName: item.beforeImageName || '',
        beforePortraitImageId: item.beforePortraitImageId || '',
        beforePortraitImageData: !item.beforePortraitImageId && item.beforePortraitImageData ? item.beforePortraitImageData : '',
        beforePortraitImageName: item.beforePortraitImageName || '',
      };
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(promptPayload));
    localStorage.setItem(COMPOSED_STORAGE_KEY, JSON.stringify(composedPayload));
    localStorage.setItem(CUSTOM_COMBO_STORAGE_KEY, JSON.stringify(customCombos.map(cleanCustomCombo)));
    localStorage.setItem(HIDDEN_MAIN_CATEGORIES_KEY, JSON.stringify([...hiddenMainCategories]));
    localStorage.setItem(CATEGORY_CONFIG_KEY, JSON.stringify(categoryConfig));
    localStorage.setItem(COMPOSED_CATEGORY_CONFIG_KEY, JSON.stringify(composedCategoryConfig));
    localStorage.setItem(TAG_LAYOUT_STORAGE_KEY, JSON.stringify(promptTagLayouts));
  }

  function getSettingsPayload() {
    return {
      tapComposeMode,
      previewTransitionMode,
      isCoreCategoryWideCardEnabled,
      isLargeItemGridEnabled,
      isExportMetadataSanitizationEnabled,
      assetGridColumns,
      assetGridColumnsPortrait,
      assetGridColumnsLandscape,
      assetImageOrientation,
      assetWorkspaceTitle,
      showMissingAssetVersions,
      includeRestrictedAssetConcepts,
      isAssetGridMediaPlaybackEnabled,
      isAssetMediaMuted,
      assetMediaPlaybackMode,
      additionalInfoFields: normalizeAdditionalInfoFields(additionalInfoFields),
      additionalInfoRevealMode: additionalInfoRevealMode === 'item' ? 'item' : 'all',
    };
  }

  function saveSettings() {
    const payload = getSettingsPayload();
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    localStorage.setItem(TAP_COMPOSE_MODE_KEY, payload.tapComposeMode);
    localStorage.removeItem('prompt_repo_preview_render_mode_v1');
    localStorage.removeItem('prompt_repo_view_orientation_v1');
    localStorage.removeItem('prompt_repo_prompt_preview_size_level_v1');
    localStorage.removeItem('prompt_repo_preview_animation_v1');
    localStorage.setItem(PREVIEW_TRANSITION_MODE_KEY, payload.previewTransitionMode);
    localStorage.setItem(CORE_CATEGORY_WIDE_CARD_KEY, payload.isCoreCategoryWideCardEnabled ? '1' : '0');
    localStorage.setItem(LARGE_ITEM_GRID_KEY, payload.isLargeItemGridEnabled ? '1' : '0');
    localStorage.setItem(EXPORT_METADATA_SANITIZATION_KEY, payload.isExportMetadataSanitizationEnabled ? '1' : '0');
    localStorage.removeItem(PRIVATE_STEALTH_MODE_KEY);
  }

  function loadSettings() {
    let storedSettings = null;
    try {
      const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      storedSettings = rawSettings ? JSON.parse(rawSettings) : null;
    } catch {
      storedSettings = null;
    }

    setTapComposeMode(storedSettings?.tapComposeMode ?? localStorage.getItem(TAP_COMPOSE_MODE_KEY));
    setPreviewTransitionMode(storedSettings?.previewTransitionMode ?? localStorage.getItem(PREVIEW_TRANSITION_MODE_KEY) ?? 'scale');
    setCoreCategoryWideCard(storedSettings?.isCoreCategoryWideCardEnabled ?? localStorage.getItem(CORE_CATEGORY_WIDE_CARD_KEY));
    setLargeItemGrid(storedSettings?.isLargeItemGridEnabled ?? localStorage.getItem(LARGE_ITEM_GRID_KEY));
    // 보안 모드는 세션 전용: 앱을 새로 시작하면 항상 잠금(프라이빗-온) 상태로 시작한다.
    setPrivateStealthMode(true);
    isExportMetadataSanitizationEnabled = storedSettings?.isExportMetadataSanitizationEnabled
      ?? localStorage.getItem(EXPORT_METADATA_SANITIZATION_KEY) !== '0';
    const legacyAssetGridColumns = normalizeAssetGridColumns(storedSettings?.assetGridColumns ?? 5);
    assetGridColumnsPortrait = normalizeAssetGridColumns(storedSettings?.assetGridColumnsPortrait ?? legacyAssetGridColumns);
    assetGridColumnsLandscape = normalizeAssetGridColumns(storedSettings?.assetGridColumnsLandscape ?? legacyAssetGridColumns);
    assetGridColumns = assetGridColumnsPortrait;
    renderAssetGridSettings();
    setAssetImageOrientation(storedSettings?.assetImageOrientation ?? 'portrait');
    setAssetWorkspaceTitle(storedSettings?.assetWorkspaceTitle ?? '');
    setShowMissingAssetVersions(storedSettings?.showMissingAssetVersions ?? false);
    setIncludeRestrictedAssetConcepts(storedSettings?.includeRestrictedAssetConcepts);
    setAssetGridMediaPlayback(storedSettings?.isAssetGridMediaPlaybackEnabled, { persist: false });
    setAssetMediaMuted(storedSettings?.isAssetMediaMuted ?? false);
    setAssetMediaPlaybackMode(storedSettings?.assetMediaPlaybackMode ?? (
      storedSettings?.isAssetMediaLoopEnabled ? 'repeat' : 'single'
    ));
    additionalInfoFields = normalizeAdditionalInfoFields(storedSettings?.additionalInfoFields);
    additionalInfoRevealMode = storedSettings?.additionalInfoRevealMode === 'item' ? 'item' : 'all';
    saveSettings();
  }

