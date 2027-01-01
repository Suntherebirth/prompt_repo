  function normalizePreviewTransitionMode(value) {
    if (value === 'fade') return 'fade';
    if (value === 'cut') return 'cut';
    return 'scale';
  }

  function randomizePromptCardOrder() {
    const ids = prompts.map(prompt => String(prompt.id));
    for (let index = ids.length - 1; index > 0; index -= 1) {
      const nextIndex = Math.floor(Math.random() * (index + 1));
      [ids[index], ids[nextIndex]] = [ids[nextIndex], ids[index]];
    }
    randomPromptSortIds = ids;
    activePromptTagSort = 'random';
    shouldAnimatePromptTagSort = true;
    renderAssetManagement();
    renderPromptDescriptionPreview();
    renderLibraryHeader();
    showToast('무작위!');
  }

  function getPreviewTransitionModeLabel(mode) {
    if (mode === 'fade') return '페이드 인/아웃';
    if (mode === 'cut') return '컷 전환';
    return '스케일 업';
  }

  function getPreviewTransitionModeText(mode) {
    if (mode === 'fade') return '페이드 인/아웃';
    if (mode === 'cut') return '컷 전환';
    return '스케일 업';
  }

  function renderPreviewTransitionMode() {
    document.querySelectorAll('[data-preview-transition-mode]').forEach(button => {
      const mode = button.getAttribute('data-preview-transition-mode');
      const isActive = previewTransitionMode === mode;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      button.title = isActive ? `현재 전환 효과: ${getPreviewTransitionModeLabel(mode)}` : `전환 효과를 ${getPreviewTransitionModeLabel(mode)}로 변경`;
    });

    document.querySelectorAll('.prompt-description-preview').forEach((preview) => {
      preview.classList.toggle('preview-transition-mode-scale', previewTransitionMode === 'scale');
      preview.classList.toggle('preview-transition-mode-fade', previewTransitionMode === 'fade');
      preview.classList.toggle('preview-transition-mode-cut', previewTransitionMode === 'cut');
    });
  }

  function renderTapComposeToggle() {
    const btn = document.getElementById('tap-compose-toggle-btn');
    if (!btn) return;
    btn.classList.toggle('active', tapComposeMode !== PROMPT_ADD_MODE.SWIPE);
    if (tapComposeMode === PROMPT_ADD_MODE.TAP) {
      btn.textContent = '터치로 추가';
      btn.title = '한 번 탭하면 조합에 바로 추가됩니다';
      return;
    }
    if (tapComposeMode === PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW) {
      btn.textContent = '두번 터치로 추가';
      btn.title = '첫 탭은 미리보기, 같은 항목을 한 번 더 탭하면 조합에 추가됩니다';
      return;
    }
    btn.textContent = '밀어서 추가';
    btn.title = '한 번 탭하면 미리보기만 되고, 오른쪽 스와이프로 조합에 추가됩니다';
  }

  function renderSettingsDrawer() {
    const drawer = document.getElementById('settings-drawer');
    const trigger = document.getElementById('settings-trigger-btn');
    const title = document.getElementById('settings-drawer-title');
    const workspaceView = document.getElementById('workspace-settings-view');
    const assetView = document.getElementById('asset-settings-view');
    if (!drawer || !trigger) return;
    const isAssetSettings = leftPanelTab === 'asset';
    if (title) title.textContent = isAssetSettings ? `${getAssetWorkspaceTitle()} 설정` : '설정';
    if (workspaceView) workspaceView.hidden = isAssetSettings;
    if (assetView) assetView.hidden = !isAssetSettings;
    if (isAssetSettings && isSettingsDrawerOpen) {
      renderAssetSettingsEditSelect();
      renderAssetMediaPlaybackSettings();
      renderAssetWorkspaceTitleSetting();
      renderAdditionalInfoRevealSetting();
    }
    drawer.classList.toggle('is-asset-settings', isAssetSettings);
    drawer.classList.toggle('open', isSettingsDrawerOpen);
    trigger.classList.toggle('active', isSettingsDrawerOpen);
    trigger.setAttribute('aria-expanded', isSettingsDrawerOpen ? 'true' : 'false');
    trigger.title = isSettingsDrawerOpen ? '설정 닫기' : '설정 열기';
  }

  function normalizeAssetWorkspaceTitle(value) {
    return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  }

  function getAssetWorkspaceTitle() {
    return assetWorkspaceTitle || '에셋 관리';
  }

  function renderAssetWorkspaceTitleSetting() {
    const input = document.getElementById('asset-workspace-title-input');
    if (input && document.activeElement !== input) input.value = assetWorkspaceTitle;
  }

  function renderAdditionalInfoRevealSetting() {
    document.querySelectorAll('[data-additional-info-reveal-mode]').forEach(button => {
      const isActive = button.dataset.additionalInfoRevealMode === additionalInfoRevealMode;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function setAdditionalInfoRevealMode(mode, options = {}) {
    additionalInfoRevealMode = mode === 'item' ? 'item' : 'all';
    saveSettings();
    renderAdditionalInfoRevealSetting();
    if (leftPanelTab === 'asset' && activeAssetPromptId) renderAssetManagement();
    if (options.notify) {
      showToast(additionalInfoRevealMode === 'item' ? '항목별 비공개 정보 공개로 변경했습니다' : '한 번에 공개로 변경했습니다');
    }
  }

  function setAssetWorkspaceTitle(value, options = {}) {
    assetWorkspaceTitle = normalizeAssetWorkspaceTitle(value);
    renderAssetWorkspaceTitleSetting();
    saveSettings();
    renderLibraryHeader();
    const title = document.getElementById('settings-drawer-title');
    if (title && leftPanelTab === 'asset') title.textContent = `${getAssetWorkspaceTitle()} 설정`;
    const assetView = document.getElementById('asset-management-view');
    if (assetView) assetView.setAttribute('aria-label', getAssetWorkspaceTitle());
    if (options.notify) {
      showToast(assetWorkspaceTitle ? `탭 이름을 "${assetWorkspaceTitle}"(으)로 변경했습니다` : '탭 이름을 에셋 관리로 되돌렸습니다');
    }
  }

  function normalizeTapComposeMode(value) {
    if (value === true || value === '1') return PROMPT_ADD_MODE.TAP;
    if (value === false || value === '0' || value === null || value === undefined || value === '') return PROMPT_ADD_MODE.SWIPE;
    if (value === PROMPT_ADD_MODE.SWIPE || value === PROMPT_ADD_MODE.TAP || value === PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW) {
      return value;
    }
    return PROMPT_ADD_MODE.SWIPE;
  }

  function isSwipeComposeMode() {
    return tapComposeMode === PROMPT_ADD_MODE.SWIPE;
  }

  function isDoubleTapTouchCooldownActive() {
    return Date.now() < doubleTapTouchLockUntil;
  }

  function activateDoubleTapTouchCooldown() {
    doubleTapTouchLockUntil = Date.now() + DOUBLE_TAP_ADD_TOUCH_COOLDOWN_MS;
  }

  function setTapComposeMode(mode, options = {}) {
    tapComposeMode = normalizeTapComposeMode(mode);
    saveSettings();
    renderTapComposeToggle();
    render();
    if (options.notify) {
      if (tapComposeMode === PROMPT_ADD_MODE.TAP) {
        showToast('터치로 추가 모드가 켜졌습니다');
      } else if (tapComposeMode === PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW) {
        showToast('두번 터치로 추가 모드가 켜졌습니다');
      } else {
        showToast('밀어서 추가 모드가 켜졌습니다');
      }
    }
  }

  function toggleTapComposeMode() {
    const nextMode = tapComposeMode === PROMPT_ADD_MODE.SWIPE
      ? PROMPT_ADD_MODE.TAP
      : tapComposeMode === PROMPT_ADD_MODE.TAP
        ? PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW
        : PROMPT_ADD_MODE.SWIPE;
    setTapComposeMode(nextMode, { notify: true });
  }

  async function openImageViewer(options = {}) {
    let gallery = Array.isArray(options.gallery) && options.gallery.length > 0
      ? options.gallery
      : (
        leftPanelTab === 'combo' && isCustomComboTabOpen && !activeComposedPreviewId
          ? await getCustomComboFlowGallery()
          : (leftPanelTab === 'combo' ? getActiveComposedPreviewImage() : getActivePromptPreviewImage())
      );

    gallery = gallery.filter(Boolean);
    if (!gallery.length) return;
    const desiredIndex = Number.isInteger(options.index) ? options.index : 0;
    const safeIndex = Math.min(Math.max(desiredIndex, 0), gallery.length - 1);
    activeImageViewer = {
      ...gallery[safeIndex],
      gallery,
      index: safeIndex,
    };
    imageViewerLastGestureAt = 0;
    renderImageViewer();
  }

  function closeImageViewer() {
    if (imageViewerMediaTimer) window.clearTimeout(imageViewerMediaTimer);
    imageViewerMediaTimer = null;
    activeImageViewer = null;
    imageViewerLastGestureAt = 0;
    renderImageViewer();
  }

  function handleImageViewerBackdrop(e) {
    if (e.target.id === 'image-viewer-modal' || e.target.classList?.contains('image-viewer-stage')) {
      closeImageViewer();
    }
  }

  function normalizeCoreCategoryWideCard(value) {
    if (value === true || value === '1' || value === 1) return true;
    return false;
  }

  function normalizeLargeItemGrid(value) {
    if (value === true || value === '1' || value === 1) return true;
    return false;
  }

  function normalizePrivateStealthMode(value) {
    if (value === true || value === '1' || value === 1) return true;
    return false;
  }

  function renderCoreCategoryWideCardToggle() {
    const btn = document.getElementById('core-category-wide-card-toggle-btn');
    if (!btn) return;
    btn.classList.toggle('active', isCoreCategoryWideCardEnabled);
    btn.setAttribute('aria-pressed', isCoreCategoryWideCardEnabled ? 'true' : 'false');
    btn.textContent = isCoreCategoryWideCardEnabled ? '가로 카드 켜짐' : '가로 카드 꺼짐';
  }

  function renderLargeItemGridToggle() {
    const button = document.getElementById('large-item-grid-toggle-btn');
    document.body.classList.toggle('large-item-grid-mode', isLargeItemGridEnabled);
    if (!button) return;
    button.classList.toggle('active', isLargeItemGridEnabled);
    button.setAttribute('aria-pressed', isLargeItemGridEnabled ? 'true' : 'false');
    button.textContent = isLargeItemGridEnabled ? '2열 크게 보기 켜짐' : '3열 기본 보기';
  }

  function renderExportMetadataSanitizationToggle() {
    const button = document.getElementById('export-metadata-sanitization-toggle-btn');
    if (!button) return;
    button.classList.toggle('active', isExportMetadataSanitizationEnabled);
    button.setAttribute('aria-pressed', isExportMetadataSanitizationEnabled ? 'true' : 'false');
    button.textContent = isExportMetadataSanitizationEnabled ? 'C2PA/XMP 제거 켜짐' : 'C2PA/XMP 제거 꺼짐';
  }

  function renderPrivateStealthModeToggle() {
    const button = document.getElementById('private-stealth-mode-toggle-btn');
    if (!button) return;
    button.classList.toggle('active', isPrivateStealthMode);
    button.setAttribute('aria-pressed', isPrivateStealthMode ? 'true' : 'false');
    button.textContent = isPrivateStealthMode ? '프라이빗-온 모드 ON' : '프라이빗-온 모드 OFF';
  }

  function setPrivateStealthMode(enabled, options = {}) {
    const revealFeedbackDurationMs = 2000;
    isPrivateStealthMode = normalizePrivateStealthMode(enabled);
    if (isPrivateStealthMode && activeAssetVariantId !== 'base') {
      const activeVariantIsPrivate = prompts.some(prompt => (
        prompt.variants || []
      ).some(variant => variant.id === activeAssetVariantId && variant.isPrivate));
      if (activeVariantIsPrivate) activeAssetVariantId = 'base';
    }
    applyPrivateStealthModeSanitization();
    saveSettings();
    renderPrivateStealthModeToggle();
    render();
    if (!isPrivateStealthMode && options.animateUnlockEffect === true) {
      showSecretUnlockEffect();
    }
    if (options.notify) {
      showToast(isPrivateStealthMode
        ? '프라이빗-온 모드: 프라이빗 항목을 숨겼습니다'
        : '프라이빗 컨텐츠들이 표시됩니다.',
      isPrivateStealthMode ? undefined : 'secret-premium',
      isPrivateStealthMode ? undefined : { placement: 'unlock-below', durationMs: revealFeedbackDurationMs });
    }
  }

  function showSecretUnlockEffect() {
    const effect = document.getElementById('secret-unlock-effect');
    if (!effect) return;
    if (effect._hideTimer) window.clearTimeout(effect._hideTimer);
    effect.classList.remove('show');
    void effect.offsetWidth;
    effect.classList.add('show');
    effect._hideTimer = window.setTimeout(() => {
      effect.classList.remove('show');
      effect._hideTimer = null;
    }, 2000);
  }

  function togglePrivateStealthMode() {
    setPrivateStealthMode(!isPrivateStealthMode, { notify: true, animateUnlockEffect: true });
  }

  function armPrivateStealthEntryStage1() {
    isPrivateStealthEntryStage1Armed = true;
    const indicator = document.getElementById('private-entry-stage1-indicator');
    if (!indicator) return;
    if (indicator._hideTimer) window.clearTimeout(indicator._hideTimer);
    indicator.classList.add('show');
    indicator._hideTimer = window.setTimeout(() => {
      indicator.classList.remove('show');
      indicator._hideTimer = null;
    }, 420);
  }

  function disarmPrivateStealthEntryStage1() {
    isPrivateStealthEntryStage1Armed = false;
  }

  function togglePrivateStealthModeBySecretGesture() {
    setPrivateStealthMode(!isPrivateStealthMode, { notify: true, animateUnlockEffect: true });
  }

  function bindPrivateStealthModeSecretEntry() {
    const stage1Hotspot = document.getElementById('workspace-sort-toggle');
    const settingsTitle = document.getElementById('settings-drawer-title');
    const settingsTrigger = document.getElementById('settings-trigger-btn');
    let sortSwipe = null;
    stage1Hotspot?.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      sortSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stage1Hotspot.setPointerCapture?.(event.pointerId);
    });
    stage1Hotspot?.addEventListener('pointermove', event => {
      if (!sortSwipe || sortSwipe.id !== event.pointerId) return;
      if (event.clientY - sortSwipe.y > 8
        && Math.abs(event.clientY - sortSwipe.y) > Math.abs(event.clientX - sortSwipe.x)) {
        event.preventDefault();
      }
    });
    stage1Hotspot?.addEventListener('pointerup', event => {
      if (!sortSwipe || sortSwipe.id !== event.pointerId) return;
      const deltaX = event.clientX - sortSwipe.x;
      const deltaY = event.clientY - sortSwipe.y;
      sortSwipe = null;
      if (stage1Hotspot.hasPointerCapture?.(event.pointerId)) {
        stage1Hotspot.releasePointerCapture(event.pointerId);
      }
      if (deltaY < 48 || Math.abs(deltaY) <= Math.abs(deltaX) * 1.25) return;
      stage1Hotspot.dataset.suppressClickUntil = String(Date.now() + 500);
      randomizePromptCardOrder();
    });
    stage1Hotspot?.addEventListener('pointercancel', () => {
      sortSwipe = null;
    });

    const bindLongPress = (element, canActivate, onActivate) => {
      if (!element) return;
      let pressTimer = null;
      let pointerId = null;
      let startX = 0;
      let startY = 0;

      const clearPressTimer = () => {
        if (pressTimer) window.clearTimeout(pressTimer);
        pressTimer = null;
        pointerId = null;
      };

      element.addEventListener('pointerdown', (event) => {
        if (!canActivate()) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        pressTimer = window.setTimeout(() => {
          element.dataset.suppressClickUntil = String(Date.now() + 500);
          onActivate();
          clearPressTimer();
        }, LONG_PRESS_DURATION_MS);
      });

      element.addEventListener('pointermove', (event) => {
        if (!pressTimer || pointerId !== event.pointerId) return;
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_TOLERANCE_PX) clearPressTimer();
      });

      element.addEventListener('pointerup', clearPressTimer);
      element.addEventListener('pointercancel', clearPressTimer);
      element.addEventListener('click', (event) => {
        if (Date.now() >= Number(element.dataset.suppressClickUntil || 0)) return;
        event.preventDefault();
        event.stopPropagation();
      }, true);
    };

    bindLongPress(stage1Hotspot, () => true, () => {
      armPrivateStealthEntryStage1();
    });

    const activateSecret = () => {
      disarmPrivateStealthEntryStage1();
      togglePrivateStealthModeBySecretGesture();
    };

    bindLongPress(settingsTrigger, () => isPrivateStealthEntryStage1Armed, activateSecret);
    bindLongPress(settingsTitle, () => (
      !!document.getElementById('settings-drawer')?.classList.contains('open')
      && !!isPrivateStealthEntryStage1Armed
    ), activateSecret);
  }

  function setExportMetadataSanitizationEnabled(enabled, options = {}) {
    isExportMetadataSanitizationEnabled = enabled === true || enabled === '1' || enabled === 1;
    saveSettings();
    renderExportMetadataSanitizationToggle();
    if (options.notify) showToast(isExportMetadataSanitizationEnabled ? 'ZIP 내보내기 시 C2PA/XMP를 제거합니다' : 'ZIP 내보내기 시 원본 메타데이터를 유지합니다');
  }

  function toggleExportMetadataSanitization() {
    setExportMetadataSanitizationEnabled(!isExportMetadataSanitizationEnabled, { notify: true });
  }

  function setLargeItemGrid(enabled, options = {}) {
    isLargeItemGridEnabled = normalizeLargeItemGrid(enabled);
    saveSettings();
    renderLargeItemGridToggle();
    renderPromptDescriptionPreview();
    renderComposedDescriptionPreview();
    if (options.notify) {
      showToast(isLargeItemGridEnabled ? '아이템 그리드를 2열로 크게 표시합니다' : '아이템 그리드를 3열 기본으로 표시합니다');
    }
  }

  function toggleLargeItemGrid() {
    setLargeItemGrid(!isLargeItemGridEnabled, { notify: true });
  }

  function setCoreCategoryWideCard(enabled, options = {}) {
    isCoreCategoryWideCardEnabled = normalizeCoreCategoryWideCard(enabled);
    saveSettings();
    renderCoreCategoryWideCardToggle();
    renderPromptDescriptionPreview();
    if (options.notify) {
      showToast(isCoreCategoryWideCardEnabled ? '핵심 분류 가로 카드가 켜졌습니다' : '핵심 분류 가로 카드가 꺼졌습니다');
    }
  }

  function toggleCoreCategoryWideCard() {
    setCoreCategoryWideCard(!isCoreCategoryWideCardEnabled, { notify: true });
  }

  function setPreviewTransitionMode(mode, options = {}) {
    previewTransitionMode = normalizePreviewTransitionMode(mode);
    saveSettings();
    renderPreviewTransitionMode();
    // 같은 이미지를 보고 있는 상태에서도 전환 효과 변경이 체감되도록 다음 렌더에서 재진입 애니메이션을 강제한다.
    lastRenderedPromptPreviewImageKey = '';
    lastRenderedComposedPreviewImageKey = '';
    renderPromptDescriptionPreview();
    renderComposedDescriptionPreview();
    if (options.notify) {
      showToast(`이미지 전환 효과를 ${getPreviewTransitionModeText(previewTransitionMode)}로 변경했습니다`);
    }
  }

  function openSettingsDrawer() {
    isSettingsDrawerOpen = true;
    renderSettingsDrawer();
  }

  function closeSettingsDrawer() {
    isSettingsDrawerOpen = false;
    renderSettingsDrawer();
  }

  function toggleSettingsDrawer() {
    isSettingsDrawerOpen = !isSettingsDrawerOpen;
    renderSettingsDrawer();
  }

  function normalizeAssetGridColumns(value) {
    const columns = Number.parseInt(value, 10);
    return Number.isInteger(columns) && columns >= 1 && columns <= 6 ? columns : 5;
  }

  function renderAssetGridSettings() {
    assetGridColumns = assetImageOrientation === 'landscape' ? assetGridColumnsLandscape : assetGridColumnsPortrait;
    document.documentElement.style.setProperty('--asset-grid-columns', String(assetGridColumns));
    document.querySelectorAll('[data-asset-grid-columns]').forEach(button => {
      const orientation = button.dataset.assetGridOrientation || assetImageOrientation;
      const columns = orientation === 'landscape' ? assetGridColumnsLandscape : assetGridColumnsPortrait;
      const isActive = Number(button.dataset.assetGridColumns) === columns;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function setShowMissingAssetVersions(enabled, options = {}) {
    showMissingAssetVersions = enabled === true || enabled === '1' || enabled === 1;
    document.getElementById('asset-missing-variant-toggle-btn')?.setAttribute('aria-checked', String(showMissingAssetVersions));
    saveSettings();
    renderAssetManagement();
    if (options.notify) {
      showToast(showMissingAssetVersions ? '없는 컨셉 카드도 표시합니다' : '없는 컨셉 카드를 숨깁니다');
    }
  }

  function toggleAssetMissingVersions() {
    setShowMissingAssetVersions(!showMissingAssetVersions, { notify: true });
  }

  function setIncludeRestrictedAssetConcepts(enabled) {
    includeRestrictedAssetConcepts = enabled === true;
    document.getElementById('asset-restricted-concepts-toggle')?.setAttribute('aria-checked', String(includeRestrictedAssetConcepts));
    saveSettings();
    renderLibraryHeader();
  }

  function renderAssetMediaPlaybackSettings() {
    document.getElementById('asset-grid-media-toggle')?.setAttribute('aria-checked', String(isAssetGridMediaPlaybackEnabled));
    document.getElementById('asset-media-muted-toggle-btn')?.setAttribute('aria-checked', String(isAssetMediaMuted));
    document.querySelectorAll('[data-asset-playback-mode]').forEach(button => {
      const isActive = button.dataset.assetPlaybackMode === assetMediaPlaybackMode;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  }

  function setAssetMediaMuted(enabled, options = {}) {
    isAssetMediaMuted = !!enabled;
    if (activeAssetMediaElement instanceof HTMLVideoElement) {
      activeAssetMediaElement.muted = isAssetMediaMuted;
    }
    renderAssetMediaPlaybackSettings();
    saveSettings();
    if (options.notify) showToast(isAssetMediaMuted ? '미디어 소리를 껐습니다' : '미디어 소리를 켰습니다');
  }

  function toggleAssetMediaMuted() {
    setAssetMediaMuted(!isAssetMediaMuted, { notify: true });
  }

  function normalizeAssetMediaPlaybackMode(mode) {
    if (mode === 'repeat' || mode === 'sequence' || mode === 'random') return mode;
    return 'single';
  }

  function setAssetMediaPlaybackMode(mode, options = {}) {
    const nextMode = normalizeAssetMediaPlaybackMode(mode);
    if (assetMediaPlaybackMode !== nextMode) {
      assetMediaPlaybackMode = nextMode;
      activeAssetMediaSequenceIndex = -1;
      if (activeAssetMediaElement instanceof HTMLVideoElement) {
        activeAssetMediaElement.loop = assetMediaPlaybackMode === 'repeat';
      }
      if (leftPanelTab === 'asset' && isAssetGridMediaPlaybackEnabled) {
        stopAssetGridMediaPlayback();
        stopAssetDetailMediaPlayback();
        if (activeAssetPromptId) {
          syncAssetDetailMediaPlayback(
            prompts.find(prompt => String(prompt.id) === String(activeAssetPromptId)),
            document.querySelector('.asset-management-detail-image'),
          );
        } else {
          syncAssetGridMediaPlayback();
        }
      }
    }
    renderAssetMediaPlaybackSettings();
    saveSettings();
    if (options.notify) {
      showToast(assetMediaPlaybackMode === 'sequence'
        ? '미디어를 순서대로 반복 재생합니다'
        : assetMediaPlaybackMode === 'random'
          ? '미디어를 랜덤으로 반복 재생합니다'
        : assetMediaPlaybackMode === 'repeat'
          ? '현재 미디어를 반복 재생합니다'
          : '기본 재생으로 표시합니다');
    }
  }

  function setAssetGridColumns(columns, options = {}) {
    const orientation = options.orientation === 'landscape' ? 'landscape' : options.orientation === 'portrait' ? 'portrait' : assetImageOrientation;
    const nextColumns = normalizeAssetGridColumns(columns);
    if (orientation === 'landscape') assetGridColumnsLandscape = nextColumns;
    else assetGridColumnsPortrait = nextColumns;
    assetGridColumns = assetImageOrientation === 'landscape' ? assetGridColumnsLandscape : assetGridColumnsPortrait;
    renderAssetGridSettings();
    saveSettings();
    if (typeof renderAssetManagement === 'function' && !activeAssetPromptId) renderAssetManagement();
    if (options.notify) showToast(`${orientation === 'landscape' ? '가로' : '세로'} 에셋을 ${nextColumns}열로 표시합니다`);
  }

  function normalizeAssetImageOrientation(orientation) {
    return orientation === 'landscape' ? 'landscape' : 'portrait';
  }

  function setAssetImageOrientation(orientation, options = {}) {
    const previousOrientation = assetImageOrientation;
    assetImageOrientation = normalizeAssetImageOrientation(orientation);
    assetGridColumns = assetImageOrientation === 'landscape' ? assetGridColumnsLandscape : assetGridColumnsPortrait;
    renderAssetGridSettings();
    const orientationLimit = getAssetVariantOrientation(activeAssetVariantId);
    const switchedToProfile = !!orientationLimit && orientationLimit !== assetImageOrientation;
    if (switchedToProfile) {
      activeAssetVariantId = 'base';
      resetAssetAnotherState();
    }
    saveSettings();
    skipAssetDetailEnterAnimation = previousOrientation !== assetImageOrientation;
    renderAssetManagement();
    skipAssetDetailEnterAnimation = false;
    renderLibraryHeader();
    if (previousOrientation !== assetImageOrientation) animateAssetImageChange();
    if (options.notify) {
      const nextOrientationLabel = assetImageOrientation === 'landscape' ? '가로' : '세로';
      showToast(switchedToProfile
        ? `${nextOrientationLabel}로 전환했습니다. 프로필 사진을 표시합니다`
        : `에셋 이미지를 ${nextOrientationLabel}로 표시합니다`);
    }
  }

  function toggleAssetImageOrientation() {
    const nextOrientation = assetImageOrientation === 'portrait' ? 'landscape' : 'portrait';
    setAssetImageOrientation(nextOrientation, { notify: true });
  }

  function toggleAssetSortOrder() {
    activePromptTagSort = activePromptTagSort === 'birth'
      ? 'name'
      : 'birth';
    shouldAnimatePromptTagSort = true;
    renderAssetManagement();
    renderLibraryHeader();
  }

  function openCategoryManageFromSettings() {
    closeSettingsDrawer();
    openCategoryManageModal();
  }

  function handleSettingsDrawerBackdrop(e) {
    if (e.target.id === 'settings-drawer') {
      closeSettingsDrawer();
    }
  }

