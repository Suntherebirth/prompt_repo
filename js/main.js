  // ── Keyboard shortcut: Enter in textarea ──
  document.getElementById('input-content').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addPrompt();
  });

  document.getElementById('input-content').addEventListener('input', () => {
    renderPendingPromptImagePreview();
  });

  document.getElementById('input-image-file').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      clearPendingPromptImage();
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPendingPromptImage(file, dataUrl);
    } catch {
      pendingPromptImages[normalizeImageOrientation(promptImageEditOrientation)] = null;
      renderPendingPromptImagePreview();
      showToast('이미지를 읽지 못했습니다');
    }
  });

  document.getElementById('combo-image-file').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      clearPendingComposedImage();
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPendingComposedImage(file, dataUrl);
    } catch {
      pendingComposedImages[normalizeImageOrientation(composedImageEditOrientation)][normalizeImageEditStage(composedImageEditStage)] = null;
      renderPendingComposedImagePreview();
      showToast('이미지를 읽지 못했습니다');
    }
  });

  document.getElementById('custom-combo-image-file').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      clearPendingCustomComboImage();
      return;
    }
    try {
      setPendingCustomComboImage(file, await readFileAsDataUrl(file));
    } catch {
      pendingCustomComboImages[normalizeImageOrientation(customComboImageEditOrientation)] = null;
      renderPendingCustomComboImagePreview();
      showToast('이미지를 읽지 못했습니다');
    }
  });

  document.getElementById('custom-combo-name').addEventListener('input', () => {
    renderPendingCustomComboImagePreview();
    syncCustomComboPrivateInput();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (document.getElementById('asset-variant-modal')?.classList.contains('open')) {
        closeAssetVariantModal();
        return;
      }
      if (document.getElementById('asset-media-modal')?.classList.contains('open')) {
        closeAssetMediaModal();
        return;
      }
      if (document.getElementById('asset-another-modal')?.classList.contains('open')) {
        closeAssetAnotherModal();
        return;
      }
      const anotherConfirm = document.getElementById('asset-another-confirm-modal');
      if (anotherConfirm && !anotherConfirm.hidden) {
        anotherConfirm.hidden = true;
        pendingAssetAnotherId = null;
        return;
      }
      if (document.getElementById('asset-media-manager-modal')?.classList.contains('open')) {
        if (activeImageViewer) closeImageViewer();
        else closeAssetMediaManagerModal();
        return;
      }
      closeAddPromptModal();
      closeSaveComposedModal();
      closeCategoryManageModal();
      closeSettingsDrawer();
      closeImageViewer();
    }
  });

  document.getElementById('prompt-description-preview').addEventListener('click', e => {
    if (Date.now() < Number(e.currentTarget._swipeActionDismissClickUntil || 0)) {
      e.stopPropagation();
      return;
    }

    const previewGridBackButton = e.target.closest('.preview-grid-back-btn');
    if (previewGridBackButton) {
      e.stopPropagation();
      returnToPromptGridFromPreview();
      return;
    }

    const compositionSwipeRemoveButton = e.target.closest('.preview-composition-swipe-remove-btn');
    if (compositionSwipeRemoveButton) {
      e.stopPropagation();
      const card = compositionSwipeRemoveButton.closest('.preview-tag-image-card');
      const promptIndex = selected.findIndex(item => item.source === 'prompt' && String(item.id) === String(card?.dataset.promptId));
      if (promptIndex < 0) return;
      removeSelected(promptIndex);
      copyPromptSilently(getComposedOutputText())
        .then(copied => showToast(copied ? '프롬프트가 제외되고 새 조합이 클립보드에 복사되었습니다' : '프롬프트는 제외되었지만 복사에 실패했습니다'))
        .catch(() => showToast('프롬프트는 제외되었지만 복사에 실패했습니다'));
      return;
    }

    const compositionSwipeReplaceButton = e.target.closest('.preview-composition-swipe-replace-btn');
    if (compositionSwipeReplaceButton) {
      e.stopPropagation();
      const card = compositionSwipeReplaceButton.closest('.preview-tag-image-card');
      const prompt = prompts.find(item => String(item.id) === String(card?.dataset.promptId));
      const promptIndex = selected.findIndex(item => item.source === 'prompt' && String(item.id) === String(card?.dataset.promptId));
      if (!prompt || promptIndex < 0) return;
      removeSelected(promptIndex);
      const openPromptCategoryGrid = () => {
        activeSelectedPromptGridMode = false;
        activePromptPreviewId = null;
        activePromptTagFilter = null;
        activePromptTagBrowser = false;
        activePromptComposedGridMode = false;
        activePromptGridReturn = null;
        activePromptCategoryGridMode = true;
        activeCategoryPrompt = prompt.mainCategory;
        activeSubCategoryPrompt = prompt.subCategory;
        isPromptPreviewSuppressed = true;
        if (prompt.mainCategory && getMainCategoryConfig(prompt.mainCategory).hiddenByDefault) {
          openedHiddenMainCategories.add(prompt.mainCategory);
        }
        render();
        focusSubCategoryChip(prompt.mainCategory, prompt.subCategory);
      };
      copyPromptSilently(getComposedOutputText())
        .then(copied => {
          openPromptCategoryGrid();
          showToast(copied ? '프롬프트가 제외되고 새 조합이 복사되었습니다' : '프롬프트는 제외되었지만 복사에 실패했습니다');
        })
        .catch(() => {
          openPromptCategoryGrid();
          showToast('프롬프트는 제외되었지만 복사에 실패했습니다');
        });
      return;
    }

    const compositionRemoveButton = e.target.closest('.preview-composition-remove-btn');
    if (compositionRemoveButton) {
      e.stopPropagation();
      const card = compositionRemoveButton.closest('.preview-tag-image-card');
      const promptIndex = selected.findIndex(item => item.source === 'prompt' && String(item.id) === String(card?.dataset.promptId));
      if (promptIndex >= 0) removeSelected(promptIndex);
      return;
    }

    clearSelectedPromptGridMode();
    const tagImageSelectButton = e.target.closest('.preview-tag-image-select-btn');
    if (tagImageSelectButton) {
      e.stopPropagation();
      const card = tagImageSelectButton.closest('.preview-tag-image-card');
      if (isSwipeActionTransitioning(card)) {
        e.preventDefault();
        notifyInvalidSwipeTouch(card);
        return;
      }
      const prompt = prompts.find(item => item.id === card?.dataset.promptId);
      selectPromptFromTagImage(prompt);
      return;
    }

    const swipeActionChip = e.target.closest('.preview-tag-swipe-item.is-swipe-action-visible .preview-tag-chip');
    if (swipeActionChip) {
      e.stopPropagation();
      const swipeItem = swipeActionChip.closest('.preview-tag-swipe-item');
      if (isSwipeActionTransitioning(swipeItem)) {
        e.preventDefault();
        notifyInvalidSwipeTouch(swipeItem);
        return;
      }
      commitPreviewTagRandomSelection(swipeItem, swipeActionChip);
      return;
    }

    const tagListHeader = e.target.closest('.preview-tag-list-header');
    if (tagListHeader) {
      e.stopPropagation();
      const prompt = prompts.find(item => item.id === activePromptPreviewId)
        || selected.find(item => item.source === 'prompt' && item.id === activePromptPreviewId);
      activeCategoryPrompt = prompt?.mainCategory || activeCategoryPrompt;
      activeSubCategoryPrompt = prompt?.subCategory || activeSubCategoryPrompt;
      activePromptGridReturn = null;
      activePromptTagBrowser = true;
      activePromptTagFilter = null;
      activePromptPreviewId = null;
      isPromptPreviewSuppressed = true;
      renderPromptDescriptionPreview();
      return;
    }

    const tagRandomButton = e.target.closest('.preview-tag-grid-random-toggle');
    if (tagRandomButton) {
      e.stopPropagation();
      const tag = tagRandomButton.dataset.randomTag || activePromptTagFilter || '';
      if (!tag) return;
      activePromptTagSort = 'name';
      activePromptTagFilter = tag;
      isPromptPreviewSuppressed = false;
      applyRandomSelectionForActiveTag();
      return;
    }

    const sortToggle = e.target.closest('.preview-tag-grid-sort-toggle');
    if (sortToggle) {
      e.stopPropagation();
      activePromptTagSort = activePromptTagSort === 'birth'
        ? 'name'
        : activePromptTagSort === 'name'
          ? 'height'
          : 'birth';
      shouldAnimatePromptTagSort = true;
      renderPromptDescriptionPreview();
      if (leftPanelTab === 'asset') renderAssetManagement();
      return;
    }

    const itemGridOrientationChip = e.target.closest('.preview-tag-grid-category-chip.is-item-grid-orientation-toggle');
    if (itemGridOrientationChip) {
      e.stopPropagation();
      isCategoryItemGridLandscapeMode = !isCategoryItemGridLandscapeMode;
      shouldAnimateItemGridOrientationToggle = true;
      renderPromptDescriptionPreview();
      return;
    }

    const irpCopyButton = e.target.closest('.preview-tag-grid-irp-copy-btn');
    if (irpCopyButton) {
      e.stopPropagation();
      irpCopyButton.classList.remove('is-changing');
      void irpCopyButton.offsetWidth;
      irpCopyButton.classList.add('is-changing');
      copyLinkedIrpPrompt(activeCategoryPrompt, activeSubCategoryPrompt);
      return;
    }

    const tagGridHeader = e.target.closest('.preview-tag-grid-header');
    if (tagGridHeader) {
      e.stopPropagation();
      if (activePromptComposedGridMode) {
        activePromptComposedGridMode = false;
        renderPromptDescriptionPreview();
        return;
      }
      activePromptTagFilter = null;
      activePromptPreviewId = null;
      isPromptPreviewSuppressed = true;
      renderPromptDescriptionPreview();
      return;
    }

    const tagChip = e.target.closest('.preview-tag-chip');
    if (tagChip) {
      e.stopPropagation();
      activePromptTagBrowser = false;
      const tag = tagChip.dataset.tag || '';
      activePromptTagSort = 'birth';
      shouldAnimatePromptTagGridEntry = true;
      activePromptTagFilter = activePromptTagFilter === tag ? null : tag;
      isPromptPreviewSuppressed = false;
      renderPromptDescriptionPreview();
      return;
    }

    const tagImageCard = e.target.closest('.preview-tag-image-card');
    if (tagImageCard) {
      e.stopPropagation();
      if (Date.now() < Number(tagImageCard._swipeClickSuppressUntil || 0)) return;
      const prompt = prompts.find(item => item.id === tagImageCard.dataset.promptId);
      if (!prompt) return;
      jumpToPromptCardFromTagImage(prompt);
      return;
    }

    if (!e.target.closest('img')) return;
    openImageViewer();
  });

  document.getElementById('composed-description-preview').addEventListener('click', async (e) => {
    // "현재 조합" 그리드(선택된 칩 동작과 동일하게 아이템 카드는 해당 프롬프트 카드로 점프시킨다)
    const isSelectedComboGrid = leftPanelTab === 'combo' && isCustomComboTabOpen && activeSelectedCustomComboGridMode;
    const isSelectedPromptGrid = leftPanelTab === 'combo' && !isCustomComboTabOpen && activeComposedSelectedGridMode;
    if (isSelectedComboGrid || isSelectedPromptGrid) {
      const composedPreviewPromptCard = e.target.closest('.preview-tag-image-card[data-prompt-id]');
      if (composedPreviewPromptCard) {
        e.stopPropagation();
        jumpToPromptCardByIdWithSelectedBehavior(composedPreviewPromptCard.dataset.promptId);
        return;
      }
      const gridHeader = e.target.closest('.preview-tag-grid-header');
      if (gridHeader) {
        e.stopPropagation();
        if (isSelectedComboGrid) activeSelectedCustomComboGridMode = false;
        else activeComposedSelectedGridMode = false;
        renderComposedDescriptionPreview();
        return;
      }
      return;
    }
    const customComboTile = e.target.closest('.custom-combo-image-tile');
    if (customComboTile) {
      e.stopPropagation();
      const gallery = await getCustomComboFlowGallery();
      const targetIndex = Number(customComboTile.dataset.flowIndex ?? 0);
      openImageViewer({ gallery, index: targetIndex });
      return;
    }
    if (!e.target.closest('img')) return;
    openImageViewer();
  });

  const imageViewerImage = document.getElementById('image-viewer-image');
  imageViewerImage.addEventListener('click', handleImageViewerImageTap);
  imageViewerImage.addEventListener('pointerdown', onImageViewerPointerDown);
  imageViewerImage.addEventListener('pointermove', onImageViewerPointerMove);
  imageViewerImage.addEventListener('pointerup', onImageViewerPointerEnd);
  imageViewerImage.addEventListener('pointercancel', onImageViewerPointerEnd);

  const imageViewerVideo = document.getElementById('image-viewer-video');
  imageViewerVideo.addEventListener('click', handleImageViewerImageTap);
  imageViewerVideo.addEventListener('ended', handleImageViewerMediaEnded);

  const imageViewerTransition = document.getElementById('image-viewer-transition');
  imageViewerTransition.addEventListener('click', handleImageViewerImageTap);
  imageViewerTransition.addEventListener('pointerdown', onImageViewerPointerDown);
  imageViewerTransition.addEventListener('pointermove', onImageViewerPointerMove);
  imageViewerTransition.addEventListener('pointerup', onImageViewerPointerEnd);
  imageViewerTransition.addEventListener('pointercancel', onImageViewerPointerEnd);

  // ── Category selectors ──
  const categoryInput = document.getElementById('input-main-category');
  const subCategoryInput = document.getElementById('input-sub-category');
  const comboMainCategoryInput = document.getElementById('combo-main-category');
  const comboSubCategoryInput = document.getElementById('combo-sub-category');

  categoryInput.addEventListener('change', handleMainCategoryChange);
  subCategoryInput.addEventListener('change', handleSubCategoryChange);
  comboMainCategoryInput.addEventListener('change', handleComposedMainCategoryChange);
  comboSubCategoryInput.addEventListener('change', handleComposedSubCategoryChange);
  document.getElementById('asset-variant-name').addEventListener('input', syncAssetVariantOrientation);
  document.getElementById('asset-variant-name').addEventListener('input', syncAssetVariantScope);
  document.getElementById('asset-variant-scope').addEventListener('change', updateAssetVariantScopeVisibility);
  document.getElementById('asset-variant-scope-copy').addEventListener('change', copyAssetVariantScopeFrom);
  document.getElementById('asset-variant-orientation').addEventListener('change', updateAssetVariantImageFields);

  // ── Init ──
  preventSafariDoubleTapZoom();
  bindWorkspaceTitleSwipe();
  loadSettings();
  renderSettingsDrawer();
  bindPrivateStealthModeSecretEntry();
  renderImageViewer();
  setLeftPanelTab(localStorage.getItem(LEFT_PANEL_TAB_KEY) || 'prompt');
  load();
  render();
  requestPersistentStorage();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAssetGridMediaPlayback();
      return;
    }
    syncAssetGridMediaPlayback();
  });
  document.addEventListener('pointerdown', event => {
    const tagChip = event.target.closest?.('.preview-tag-swipe-item.is-swipe-action-visible .preview-tag-chip');
    const tagImageSelectButton = event.target.closest?.('.preview-tag-image-card.is-swipe-action-visible .preview-tag-image-select-btn');
    const promptAction = event.target.closest?.('.prompt-item.actions-open .edit-btn, .prompt-item.actions-open .del-btn, .prompt-item .combo-card-choice-btn');
    const actionElement = tagChip || tagImageSelectButton || promptAction;
    const actionOwner = tagChip
      ? tagChip.closest('.preview-tag-swipe-item')
      : tagImageSelectButton
        ? tagImageSelectButton.closest('.preview-tag-image-card')
      : promptAction?.closest('.prompt-item');
    if (!actionElement || !isSwipeActionTransitioning(actionOwner)) return;
    event.preventDefault();
    event.stopPropagation();
    notifyInvalidSwipeTouch(actionOwner);
  }, true);
