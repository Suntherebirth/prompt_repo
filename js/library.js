  function bindAssetAdminActions(container) {
    if (!container) return;
    container.querySelectorAll('[data-admin-action]').forEach(button => {
      button.addEventListener('click', () => {
        const promptId = button.dataset.promptId;
        const variantId = button.dataset.variantId;
        switch (button.dataset.adminAction) {
          case 'add-variant':
            openAssetVariantModal(promptId);
            break;
          case 'edit-variant':
            openAssetVariantModal(promptId, variantId);
            break;
          case 'delete-variant':
            deleteAssetVariant(promptId, variantId);
            break;
          case 'add-media':
            openAssetMediaModal(promptId, variantId, button.dataset.anotherId);
            break;
          case 'delete-media':
            deleteAssetMedia(promptId, variantId, button.dataset.anotherId, button.dataset.mediaId);
            break;
          case 'add-another':
            openAssetAnotherModal(promptId, variantId);
            break;
          case 'delete-another':
            deleteAssetAnother(promptId, variantId, button.dataset.anotherId);
            break;
          case 'edit-another':
            openAssetAnotherModal(promptId, variantId, button.dataset.anotherId);
            break;
          case 'set-icon':
            chooseAssetIcon(promptId);
            break;
          case 'delete-icon':
            deleteAssetIcon(promptId);
            break;
          case 'set-detail-image':
            chooseAssetDetailImage(promptId);
            break;
          case 'delete-detail-image':
            deleteAssetDetailImage(promptId);
            break;
        }

      });
    });
  }

  function formatAssetTransitionLine(template, prompt) {
    const rawName = String(prompt?.description || '').split('|')[0]?.trim() || prompt?.content || '';
    const name = rawName.replace(/\s+/g, '');
    return String(template || '').replace(/\[name\]/g, name).trim();
  }

  function showAssetTransitionDialog() {
    const candidates = String(activeAssetTransitionText || '')
      .split('|')
      .map(item => item.trim())
      .filter(Boolean);
    if (!candidates.length) return;
    const prompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    const detail = document.querySelector('.asset-management-detail');
    if (!detail) return;
    detail.querySelector('.asset-transition-dialog')?.remove();
    const dialog = document.createElement('div');
    dialog.className = 'asset-transition-dialog';
    const renderedLine = formatAssetTransitionLine(selected, prompt);
    const name = String(prompt?.description || '').split('|')[0]?.trim().replace(/\s+/g, '') || '';
    const nameMarker = '__ASSET_NAME__';
    const markedLine = String(selected || '').replace(/\[name\]/g, nameMarker);
    const segments = markedLine.split(nameMarker);
    const sequence = [];
    segments.forEach((segment, index) => {
      if (index > 0) sequence.push({ type: 'name', text: name });
      if (segment) sequence.push({ type: 'text', text: formatAssetTransitionLine(segment, prompt) });
    });
    dialog.innerHTML = '<div class="asset-transition-dialog-card"><p class="asset-transition-dialog-line"></p></div>';
    dialog.addEventListener('click', event => {
      event.stopPropagation();
      if (event.target === dialog) dialog.remove();
    });
    document.addEventListener('click', hideAssetTransitionDialogFromOutside, { capture: true, once: true });
    const imageRect = document.querySelector('.asset-management-detail-image')?.getBoundingClientRect();
    const detailRect = detail.getBoundingClientRect();
    if (imageRect) {
      dialog.style.inset = 'auto';
      dialog.style.left = `${imageRect.left - detailRect.left}px`;
      dialog.style.top = `${imageRect.top - detailRect.top}px`;
      dialog.style.width = `${imageRect.width}px`;
      dialog.style.height = `${imageRect.height}px`;
    }
    detail.appendChild(dialog);
    const lineTarget = dialog.querySelector('.asset-transition-dialog-line');
    let segmentIndex = 0;
    const typeSequence = () => {
      if (!lineTarget?.isConnected || segmentIndex >= sequence.length) return;
      const segment = sequence[segmentIndex];
      if (segment.type === 'name') {
        const nameSpan = document.createElement('span');
        nameSpan.className = 'asset-transition-dialog-name';
        nameSpan.textContent = segment.text;
        lineTarget.appendChild(nameSpan);
        segmentIndex += 1;
        window.setTimeout(typeSequence, 0);
        return;
      }
      const typingSpan = document.createElement('span');
      typingSpan.className = 'asset-transition-dialog-typing';
      lineTarget.appendChild(typingSpan);
      let cursor = 0;
      const typeNext = () => {
        if (!typingSpan.isConnected || cursor >= segment.text.length) {
          segmentIndex += 1;
          window.setTimeout(typeSequence, 0);
          return;
        }
        typingSpan.textContent += segment.text[cursor];
        cursor += 1;
        window.setTimeout(typeNext, segment.text[cursor - 1] === ' ' ? 24 : 56);
      };
      typeNext();
    };
    window.setTimeout(typeSequence, 180);
  }

  function resetAssetAnotherState() {
    stopAssetGridMediaPlayback();
    stopAssetDetailMediaPlayback();
    isAssetDetailImageActive = false;
    activeAssetAnotherId = '';
    pendingAssetAnotherId = null;
    activeAssetTransitionText = '';
    isAssetAnotherEntryStage1Armed = false;
    document.querySelector('.asset-transition-dialog')?.remove();
  }

  function hideAssetTransitionDialogFromOutside(event) {
    if (event.target.closest?.('.asset-transition-dialog-card')) return;
    document.querySelector('.asset-transition-dialog')?.remove();
  }

  function armAssetAnotherEntryStage1() {
    isAssetAnotherEntryStage1Armed = true;
    showToast('어나더 키 1차 해금');
    window.setTimeout(() => {
      isAssetAnotherEntryStage1Armed = false;
    }, 3000);
  }

  function openAssetAnotherConfirmation(prompt) {
    const items = getAssetConceptAnotherItems(prompt, activeAssetVariantId);
    if (!items.length) {
      showToast('등록된 어나더 사진이 없습니다');
      return;
    }
    const currentIndex = items.findIndex(item => item.id === activeAssetAnotherId);
    const next = items[(currentIndex + 1) % items.length];
    pendingAssetAnotherId = next.id;
    const keyCandidates = String(next.anotherKey || '')
      .split('|')
      .map(item => item.trim())
      .filter(Boolean);
    if (!keyCandidates.length) {
      confirmOpenAssetAnother();
      return;
    }
    const keyTemplate = keyCandidates[Math.floor(Math.random() * keyCandidates.length)];
    const rawName = String(prompt.description || '').split('|')[0]?.trim() || prompt.content || '이 에셋';
    const name = rawName.replace(/\s+/g, '');
    const confirmText = keyTemplate.replace(/\[name\]/g, name);
    const title = document.getElementById('asset-another-confirm-title');
    if (title) title.textContent = confirmText;
    const modal = document.getElementById('asset-another-confirm-modal');
    if (modal) modal.hidden = false;
  }

  function confirmOpenAssetAnother() {
    if (!pendingAssetAnotherId) return;
    const detailImage = document.querySelector('.asset-management-detail-image');
    const overlay = document.getElementById('asset-another-confirm-modal');
    detailImage?.classList.add('is-another-transitioning');
    overlay?.classList.add('is-confirming');
    activeAssetAnotherId = pendingAssetAnotherId;
    const prompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
    const another = prompt ? getAssetConceptAnotherItems(prompt, activeAssetVariantId)
      .find(item => item.id === activeAssetAnotherId) : null;
    activeAssetTransitionText = another?.transitionText || '';
    pendingAssetAnotherId = null;
    window.setTimeout(() => {
      const nextDetailImage = document.querySelector('.asset-management-detail-image');
      const nextOverlay = document.getElementById('asset-another-confirm-modal');
      if (nextOverlay) nextOverlay.hidden = true;
      renderAssetManagement();
      requestAnimationFrame(() => {
        nextDetailImage?.classList.remove('is-another-transitioning');
        document.querySelector('.asset-management-detail-image')?.classList.add('is-another-revealed');
        window.setTimeout(() => {
          document.querySelector('.asset-management-detail-image')?.classList.remove('is-another-revealed');
          showAssetTransitionDialog();
        }, 600);
      });
    }, 240);
  }

  function getActiveAssetImageItem(prompt) {
    const variant = getAssetPromptVariant(prompt);
    if (!activeAssetAnotherId) return variant;
    const target = activeAssetVariantId === 'base' ? prompt : variant;
    const another = (target?.another || []).find(item => item.id === activeAssetAnotherId);
    return another || variant;
  }

  function getActiveAssetImageOwner(prompt) {
    const owner = activeAssetVariantId === 'base'
      ? prompt
      : findAssetVariantForPrompt(prompt, activeAssetVariantId);
    if (!activeAssetAnotherId || !owner) return owner || null;
    return (owner.another || []).find(item => item.id === activeAssetAnotherId) || owner;
  }

  function getAssetConceptAnotherItems(prompt, variantId) {
    if (!prompt) return [];
    const items = variantId === 'base'
      ? (Array.isArray(prompt.another) ? prompt.another : [])
      : (findAssetVariantForPrompt(prompt, variantId)?.another || []);
    return items.filter(item => promptHasOrientationImage(item, assetImageOrientation));
  }

  function getAssetAnotherCount(prompt) {
    return getAssetPhotoSlots([prompt]).reduce(
      (count, slot) => count + (slot.another?.length || 0),
      0
    );
  }

  async function deleteAssetAnother(promptId, variantId, anotherId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    const target = variantId === 'base'
      ? prompt
      : prompt?.variants?.find(item => item.id === variantId);
    const another = target?.another?.find(item => item.id === anotherId);
    if (!another || !confirm('이 어나더를 현재 컨셉의 모든 에셋에서 삭제하시겠습니까?')) return;
    const anotherKey = String(another.anotherKey || '').trim();
    const isDeletedAnother = item => (
      item?.id === anotherId
      || (!!anotherKey && String(item?.anotherKey || '').trim() === anotherKey)
    );
    const conceptSlots = getAssetConceptSlots(prompts);
    const peerSlots = conceptSlots.filter(getAssetConceptPeerFilter(conceptSlots, variantId));
    const removedIds = peerSlots
      .flatMap(({ slot }) =>
        (slot.another || [])
          .filter(isDeletedAnother)
          .flatMap(item => [
            item.imageId,
            item.portraitImageId,
            ...(Array.isArray(item.media) ? item.media.map(media => media.mediaId) : []),
          ])
      );
    peerSlots.forEach(({ slot }) => {
      slot.another = (slot.another || []).filter(item => !isDeletedAnother(item));
    });
    if (activeAssetAnotherId === anotherId) resetAssetAnotherState();
    save();
    for (const imageId of removedIds.filter(Boolean)) {
      await deleteImageIfOrphaned(imageId);
    }
    render();
    renderAssetMediaManagerList();
    showToast('어나더를 삭제했습니다');
  }

  async function renderAssetModalImagePreviews(prefix, item) {
    for (const orientation of ['portrait', 'landscape']) {
      const target = document.getElementById(`${prefix}-${orientation}-preview`);
      if (!target) continue;
      target.innerHTML = '';
      if (!promptHasOrientationImage(item, orientation)) continue;
      const slot = getPromptImageSlot(item, orientation);
      let src = getPromptImageSource(item, orientation);
      if (!src && slot.imageId) src = await getPromptImageObjectUrl(slot.imageId);
      if (!src) {
        target.innerHTML = '<span>현재 이미지를 불러오지 못했습니다.</span>';
        continue;
      }
      const fileName = orientation === 'portrait' ? item?.portraitImageName : item?.imageName;
      target.innerHTML = `
        <img src="${esc(src)}" alt="${esc(fileName || `${orientation === 'portrait' ? '세로' : '가로'} 이미지 현재 값`)}" />
        <span>현재 이미지${fileName ? ` · ${esc(fileName)}` : ''}. 새 파일을 선택하면 이 이미지가 교체됩니다.</span>
      `;
    }
  }

  async function openAssetAnotherModal(promptId, variantId, anotherId = null) {
    editingAssetAnotherPromptId = promptId;
    editingAssetAnotherVariantId = variantId;
    editingAssetAnotherId = anotherId;
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    const target = variantId === 'base'
      ? prompt
      : (prompt?.variants || []).find(item => item.id === variantId);
    const another = (target?.another || []).find(item => item.id === anotherId);
    document.getElementById('asset-another-key').value = another?.anotherKey || '';
    document.getElementById('asset-another-transition-text').value = another?.transitionText || '';
    const irpInput = document.getElementById('asset-another-irp');
    if (irpInput) irpInput.value = another?.irp || '';
    document.getElementById('asset-another-portrait-file').value = '';
    document.getElementById('asset-another-landscape-file').value = '';
    updateAssetImageUploadFields('asset-another', getAssetVariantOrientation(variantId));
    document.getElementById('asset-another-modal-title').textContent = another ? '어나더 수정' : '어나더 사진 추가';
    document.querySelector('#asset-another-modal .modal-actions .btn-primary').textContent = another ? '어나더 수정' : '어나더 추가';
    await renderAssetModalImagePreviews('asset-another', another);
    document.getElementById('asset-another-modal')?.classList.add('open');
  }

  function closeAssetAnotherModal() {
    editingAssetAnotherPromptId = null;
    editingAssetAnotherVariantId = null;
    editingAssetAnotherId = null;
    document.getElementById('asset-another-modal')?.classList.remove('open');
  }

  function handleAssetAnotherModalBackdrop(event) {
    if (event.target.id === 'asset-another-modal') closeAssetAnotherModal();
  }

  async function saveAssetAnother() {
    const prompt = prompts.find(item => String(item.id) === String(editingAssetAnotherPromptId));
    const anotherKey = document.getElementById('asset-another-key')?.value.trim() || '';
    const transitionText = document.getElementById('asset-another-transition-text')?.value.trim() || '';
    const irp = document.getElementById('asset-another-irp')?.value.trim() || '';
    const orientationLimit = getAssetVariantOrientation(editingAssetAnotherVariantId);
    const portraitFile = orientationLimit === 'landscape' ? null : document.getElementById('asset-another-portrait-file').files[0];
    const landscapeFile = orientationLimit === 'portrait' ? null : document.getElementById('asset-another-landscape-file').files[0];
    if (!prompt) return;
    const target = editingAssetAnotherVariantId === 'base'
      ? prompt
      : (prompt.variants || []).find(item => item.id === editingAssetAnotherVariantId);
    if (!target) return;
    const existingAnother = (target.another || []).find(item => item.id === editingAssetAnotherId);
    if (!existingAnother && !portraitFile && !landscapeFile) {
      showToast('어나더 사진을 선택하세요');
      return;
    }
    try {
      const [portraitImageId, imageId] = await Promise.all([
        portraitFile ? saveImageBlobRecord({ blob: portraitFile, mimeType: portraitFile.type, fileName: portraitFile.name }) : Promise.resolve(''),
        landscapeFile ? saveImageBlobRecord({ blob: landscapeFile, mimeType: landscapeFile.type, fileName: landscapeFile.name }) : Promise.resolve(''),
      ]);
      const another = {
        id: editingAssetAnotherId || uid(),
        anotherKey,
        transitionText,
        imageId: imageId || existingAnother?.imageId || '',
        imageData: imageId ? '' : existingAnother?.imageData || '',
        imageName: imageId ? landscapeFile.name : (existingAnother?.imageName || ''),
        portraitImageId: portraitImageId || existingAnother?.portraitImageId || '',
        portraitImageData: portraitImageId ? '' : existingAnother?.portraitImageData || '',
        portraitImageName: portraitImageId ? portraitFile.name : (existingAnother?.portraitImageName || ''),
        imageCrop: normalizeImageCropSettings(existingAnother?.imageCrop),
        useImageCrop: normalizeImageCropUsage(existingAnother?.useImageCrop),
        irp,
        media: existingAnother?.media || [],
      };
      if (imageId) {
        another.imageCrop.landscape = { x: 0.5, y: 0.5, zoom: 1 };
        another.useImageCrop.landscape = false;
      }
      if (portraitImageId) {
        another.imageCrop.portrait = { x: 0.5, y: 0.5, zoom: 1 };
        another.useImageCrop.portrait = false;
      }
      target.another = existingAnother
        ? (target.another || []).map(item => item.id === editingAssetAnotherId ? another : item)
        : [...(Array.isArray(target.another) ? target.another : []), another];
      synchronizeAssetAnotherIrp(prompts, editingAssetAnotherVariantId, another, irp);
      synchronizeAnotherDefinition(prompts, editingAssetAnotherVariantId, another);
      save();
      closeAssetAnotherModal();
      render();
      renderAssetMediaManagerList();
      const replacedImageIds = [
        existingAnother?.imageId && imageId && existingAnother.imageId !== imageId ? existingAnother.imageId : '',
        existingAnother?.portraitImageId && portraitImageId && existingAnother.portraitImageId !== portraitImageId ? existingAnother.portraitImageId : '',
      ].filter(Boolean);
      for (const previousImageId of replacedImageIds) {
        await deleteImageIfOrphaned(previousImageId);
      }
      showToast(existingAnother ? '어나더를 수정했습니다' : '어나더 사진을 추가했습니다');
    } catch {
      showToast('어나더 사진 저장 중 오류가 발생했습니다');
    }
  }

  function renderLibraryHeader() {
    const title = document.getElementById('library-title');
    if (!title) return;
    renderAssetGridSettings();
    title.textContent = leftPanelTab === 'combo' ? '커스텀 조합 카드' : '개별 프롬프트';

    const workspaceTitle = document.getElementById('workspace-title-btn');
    const workspaceSortToggle = document.getElementById('workspace-sort-toggle');
    const workspaceTagToggle = document.getElementById('workspace-tag-toggle');
    const workspaceModeToggle = document.getElementById('workspace-mode-toggle');
    const workspaceVariantToggle = document.getElementById('workspace-variant-toggle');
    const workspaceAnotherToggle = document.getElementById('workspace-another-toggle');
    const selectedChipsTitle = document.getElementById('selected-chips-title');
    const isComboTab = leftPanelTab === 'combo';
    const isAssetTab = leftPanelTab === 'asset';
    const isCustomComboMode = isComboTab && isCustomComboTabOpen;
    if (selectedChipsTitle) {
      selectedChipsTitle.textContent = isCustomComboMode ? '커스텀 콤보 카드' : '선택된 프롬프트';
    }

    if (workspaceTitle) {
      const nextTitle = isAssetTab ? getAssetWorkspaceTitle() : (isComboTab ? '커스텀 저장소' : '프롬프트 저장소');
      const titleState = isAssetTab ? 'asset' : (isComboTab ? (isCustomComboMode ? 'custom-combo' : 'combo') : 'prompt');
      workspaceTitle.innerHTML = Array.from(nextTitle, (character) => (
        `<span class="workspace-title-char${character === ' ' ? ' workspace-title-space' : ''}" aria-hidden="true">${character === ' ' ? '&nbsp;' : esc(character)}</span>`
      )).join('');
      workspaceTitle.setAttribute('aria-label', isAssetTab
        ? `${getAssetWorkspaceTitle()} 목록으로 이동`
        : (isComboTab ? `${getAssetWorkspaceTitle()}(으)로 이동` : '커스텀 저장소로 이동'));
      if (workspaceTitle.dataset.workspaceState !== titleState) {
        workspaceTitle.dataset.workspaceState = titleState;
        workspaceTitle.classList.remove('workspace-title-btn-changing');
        void workspaceTitle.offsetWidth;
        workspaceTitle.classList.add('workspace-title-btn-changing');
      }
    }
    if (workspaceSortToggle) {
      workspaceSortToggle.hidden = !isAssetTab;
      workspaceSortToggle.textContent = activePromptTagSort === 'birth'
        ? '출생순'
        : activePromptTagSort === 'random'
          ? '랜덤순'
          : '이름순';
      const nextSort = activePromptTagSort === 'birth' ? '이름순' : '출생순';
      workspaceSortToggle.title = `다음 정렬: ${nextSort}`;
      workspaceSortToggle.classList.toggle('is-changing', shouldAnimatePromptTagSort);
    }
    if (workspaceTagToggle) {
      workspaceTagToggle.hidden = !isAssetTab;
      workspaceTagToggle.classList.toggle('active', isAssetTagBrowserOpen);
      workspaceTagToggle.setAttribute('aria-pressed', isAssetTagBrowserOpen ? 'true' : 'false');
      workspaceTagToggle.textContent = isAssetTagBrowserOpen ? '목록' : '태그';
    }
    if (workspaceModeToggle) {
      workspaceModeToggle.hidden = !isComboTab && !isAssetTab;
      const nextMode = isAssetTab
        ? (assetImageOrientation === 'landscape' ? '가로' : '세로')
        : (isCustomComboMode ? '콤보' : '조합');
      const modeState = isAssetTab
        ? `asset-${assetImageOrientation}`
        : (isCustomComboMode ? 'custom-combo' : 'combo');
      workspaceModeToggle.textContent = nextMode;
      workspaceModeToggle.setAttribute('aria-pressed', isAssetTab ? (assetImageOrientation === 'landscape' ? 'true' : 'false') : (isCustomComboMode ? 'true' : 'false'));
      const orientationLimit = isAssetTab ? getAssetVariantOrientation(activeAssetVariantId) : null;
      workspaceModeToggle.title = isAssetTab
        ? (orientationLimit
          ? `${getAssetConceptOrientationLabel(orientationLimit)} 컨셉입니다. 방향 전환 시 프로필 사진을 표시합니다`
          : `${assetImageOrientation === 'landscape' ? '세로' : '가로'} 에셋으로 전환`)
        : (isCustomComboMode ? '커스텀 조합으로 전환' : '커스텀 콤보로 전환');
      if (workspaceModeToggle.dataset.workspaceState !== modeState) {
        workspaceModeToggle.dataset.workspaceState = modeState;
        workspaceModeToggle.classList.remove('workspace-mode-toggle-changing');
        void workspaceModeToggle.offsetWidth;
        workspaceModeToggle.classList.add('workspace-mode-toggle-changing');
      }
    }
    if (workspaceVariantToggle) {
      workspaceVariantToggle.hidden = !isAssetTab;
      workspaceVariantToggle.textContent = activeAssetVariantId === 'base'
        ? '프로필'
        : (getAssetVariantLabel(activeAssetVariantId) || '컨셉');
      const options = getAssetVariantCycleOptions();
      const activeIndex = findActiveAssetVariantOption(options);
      const next = options[(activeIndex + 1) % options.length];
      workspaceVariantToggle.title = `다음 컨셉: ${next.label}`;
    }
    if (workspaceAnotherToggle) {
      const definitions = getGlobalAnotherDefinitions(prompts, activeAssetVariantId);
      workspaceAnotherToggle.hidden = !isAssetTab;
      workspaceAnotherToggle.title = activeAssetAnotherId
        ? '다음 어나더 또는 기본 사진 보기'
        : (definitions.length ? '다음 어나더 보기' : '등록된 어나더가 없습니다');
    }
  }

  function getAssetVariantOptions() {
    const options = [{ id: 'base', label: '프로필' }];
    const hiddenVariantIds = new Set();
    if (isPrivateStealthModeEnabled()) {
      prompts.forEach(prompt => {
        (prompt.variants || []).forEach(variant => {
          if (variant.isPrivate) hiddenVariantIds.add(variant.id);
        });
      });
    }
    const publicLabels = new Map();
    prompts.forEach(prompt => {
      (Array.isArray(prompt.variants) ? prompt.variants : []).forEach(variant => {
        if (hiddenVariantIds.has(variant.id)) return;
        if (!publicLabels.has(variant.label)) publicLabels.set(variant.label, getAssetConceptScope(variant.label) === null);
        // 공용 컨셉만 이름으로 합친다. 제한 컨셉은 적용 대상을 확인하는 단계에서 따로 정리한다.
        const isDuplicate = options.some(option => option.id === variant.id
          || (publicLabels.get(variant.label) && option.id !== 'base' && option.label === variant.label));
        if (!isDuplicate) options.push({ id: variant.id, label: variant.label });
      });
    });
    return options;
  }

  function getAssetVariantOrientation(variantId) {
    return getAssetConceptOrientation(getAssetVariantLabel(variantId));
  }

  function getAssetConceptOrientationLabel(orientation) {
    return orientation === 'portrait' ? '세로 전용' : orientation === 'landscape' ? '가로 전용' : '가로·세로 모두';
  }

  function assetConceptSupportsOrientation(label) {
    const limit = getAssetConceptOrientation(label);
    return !limit || limit === assetImageOrientation;
  }

  function getVisibleAssetVariantOptions() {
    return getAssetVariantOptions().filter(variant => variant.id === 'base' || assetConceptSupportsOrientation(variant.label));
  }

  function getAssetVariantLabel(variantId) {
    if (variantId === 'base') return null;
    for (const prompt of prompts) {
      const variant = (prompt.variants || []).find(item => item.id === variantId);
      if (variant) return variant.label;
    }
    return null;
  }

  function getAssetVariantScope(variantId) {
    return getAssetConceptScope(getAssetVariantLabel(variantId));
  }

  function findAssetVariantForPrompt(prompt, variantId) {
    const variants = (prompt?.variants || []).filter(item => !item.isPrivate || !isPrivateStealthModeEnabled());
    const exact = variants.find(item => item.id === variantId);
    if (exact || variantId === 'base') return exact;
    const label = getAssetVariantLabel(variantId);
    if (!label || !assetConceptAllowsPrompt(getAssetConceptScope(label), prompt?.id)) return undefined;
    return variants.find(item => item.label === label);
  }

  function getAssetVariantCycleOptions() {
    const seen = new Set();
    return getVisibleAssetVariantOptions().filter(variant => {
      const scope = variant.id === 'base' ? null : getAssetConceptScope(variant.label);
      if (scope === null) return true;
      if (!includeRestrictedAssetConcepts || !scope.length || seen.has(variant.label)) return false;
      if (activeAssetPromptId && !assetConceptAllowsPrompt(scope, activeAssetPromptId)) return false;
      seen.add(variant.label);
      return true;
    });
  }

  function findActiveAssetVariantOption(options) {
    const index = options.findIndex(option => option.id === activeAssetVariantId);
    if (index !== -1 || activeAssetVariantId === 'base') return index;
    const label = getAssetVariantLabel(activeAssetVariantId);
    return options.findIndex(option => option.id !== 'base' && option.label === label);
  }

  function getAssetPromptVariant(prompt) {
    if (!prompt || activeAssetVariantId === 'base') return prompt;
    const variant = findAssetVariantForPrompt(prompt, activeAssetVariantId);
    if (!variant) {
      return {
        id: prompt.id,
        label: activeAssetVariantId,
        mainCategory: prompt.mainCategory,
        subCategory: prompt.subCategory,
        content: prompt.content,
      };
    }
    return { ...variant, id: prompt.id, mainCategory: prompt.mainCategory, subCategory: prompt.subCategory, content: prompt.content };
  }

  function cycleAssetVariant() {
    if (leftPanelTab !== 'asset') return;
    const options = getAssetVariantCycleOptions();
    const activeIndex = findActiveAssetVariantOption(options);
    const next = options[(activeIndex + 1) % options.length];
    if (next.id !== activeAssetVariantId) setAssetVariant(next.id);
  }

  function cycleGlobalAssetAnother() {
    if (leftPanelTab !== 'asset') return;
    const definitions = getGlobalAnotherDefinitions(prompts, activeAssetVariantId);
    if (!definitions.length) {
      showToast('등록된 어나더가 없습니다');
      return;
    }
    const sequence = ['', ...definitions.map(item => item.id)];
    const currentIndex = sequence.indexOf(activeAssetAnotherId);
    activeAssetAnotherId = sequence[(currentIndex + 1) % sequence.length];
    pendingAssetAnotherId = null;
    activeAssetTransitionText = '';
    isAssetAnotherEntryStage1Armed = false;
    document.querySelector('.asset-transition-dialog')?.remove();
    const view = document.getElementById('asset-management-view');
    const previousImages = new Map(
      [...(view?.querySelectorAll('.asset-management-card') || [])]
        .map(card => [card.dataset.promptId, captureAssetImageLayer(getAssetCardPhotoContainer(card))])
        .filter(([, layer]) => !!layer)
    );
    window.clearTimeout(assetAnotherGridCrossfadeTimer);
    renderAssetManagement();
    renderLibraryHeader();
    if (!view) return;
    view.classList.remove('is-another-grid-crossfading');
    void view.offsetWidth;
    view.classList.add('is-another-grid-crossfading');
    view.querySelectorAll('.asset-management-card').forEach(card => {
      const previousLayer = previousImages.get(card.dataset.promptId);
      if (!previousLayer) return;
      getAssetCardPhotoContainer(card).prepend(createAssetPreviousImageLayer(previousLayer, 'asset-management-card-crossfade-previous'));
    });
    assetAnotherGridCrossfadeTimer = window.setTimeout(() => {
      assetAnotherGridCrossfadeTimer = null;
      view.classList.remove('is-another-grid-crossfading');
      view.querySelectorAll('.asset-management-card-crossfade-previous').forEach(image => image.remove());
    }, 380);
  }

  function scrollAssetVariationToSectionTop(variantId) {
    window.requestAnimationFrame(() => {
      const view = document.getElementById('asset-management-view');
      const section = view?.querySelector('.asset-management-detail-variations');
      const card = [...(section?.querySelectorAll('.asset-management-variation-card') || [])]
        .find(item => item.dataset.variantId === String(variantId));
      if (!view || !section || !card) return;

      const sectionRect = section.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const scrollOffset = cardRect.top - sectionRect.top;
      if (section.scrollHeight > section.clientHeight + 1) {
        section.scrollTo({
          top: Math.max(0, section.scrollTop + scrollOffset),
          behavior: 'smooth',
        });
        return;
      }

      card.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'nearest',
      });
    });
  }

  function setAssetVariant(variantId, options = {}) {
    const previousVariantId = activeAssetVariantId;
    const requestedId = String(variantId || 'base');
    const prompt = activeAssetPromptId ? prompts.find(item => String(item.id) === activeAssetPromptId) : null;
    const nextVariantId = findAssetVariantForPrompt(prompt, requestedId)?.id || requestedId;
    if (activeAssetPromptId && !assetConceptAllowsPrompt(getAssetVariantScope(nextVariantId), activeAssetPromptId)) {
      showToast('이 에셋에는 적용되지 않는 컨셉입니다');
      return;
    }
    const orientationLimit = getAssetVariantOrientation(nextVariantId);
    if (orientationLimit && orientationLimit !== assetImageOrientation) {
      showToast(`${getAssetConceptOrientationLabel(orientationLimit)} 컨셉입니다`);
      return;
    }
    const snapshot = previousVariantId !== nextVariantId ? captureAssetImageSnapshot() : null;
    activeAssetVariantId = nextVariantId;
    resetAssetAnotherState();
    skipAssetDetailEnterAnimation = !!snapshot;
    renderAssetManagement();
    skipAssetDetailEnterAnimation = false;
    renderLibraryHeader();
    if (snapshot) animateAssetConceptChange(snapshot);
    if (options.scrollToSectionTop) {
      scrollAssetVariationToSectionTop(detailVariantIdForScroll(nextVariantId));
    }
  }

  function detailVariantIdForScroll(variantId) {
    const prompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
    return findAssetVariantForPrompt(prompt, variantId)?.id || variantId;
  }

  function getAssetCardPhotoContainer(card) {
    return card?.querySelector(':scope > .asset-management-card-photo') || card;
  }

  function getAssetCurrentImage(container) {
    return container?.querySelector(':scope > img:not(.asset-concept-wipe-previous):not(.asset-management-card-crossfade-previous):not(.asset-management-live-media), :scope > .asset-crop-image-frame:not(.asset-concept-wipe-previous):not(.asset-management-card-crossfade-previous) > img') || null;
  }

  function getAssetCurrentImageSrc(container) {
    return getAssetCurrentImage(container)?.src || '';
  }

  // 전환용 이전 사진은 src만이 아니라 크롭 스타일까지 함께 기억해야 원본이 잠깐 비치지 않는다.
  function captureAssetImageLayer(container) {
    const image = getAssetCurrentImage(container);
    return image?.src ? { src: image.src, style: image.getAttribute('style') || '' } : null;
  }

  function createAssetPreviousImageLayer(layer, className) {
    const frame = document.createElement('span');
    frame.className = `asset-crop-image-frame ${className}`;
    frame.setAttribute('aria-hidden', 'true');
    const image = document.createElement('img');
    image.src = layer.src;
    image.alt = '';
    if (layer.style) image.setAttribute('style', layer.style);
    frame.append(image);
    return frame;
  }

  function captureAssetImageSnapshot() {
    const view = document.getElementById('asset-management-view');
    if (!view || leftPanelTab !== 'asset') return null;
    return {
      cards: new Map([...view.querySelectorAll('.asset-management-card')]
        .map(card => [card.dataset.promptId, captureAssetImageLayer(getAssetCardPhotoContainer(card))])),
      detail: captureAssetImageLayer(view.querySelector('.asset-management-detail-image')),
    };
  }

  // 컨셉 전환은 다른 장면으로 넘어가는 느낌이 나도록, 이전 사진을 왼쪽에서 오른쪽으로 걷어내며 새 사진을 드러낸다.
  // 카드마다 조금씩 늦게 시작해 목록 전체에 물결처럼 지나가게 한다.
  function animateAssetConceptChange(snapshot) {
    const view = document.getElementById('asset-management-view');
    if (!view || !snapshot) return;
    window.clearTimeout(assetConceptWipeTimer);
    view.querySelectorAll('.asset-concept-wipe-previous').forEach(image => image.remove());
    const targets = [
      ...[...view.querySelectorAll('.asset-management-card')]
        .map(card => [getAssetCardPhotoContainer(card), snapshot.cards.get(card.dataset.promptId)]),
      [view.querySelector('.asset-management-detail-image'), snapshot.detail],
    ].filter(([container]) => !!container);
    targets.forEach(([container, previousLayer], index) => {
      container.style.setProperty('--asset-concept-wipe-delay', `${Math.min(index, 12) * 28}ms`);
      const currentLayer = captureAssetImageLayer(container);
      if (!previousLayer || (previousLayer.src === currentLayer?.src && previousLayer.style === currentLayer?.style)) return;
      container.append(createAssetPreviousImageLayer(previousLayer, 'asset-concept-wipe-previous'));
    });
    view.classList.remove('is-concept-wiping');
    void view.offsetWidth;
    view.classList.add('is-concept-wiping');
    assetConceptWipeTimer = window.setTimeout(() => {
      assetConceptWipeTimer = null;
      view.classList.remove('is-concept-wiping');
      view.querySelectorAll('.asset-concept-wipe-previous').forEach(image => image.remove());
    }, 560 + Math.min(targets.length - 1, 12) * 28);
  }

  function animateAssetImageChange() {
    const view = document.getElementById('asset-management-view');
    if (!view || leftPanelTab !== 'asset') return;
    window.clearTimeout(assetOrientationTransitionTimer);
    view.classList.remove('asset-image-transitioning');
    void view.offsetWidth;
    view.classList.add('asset-image-transitioning');
    assetOrientationTransitionTimer = window.setTimeout(() => {
      assetOrientationTransitionTimer = null;
      view.classList.remove('asset-image-transitioning');
    }, 360);
  }

  function renderLibraryLayout() {
    const panel = document.querySelector('.panel-library');
    const main = document.querySelector('.main');
    const comboFooter = document.querySelector('.combo-library-footer');
    const selectedPromptGridButton = document.getElementById('selected-prompt-grid-button');
    if (!panel) return;
    const isCustomComboMode = leftPanelTab === 'combo' && isCustomComboTabOpen;
    const isEditOnlyCombinationMode = leftPanelTab === 'combo' && isComposedEditOnlyView;
    const hasSelectedPrompts = selected.some(item => item.source === 'prompt');
    if (!hasSelectedPrompts) activeSelectedPromptGridMode = false;
    const coreSelection = activeSelectedPromptGridMode ? findCoreSubCategorySelection() : null;
    panel.classList.toggle('combo-mode', leftPanelTab === 'combo');
    if (main) main.classList.toggle('combo-mode', leftPanelTab === 'combo');
    if (main) main.classList.toggle('asset-mode', leftPanelTab === 'asset');
    const assetView = document.getElementById('asset-management-view');
    if (assetView) assetView.hidden = leftPanelTab !== 'asset';
    panel.classList.toggle('custom-combo-mode', isCustomComboMode);
    if (main) main.classList.toggle('edit-only-combination-mode', isEditOnlyCombinationMode);
    if (main) main.classList.toggle('custom-combo-theme', isCustomComboMode);
    if (comboFooter) comboFooter.classList.toggle('custom-combo-footer', isCustomComboMode);
    if (selectedPromptGridButton) {
      selectedPromptGridButton.hidden = isCustomComboMode;
      selectedPromptGridButton.classList.toggle('core-quick-access-btn', !!coreSelection);
      selectedPromptGridButton.classList.toggle('selected-prompt-grid-return-feedback', selectedPromptGridReturnFeedback);
      selectedPromptGridButton.removeAttribute('aria-pressed');
      if (coreSelection) {
        const { mainCategory, subCategory } = coreSelection;
        selectedPromptGridButton.disabled = false;
        selectedPromptGridButton.textContent = `핵심 : ${subCategory}`;
        selectedPromptGridButton.title = `${mainCategory} > ${subCategory} 핵심 분류 바로 열기`;
        selectedPromptGridButton.onclick = () => {
          selectedPromptGridReturnFeedback = true;
          if (selectedPromptGridReturnFeedbackTimer) window.clearTimeout(selectedPromptGridReturnFeedbackTimer);
          selectedPromptGridReturnFeedbackTimer = window.setTimeout(() => {
            selectedPromptGridReturnFeedback = false;
            selectedPromptGridReturnFeedbackTimer = null;
            render();
          }, 360);
          openCoreSubCategory(mainCategory, subCategory);
        };
      } else {
        selectedPromptGridButton.disabled = !hasSelectedPrompts;
        selectedPromptGridButton.textContent = '현재 조합 보기';
        selectedPromptGridButton.removeAttribute('title');
        selectedPromptGridButton.onclick = showSelectedPromptGrid;
      }
    }
  }

  function isAssetDetailGestureTap(imageCard) {
    return Number(imageCard?.dataset.gestureUntil || 0) > performance.now();
  }

  // 휠·트랙패드·터치 핀치를 모두 사진 영역 안에서만 처리하고, 제스처 직후의 탭은 미디어 재생으로 넘기지 않는다.
  function bindAssetDetailImageZoom(imageCard) {
    if (!imageCard || imageCard.dataset.zoomBound === '1') return;
    imageCard.dataset.zoomBound = '1';
    const zoom = { scale: 1, x: 0, y: 0 };
    const pointers = new Map();
    let pinch = null;
    let drag = null;
    let gestureStartScale = 1;

    const getZoomImage = () => imageCard.querySelector(':scope > img:not(.asset-management-live-media)');
    const suppressTap = () => {
      imageCard.dataset.gestureUntil = String(performance.now() + 400);
    };

    const applyZoom = () => {
      const rect = imageCard.getBoundingClientRect();
      const maxX = rect.width * (zoom.scale - 1) / 2;
      const maxY = rect.height * (zoom.scale - 1) / 2;
      zoom.x = Math.min(maxX, Math.max(-maxX, zoom.x));
      zoom.y = Math.min(maxY, Math.max(-maxY, zoom.y));
      if (zoom.scale <= 1.001) {
        zoom.scale = 1;
        zoom.x = 0;
        zoom.y = 0;
      }
      imageCard.style.setProperty('--asset-detail-zoom', zoom.scale.toFixed(4));
      imageCard.style.setProperty('--asset-detail-pan-x', `${zoom.x.toFixed(2)}px`);
      imageCard.style.setProperty('--asset-detail-pan-y', `${zoom.y.toFixed(2)}px`);
      imageCard.classList.toggle('is-zoomed', zoom.scale > 1);
      imageCard.setAttribute('aria-label', zoom.scale > 1
        ? `에셋 이미지 ${Math.round(zoom.scale * 100)}% 확대. 휠이나 핀치로 축소`
        : '에셋 이미지. 휠이나 핀치로 확대 또는 축소');
    };

    const zoomAt = (nextScale, clientX, clientY) => {
      const rect = imageCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const scale = Math.min(3, Math.max(1, nextScale));
      const pointerX = clientX - rect.left - rect.width / 2;
      const pointerY = clientY - rect.top - rect.height / 2;
      const imagePointX = (pointerX - zoom.x) / zoom.scale;
      const imagePointY = (pointerY - zoom.y) / zoom.scale;
      zoom.x = pointerX - imagePointX * scale;
      zoom.y = pointerY - imagePointY * scale;
      zoom.scale = scale;
      applyZoom();
    };

    const getPinchState = () => {
      const [a, b] = [...pointers.values()];
      return {
        distance: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
      };
    };

    imageCard.addEventListener('wheel', event => {
      if (!getZoomImage() || event.deltaY === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const nextScale = zoom.scale * Math.exp(-delta * 0.0015);
      if (Math.abs(nextScale - zoom.scale) < 0.001) return;
      zoomAt(nextScale, event.clientX, event.clientY);
    }, { passive: false });

    imageCard.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' || !getZoomImage()) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        pinch = getPinchState();
        drag = null;
        suppressTap();
      } else if (pointers.size === 1 && zoom.scale > 1) {
        drag = { x: event.clientX, y: event.clientY, moved: false };
      }
    });

    imageCard.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size >= 2) {
        const next = getPinchState();
        zoom.x += next.x - pinch.x;
        zoom.y += next.y - pinch.y;
        zoomAt(zoom.scale * next.distance / pinch.distance, next.x, next.y);
        pinch = next;
        suppressTap();
        return;
      }
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      zoom.x += dx;
      zoom.y += dy;
      drag.x = event.clientX;
      drag.y = event.clientY;
      applyZoom();
      suppressTap();
    });

    const endPointer = event => {
      if (!pointers.delete(event.pointerId)) return;
      if (pinch || drag?.moved) suppressTap();
      if (pointers.size < 2) pinch = null;
      if (!pointers.size) drag = null;
    };
    imageCard.addEventListener('pointerup', endPointer);
    imageCard.addEventListener('pointercancel', endPointer);

    // Safari의 트랙패드 핀치는 wheel 대신 gesture 이벤트로 들어온다.
    imageCard.addEventListener('gesturestart', event => {
      if (!getZoomImage()) return;
      event.preventDefault();
      gestureStartScale = zoom.scale;
      suppressTap();
    });
    imageCard.addEventListener('gesturechange', event => {
      if (!getZoomImage() || pointers.size >= 2) return;
      event.preventDefault();
      zoomAt(gestureStartScale * event.scale, event.clientX, event.clientY);
      suppressTap();
    });
    imageCard.addEventListener('gestureend', event => event.preventDefault());
  }

  function renderAssetProfile(prompt, tags, landscapeSrc = '', photoOrientation = 'landscape') {
    const description = String(prompt.description || '');
    const [name = '', birthDate = '', height = '', weight = '', ...notes] = description
      .split(description.includes('|') ? '|' : '_')
      .map(part => part.trim());
    const fields = [
      ['name', '이름', formatDescriptionNamePart(name.replace(/_+/g, ' '))],
      ['birth', '생년월일', formatDescriptionBirthPart(birthDate)],
      ['height', '키', height],
      ['weight', '몸무게', weight],
    ];
    const typedValue = value => `<span class="asset-profile-value" data-profile-value><span>${esc(value)}</span><span aria-hidden="true"></span></span>`;
    const note = notes.filter(Boolean).join(' | ');
    const hasLandscapeImage = promptHasOrientationImage(prompt, photoOrientation);
    const normalizedAdditionalInfo = normalizeAdditionalInfoValues(prompt.additionalInfo);
    const hasAnyAdditionalInfo = normalizeAdditionalInfoFields(additionalInfoFields)
      .some(field => (normalizedAdditionalInfo[field.id] || []).length > 0);
    const additionalInfo = normalizeAdditionalInfoFields(additionalInfoFields).map((field, index) => {
      const values = normalizedAdditionalInfo[field.id] || [];
      return {
        ...field,
        index,
        values: field.multiple ? values : values.slice(0, 1),
      };
    }).filter(field => showMissingAssetVersions || field.values.length > 0);
    const shouldRenderAdditionalInfo = hasAnyAdditionalInfo || (showMissingAssetVersions && additionalInfo.length > 0);
    return `
      <section class="asset-detail-profile" aria-label="에셋 인물 정보" style="--profile-private-delay:${Math.max(0, tags.length - 1) * 60 + 420}ms">
        <button class="asset-profile-landscape${assetImageOrientation === 'portrait' ? ' is-portrait' : ''}${hasLandscapeImage ? '' : ' is-empty'}" type="button" data-profile-exit aria-label="에셋 상세 화면으로 돌아가기" data-profile-reveal data-profile-sequence="0">
          ${landscapeSrc
            ? `<img src="${esc(landscapeSrc)}" alt="${esc(prompt.content || '에셋 프로필 사진')}" style="${getPromptImageCropStyle(prompt, photoOrientation)}" />`
            : `<span>${hasLandscapeImage ? '이미지 로딩 중' : '?'}</span>`}
        </button>
        ${fields.map(([key, label, value], index) => `
          <div class="asset-profile-field asset-profile-field--${key}" data-profile-reveal data-profile-sequence="${index + 1}">
            <span class="asset-profile-label">${label}</span>
            <div class="asset-profile-field-value">${typedValue(value || '미등록')}</div>
          </div>
        `).join('')}
        ${shouldRenderAdditionalInfo ? `<section class="asset-profile-expansion-slot${additionalInfoRevealMode === 'item' ? ' is-item-reveal' : ''}" aria-label="추가 정보">
          ${additionalInfoRevealMode === 'all' ? `<button class="asset-profile-additional-lock" type="button" aria-label="비공개 정보 잠금 해제" aria-expanded="false">
            <span class="asset-profile-private-lock" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <path class="asset-profile-private-shackle" d="M15 22v-7a9 9 0 0 1 18 0v7" />
                <rect class="asset-profile-private-body" x="9" y="20" width="30" height="24" rx="7" />
                <circle class="asset-profile-private-keyhole" cx="24" cy="30" r="2.7" />
                <path class="asset-profile-private-keyhole" d="M24 32v5" />
              </svg>
            </span>
            <span class="asset-profile-lock-copy">
              <strong>비공개 정보</strong>
              <span>터치하여 열람</span>
            </span>
            <span class="asset-profile-private-aperture" aria-hidden="true"></span>
          </button>` : ''}
          ${additionalInfo.map(({ id, label, values, index }) => `
            <div class="asset-profile-additional-item" data-additional-info-id="${esc(id)}" style="--additional-info-index:${index}">
              <span class="asset-profile-additional-label">${esc(label)}</span>
              <span class="asset-profile-additional-body">
                <span class="asset-profile-additional-values">
                  ${values.length
                    ? values.map(value => `<span class="asset-profile-additional-value">${esc(value)}</span>`).join('')
                    : '<span class="asset-profile-additional-value is-missing">미등록</span>'}
                </span>
                ${additionalInfoRevealMode === 'item' ? `<button class="asset-profile-item-lock" type="button" aria-label="${esc(label)} 비공개 정보 열람" aria-expanded="false">
                  <span class="asset-profile-private-lock is-item-lock" aria-hidden="true">
                    <svg viewBox="0 0 48 48">
                      <path class="asset-profile-private-shackle" d="M15 22v-7a9 9 0 0 1 18 0v7" />
                      <rect class="asset-profile-private-body" x="9" y="20" width="30" height="24" rx="7" />
                      <circle class="asset-profile-private-keyhole" cx="24" cy="30" r="2.7" />
                      <path class="asset-profile-private-keyhole" d="M24 32v5" />
                    </svg>
                  </span>
                  <span class="asset-profile-item-lock-copy" aria-hidden="true">터치하여 열람</span>
                </button>` : ''}
              </span>
            </div>
          `).join('')}
        </section>` : ''}
        ${note || tags.length ? `<div class="asset-profile-footer">
          ${note ? `<div class="asset-management-detail-description">${esc(note)}</div>` : ''}
          ${tags.length ? `<div class="asset-management-detail-tags">${tags.map(tag => `<button class="asset-management-detail-tag" type="button" data-asset-tag="${esc(tag)}">${esc(tag)}</button>`).join('')}</div>` : ''}
        </div>` : ''}
      </section>
    `;
  }

  function animateAssetProfileTyping(profile, startedAt) {
    if (!profile || !startedAt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    profile.classList.add('is-revealing');
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ko') : null;
    const revealItems = Array.from(profile.querySelectorAll('[data-profile-reveal]'));
    revealItems.forEach(item => {
      item.style.setProperty('--profile-reveal-delay', `${Number(item.dataset.profileSequence) * 45}ms`);
    });
    let start = 120;
    const fields = Array.from(profile.querySelectorAll('[data-profile-value]'), (value, valueIndex) => {
      const [full, partial] = value.children;
      const text = full.textContent;
      const letters = segmenter
        ? Array.from(segmenter.segment(text), part => part.segment)
        : Array.from(text);
      const duration = Math.min(valueIndex === 0 ? 360 : 300, Math.max(120, letters.length * 20));
      const field = { value, partial, letters, start, duration, count: -1 };
      start += duration + 65;
      return field;
    });
    const frame = now => {
      if (!profile.isConnected) return;
      const elapsed = now - startedAt;
      let typing = false;
      for (const field of fields) {
        const progress = (elapsed - field.start) / field.duration;
        if (progress >= 1) {
          field.value.classList.remove('is-pending', 'is-typing');
          continue;
        }
        typing = true;
        field.value.classList.toggle('is-pending', progress < 0);
        field.value.classList.toggle('is-typing', progress >= 0);
        const count = progress < 0 ? 0 : Math.floor(progress * field.letters.length) + 1;
        if (count !== field.count) {
          field.partial.textContent = field.letters.slice(0, count).join('');
          field.count = count;
        }
      }
      if (typing) {
        requestAnimationFrame(frame);
      } else {
        profile.classList.remove('is-revealing');
        profile.classList.add('is-tag-sequence-ready');
      }
    };
    frame(performance.now());
  }

  function renderAssetManagement() {
    const view = document.getElementById('asset-management-view');
    if (!view || leftPanelTab !== 'asset') return;
    stopAssetGridMediaPlayback();
    view.dataset.imageOrientation = assetImageOrientation;
    const activePrompt = activeAssetPromptId
      ? prompts.find(prompt => String(prompt.id) === String(activeAssetPromptId))
      : null;
    if (!activePrompt || !isAssetDetailImageActive) delete view.dataset.profileTypingStarted;
    document.body.classList.toggle('asset-detail-image-mode', !!(activePrompt && isAssetDetailImageActive));

    if (activePrompt) {
      bindAssetDetailSwipeNavigation(view);
      const restoreDetailToggleFocus = view.contains(document.activeElement)
        && document.activeElement.matches('[data-detail-image-toggle]');
      renderLibraryHeader();
      const detailVariantId = findAssetVariantForPrompt(activePrompt, activeAssetVariantId)?.id || activeAssetVariantId;
      const activeVariant = getAssetPromptVariant(activePrompt);
      const activeImageItem = getActiveAssetImageItem(activePrompt);
      const hasStoredImage = promptHasOrientationImage(activeImageItem, assetImageOrientation)
        && !hasFailedAssetImage(activeImageItem, assetImageOrientation);
      const imageSrc = hasStoredImage ? getPromptImageSource(activeImageItem, assetImageOrientation) : '';
      const canShowProfileOrientation = orientation => promptHasOrientationImage(activePrompt, orientation)
        && !hasFailedAssetImage(activePrompt, orientation);
      const profileOrientation = [assetImageOrientation, assetImageOrientation === 'landscape' ? 'portrait' : 'landscape']
        .find(canShowProfileOrientation) || '';
      const hasLandscapeProfileImage = !!profileOrientation;
      const landscapeProfileSrc = hasLandscapeProfileImage
        ? getPromptImageSource(activePrompt, profileOrientation)
        : '';
      const activeAnother = (activeImageItem !== activeVariant && activeAssetAnotherId)
        ? activeImageItem
        : null;
      const activeMediaOwner = activeAnother || activeVariant;
      const hasPlayableMedia = Array.isArray(activeMediaOwner?.media)
        && activeMediaOwner.media.length > 0;
      const hasDetailImage = !!(activePrompt.detailImageId || activePrompt.detailImageData);
      const detailImageSrc = activePrompt.detailImageData
        || (activePrompt.detailImageId ? (promptImageUrlCache.get(activePrompt.detailImageId) || '') : '');
      const displayedImageSrc = isAssetDetailImageActive ? detailImageSrc : imageSrc;
      const description = formatPromptDescriptionForDisplay(activePrompt.description);
      const tags = normalizePromptTags(activePrompt.tags);
      const promptVariations = [{ id: 'base', label: '프로필' }, ...(Array.isArray(activePrompt.variants) ? activePrompt.variants : [])]
        .filter(variant => variant.id === 'base' || !variant.isPrivate || !isPrivateStealthModeEnabled());
      const hiddenPrivateVariantIds = new Set(
        (activePrompt.variants || [])
          .filter(variant => variant.isPrivate && isPrivateStealthModeEnabled())
          .map(variant => variant.id)
      );
      const variationOptions = showMissingAssetVersions
        ? getVisibleAssetVariantOptions().filter(variant => !hiddenPrivateVariantIds.has(variant.id))
        : promptVariations.filter(variant => variant.id === 'base' || assetConceptSupportsOrientation(variant.label));
      const seenRestricted = new Set();
      const variations = variationOptions.filter(variant => {
        const scope = variant.id === 'base' ? null : getAssetConceptScope(variant.label);
        if (scope === null) return true;
        if (!assetConceptAllowsPrompt(scope, activePrompt.id) || seenRestricted.has(variant.label)) return false;
        seenRestricted.add(variant.label);
        return true;
      }).map(variant => {
          const item = variant.id === 'base'
            ? activePrompt
            : findAssetVariantForPrompt(activePrompt, variant.id);
          const resolvedId = variant.id !== 'base' && item ? item.id : variant.id;
          const displayItem = resolvedId === detailVariantId && activeAssetAnotherId
            ? ((item?.another || []).find(another => another.id === activeAssetAnotherId) || item)
            : item;
          return {
            ...variant,
            id: resolvedId,
            orientation: assetImageOrientation,
            source: displayItem,
            hasImage: !!displayItem
              && promptHasOrientationImage(displayItem, assetImageOrientation)
              && !hasFailedAssetImage(displayItem, assetImageOrientation),
            src: displayItem && promptHasOrientationImage(displayItem, assetImageOrientation)
              ? getPromptImageSource(displayItem, assetImageOrientation)
              : '',
          };
        });
      view.innerHTML = `
        <div class="asset-management-detail">
          <div class="asset-management-detail-layout${isAssetDetailImageActive ? ' is-profile-layout' : ''}">
            <div class="asset-management-detail-main">
              <button class="asset-management-detail-image preview-tag-image-card${isAssetDetailImageActive ? ' is-detail-image' : ''}" type="button" data-prompt-id="${esc(activePrompt.id)}" ${displayedImageSrc || hasPlayableMedia || isAssetDetailImageActive ? '' : 'disabled'}>
                <span class="asset-another-confirm-overlay" id="asset-another-confirm-modal" hidden role="dialog" aria-modal="true" aria-labelledby="asset-another-confirm-title">
                  <span class="asset-another-confirm-card">
                    <span class="asset-another-confirm-glyph" aria-hidden="true">?</span>
                    <span class="asset-another-confirm-content">
                      <span class="asset-another-confirm-text asset-another-confirm-choice" id="asset-another-confirm-title" role="button" tabindex="0" onclick="confirmOpenAssetAnother()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();confirmOpenAssetAnother();}"></span>
                    </span>
                  </span>
                </span>
                ${displayedImageSrc
                  ? `<img src="${displayedImageSrc}" alt="${esc(activePrompt.content || activePrompt.imageName || '에셋 이미지')}" ${isAssetDetailImageActive ? '' : `style="${getPromptImageCropStyle(activeImageItem, assetImageOrientation)}"`} />`
                  : `<span class="empty-state image-empty">${isAssetDetailImageActive
                    ? (hasDetailImage ? '이미지 로딩 중' : '<span class="asset-management-detail-image-missing" aria-label="상세 이미지 없음">?</span>')
                    : (hasStoredImage ? '이미지 로딩 중' : '')}</span>`}
              </button>
            </div>
            <div class="asset-management-detail-variations">
              ${isAssetDetailImageActive ? renderAssetProfile(activePrompt, tags, landscapeProfileSrc, profileOrientation || assetImageOrientation) : ''}
              <div class="asset-management-detail-variations-header">
                <button class="asset-management-detail-variations-title" type="button" aria-expanded="false" aria-controls="asset-management-detail-variation-actions">
                  <span>컨셉</span>
                  <span class="asset-management-detail-variations-chevron" aria-hidden="true"></span>
                </button>
                <div class="asset-management-detail-variation-actions" id="asset-management-detail-variation-actions" hidden>
                  <button class="asset-management-detail-add" type="button" data-asset-action="add-variant" data-prompt-id="${esc(activePrompt.id)}">+ 컨셉</button>
                  <button class="asset-management-detail-add" type="button" data-asset-action="add-media" data-prompt-id="${esc(activePrompt.id)}" data-variant-id="${esc(detailVariantId)}" data-another-id="${esc(activeAssetAnotherId)}">+ 미디어</button>
                  <button class="asset-management-detail-add" type="button" data-asset-action="crop-image">크롭</button>
                  <button class="asset-management-detail-back" type="button" aria-label="에셋 목록으로 돌아가기">목록</button>
                </div>
              </div>
              <div class="asset-management-variation-grid">
                ${variations.map(variation => `
                  <button class="asset-management-variation-card${(isAssetDetailImageActive ? (assetProfileShowcaseVariantId || 'base') : detailVariantId) === variation.id ? ' active' : ''}" type="button" data-variant-id="${esc(variation.id)}" data-orientation="${assetImageOrientation}" ${variation.hasImage ? '' : 'data-missing-concept="1"'}>
                    ${variation.src
                      ? `<span class="asset-crop-image-frame"><img src="${esc(variation.src)}" alt="${esc(variation.label)}" style="${getPromptImageCropStyle(variation.source, assetImageOrientation)}" /></span>`
                      : `<span class="empty-state image-empty">${variation.hasImage
                        ? '이미지 로딩 중'
                        : '<span class="asset-management-missing-mark" aria-label="미수집 컨셉">?</span>'}</span>`}
                    <span class="asset-management-variation-name">${esc(variation.label)}</span>
                    <span class="asset-concept-another-hotspot" data-prompt-id="${esc(activePrompt.id)}" data-variant-id="${esc(variation.id)}" aria-label="${esc(variation.label)} 어나더 추가"></span>
                    ${variation.hasImage ? '' : `<span class="asset-missing-irp-hotspot" aria-label="${esc(variation.label)} IRP 복사"></span>`}
                  </button>
                `).join('')}
              </div>
              ${assetImageOrientation === 'portrait' && !isAssetDetailImageActive ? `
                <div class="asset-management-detail-info">
                  <div class="asset-management-detail-icon is-empty" data-icon-prompt-id="${esc(activePrompt.id)}"></div>
                  <div class="asset-management-detail-info-content">
                    <button class="asset-management-detail-name" type="button" data-detail-image-toggle aria-pressed="${isAssetDetailImageActive}">${esc(activePrompt.content || '이름 없는 에셋')}</button>
                    ${description ? `<div class="asset-management-detail-description">${esc(description)}</div>` : ''}
                    ${tags.length
                      ? `<div class="asset-management-detail-tags">${tags.map(tag => `<button class="asset-management-detail-tag" type="button" data-asset-tag="${esc(tag)}">${esc(tag)}</button>`).join('')}</div>`
                      : ''}
                  </div>
                </div>
              ` : ''}
            </div>
            ${assetImageOrientation === 'landscape' && !isAssetDetailImageActive ? `
              <div class="asset-management-detail-info asset-management-detail-info--landscape">
                <div class="asset-management-detail-icon is-empty" data-icon-prompt-id="${esc(activePrompt.id)}"></div>
                <div class="asset-management-detail-info-content">
                  <button class="asset-management-detail-name" type="button" data-detail-image-toggle aria-pressed="${isAssetDetailImageActive}">${esc(activePrompt.content || '이름 없는 에셋')}</button>
                  ${description ? `<div class="asset-management-detail-description">${esc(description)}</div>` : ''}
                  ${tags.length
                    ? `<div class="asset-management-detail-tags">${tags.map(tag => `<button class="asset-management-detail-tag" type="button" data-asset-tag="${esc(tag)}">${esc(tag)}</button>`).join('')}</div>`
                    : ''}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
      if (assetDetailTransition) {
        view.style.setProperty('--asset-transition-from-x', `${assetDetailTransition.x}px`);
        view.style.setProperty('--asset-transition-from-y', `${assetDetailTransition.y}px`);
        view.style.setProperty('--asset-transition-from-scale-x', String(assetDetailTransition.scaleX));
        view.style.setProperty('--asset-transition-from-scale-y', String(assetDetailTransition.scaleY));
        view.style.setProperty('--asset-transition-origin', assetDetailTransition.origin);
        view.classList.add('asset-detail-shared-transition');
        view.addEventListener('animationend', () => {
          view.classList.remove('asset-detail-shared-transition');
          view.classList.remove('asset-detail-entering');
        }, { once: true });
        assetDetailTransition = null;
      } else if (skipAssetDetailEnterAnimation) {
        view.classList.remove('asset-detail-entering');
      } else {
        view.classList.remove('asset-detail-entering');
        void view.offsetWidth;
        view.classList.add('asset-detail-entering');
      }
      view.querySelector('.asset-management-detail-info')?.addEventListener('click', event => {
        if (isAssetDetailImageActive || event.target.closest?.('.asset-management-detail-tags')) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        stopAssetDetailMediaPlayback();
        isAssetDetailImageActive = true;
        view.dataset.profileTypingStarted = String(performance.now());
        renderAssetManagement();
      }, { capture: true });
      view.querySelector('.asset-management-detail-back')?.addEventListener('click', closeAssetPromptDetail);
      const detailToggle = view.querySelector('[data-detail-image-toggle]');
      detailToggle?.addEventListener('click', () => {
        stopAssetDetailMediaPlayback();
        isAssetDetailImageActive = !isAssetDetailImageActive;
        if (isAssetDetailImageActive) view.dataset.profileTypingStarted = String(performance.now());
        renderAssetManagement();
      });
      view.querySelector('[data-profile-exit]')?.addEventListener('click', event => {
        if (Number(event.currentTarget.dataset.swipeUntil || 0) > performance.now()) return;
        stopAssetDetailMediaPlayback();
        isAssetDetailImageActive = false;
        renderAssetManagement();
      });
      if (restoreDetailToggleFocus) detailToggle?.focus({ preventScroll: true });
      animateAssetProfileTyping(view.querySelector('.asset-detail-profile'), Number(view.dataset.profileTypingStarted));
      view.querySelector('.asset-profile-additional-lock')?.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        const profile = event.currentTarget.closest('.asset-detail-profile');
        profile?.classList.add('is-additional-unlocked');
        event.currentTarget.setAttribute('aria-expanded', 'true');
        event.currentTarget.setAttribute('aria-label', '비공개 정보 열람 완료');
        window.setTimeout(() => {
          if (profile?.isConnected) profile.classList.add('is-additional-unlocked-complete');
        }, 900);
      });
      // 제목을 눌러도 해당 항목이 열리도록 항목 전체를 자물쇠 버튼으로 연결한다.
      view.querySelectorAll('.asset-profile-expansion-slot.is-item-reveal .asset-profile-additional-item').forEach(item => {
        item.addEventListener('click', event => {
          if (item.classList.contains('is-unlocked') || event.target.closest('.asset-profile-item-lock')) return;
          item.querySelector('.asset-profile-item-lock')?.click();
        });
      });
      view.querySelectorAll('.asset-profile-item-lock').forEach(lock => {
        lock.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          const item = event.currentTarget.closest('.asset-profile-additional-item');
          item?.classList.add('is-unlocked');
          event.currentTarget.setAttribute('aria-expanded', 'true');
          event.currentTarget.setAttribute('aria-label', '비공개 정보 열람 완료');
          window.setTimeout(() => item?.classList.add('is-unlock-complete'), 320);
        });
      });
      const variationActionsToggle = view.querySelector('.asset-management-detail-variations-title');
      variationActionsToggle?.addEventListener('click', () => {
        const isExpanded = variationActionsToggle.getAttribute('aria-expanded') === 'true';
        variationActionsToggle.setAttribute('aria-expanded', String(!isExpanded));
        const actions = view.querySelector(`#${variationActionsToggle.getAttribute('aria-controls')}`);
        if (actions) actions.hidden = isExpanded;
      });
      view.querySelector('[data-asset-action="add-variant"]')?.addEventListener('click', event => {
        openAssetVariantModal(event.currentTarget.dataset.promptId);
      });
      view.querySelector('[data-asset-action="add-media"]')?.addEventListener('click', event => {
        openAssetMediaModal(event.currentTarget.dataset.promptId, event.currentTarget.dataset.variantId, event.currentTarget.dataset.anotherId);
      });
      view.querySelector('[data-asset-action="crop-image"]')?.addEventListener('click', openAssetCropModal);
      view.querySelectorAll('[data-asset-tag]').forEach(tag => {
        tag.addEventListener('click', () => setAssetTagFilter(tag.dataset.assetTag));
      });
      view.querySelector('.asset-management-detail-image')?.addEventListener('click', event => {
        if (isAssetDetailGestureTap(event.currentTarget)) return;
        if (isAssetDetailImageActive) {
          if (!hasDetailImage) chooseAssetDetailImage(activePrompt.id);
          return;
        }
        playRandomAssetPromptMedia(activePrompt, event.currentTarget);
      });
      if (isAssetGridMediaPlaybackEnabled && hasPlayableMedia && !isAssetDetailImageActive) {
        syncAssetDetailMediaPlayback(activePrompt, view.querySelector('.asset-management-detail-image'));
      }
      bindAssetDetailImageZoom(view.querySelector('.asset-management-detail-image'));
      view.querySelector('.asset-another-confirm-overlay')?.addEventListener('click', event => {
        event.stopPropagation();
      });
      view.querySelector('.asset-management-detail-image')?.addEventListener('pointerup', event => {
        if (isAssetDetailGestureTap(event.currentTarget)) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const inBottomZone = event.clientY >= rect.bottom - Math.min(96, rect.height * 0.24);
        if (!inBottomZone) return;
        const onLeft = event.clientX <= rect.left + Math.min(96, rect.width * 0.24);
        const onRight = event.clientX >= rect.right - Math.min(96, rect.width * 0.24);
        if (onLeft) {
          armAssetAnotherEntryStage1();
          return;
        }
        if (onRight && isAssetAnotherEntryStage1Armed) {
          isAssetAnotherEntryStage1Armed = false;
          openAssetAnotherConfirmation(activePrompt);
        }

      });
      const getProfileConceptOwner = variation => (variation?.id === 'base'
        ? activePrompt
        : findAssetVariantForPrompt(activePrompt, variation?.id)) || variation?.source || null;
      const getProfileAnotherItems = owner => (Array.isArray(owner?.another) ? owner.another : [])
        .filter(item => promptHasOrientationImage(item, 'landscape')
          || promptHasOrientationImage(item, 'portrait')
          || (Array.isArray(item.media) && item.media.length > 0));
      const showAssetProfileConcept = (variation, options = {}) => {
        const photo = view.querySelector('.asset-profile-landscape');
        if (!photo || !variation) return;
        stopAssetDetailMediaPlayback();
        const owner = getProfileConceptOwner(variation);
        const anotherId = options.anotherId || '';
        const source = (anotherId && getProfileAnotherItems(owner).find(item => item.id === anotherId)) || owner;
        assetProfileShowcaseVariantId = variation.id === 'base' ? '' : variation.id;
        assetProfileShowcaseAnotherId = source !== owner ? anotherId : '';
        const showcaseKey = `${variation.id}:${assetProfileShowcaseAnotherId}`;
        photo.dataset.showcaseId = showcaseKey;
        view.querySelectorAll('.asset-management-variation-card').forEach(card => {
          card.classList.toggle('active', card.dataset.variantId === variation.id);
        });
        const canShow = orientation => !!source
          && promptHasOrientationImage(source, orientation)
          && !hasFailedAssetImage(source, orientation);
        const fallbackOrientation = assetImageOrientation === 'landscape' ? 'portrait' : 'landscape';
        const orientation = [assetImageOrientation, fallbackOrientation].find(canShow) || '';
        const previousLayer = options.transition ? captureAssetImageLayer(photo) : null;
        const renderStatic = () => {
          const src = orientation ? getPromptImageSource(source, orientation) : '';
          photo.classList.toggle('is-empty', !src);
          photo.innerHTML = src
            ? `<img src="${esc(src)}" alt="${esc(variation.label || activePrompt.content || '컨셉 사진')}" ${orientation ? `style="${getPromptImageCropStyle(source, orientation)}"` : ''} />`
            : `<span>${orientation ? '이미지 로딩 중' : '?'}</span>`;
          return !!src;
        };
        const playTransition = () => {
          if (!options.transition || !photo.isConnected) return;
          const className = options.transition === 'another' ? 'is-another-sliding' : 'is-concept-wiping';
          window.clearTimeout(Number(photo.dataset.transitionTimer || 0));
          photo.classList.remove('is-concept-wiping', 'is-another-sliding');
          photo.querySelectorAll('.asset-concept-wipe-previous').forEach(layer => layer.remove());
          const currentLayer = captureAssetImageLayer(photo);
          if (previousLayer && (previousLayer.src !== currentLayer?.src || previousLayer.style !== currentLayer?.style)) {
            photo.append(createAssetPreviousImageLayer(previousLayer, 'asset-concept-wipe-previous'));
          }
          void photo.offsetWidth;
          photo.classList.add(className);
          photo.dataset.transitionTimer = String(window.setTimeout(() => {
            photo.classList.remove(className);
            photo.querySelectorAll('.asset-concept-wipe-previous').forEach(layer => layer.remove());
          }, 560));
        };
        const playMedia = () => {
          if (!isAssetGridMediaPlaybackEnabled || !photo.isConnected) return;
          playRandomAssetPromptMedia(activePrompt, photo, {
            mediaOwner: source,
            key: `profile:${activePrompt.id}:${showcaseKey}`,
          });
        };
        if (renderStatic() || !orientation) {
          playTransition();
          playMedia();
          return;
        }
        loadAssetImageItem(source, orientation).then(() => {
          if (!photo.isConnected || photo.dataset.showcaseId !== showcaseKey) return;
          renderStatic();
          playTransition();
          playMedia();
        });
      };
      const showNextAssetProfileAnother = () => {
        const variation = variations.find(item => item.id === (assetProfileShowcaseVariantId || 'base'));
        const items = getProfileAnotherItems(getProfileConceptOwner(variation));
        if (!variation || !items.length) {
          showToast('등록된 어나더가 없습니다');
          return;
        }
        const sequence = ['', ...items.map(item => item.id)];
        const nextId = sequence[(sequence.indexOf(assetProfileShowcaseAnotherId) + 1) % sequence.length];
        showAssetProfileConcept(variation, { anotherId: nextId, transition: 'another' });
      };
      const showAdjacentAssetProfileConcept = step => {
        if (variations.length < 2) return;
        const currentIndex = Math.max(0, variations.findIndex(item => item.id === (assetProfileShowcaseVariantId || 'base')));
        const next = variations[(currentIndex + step + variations.length) % variations.length];
        showAssetProfileConcept(next, { transition: 'concept' });
      };
      if (!isAssetDetailImageActive) {
        assetProfileShowcaseVariantId = '';
        assetProfileShowcaseAnotherId = '';
      } else if (assetProfileShowcaseVariantId || assetProfileShowcaseAnotherId) {
        const showcase = variations.find(variation => variation.id === (assetProfileShowcaseVariantId || 'base'));
        if (showcase) showAssetProfileConcept(showcase, { anotherId: assetProfileShowcaseAnotherId });
        else {
          assetProfileShowcaseVariantId = '';
          assetProfileShowcaseAnotherId = '';
        }
      }
      const profilePhoto = view.querySelector('.asset-profile-landscape');
      if (profilePhoto) {
        let swipeStart = null;
        profilePhoto.addEventListener('pointerdown', event => {
          if (event.button > 0) return;
          swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
        });
        profilePhoto.addEventListener('pointercancel', () => { swipeStart = null; });
        profilePhoto.addEventListener('dragstart', event => event.preventDefault());
        profilePhoto.addEventListener('pointerup', event => {
          if (!swipeStart || swipeStart.id !== event.pointerId) return;
          const dx = event.clientX - swipeStart.x;
          const dy = event.clientY - swipeStart.y;
          swipeStart = null;
          const isHorizontal = Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2;
          const isDown = dy >= 40 && dy > Math.abs(dx) * 1.2;
          if (!isHorizontal && !isDown) return;
          // 스와이프 뒤에 따라오는 click이 상세 화면 탈출로 처리되지 않도록 막는다.
          profilePhoto.dataset.swipeUntil = String(performance.now() + 400);
          if (isHorizontal) showAdjacentAssetProfileConcept(dx < 0 ? -1 : 1);
          else showNextAssetProfileAnother();
        });
      }
      view.querySelectorAll('.asset-management-variation-card').forEach(card => {
        card.addEventListener('click', event => {
          if (isAssetDetailImageActive) {
            event.preventDefault();
            event.stopPropagation();
            showAssetProfileConcept(variations.find(variation => variation.id === card.dataset.variantId), { transition: 'concept' });
            return;
          }
          if (!isAssetDetailImageActive && event.target.closest?.('.asset-concept-another-hotspot')) {
            event.preventDefault();
            event.stopPropagation();
            openAssetAnotherModal(activePrompt.id, card.dataset.variantId);
            return;
          }
          if (!isAssetDetailImageActive && card.dataset.missingConcept === '1') {
            const anotherId = card.dataset.variantId === detailVariantId ? activeAssetAnotherId : '';
            if (event.target.closest?.('.asset-missing-irp-hotspot')) {
              event.preventDefault();
              event.stopPropagation();
              copyAssetSlotIrp(activePrompt, card.dataset.variantId, anotherId);
              return;
            }
            chooseAssetSlotImage(activePrompt.id, card.dataset.variantId, anotherId);
            return;
          }
          setAssetVariant(card.dataset.variantId, { scrollToSectionTop: true });
        });
      });
      variations.forEach(variation => {
        const item = variation.source;
        if (!variation.hasImage || variation.src || !item) return;
        loadAssetImageItem(item, variation.orientation).then(() => {
          if (activeAssetPromptId === activePrompt.id) renderAssetManagement();
        });
      });
      if (hasStoredImage && !imageSrc) {
        loadAssetImageItem(activeImageItem, assetImageOrientation).then(() => {
          if (activeAssetPromptId === activePrompt.id) renderAssetManagement();
        });
      }
      if (isAssetDetailImageActive && hasLandscapeProfileImage && !landscapeProfileSrc) {
        loadAssetImageItem(activePrompt, profileOrientation).then(() => {
          if (activeAssetPromptId === activePrompt.id && isAssetDetailImageActive) renderAssetManagement();
        });
      }
      if (isAssetDetailImageActive && activePrompt.detailImageId && !detailImageSrc) {
        getPromptImageObjectUrl(activePrompt.detailImageId).then(() => {
          if (activeAssetPromptId === activePrompt.id && isAssetDetailImageActive) renderAssetManagement();
        });
      }
      getAssetConceptAnotherItems(activePrompt, activeAssetVariantId).forEach(item => {
        if (!getPromptImageSource(item, assetImageOrientation)) loadAssetImageItem(item, assetImageOrientation);
      });
      const detailIcon = view.querySelector('.asset-management-detail-icon');
      renderAssetIcon(activePrompt, detailIcon).then(() => {
        if (detailIcon?.isConnected) bindAssetDetailIconAction(activePrompt, detailIcon);
      });
      renderAssetAnotherConfirmIcon(activePrompt, view.querySelector('.asset-another-confirm-glyph'));
      return;
    }

    if (isAssetTagBrowserOpen && !activeAssetTagFilter) {
      const coreTagPrompts = getVisibleCoreAssetPrompts();
      const availableTags = uniqueInOrder(coreTagPrompts.flatMap(prompt => normalizePromptTags(prompt.tags)));
      const availableSet = new Set(availableTags);
      const orderedTags = [];
      const orderedLayout = [];
      getCoreSubCategorySelections().forEach(({ mainCategory, subCategory }) => {
        const scopeTags = uniqueInOrder(
          getSortedPromptsForSubCategory(mainCategory, subCategory)
            .flatMap(prompt => normalizePromptTags(prompt.tags))
        );
        getPromptTagLayoutForCategory(mainCategory, subCategory, scopeTags).forEach(item => {
          if (item.type === 'divider') {
            orderedLayout.push({ type: 'divider', id: `${mainCategory}:${subCategory}:${item.id}` });
            return;
          }
          if (availableSet.has(item.tag) && !orderedTags.includes(item.tag)) {
            orderedTags.push(item.tag);
            orderedLayout.push({ type: 'tag', tag: item.tag });
          }
        });
      });
      availableTags.forEach(tag => {
        if (orderedTags.includes(tag)) return;
        orderedTags.push(tag);
        orderedLayout.push({ type: 'tag', tag });
      });
      const tags = orderedTags;
      view.innerHTML = `
        <div class="asset-management-tag-browser">
          <div class="asset-management-tag-browser-header">
            <strong>에셋 태그</strong>
            <span>${tags.length}개</span>
          </div>
          <div class="asset-management-tag-browser-list">
            ${orderedLayout.map(item => {
              if (item.type === 'divider') {
                return '<span class="asset-management-tag-divider" aria-hidden="true"></span>';
              }
              const count = coreTagPrompts.filter(prompt => normalizePromptTags(prompt.tags).includes(item.tag)).length;
              return `<button class="asset-management-tag-chip" type="button" data-asset-browser-tag="${esc(item.tag)}">${esc(item.tag)} <span>${count}</span></button>`;
            }).join('') || '<div class="asset-management-empty">표시할 태그가 없습니다.</div>'}
          </div>
        </div>
      `;
      view.querySelectorAll('[data-asset-browser-tag]').forEach(button => {
        button.addEventListener('click', () => {
          isAssetTagBrowserOpen = false;
          setAssetTagFilter(button.dataset.assetBrowserTag);
        });
      });
      return;
    }

    const coreSelections = getCoreSubCategorySelections();
    if (coreSelections.length === 0) {
      view.innerHTML = '<div class="asset-management-empty">핵심 분류가 없습니다.</div>';
      return;
    }

    const pendingLoads = [];
    const corePrompts = getAssetGridPrompts(coreSelections);
    const isSingleColumn = assetGridColumns === 1 && assetImageOrientation === 'landscape';
    view.innerHTML = `
      ${activeAssetTagFilter
        ? `<div class="asset-management-filter-bar"><span class="workspace-asset-filter" aria-current="true"><span>${esc(activeAssetTagFilter)}</span></span></div>`
        : ''}
      <div class="asset-management-grid${isSingleColumn ? ' is-single' : ''}${assetGridColumns === 1 && !isSingleColumn ? ' is-single-fallback' : ''}">
        ${corePrompts.map(prompt => {
        const activeVariant = getAssetPromptVariant(prompt);
        const another = activeAssetAnotherId
          ? (activeVariant?.another || []).find(item => item.id === activeAssetAnotherId)
          : null;
        const photo = another || activeVariant;
        const hasStoredImage = promptHasOrientationImage(photo, assetImageOrientation)
          && !hasFailedAssetImage(photo, assetImageOrientation);
        const imageSrc = hasStoredImage ? getPromptImageSource(photo, assetImageOrientation) : '';
        if (hasStoredImage && !imageSrc) pendingLoads.push(photo);
        const label = prompt.content || prompt.imageName || '이름 없는 에셋';
        const description = formatPromptDescriptionForDisplay(prompt.description);
        const photoMarkup = imageSrc
          ? `<span class="asset-crop-image-frame"><img src="${imageSrc}" alt="${esc(label)}" style="${getPromptImageCropStyle(photo, assetImageOrientation)}" /></span>`
          : `<span class="empty-state${hasStoredImage ? '' : ' image-empty'}">${hasStoredImage
            ? '이미지 로딩 중'
            : '<span class="asset-management-missing-mark" aria-label="미수집 컨셉">?</span>'}</span>`;
        if (isSingleColumn) {
          const tags = normalizePromptTags(prompt.tags);
          return `
            <article class="asset-management-card asset-management-card--single preview-tag-image-card" data-prompt-id="${esc(prompt.id)}" title="${esc(label)}">
              <div class="asset-management-card-photo">${photoMarkup}</div>
              <div class="asset-management-card-side">
                <div class="asset-management-card-icon is-empty" data-card-icon-prompt-id="${esc(prompt.id)}"><span aria-hidden="true">?</span></div>
                <div class="asset-management-card-copy">
                  <span class="asset-management-card-name">${esc(label)}</span>
                  ${description ? `<span class="asset-management-card-description">${esc(description)}</span>` : ''}
                  ${tags.length ? `<span class="asset-management-card-tags">${tags.map(tag => `<span class="asset-management-card-tag">${esc(tag)}</span>`).join('')}</span>` : ''}
                </div>
              </div>
            </article>
          `;
        }
        return `
          <article class="asset-management-card preview-tag-image-card" data-prompt-id="${esc(prompt.id)}" title="${esc(label)}">
            ${photoMarkup}
            <span class="asset-management-card-name">${esc(label)}</span>
            ${description ? `<span class="asset-management-card-description">${esc(description)}</span>` : ''}
          </article>
        `;
        }).join('') || '<div class="asset-management-empty">등록된 에셋이 없습니다.</div>'}
      </div>
    `;
    view.classList.remove('asset-detail-entering');

    if (isSingleColumn) renderAssetCardIcons(view, corePrompts);
    view.querySelectorAll('.asset-management-card').forEach(card => {
      card.addEventListener('click', () => openAssetPromptDetail(card.dataset.promptId, getAssetCardPhotoContainer(card).getBoundingClientRect()));
    });
    if (pendingLoads.length) {
      Promise.all(pendingLoads.map(item => loadAssetImageItem(item, assetImageOrientation)))
        .then(() => renderAssetManagement());
    } else {
      syncAssetGridMediaPlayback();
    }
    shouldAnimatePromptTagSort = false;
  }

  function getAssetGridMediaItems(prompt) {
    const variant = getAssetPromptVariant(prompt);
    const another = activeAssetAnotherId
      ? (variant?.another || []).find(item => item.id === activeAssetAnotherId)
      : null;
    const owner = another || variant;
    return Array.isArray(owner?.media) ? owner.media.filter(Boolean) : [];
  }

  const ASSET_GRID_MEDIA_FADE_MS = 480;

  function fadeOutAssetGridMediaElement(element) {
    if (!element) return;
    element.classList.remove('is-visible');
    element.classList.add('is-leaving');
    if (element.tagName === 'VIDEO') element.pause();
    window.setTimeout(() => {
      element.removeAttribute('src');
      if (element.tagName === 'VIDEO') element.load();
      element.remove();
    }, ASSET_GRID_MEDIA_FADE_MS + 40);
  }

  function stopAssetGridCardMedia(card) {
    if (!card) return;
    const currentToken = assetGridMediaTokens.get(card) || 0;
    assetGridMediaTokens.set(card, currentToken + 1);
    const player = activeAssetGridMediaPlayers.get(card);
    if (player?.timer) window.clearTimeout(player.timer);
    card.querySelectorAll('.asset-management-card-media').forEach(fadeOutAssetGridMediaElement);
    activeAssetGridMediaPlayers.delete(card);
    card.classList.remove('is-playing-grid-media');
  }

  function stopAssetGridMediaPlayback() {
    assetGridMediaObserver?.disconnect();
    assetGridMediaObserver = null;
    [...activeAssetGridMediaPlayers.keys()].forEach(stopAssetGridCardMedia);
    assetGridMediaIndexes.clear();
  }

  function toggleAssetGridMediaPlayback() {
    setAssetGridMediaPlayback(!isAssetGridMediaPlaybackEnabled);
  }

  function setAssetGridMediaPlayback(enabled, options = {}) {
    isAssetGridMediaPlaybackEnabled = enabled === true;
    stopAssetGridMediaPlayback();
    stopAssetDetailMediaPlayback();
    renderAssetMediaPlaybackSettings();
    if (options.persist === false) return;
    saveSettings();
    renderLibraryHeader();
    if (isAssetGridMediaPlaybackEnabled) {
      if (activeAssetPromptId) {
        const prompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
        syncAssetDetailMediaPlayback(
          prompt,
          document.querySelector('.asset-management-detail-image'),
        );
      } else {
        syncAssetGridMediaPlayback();
      }
    }
  }

  function syncAssetGridMediaPlayback() {
    if (!isAssetGridMediaPlaybackEnabled || activeAssetPromptId || leftPanelTab !== 'asset') return;
    const view = document.getElementById('asset-management-view');
    const cards = [...(view?.querySelectorAll('.asset-management-card') || [])];
    if (!cards.length) return;

    const handleIntersection = entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > 0 && !document.hidden) {
          startAssetGridCardMedia(entry.target);
        } else {
          stopAssetGridCardMedia(entry.target);
        }
      });
    };

    if ('IntersectionObserver' in window) {
      assetGridMediaObserver = new IntersectionObserver(handleIntersection, {
        root: null,
        rootMargin: '0px',
        threshold: 0.01,
      });
      cards.forEach(card => assetGridMediaObserver.observe(card));
      return;
    }
    cards.filter(card => {
      const rect = card.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
    }).forEach(startAssetGridCardMedia);
  }

  function advanceAssetGridCardMedia(card, prompt, nextIndex, token) {
    if (token !== assetGridMediaTokens.get(card) || !isAssetGridMediaPlaybackEnabled) return;
    assetGridMediaIndexes.set(prompt.id, nextIndex);
    const current = activeAssetGridMediaPlayers.get(card);
    if (current?.timer) window.clearTimeout(current.timer);
    // 이전 미디어는 다음 미디어가 페이드인을 시작할 때까지 그대로 남겨 암전을 막는다.
    startAssetGridCardMedia(card, { previous: current?.element || null });
  }

  function getAssetMediaNextIndex(length, currentIndex, playbackMode = assetMediaPlaybackMode) {
    if (length <= 1) return 0;
    if (playbackMode === 'random') {
      const offset = 1 + Math.floor(Math.random() * (length - 1));
      return (currentIndex + offset) % length;
    }
    return (currentIndex + 1) % length;
  }

  async function startAssetGridCardMedia(card, options = {}) {
    const previous = options.previous || null;
    if (!card || (activeAssetGridMediaPlayers.has(card) && !previous)) return;
    const abort = () => {
      if (previous) fadeOutAssetGridMediaElement(previous);
      activeAssetGridMediaPlayers.delete(card);
      card.classList.remove('is-playing-grid-media');
    };
    if (!isAssetGridMediaPlaybackEnabled || activeAssetPromptId || leftPanelTab !== 'asset') return abort();
    const prompt = prompts.find(item => String(item.id) === String(card.dataset.promptId));
    const media = getAssetGridMediaItems(prompt);
    if (!prompt || !media.length) return abort();

    const token = (assetGridMediaTokens.get(card) || 0) + 1;
    assetGridMediaTokens.set(card, token);
    const index = (assetGridMediaIndexes.get(prompt.id) || 0) % media.length;
    const entry = media[index];
    const nextIndex = getAssetMediaNextIndex(media.length, index);
    const src = entry.data || (entry.mediaId ? await getPromptImageObjectUrl(entry.mediaId) : '');
    if (token !== assetGridMediaTokens.get(card)) return;
    if (!src || !card.isConnected || !isAssetGridMediaPlaybackEnabled || activeAssetPromptId || leftPanelTab !== 'asset') return abort();

    const isVideo = String(entry.mimeType || '').startsWith('video/');
    const player = document.createElement(isVideo ? 'video' : 'img');
    player.className = 'asset-management-card-media';
    player.alt = '';
    const activePlayer = { element: player, timer: null };
    activeAssetGridMediaPlayers.set(card, activePlayer);

    if (isVideo) {
      player.muted = true;
      player.defaultMuted = true;
      player.playsInline = true;
      player.setAttribute('playsinline', '');
      player.setAttribute('muted', '');
      player.controls = false;
      player.loop = media.length === 1;
      player.preload = 'auto';
      player.addEventListener('ended', () => advanceAssetGridCardMedia(card, prompt, nextIndex, token), { once: true });
    }
    player.src = src;

    getAssetCardPhotoContainer(card).appendChild(player);
    const ready = await waitForAssetMediaReady(player, isVideo);
    if (token !== assetGridMediaTokens.get(card)) {
      player.remove();
      return;
    }
    if (!ready || !card.isConnected) {
      player.remove();
      abort();
      return;
    }

    if (isVideo) {
      try {
        await player.play();
        await waitForAssetVideoFrame(player);
      } catch {
        if (token === assetGridMediaTokens.get(card)) {
          player.remove();
          abort();
        }
        return;
      }
      if (token !== assetGridMediaTokens.get(card)) return;
    }

    card.classList.add('is-playing-grid-media');
    window.requestAnimationFrame(() => player.classList.add('is-visible'));
    if (previous) window.setTimeout(() => fadeOutAssetGridMediaElement(previous), ASSET_GRID_MEDIA_FADE_MS);

    if (!isVideo && media.length > 1) {
      activePlayer.timer = window.setTimeout(
        () => advanceAssetGridCardMedia(card, prompt, nextIndex, token),
        5000,
      );
    }
  }

  function waitForAssetVideoFrame(player) {
    return new Promise(resolve => {
      const fallback = window.setTimeout(resolve, 250);
      const done = () => {
        window.clearTimeout(fallback);
        resolve();
      };
      if (typeof player.requestVideoFrameCallback === 'function') {
        player.requestVideoFrameCallback(done);
      } else {
        player.addEventListener('timeupdate', done, { once: true });
      }
    });
  }

  async function loadAssetImageItem(item, orientation) {
    if (!item) return false;
    const { imageId } = getPromptImageSlot(item, orientation);
    if (!imageId || promptImageUrlCache.has(imageId)) return promptImageUrlCache.has(imageId);
    const loaded = !!(await getPromptImageObjectUrl(imageId));
    if (!loaded) failedAssetImageIds.add(imageId);
    return loaded;
  }

  function hasFailedAssetImage(item, orientation) {
    const { imageId } = getPromptImageSlot(item, orientation);
    return !!imageId && failedAssetImageIds.has(imageId);
  }

  function setAssetTagFilter(tag) {
    resetAssetAnotherState();
    activeAssetTagFilter = String(tag || '');
    activeAssetPromptId = null;
    renderAssetManagement();
    renderLibraryHeader();
  }

  // 에셋 그리드에 실제로 보이는 순서. 상세 화면의 좌우 스와이프도 같은 순서를 따른다.
  function getAssetGridPrompts(coreSelections = getCoreSubCategorySelections()) {
    const scope = getAssetVariantScope(activeAssetVariantId);
    return sortPromptsForTagGrid(coreSelections.flatMap(({ mainCategory, subCategory }) => (
      getSortedPromptsForSubCategory(mainCategory, subCategory)
    ))).filter(prompt => (
      !activeAssetTagFilter || normalizePromptTags(prompt.tags).includes(activeAssetTagFilter)
    )).filter(prompt => {
      if (!assetConceptAllowsPrompt(scope, prompt.id)) return false;
      if (showMissingAssetVersions) return true;
      const activeVariant = getAssetPromptVariant(prompt);
      const another = activeAssetAnotherId
        ? (activeVariant?.another || []).find(item => item.id === activeAssetAnotherId)
        : null;
      const photo = another || activeVariant;
      const hasVariant = activeAssetVariantId === 'base'
        || !!findAssetVariantForPrompt(prompt, activeAssetVariantId);
      if (!hasVariant) return false;
      return promptHasOrientationImage(photo, assetImageOrientation);
    });
  }

  function getVisibleCoreAssetPrompts() {
    return getCoreSubCategorySelections().flatMap(({ mainCategory, subCategory }) => (
      getSortedPromptsForSubCategory(mainCategory, subCategory)
    ));
  }

  function toggleAssetTagBrowser() {
    if (leftPanelTab !== 'asset') return;
    resetAssetAnotherState();
    activeAssetTagFilter = '';
    activeAssetPromptId = null;
    isAssetTagBrowserOpen = !isAssetTagBrowserOpen;
    renderAssetManagement();
    renderLibraryHeader();
  }

  function clearAssetTagFilter() {
    if (!activeAssetTagFilter) return;
    resetAssetAnotherState();
    activeAssetTagFilter = '';
    renderAssetManagement();
    renderLibraryHeader();
  }

  function openAssetPromptDetail(promptId, sourceRect = null, { keepImageMode = false } = {}) {
    stopAssetGridMediaPlayback();
    stopAssetDetailMediaPlayback();
    isAssetDetailImageActive = keepImageMode;
    assetProfileShowcaseVariantId = '';
    assetProfileShowcaseAnotherId = '';
    const view = document.getElementById('asset-management-view');
    if (keepImageMode && view) view.dataset.profileTypingStarted = String(performance.now());
    const nextPromptId = String(promptId || '');
    if (!assetConceptAllowsPrompt(getAssetVariantScope(activeAssetVariantId), nextPromptId)) {
      activeAssetVariantId = 'base';
      resetAssetAnotherState();
    } else {
      const prompt = prompts.find(item => String(item.id) === nextPromptId);
      const variant = findAssetVariantForPrompt(prompt, activeAssetVariantId);
      if (variant && variant.id !== activeAssetVariantId) {
        activeAssetVariantId = variant.id;
        resetAssetAnotherState();
      }
    }
    activeAssetPromptId = nextPromptId;
    if (sourceRect) {
      const next = getAssetDetailTargetRect();
      if (next) {
        assetDetailTransition = {
          x: sourceRect.left - next.left,
          y: sourceRect.top - next.top,
          scaleX: next.width > 0 ? sourceRect.width / next.width : 1,
          scaleY: next.height > 0 ? sourceRect.height / next.height : 1,
          origin: `${((sourceRect.left + sourceRect.width / 2) - next.left) / next.width * 100}% ${((sourceRect.top + sourceRect.height / 2) - next.top) / next.height * 100}%`,
        };
      }
    }
    renderAssetManagement();
    renderLibraryHeader();
  }

  // 위로 스와이프 시 되돌아갈 수 있도록 스와이프로 떠난 에셋 id를 순서대로 쌓아 둔다.
  const assetDetailSwipeHistory = [];

  // direction: 'prev' | 'next' | 'random' | 'back'. 이전/다음은 현재 그리드 순서를 따라 끝에서 반대쪽으로 순환한다.
  function navigateAssetDetail(direction) {
    const list = getAssetGridPrompts();
    const currentIndex = list.findIndex(prompt => String(prompt.id) === String(activeAssetPromptId));
    let target = null;
    if (direction === 'back') {
      while (assetDetailSwipeHistory.length && !target) {
        const id = assetDetailSwipeHistory.pop();
        if (String(id) !== String(activeAssetPromptId)) target = prompts.find(prompt => String(prompt.id) === String(id)) || null;
      }
      if (!target) {
        showToast('돌아갈 이전 에셋이 없습니다');
        return;
      }
    } else if (direction === 'random') {
      const candidates = list.filter(prompt => String(prompt.id) !== String(activeAssetPromptId));
      target = candidates[Math.floor(Math.random() * candidates.length)] || null;
    } else if (list.length > 1 || currentIndex < 0) {
      const step = direction === 'prev' ? -1 : 1;
      const base = currentIndex < 0 ? (step > 0 ? -1 : 0) : currentIndex;
      target = list[(base + step + list.length) % list.length] || null;
    }
    if (!target) {
      showToast('넘어갈 다른 에셋이 없습니다');
      return;
    }
    if (direction !== 'back' && activeAssetPromptId) {
      assetDetailSwipeHistory.push(activeAssetPromptId);
      if (assetDetailSwipeHistory.length > 50) assetDetailSwipeHistory.shift();
    }
    openAssetPromptDetail(target.id, null, { keepImageMode: isAssetDetailImageActive });
    const view = document.getElementById('asset-management-view');
    if (!view) return;
    const swipeClass = `asset-detail-swipe-${direction}`;
    view.classList.remove('asset-detail-entering', 'asset-detail-swipe-prev', 'asset-detail-swipe-next', 'asset-detail-swipe-random', 'asset-detail-swipe-back');
    void view.offsetWidth;
    view.classList.add(swipeClass);
    window.setTimeout(() => view.classList.remove(swipeClass), 420);
  }

  // 탑바 아래 상세 화면 전체에서 스와이프로 에셋을 넘긴다. 몰입 모드에서는 어나더 스와이프를 쓰는 상단 사진만 제외한다.
  function bindAssetDetailSwipeNavigation(view) {
    if (!view || view.dataset.assetSwipeBound) return;
    view.dataset.assetSwipeBound = '1';
    let gesture = null;
    let suppressClickUntil = 0;

    const scrollableAncestor = (element, axis) => {
      for (let node = element; node && node !== view; node = node.parentElement) {
        const style = getComputedStyle(node);
        const overflow = axis === 'x' ? style.overflowX : style.overflowY;
        const canScroll = axis === 'x'
          ? node.scrollWidth > node.clientWidth + 1
          : node.scrollHeight > node.clientHeight + 1;
        if (canScroll && /(auto|scroll)/.test(overflow)) return node;
      }
      return null;
    };

    const canStart = target => activeAssetPromptId
      && view.querySelector('.asset-management-detail')
      // 컨셉 카드 영역 스크롤이 스와이프로 오판되지 않도록 왼쪽 메인 사진에서 시작한 제스처만 받는다.
      && target.closest?.('.asset-management-detail-main')
      && !target.closest?.('input, textarea, select, [contenteditable="true"], .asset-another-confirm-overlay:not([hidden])')
      && !view.querySelector('.asset-management-detail-image.is-zoomed');

    const start = (x, y, target) => {
      gesture = canStart(target) ? { x, y, target, time: performance.now() } : null;
    };

    const finish = (x, y) => {
      if (!gesture) return;
      const { target } = gesture;
      const dx = x - gesture.x;
      const dy = y - gesture.y;
      const elapsed = performance.now() - gesture.time;
      gesture = null;
      if (elapsed > 900) return;
      const imageCard = view.querySelector('.asset-management-detail-image');
      if (Number(imageCard?.dataset.gestureUntil || 0) > performance.now()) return;
      let direction = '';
      if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (scrollableAncestor(target, 'x')) return;
        direction = dx < 0 ? 'prev' : 'next';
      } else if (dy >= 70 && dy > Math.abs(dx) * 1.3) {
        const scroller = scrollableAncestor(target, 'y');
        if (scroller && scroller.scrollTop > 0) return;
        direction = 'random';
      } else if (dy <= -70 && -dy > Math.abs(dx) * 1.3) {
        const scroller = scrollableAncestor(target, 'y');
        if (scroller && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) return;
        direction = 'back';
      }
      if (!direction) return;
      suppressClickUntil = performance.now() + 450;
      navigateAssetDetail(direction);
    };

    // 터치는 touch 이벤트로 받는다. 네이티브 스크롤이 끼어들면 pointer 이벤트는 pointercancel로 끊기기 때문이다.
    view.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) {
        gesture = null;
        return;
      }
      const touch = event.touches[0];
      start(touch.clientX, touch.clientY, event.target);
    }, { passive: true });
    view.addEventListener('touchend', event => {
      if (event.touches.length) {
        gesture = null;
        return;
      }
      const touch = event.changedTouches[0];
      if (touch) finish(touch.clientX, touch.clientY);
    }, { passive: true });
    view.addEventListener('touchcancel', () => { gesture = null; }, { passive: true });

    view.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.button > 0) return;
      start(event.clientX, event.clientY, event.target);
    });
    view.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') return;
      finish(event.clientX, event.clientY);
    });

    // 스와이프 직후 따라오는 click이 카드·이미지 동작으로 처리되지 않게 막는다.
    view.addEventListener('click', event => {
      if (performance.now() >= suppressClickUntil) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }, { capture: true });
  }

  function getAssetDetailTargetRect() {
    const view = document.getElementById('asset-management-view');
    const viewportWidth = view?.clientWidth || window.innerWidth;
    const viewportHeight = view?.clientHeight || window.innerHeight;
    const detailTop = (view?.getBoundingClientRect().top || 0) + 20;
    if (assetImageOrientation === 'landscape') {
      const width = Math.min(viewportWidth * 0.68, (viewportHeight - 92) * 4 / 3);
      return {
        left: (view?.getBoundingClientRect().left || 0) + 20,
        top: detailTop,
        width,
        height: width * 3 / 4,
      };
    }
    const height = viewportHeight - 84;
    return {
      left: (view?.getBoundingClientRect().left || 0) + 20,
      top: detailTop,
      width: height * 3 / 4,
      height,
    };
  }

  function getAssetPromptVariantForId(prompt, variantId) {
    const variant = (Array.isArray(prompt?.variants) ? prompt.variants : [])
      .find(item => item.id === variantId);
    return variant ? { ...variant, id: prompt.id } : prompt;
  }

  function updateAssetImageUploadFields(prefix, orientationLimit) {
    for (const orientation of ['portrait', 'landscape']) {
      const input = document.getElementById(`${prefix}-${orientation}-file`);
      input.disabled = !!orientationLimit && orientationLimit !== orientation;
      input.parentElement.hidden = input.disabled;
    }
  }

  function updateAssetVariantImageFields() {
    updateAssetImageUploadFields('asset-variant', document.getElementById('asset-variant-orientation').value);
  }

  function syncAssetVariantOrientation() {
    const label = document.getElementById('asset-variant-name').value.trim();
    const select = document.getElementById('asset-variant-orientation');
    if (select.dataset.conceptLabel !== label) {
      select.dataset.conceptLabel = label;
      select.value = getAssetConceptOrientation(label) || '';
    }
    updateAssetVariantImageFields();
  }

  function getAssetVariantEditorScope(label) {
    const sourceLabel = getAssetVariantLabel(editingAssetVariantId);
    const exists = prompts.some(prompt => (prompt.variants || []).some(variant => variant.label === label));
    return getAssetConceptScope(exists ? label : sourceLabel);
  }

  function updateAssetVariantScopeVisibility() {
    const select = document.getElementById('asset-variant-scope');
    const isRestricted = select.value === 'restricted';
    document.getElementById('asset-variant-allowed-assets').hidden = !isRestricted;
    const copySelect = document.getElementById('asset-variant-scope-copy');
    copySelect.hidden = !isRestricted || copySelect.options.length <= 1;
  }

  function copyAssetVariantScopeFrom() {
    const copySelect = document.getElementById('asset-variant-scope-copy');
    const scope = getAssetConceptScope(copySelect.value);
    copySelect.value = '';
    if (!scope) return;
    const ids = new Set(scope);
    document.querySelectorAll('#asset-variant-allowed-assets input').forEach(input => {
      input.checked = ids.has(input.value);
    });
  }

  function syncAssetVariantScope() {
    const label = document.getElementById('asset-variant-name').value.trim();
    const select = document.getElementById('asset-variant-scope');
    if (select.dataset.conceptLabel === label) return;
    select.dataset.conceptLabel = label;
    const scope = getAssetVariantEditorScope(label);
    select.value = scope === null ? 'all' : 'restricted';
    const selectedIds = new Set(scope ?? [String(editingAssetVariantPromptId)]);
    const assets = sortPromptsForTagGrid(getVisibleCoreAssetPrompts());
    document.getElementById('asset-variant-allowed-assets').innerHTML = assets.map(asset => `
      <label class="hidden-option-row">
        <input type="checkbox" value="${esc(String(asset.id))}"${selectedIds.has(String(asset.id)) ? ' checked' : ''} />
        <span>${esc(asset.content || '이름 없는 에셋')}</span>
      </label>
    `).join('');
    document.getElementById('asset-variant-scope-copy').innerHTML = [
      '<option value="">다른 컨셉에서 대상 복사…</option>',
      ...getRestrictedAssetConceptLabels()
        .filter(item => item !== label)
        .map(item => `<option value="${esc(item)}">${esc(item)}</option>`),
    ].join('');
    updateAssetVariantScopeVisibility();
  }

  async function openAssetVariantModal(promptId, variantId = null) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
    const variant = variantId
      ? (prompt.variants || []).find(item => item.id === variantId)
      : null;
    editingAssetVariantPromptId = prompt.id;
    editingAssetVariantId = variant?.id || null;
    document.getElementById('asset-variant-name').value = variant?.label || '';
    delete document.getElementById('asset-variant-orientation').dataset.conceptLabel;
    syncAssetVariantOrientation();
    delete document.getElementById('asset-variant-scope').dataset.conceptLabel;
    syncAssetVariantScope();
    document.getElementById('asset-variant-portrait-file').value = '';
    document.getElementById('asset-variant-landscape-file').value = '';
    document.getElementById('asset-variant-is-private').checked = !!variant?.isPrivate;
    const irpInput = document.getElementById('asset-variant-irp');
    if (irpInput) irpInput.value = variant?.irp || '';
    document.getElementById('asset-variant-modal-title').textContent = variant ? '에셋 컨셉 수정' : '새 에셋 컨셉';
    document.querySelector('#asset-variant-modal .modal-actions .btn-primary').textContent = variant ? '컨셉 수정' : '컨셉 추가';
    await renderAssetModalImagePreviews('asset-variant', variant);
    document.getElementById('asset-variant-modal').classList.add('open');
    document.getElementById('asset-variant-name').focus();
  }

  function closeAssetVariantModal() {
    editingAssetVariantPromptId = null;
    editingAssetVariantId = null;
    document.getElementById('asset-variant-modal')?.classList.remove('open');
  }

  function openAssetMediaModal(promptId, variantId, anotherId) {
    editingAssetMediaPromptId = String(promptId || '');
    editingAssetMediaVariantId = String(variantId || 'base');
    editingAssetMediaAnotherId = String(anotherId || '');
    const fileInput = document.getElementById('asset-media-files');
    if (fileInput) fileInput.value = '';
    const irpInput = document.getElementById('asset-media-irp');
    if (irpInput) irpInput.value = '';
    const prompt = prompts.find(item => String(item.id) === editingAssetMediaPromptId);
    if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) {
      editingAssetMediaPromptId = null;
      editingAssetMediaVariantId = null;
      editingAssetMediaAnotherId = null;
      return;
    }
    const variant = variantId === 'base'
      ? null
      : (prompt.variants || []).find(item => item.id === variantId);
    if (variant?.isPrivate && isPrivateStealthModeEnabled()) {
      editingAssetMediaPromptId = null;
      editingAssetMediaVariantId = null;
      editingAssetMediaAnotherId = null;
      return;
    }
    const target = variant || prompt;
    const another = editingAssetMediaAnotherId
      ? (target.another || []).find(item => item.id === editingAssetMediaAnotherId)
      : null;
    if (editingAssetMediaAnotherId && !another) {
      editingAssetMediaPromptId = null;
      editingAssetMediaVariantId = null;
      editingAssetMediaAnotherId = null;
      showToast('미디어를 추가할 사진을 찾을 수 없습니다');
      return;
    }
    const variantLabel = editingAssetMediaVariantId === 'base'
      ? '프로필'
      : (prompt?.variants || []).find(item => item.id === editingAssetMediaVariantId)?.label || '컨셉';
    const title = document.getElementById('asset-media-modal-title');
    const photoLabel = another?.anotherKey || '기본 사진';
    if (title) title.textContent = `${prompt?.content || '에셋'} · ${variantLabel} · ${photoLabel} 미디어 일괄 업로드`;
    renderAssetMediaFileSelection();
    document.getElementById('asset-media-modal')?.classList.add('open');
  }

  function closeAssetMediaModal() {
    editingAssetMediaPromptId = null;
    editingAssetMediaVariantId = null;
    editingAssetMediaAnotherId = null;
    document.getElementById('asset-media-modal')?.classList.remove('open');
  }

  function handleAssetMediaModalBackdrop(event) {
    if (event.target.id === 'asset-media-modal') closeAssetMediaModal();
  }

  function formatAssetMediaFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / (1024 ** index);
    return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
  }

  function getSelectedAssetMediaFiles() {
    return [...(document.getElementById('asset-media-files')?.files || [])]
      .filter(file => file.type.startsWith('video/') || file.type === 'image/gif');
  }

  async function getAssetMediaFingerprint(blob) {
    if (!window.crypto?.subtle) {
      throw new Error('이 브라우저에서는 미디어 중복 검사를 사용할 수 없습니다');
    }
    const digest = await window.crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return [...new Uint8Array(digest)]
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  async function getExistingAssetMediaFingerprints(owner) {
    const fingerprints = new Set();
    for (const media of Array.isArray(owner?.media) ? owner.media : []) {
      let blob = null;
      if (media?.data) {
        blob = dataUrlToBlob(media.data);
      } else if (media?.mediaId) {
        blob = (await getImageRecord(media.mediaId))?.blob || null;
      }
      if (blob) fingerprints.add(await getAssetMediaFingerprint(blob));
    }
    return fingerprints;
  }

  function getAllAssetMediaOwners() {
    const owners = [];
    const collect = (item) => {
      if (!item) return;
      owners.push(item);
      (Array.isArray(item.another) ? item.another : []).forEach(another => owners.push(another));
    };
    prompts.forEach(prompt => {
      collect(prompt);
      (Array.isArray(prompt.variants) ? prompt.variants : []).forEach(collect);
    });
    return owners;
  }

  async function deduplicateExistingAssetMedia() {
    if (!confirm('등록된 미디어를 검사해 같은 사진 안의 중복 파일을 정리할까요? 첫 번째 파일만 남습니다.')) return;
    const button = document.getElementById('asset-media-deduplicate-button');
    if (button) {
      button.disabled = true;
      button.textContent = '중복 검사 중';
    }

    const removedMediaIds = [];
    let removedCount = 0;
    let skippedCount = 0;

    try {
      if (!window.crypto?.subtle) {
        throw new Error('이 브라우저에서는 미디어 중복 검사를 사용할 수 없습니다');
      }
      for (const owner of getAllAssetMediaOwners()) {
        const existing = Array.isArray(owner.media) ? owner.media : [];
        const fingerprints = new Set();
        const unique = [];

        for (const media of existing) {
          let blob = null;
          try {
            if (media?.data) {
              blob = dataUrlToBlob(media.data);
            } else if (media?.mediaId) {
              blob = (await getImageRecord(media.mediaId))?.blob || null;
            }
            if (!blob) {
              unique.push(media);
              skippedCount += 1;
              continue;
            }

            const fingerprint = await getAssetMediaFingerprint(blob);
            if (fingerprints.has(fingerprint)) {
              removedCount += 1;
              if (media.mediaId) removedMediaIds.push(media.mediaId);
              continue;
            }
            fingerprints.add(fingerprint);
            unique.push(media);
          } catch (error) {
            console.warn('Skipped unreadable asset media during duplicate cleanup', error);
            unique.push(media);
            skippedCount += 1;
          }
        }
        owner.media = unique;
      }

      if (!removedCount) {
        showToast(skippedCount ? `중복은 없고 읽을 수 없는 ${skippedCount}개는 유지했습니다` : '중복 미디어가 없습니다');
        return;
      }

      save();
      for (const mediaId of uniqueInOrder(removedMediaIds)) {
        await deleteImageIfOrphaned(mediaId);
      }
      render();
      renderAssetMediaManagerList();
      showToast(
        skippedCount
          ? `중복 ${removedCount}개를 삭제하고 읽을 수 없는 ${skippedCount}개는 유지했습니다`
          : `중복 미디어 ${removedCount}개를 삭제했습니다`
      );
    } catch (error) {
      console.error('Failed to deduplicate existing asset media', error);
      showToast('중복 미디어 검사 중 오류가 발생했습니다');
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = '중복 미디어 정리';
      }
    }
  }

  function renderAssetMediaFileSelection() {
    const input = document.getElementById('asset-media-files');
    const selected = getSelectedAssetMediaFiles();
    const selectedCount = input?.files?.length || 0;
    const selection = document.getElementById('asset-media-file-selection');
    const button = document.getElementById('asset-media-save-button');
    if (selection) {
      if (!selected.length) {
        selection.innerHTML = selectedCount
          ? '<div class="asset-media-file-selection-empty">GIF 또는 동영상 파일만 업로드할 수 있습니다.</div>'
          : '<div class="asset-media-file-selection-empty">파일을 아직 선택하지 않았습니다.</div>';
      } else {
        const totalBytes = selected.reduce((sum, file) => sum + file.size, 0);
        selection.innerHTML = `
          <div class="asset-media-file-selection-summary">
            <strong>${selected.length}개 선택</strong><span>${formatAssetMediaFileSize(totalBytes)}</span>
          </div>
          <ol>${selected.map((file, index) => `
            <li><span class="asset-media-file-number">${index + 1}</span><span class="asset-media-file-name">${esc(file.name)}</span><span>${formatAssetMediaFileSize(file.size)}</span></li>
          `).join('')}</ol>
        `;
      }
    }
    if (button) {
      button.disabled = selected.length === 0;
      button.textContent = selected.length ? `${selected.length}개 미디어 업로드` : '미디어 업로드';
    }
  }

  async function saveAssetMedia() {
    const files = getSelectedAssetMediaFiles();
    const irp = document.getElementById('asset-media-irp')?.value.trim() || '';
    if (!editingAssetMediaPromptId) return;
    if (!files.length) {
      showToast('GIF 또는 동영상 파일을 선택하세요');
      return;
    }

    const prompt = prompts.find(item => String(item.id) === editingAssetMediaPromptId);
    if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
    const targetVariant = editingAssetMediaVariantId === 'base'
      ? null
      : (prompt.variants || []).find(item => item.id === editingAssetMediaVariantId);
    if (targetVariant?.isPrivate && isPrivateStealthModeEnabled()) return;
    const target = targetVariant || prompt;
    const another = editingAssetMediaAnotherId
      ? (target.another || []).find(item => item.id === editingAssetMediaAnotherId)
      : null;
    if (editingAssetMediaAnotherId && !another) {
      showToast('미디어를 추가할 어나더를 선택하세요');
      return;
    }
    try {
      const fileInput = document.getElementById('asset-media-files');
      const saveButton = document.getElementById('asset-media-save-button');
      if (fileInput) fileInput.disabled = true;
      if (saveButton) saveButton.disabled = true;
      const mediaOwner = another || target;
      const knownFingerprints = await getExistingAssetMediaFingerprints(mediaOwner);
      const uniqueFiles = [];
      let duplicateCount = 0;

      if (saveButton) saveButton.textContent = '중복 확인 중';
      for (const file of files) {
        const fingerprint = await getAssetMediaFingerprint(file);
        if (knownFingerprints.has(fingerprint)) {
          duplicateCount += 1;
          continue;
        }
        knownFingerprints.add(fingerprint);
        uniqueFiles.push(file);
      }

      if (!uniqueFiles.length) {
        showToast(`${duplicateCount}개는 이미 등록된 중복 미디어라 제외했습니다`, 'warning');
        return;
      }

      const media = [];
      for (const [index, file] of uniqueFiles.entries()) {
        if (saveButton) saveButton.textContent = `${index + 1}/${uniqueFiles.length} 저장 중`;
        const mediaId = await saveImageBlobRecord({
          blob: file,
          mimeType: file.type,
          fileName: file.name,
        });
        media.push({
          id: uid(),
          mediaId,
          data: '',
          mimeType: file.type,
          fileName: file.name,
          irp,
        });
      }

      mediaOwner.media = [...(Array.isArray(mediaOwner.media) ? mediaOwner.media : []), ...media];
      save();
      closeAssetMediaModal();
      render();
      renderAssetMediaManagerList();
      showToast(
        duplicateCount
          ? `${media.length}개를 추가하고 중복 ${duplicateCount}개는 제외했습니다`
          : `${media.length}개 미디어를 추가했습니다`
      );
    } catch (error) {
      console.error('Failed to batch upload asset media', error);
      showToast('미디어 저장 중 오류가 발생했습니다');
    } finally {
      const fileInput = document.getElementById('asset-media-files');
      if (fileInput) fileInput.disabled = false;
      renderAssetMediaFileSelection();
    }
  }

  const ASSET_MANAGER_ICONS = {
    plus: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11"/></svg>',
    edit: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.8 4.2l3 3L7.5 15.5H4.5v-3z"/><path d="M11 6l3 3"/></svg>',
    trash: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6M6 6l.8 9.5h6.4L14 6"/></svg>',
    image: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2.5"/><circle cx="7.8" cy="8.6" r="1.4"/><path d="M4 14.5l3.8-3.6 2.8 2.6 2-1.8 3.4 3"/></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="is-filled" d="M7.5 5.5l7 4.5-7 4.5z"/></svg>',
    chevron: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 8l4 4 4-4"/></svg>',
  };

  function isAssetMediaManagerOpen() {
    return !!document.getElementById('asset-media-manager-modal')?.classList.contains('open');
  }

  function getAssetManagerConcepts(prompt) {
    if (!prompt) return [];
    const variants = (Array.isArray(prompt.variants) ? prompt.variants : [])
      .filter(variant => !variant.isPrivate || !isPrivateStealthModeEnabled());
    return [
      { id: 'base', label: '프로필', item: prompt, isBase: true },
      ...variants.map(variant => ({ id: variant.id, label: variant.label, item: variant, isBase: false })),
    ];
  }

  function getAssetManagerSummary(prompt) {
    const concepts = getAssetManagerConcepts(prompt);
    const summary = {
      conceptCount: concepts.length,
      anotherCount: 0,
      mediaCount: 0,
      irpTotal: prompt ? 2 : 0,
      irpFilled: prompt ? Number(!!prompt.iconIrp) + Number(!!prompt.detailImageIrp) : 0,
    };
    concepts.forEach(({ item }) => {
      const anothers = Array.isArray(item.another) ? item.another : [];
      const media = [...(item.media || []), ...anothers.flatMap(another => another.media || [])];
      summary.anotherCount += anothers.length;
      summary.mediaCount += media.length;
      [item, ...anothers, ...media].forEach(entry => {
        summary.irpTotal += 1;
        if (entry.irp) summary.irpFilled += 1;
      });
    });
    return summary;
  }

  function renderAssetManagerButton({ action, promptId, variantId = '', anotherId = '', mediaId = '', icon = '', label, ariaLabel = '', tone = '', iconOnly = false }) {
    const attributes = [
      `data-admin-action="${esc(action)}"`,
      `data-prompt-id="${esc(promptId)}"`,
      variantId ? `data-variant-id="${esc(variantId)}"` : '',
      anotherId ? `data-another-id="${esc(anotherId)}"` : '',
      mediaId ? `data-media-id="${esc(mediaId)}"` : '',
      iconOnly || ariaLabel ? `aria-label="${esc(ariaLabel || label)}" title="${esc(ariaLabel || label)}"` : '',
    ].filter(Boolean).join(' ');
    const classes = ['asset-manager-btn', tone ? `is-${tone}` : '', iconOnly ? 'is-icon-only' : ''].filter(Boolean).join(' ');
    return `<button class="${classes}" type="button" ${attributes}>${icon ? ASSET_MANAGER_ICONS[icon] : ''}${iconOnly ? '' : `<span>${esc(label)}</span>`}</button>`;
  }

  // 캐시에 있는 이미지는 즉시 그리고, 아직 없는 것만 자리표시 후 비동기로 채워 재렌더링 깜빡임을 줄인다.
  function renderAssetManagerImage({ data = '', imageId = '', alt = '', placeholder = '', cropStyle = '' }) {
    const src = data || (imageId ? (promptImageUrlCache.get(imageId) || '') : '');
    if (src) return `<img src="${esc(src)}" alt="${esc(alt)}" draggable="false" style="${cropStyle}" />`;
    if (imageId) {
      return `<span class="asset-manager-image-slot is-loading" data-manager-image-id="${esc(imageId)}" data-alt="${esc(alt)}" data-crop-style="${esc(cropStyle)}">${placeholder}</span>`;
    }
    return placeholder;
  }

  function hydrateAssetManagerImages(container) {
    container?.querySelectorAll('[data-manager-image-id]').forEach(slot => {
      const imageId = slot.dataset.managerImageId;
      slot.removeAttribute('data-manager-image-id');
      getPromptImageObjectUrl(imageId).then(url => {
        if (!slot.isConnected) return;
        slot.classList.remove('is-loading');
        if (!url) {
          slot.classList.add('is-failed');
          return;
        }
        const image = document.createElement('img');
        image.src = url;
        image.alt = slot.dataset.alt || '';
        image.draggable = false;
        image.style.cssText = slot.dataset.cropStyle || '';
        slot.replaceWith(image);
      });
    });
  }

  function renderAssetManagerThumb(item, alt, className = '', orientationLimit = null) {
    const orientation = orientationLimit || 'portrait';
    const slot = !orientationLimit || promptHasOrientationImage(item, orientation)
      ? getPromptImageSlot(item, orientation)
      : null;
    const data = slot?.imageData ? getPromptImageSource(item, orientation) : '';
    const placeholder = `<span class="asset-manager-thumb-placeholder">${ASSET_MANAGER_ICONS.image}<em>사진 없음</em></span>`;
    return `
      <span class="asset-manager-thumb${className ? ` ${className}` : ''}">
        ${renderAssetManagerImage({ data, imageId: slot?.imageId, alt, placeholder, cropStyle: getPromptImageCropStyle(item, orientation) })}
      </span>
    `;
  }

  function renderAssetManagerAvatar(prompt) {
    const initial = Array.from(String(prompt.content || '?').trim())[0] || '?';
    const placeholder = `<span class="asset-manager-avatar-initial">${esc(initial)}</span>`;
    return `
      <span class="asset-manager-avatar">
        ${renderAssetManagerImage({ data: prompt.iconImageData, imageId: prompt.iconImageId, alt: '', placeholder })}
      </span>
    `;
  }

  // 에셋 관리 설정에서 프롬프트 저장소와 같은 추가/편집 모달을 연다. 분류 선택은 핵심 분류로만 제한한다.
  function getAssetPromptFormDefaultCategory() {
    const cores = getCoreSubCategorySelections();
    const detailPrompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
    return cores.find(item => detailPrompt
      && item.mainCategory === detailPrompt.mainCategory
      && item.subCategory === detailPrompt.subCategory) || cores[0] || null;
  }

  function openAssetPromptAddModal() {
    const category = getAssetPromptFormDefaultCategory();
    if (!category) {
      showToast('핵심 분류가 없습니다. 프롬프트 저장소에서 핵심 분류를 먼저 지정하세요');
      return;
    }
    closeSettingsDrawer();
    isAssetPromptFormMode = true;
    openAddPromptModal();
    document.getElementById('input-main-category').value = category.mainCategory;
    renderSubCategorySelect();
    document.getElementById('input-sub-category').value = category.subCategory;
    renderPromptDescriptionField();
    syncPromptPrivateInput({ restoreManual: false });
    setPromptImageEditOrientation(assetImageOrientation);
    // 프로필 IRP는 모든 핵심 에셋이 공유하므로, 빈 칸으로 저장해 기존 값을 지우지 않도록 미리 채운다.
    const irpInput = document.getElementById('input-irp');
    const sharedIrp = prompts.find(item => isSubCategoryCoreEnabled(item.mainCategory, item.subCategory) && item.irp)?.irp || '';
    if (irpInput) irpInput.value = sharedIrp;
    const title = document.getElementById('add-prompt-title');
    if (title) title.textContent = '새 에셋 추가';
  }

  async function openAssetPromptEditModal(promptId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) {
      showToast('수정할 에셋을 선택하세요');
      return;
    }
    closeSettingsDrawer();
    isAssetPromptFormMode = true;
    await openEditPromptModal(prompt.id);
    setPromptImageEditOrientation(assetImageOrientation);
    const title = document.getElementById('add-prompt-title');
    if (title) title.textContent = '에셋 편집';
  }

  function renderAssetSettingsEditSelect() {
    const select = document.getElementById('asset-settings-edit-select');
    if (!select) return;
    const assets = getVisibleCoreAssetPrompts();
    const cores = getCoreSubCategorySelections();
    const current = select.value;
    select.innerHTML = '';
    if (!assets.length) {
      appendSelectOption(select, '', '수정할 에셋이 없습니다');
      select.disabled = true;
      return;
    }
    select.disabled = false;
    cores.forEach(({ mainCategory, subCategory }) => {
      const items = assets.filter(item => item.mainCategory === mainCategory && item.subCategory === subCategory);
      if (!items.length) return;
      const parent = cores.length > 1 ? document.createElement('optgroup') : select;
      if (parent !== select) {
        parent.label = `${mainCategory} › ${subCategory}`;
        select.appendChild(parent);
      }
      items.forEach(item => appendSelectOption(parent, item.id, item.content || item.imageName || '이름 없는 에셋'));
    });
    const preferred = [activeAssetPromptId, current].find(id => id && assets.some(item => String(item.id) === String(id)));
    if (preferred) select.value = String(preferred);
  }

  function openAssetMediaManagerModal() {
    closeSettingsDrawer();
    const detailPrompt = activeAssetPromptId
      ? prompts.find(item => String(item.id) === String(activeAssetPromptId))
      : null;
    if (detailPrompt) {
      selectedAssetManagerPromptId = detailPrompt.id;
      const search = document.getElementById('asset-media-manager-search');
      if (search) search.value = '';
    }
    selectedAssetManagerPromptId = selectedAssetManagerPromptId || prompts[0]?.id || null;
    document.getElementById('asset-media-manager-modal')?.classList.add('open');
    setAssetManagerTab(selectedAssetManagerTab);
    renderAssetMediaManagerList();
    if (detailPrompt) {
      document.querySelector('#asset-media-manager-list .asset-media-manager-person.active')
        ?.scrollIntoView({ block: 'nearest' });
    }
    document.getElementById('asset-media-manager-search')?.focus();
  }

  function closeAssetMediaManagerModal() {
    document.getElementById('asset-media-manager-modal')?.classList.remove('open');
  }

  function handleAssetMediaManagerBackdrop(event) {
    if (event.target.id === 'asset-media-manager-modal') closeAssetMediaManagerModal();
  }

  function renderAssetMediaManagerList() {
    const list = document.getElementById('asset-media-manager-list');
    if (!list || !isAssetMediaManagerOpen()) return;
    const query = (document.getElementById('asset-media-manager-search')?.value || '').trim().toLocaleLowerCase('ko');
    const visiblePrompts = prompts
      .filter(prompt => isPromptVisibleInCurrentMode(prompt)
        && isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory))
      .filter(prompt => !query
        || `${prompt.content || ''} ${normalizePromptTags(prompt.tags).join(' ')}`.toLocaleLowerCase('ko').includes(query))
      .sort((a, b) => String(a.content || '').localeCompare(String(b.content || ''), 'ko'));
    if (!query && !visiblePrompts.some(prompt => String(prompt.id) === String(selectedAssetManagerPromptId))) {
      selectedAssetManagerPromptId = visiblePrompts[0]?.id || null;
    }
    list.innerHTML = visiblePrompts.map(prompt => {
      const summary = getAssetManagerSummary(prompt);
      const isActive = String(selectedAssetManagerPromptId) === String(prompt.id);
      return `
        <button class="asset-media-manager-person${isActive ? ' active' : ''}" type="button" aria-pressed="${isActive}" data-manager-prompt-id="${esc(prompt.id)}">
          ${renderAssetManagerAvatar(prompt)}
          <span class="asset-media-manager-person-text">
            <strong>${esc(prompt.content || '이름 없는 에셋')}</strong>
            <span>컨셉 ${summary.conceptCount} · 어나더 ${summary.anotherCount} · 미디어 ${summary.mediaCount}</span>
          </span>
        </button>
      `;
    }).join('') || '<div class="asset-media-manager-empty">검색 결과가 없습니다.</div>';
    list.querySelectorAll('[data-manager-prompt-id]').forEach(button => {
      button.addEventListener('click', () => selectAssetManagerPrompt(button.dataset.managerPromptId));
    });
    hydrateAssetManagerImages(list);
    renderAssetMediaManagerMain();
  }

  // 사람을 바꿔도 같은 이름의 컨셉을 보고 있었다면 그대로 유지해 공유 IRP를 비교하기 쉽게 한다.
  function selectAssetManagerPrompt(promptId) {
    const previousPrompt = prompts.find(item => String(item.id) === String(selectedAssetManagerPromptId));
    const previousLabel = getAssetManagerConcepts(previousPrompt)
      .find(concept => concept.id === selectedAssetManagerVariantId)?.label;
    const nextPrompt = prompts.find(item => String(item.id) === String(promptId));
    selectedAssetManagerPromptId = promptId;
    selectedAssetManagerVariantId = getAssetManagerConcepts(nextPrompt)
      .find(concept => concept.label === previousLabel)?.id || 'base';
    document.querySelectorAll('#asset-media-manager-list [data-manager-prompt-id]').forEach(button => {
      const isActive = button.dataset.managerPromptId === String(promptId);
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    renderAssetMediaManagerMain();
    const main = document.getElementById('asset-media-manager-main');
    if (main) main.scrollTop = 0;
  }

  function renderAssetMediaManagerMain() {
    const main = document.getElementById('asset-media-manager-main');
    if (!main || !isAssetMediaManagerOpen()) return;
    const prompt = prompts.find(item => String(item.id) === String(selectedAssetManagerPromptId));
    if (!prompt) {
      main.innerHTML = '<div class="asset-media-manager-empty">좌측에서 에셋을 선택하세요.</div>';
      return;
    }
    if (selectedAssetManagerTab === 'private') {
      renderAssetPrivateInfoManager(prompt);
      return;
    }
    const concepts = getAssetManagerConcepts(prompt);
    if (!concepts.some(concept => concept.id === selectedAssetManagerVariantId)) {
      selectedAssetManagerVariantId = 'base';
    }
    const activeConcept = concepts.find(concept => concept.id === selectedAssetManagerVariantId) || concepts[0];
    const summary = getAssetManagerSummary(prompt);
    const name = prompt.content || '이름 없는 에셋';
    const description = formatPromptDescriptionForDisplay(prompt.description);
    const hasIcon = !!(prompt.iconImageId || prompt.iconImageData);
    const hasDetailImage = !!(prompt.detailImageId || prompt.detailImageData);
    const previousStripScroll = main.dataset.promptId === String(prompt.id)
      ? (main.querySelector('.asset-manager-concept-strip')?.scrollLeft || 0)
      : 0;
    const iconContent = hasIcon
      ? renderAssetManagerImage({
        data: prompt.iconImageData,
        imageId: prompt.iconImageId,
        alt: `${name} 아이콘`,
        placeholder: `<span class="asset-manager-thumb-placeholder">${ASSET_MANAGER_ICONS.image}</span>`,
      })
      : `<span class="asset-manager-hero-icon-empty">${ASSET_MANAGER_ICONS.plus}<em>아이콘 등록</em></span>`;
    const detailImageContent = hasDetailImage
      ? renderAssetManagerImage({
        data: prompt.detailImageData,
        imageId: prompt.detailImageId,
        alt: `${name} 상세 이미지`,
        placeholder: '<span class="asset-manager-detail-image-placeholder is-loading">?</span>',
      })
      : '<span class="asset-manager-detail-image-placeholder" aria-label="상세 이미지 없음">?</span>';

    main.dataset.promptId = String(prompt.id);
    main.innerHTML = `
      <section class="asset-manager-hero" aria-label="에셋 정보">
        <div class="asset-manager-hero-top">
          <button class="asset-manager-hero-icon${hasIcon ? '' : ' is-empty'}" type="button" data-manager-icon-open aria-label="${hasIcon ? `${esc(name)} 아이콘 크게 보기` : `${esc(name)} 아이콘 등록`}">
            ${iconContent}
          </button>
          <div class="asset-manager-hero-info">
            <h3>${esc(name)}</h3>
            ${description ? `<p>${esc(description)}</p>` : ''}
            <div class="asset-manager-stats">
              <span><strong>${summary.conceptCount}</strong>컨셉</span>
              <span><strong>${summary.anotherCount}</strong>어나더</span>
              <span><strong>${summary.mediaCount}</strong>미디어</span>
              <span class="is-irp"><strong data-manager-irp-count>${summary.irpFilled}/${summary.irpTotal}</strong>IRP 등록</span>
            </div>
          </div>
          <div class="asset-manager-hero-actions">
            ${renderAssetManagerButton({ action: 'set-icon', promptId: prompt.id, icon: 'image', label: hasIcon ? '아이콘 변경' : '아이콘 등록' })}
            ${hasIcon ? renderAssetManagerButton({ action: 'delete-icon', promptId: prompt.id, icon: 'trash', label: '아이콘 삭제', tone: 'danger' }) : ''}
          </div>
        </div>
        <div class="asset-manager-detail-image-setting">
          <button class="asset-manager-detail-image-slot${hasDetailImage ? '' : ' is-empty'}" type="button" data-manager-detail-image-open aria-label="${hasDetailImage ? `${esc(name)} 상세 이미지 크게 보기` : `${esc(name)} 상세 이미지 등록`}">
            ${detailImageContent}
          </button>
          <div class="asset-manager-detail-image-copy">
            <strong>상세 이미지</strong>
            <span>9:16</span>
          </div>
          <div class="asset-manager-detail-image-actions">
            ${renderAssetManagerButton({ action: 'set-detail-image', promptId: prompt.id, icon: 'image', label: hasDetailImage ? '변경' : '등록' })}
            ${hasDetailImage ? renderAssetManagerButton({ action: 'delete-detail-image', promptId: prompt.id, icon: 'trash', label: '삭제', tone: 'danger' }) : ''}
          </div>
          ${renderAssetIrpControl({
            promptId: prompt.id,
            kind: 'detail-image',
            label: '상세 이미지 IRP',
            scope: '모든 에셋 공유',
            value: prompt.detailImageIrp,
            placeholder: '모든 상세 이미지를 같은 구도와 분위기로 만들기 위한 프롬프트',
          })}
        </div>
        ${renderAssetIrpControl({
          promptId: prompt.id,
          kind: 'icon',
          label: '아이콘 IRP',
          scope: '모든 에셋 공유',
          value: prompt.iconIrp,
          placeholder: '모든 에셋의 아이콘을 같은 구도로 만들기 위한 프롬프트',
        })}
      </section>
      ${renderAssetManagerRestrictedConcepts(prompt)}
      <section class="asset-manager-section">
        <div class="asset-manager-section-head">
          <h4>컨셉 <span>${concepts.length}</span></h4>
          ${renderAssetManagerButton({ action: 'add-variant', promptId: prompt.id, icon: 'plus', label: '컨셉 추가', tone: 'accent' })}
        </div>
        <div class="asset-manager-concept-strip" role="tablist" aria-label="컨셉 선택">
          ${concepts.map(concept => renderAssetManagerConceptTab(concept, concept.id === activeConcept.id)).join('')}
        </div>
      </section>
      ${renderAssetManagerConceptPanel(prompt, activeConcept)}
    `;

    const strip = main.querySelector('.asset-manager-concept-strip');
    if (strip) strip.scrollLeft = previousStripScroll;
    main.querySelector('[data-manager-icon-open]')?.addEventListener('click', () => openAssetManagerIcon(prompt));
    main.querySelector('[data-manager-detail-image-open]')?.addEventListener('click', () => openAssetManagerDetailImage(prompt));
    main.querySelectorAll('.asset-manager-concept-tab').forEach(tab => {
      tab.addEventListener('click', () => selectAssetManagerConcept(prompt, tab.dataset.managerVariantId));
    });
    main.querySelectorAll('[data-manager-restricted-concept]').forEach(chip => {
      chip.addEventListener('click', () => toggleAssetRestrictedConcept(prompt.id, chip));
    });
    bindAssetManagerScope(main);
  }

  function setAssetManagerTab(tab) {
    selectedAssetManagerTab = tab === 'private' ? 'private' : 'assets';
    document.querySelectorAll('[data-manager-tab]').forEach(button => {
      const isActive = button.dataset.managerTab === selectedAssetManagerTab;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-selected', String(isActive));
    });
    renderAssetMediaManagerMain();
  }

  function renderAssetPrivateInfoManager(prompt) {
    const main = document.getElementById('asset-media-manager-main');
    if (!main || !prompt) return;
    const fields = normalizeAdditionalInfoFields(additionalInfoFields);
    const values = normalizeAdditionalInfoValues(prompt.additionalInfo);
    main.dataset.promptId = String(prompt.id);
    main.innerHTML = `
      <section class="asset-private-manager-hero">
        <div>
          <span>선택한 에셋</span>
          <h3>${esc(prompt.content || '이름 없는 에셋')}</h3>
        </div>
        <div class="asset-private-manager-summary">${fields.length}개 공용 항목</div>
      </section>
      <section class="asset-private-manager-section">
        <div class="asset-manager-section-head">
          <div>
            <h4>비공개 정보 항목</h4>
            <p>항목과 순서는 모든 핵심 에셋이 공유하고, 값만 이 에셋에 저장합니다.</p>
          </div>
          <button class="btn btn-primary btn-sm" type="button" data-private-info-add>+ 항목 추가</button>
        </div>
        <div class="asset-private-manager-fields">
          ${fields.map((field, index) => `
            <article class="asset-private-manager-field" data-private-field-id="${esc(field.id)}">
              <div class="asset-private-manager-field-definition">
                <label>
                  <span>항목 이름</span>
                  <input type="text" value="${esc(field.label)}" maxlength="24" data-private-field-label />
                </label>
                <label class="asset-private-manager-multiple">
                  <input type="checkbox" data-private-field-multiple ${field.multiple ? 'checked' : ''} />
                  <span>여러 값 허용</span>
                </label>
                <div class="asset-private-manager-order-actions">
                  <button type="button" data-private-field-up aria-label="${esc(field.label)} 위로 이동" ${index === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" data-private-field-down aria-label="${esc(field.label)} 아래로 이동" ${index === fields.length - 1 ? 'disabled' : ''}>↓</button>
                </div>
                <button class="asset-manager-icon-button is-danger" type="button" data-private-field-delete aria-label="${esc(field.label)} 항목 삭제">${ASSET_MANAGER_ICONS.trash}</button>
              </div>
              <label class="asset-private-manager-value">
                <span>${esc(prompt.content || '선택 에셋')}의 값</span>
                ${field.multiple
                  ? `<textarea rows="2" data-private-field-value placeholder="여러 값은 줄바꿈으로 입력">${esc((values[field.id] || []).join('\n'))}</textarea>`
                  : `<input type="text" data-private-field-value value="${esc((values[field.id] || [])[0] || '')}" placeholder="값 입력" />`}
              </label>
            </article>
          `).join('') || '<div class="asset-private-manager-empty">아직 공용 항목이 없습니다. 항목 추가를 눌러 시작하세요.</div>'}
        </div>
      </section>
    `;
    main.querySelector('[data-private-info-add]')?.addEventListener('click', () => {
      const id = uid();
      additionalInfoFields = [...normalizeAdditionalInfoFields(additionalInfoFields), { id, label: `새 항목 ${additionalInfoFields.length + 1}`, multiple: false }];
      saveSettings();
      renderAssetPrivateInfoManager(prompt);
      main.querySelector(`[data-private-field-id="${CSS.escape(id)}"] [data-private-field-label]`)?.focus();
    });
    main.querySelectorAll('.asset-private-manager-field').forEach(card => {
      const fieldId = card.dataset.privateFieldId;
      const labelInput = card.querySelector('[data-private-field-label]');
      const multipleInput = card.querySelector('[data-private-field-multiple]');
      const valueInput = card.querySelector('[data-private-field-value]');
      labelInput?.addEventListener('change', () => {
        const nextLabel = labelInput.value.trim();
        const duplicate = additionalInfoFields.some(field => field.id !== fieldId && field.label.toLocaleLowerCase('ko-KR') === nextLabel.toLocaleLowerCase('ko-KR'));
        if (!nextLabel || duplicate) {
          showToast(duplicate ? '같은 이름의 항목이 이미 있습니다' : '항목 이름을 입력하세요', 'warning');
          renderAssetPrivateInfoManager(prompt);
          return;
        }
        additionalInfoFields = additionalInfoFields.map(field => field.id === fieldId ? { ...field, label: nextLabel } : field);
        saveSettings();
        renderAssetPrivateInfoManager(prompt);
      });
      multipleInput?.addEventListener('change', () => {
        additionalInfoFields = additionalInfoFields.map(field => field.id === fieldId ? { ...field, multiple: multipleInput.checked } : field);
        saveSettings();
        renderAssetPrivateInfoManager(prompt);
      });
      const saveValues = () => {
        const fieldValues = multipleInput?.checked
          ? valueInput.value.split(/\r?\n/).map(value => value.trim()).filter(Boolean)
          : [valueInput.value.trim()].filter(Boolean);
        const nextValues = normalizeAdditionalInfoValues(prompt.additionalInfo);
        if (fieldValues.length) nextValues[fieldId] = fieldValues;
        else delete nextValues[fieldId];
        prompt.additionalInfo = nextValues;
        save();
      };
      valueInput?.addEventListener('change', saveValues);
      card.querySelector('[data-private-field-up]')?.addEventListener('click', () => moveAssetPrivateField(fieldId, -1, prompt));
      card.querySelector('[data-private-field-down]')?.addEventListener('click', () => moveAssetPrivateField(fieldId, 1, prompt));
      card.querySelector('[data-private-field-delete]')?.addEventListener('click', () => {
        if (!confirm(`"${labelInput.value}" 항목을 모든 핵심 에셋에서 삭제하시겠습니까?`)) return;
        additionalInfoFields = additionalInfoFields.filter(field => field.id !== fieldId);
        prompts.forEach(item => {
          if (!isSubCategoryCoreEnabled(item.mainCategory, item.subCategory) || !item.additionalInfo) return;
          delete item.additionalInfo[fieldId];
        });
        saveSettings();
        save();
        render();
        renderAssetPrivateInfoManager(prompt);
      });
    });
  }

  function moveAssetPrivateField(fieldId, direction, prompt) {
    const fields = normalizeAdditionalInfoFields(additionalInfoFields);
    const currentIndex = fields.findIndex(field => field.id === fieldId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= fields.length) return;
    [fields[currentIndex], fields[nextIndex]] = [fields[nextIndex], fields[currentIndex]];
    additionalInfoFields = fields;
    saveSettings();
    renderAssetPrivateInfoManager(prompt);
  }

  function getRestrictedAssetConceptLabels() {
    const labels = new Set();
    for (const prompt of prompts) {
      for (const variant of prompt.variants || []) {
        if (variant.isPrivate && isPrivateStealthModeEnabled()) continue;
        if (Array.isArray(variant.allowedAssetIds)) labels.add(variant.label);
      }
    }
    return [...labels].sort((a, b) => a.localeCompare(b, 'ko'));
  }

  function renderAssetManagerRestrictedConcepts(prompt) {
    const labels = getRestrictedAssetConceptLabels();
    if (!labels.length) return '';
    const chips = labels.map(label => {
      const isAllowed = assetConceptAllowsPrompt(getAssetConceptScope(label), prompt.id);
      return `<button class="asset-manager-restricted-chip${isAllowed ? ' is-on' : ''}" type="button" aria-pressed="${isAllowed}" data-manager-restricted-concept="${esc(label)}">${esc(label)}</button>`;
    }).join('');
    return `
      <section class="asset-manager-section" aria-label="제한 컨셉 적용">
        <div class="asset-manager-section-head">
          <h4>제한 컨셉 <span data-manager-restricted-count>${labels.filter(label => assetConceptAllowsPrompt(getAssetConceptScope(label), prompt.id)).length}/${labels.length}</span></h4>
        </div>
        <p class="asset-manager-restricted-help">눌러서 이 에셋에 열거나 닫습니다. 같은 이름의 컨셉에 공통 적용됩니다.</p>
        <div class="asset-manager-restricted-chips">${chips}</div>
      </section>
    `;
  }

  function toggleAssetRestrictedConcept(promptId, chip) {
    const label = chip.dataset.managerRestrictedConcept;
    const scope = getAssetConceptScope(label);
    if (scope === null) return;
    const id = String(promptId);
    const isAllowed = scope.includes(id);
    if (isAllowed && scope.length === 1) {
      showToast(`'${label}'에 적용된 마지막 에셋이라 해제할 수 없습니다`);
      return;
    }
    synchronizeAssetConceptScope(label, isAllowed ? scope.filter(item => item !== id) : [...scope, id]);
    save();
    chip.classList.toggle('is-on', !isAllowed);
    chip.setAttribute('aria-pressed', String(!isAllowed));
    const section = chip.closest('.asset-manager-section');
    const count = section?.querySelector('[data-manager-restricted-count]');
    if (count) {
      const chips = [...section.querySelectorAll('[data-manager-restricted-concept]')];
      count.textContent = `${chips.filter(item => item.classList.contains('is-on')).length}/${chips.length}`;
    }
    render();
    showToast(isAllowed ? `'${label}' 컨셉을 닫았습니다` : `'${label}' 컨셉을 열었습니다`);
  }

  function bindAssetManagerScope(scope) {
    bindAssetAdminActions(scope);
    bindAssetIrpEditors(scope);
    scope.querySelectorAll('[data-manager-media-preview]').forEach(button => {
      button.addEventListener('click', () => previewAssetManagerMedia(button.dataset));
    });
    hydrateAssetManagerImages(scope);
  }

  // 컨셉 탭 전환은 하단 패널만 교체해 상단 아이콘·탭 스크롤이 다시 그려지며 깜빡이지 않게 한다.
  function selectAssetManagerConcept(prompt, variantId) {
    const main = document.getElementById('asset-media-manager-main');
    const concept = getAssetManagerConcepts(prompt).find(item => item.id === variantId);
    const panel = main?.querySelector('.asset-manager-concept-panel');
    if (!main || !concept || !panel) return;
    selectedAssetManagerVariantId = variantId;
    main.querySelectorAll('.asset-manager-concept-tab').forEach(tab => {
      const isActive = tab.dataset.managerVariantId === variantId;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    const template = document.createElement('template');
    template.innerHTML = renderAssetManagerConceptPanel(prompt, concept).trim();
    const nextPanel = template.content.firstElementChild;
    panel.replaceWith(nextPanel);
    bindAssetManagerScope(nextPanel);
  }

  async function openAssetManagerIcon(prompt) {
    const src = prompt.iconImageData || (prompt.iconImageId ? await getPromptImageObjectUrl(prompt.iconImageId) : '');
    if (!src) {
      chooseAssetIcon(prompt.id);
      return;
    }
    openImageViewer({
      gallery: [{
        src,
        imageId: prompt.iconImageId || '',
        alt: `${prompt.content || '에셋'} 아이콘`,
        mimeType: 'image/*',
        autoPlay: false,
        transition: null,
      }],
      index: 0,
    });
  }

  async function openAssetManagerDetailImage(prompt) {
    const src = prompt.detailImageData || (prompt.detailImageId ? await getPromptImageObjectUrl(prompt.detailImageId) : '');
    if (!src) {
      chooseAssetDetailImage(prompt.id);
      return;
    }
    openImageViewer({
      gallery: [{
        src,
        imageId: prompt.detailImageId || '',
        alt: `${prompt.content || '에셋'} 상세 이미지`,
        mimeType: 'image/*',
        autoPlay: false,
        transition: null,
      }],
      index: 0,
    });
  }

  function findAssetManagerMedia({ promptId, variantId, anotherId, mediaId }) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    const target = variantId === 'base'
      ? prompt
      : (prompt?.variants || []).find(item => item.id === variantId);
    const owner = anotherId
      ? (target?.another || []).find(item => item.id === anotherId)
      : target;
    return (owner?.media || []).find(item => item.id === mediaId) || null;
  }

  async function previewAssetManagerMedia(dataset) {
    const media = findAssetManagerMedia(dataset);
    if (!media) return;
    const src = media.data || (media.mediaId ? await getPromptImageObjectUrl(media.mediaId) : '');
    if (!src) {
      showToast('미디어를 불러오지 못했습니다');
      return;
    }
    openImageViewer({
      gallery: [{
        src,
        imageId: media.mediaId || '',
        alt: media.fileName || '미디어',
        mimeType: media.mimeType || 'image/gif',
        autoPlay: false,
        transition: null,
      }],
      index: 0,
    });
  }

  function renderAssetManagerConceptTab({ id, label, item }, isActive) {
    const orientationLimit = id === 'base' ? null : getAssetConceptOrientation(label);
    const anothers = Array.isArray(item.another) ? item.another : [];
    const mediaCount = (item.media?.length || 0) + anothers.reduce((sum, another) => sum + (another.media?.length || 0), 0);
    return `
      <button class="asset-manager-concept-tab${isActive ? ' active' : ''}" type="button" role="tab" aria-selected="${isActive}" data-manager-variant-id="${esc(id)}">
        ${renderAssetManagerThumb(item, label, '', orientationLimit)}
        <span class="asset-manager-irp-dot${item.irp ? ' is-filled' : ''}" data-manager-concept-irp="${esc(id)}" title="${item.irp ? 'IRP 등록됨' : 'IRP 미등록'}">IRP</span>
        <span class="asset-manager-concept-tab-text">
          <strong>${esc(label)}</strong>
          <span>어나더 ${anothers.length} · 미디어 ${mediaCount}</span>
        </span>
      </button>
    `;
  }

  function renderAssetManagerConceptPanel(prompt, concept) {
    const { id, label, item, isBase } = concept;
    const orientationLimit = isBase ? null : getAssetConceptOrientation(label);
    const scope = isBase ? null : getAssetConceptScope(label);
    const media = Array.isArray(item.media) ? item.media : [];
    const anothers = Array.isArray(item.another) ? item.another : [];
    return `
      <section class="asset-manager-concept-panel" data-variant-id="${esc(id)}" role="tabpanel" aria-label="${esc(label)} 컨셉">
        <div class="asset-manager-concept-head">
          ${renderAssetManagerThumb(item, `${label} 기본 사진`, 'is-large', orientationLimit)}
          <div class="asset-manager-concept-head-body">
            <div class="asset-manager-concept-title">
              <div>
                <span class="asset-manager-eyebrow">${scope === null ? '공용 컨셉' : '제한 컨셉'} · ${getAssetConceptOrientationLabel(orientationLimit)}</span>
                <h4>${esc(label)}</h4>
              </div>
              ${isBase ? '' : `
                <div class="asset-manager-actions">
                  ${renderAssetManagerButton({ action: 'edit-variant', promptId: prompt.id, variantId: id, icon: 'edit', label: '컨셉 설정' })}
                  ${renderAssetManagerButton({ action: 'delete-variant', promptId: prompt.id, variantId: id, icon: 'trash', label: '컨셉 삭제', tone: 'danger' })}
                </div>
              `}
            </div>
            ${renderAssetIrpControl({
              promptId: prompt.id,
              variantId: id,
              kind: 'concept',
              label: '컨셉 IRP',
              scope: `모든 에셋의 '${label}' 공유`,
              value: item.irp,
              layout: 'block',
              placeholder: `'${label}' 컨셉 사진을 같은 구도와 분위기로 재현하기 위한 프롬프트`,
            })}
          </div>
        </div>

        <div class="asset-manager-subsection">
          <div class="asset-manager-subsection-head">
            <h5>기본 사진 미디어 <span>${media.length}</span></h5>
            ${renderAssetManagerButton({ action: 'add-media', promptId: prompt.id, variantId: id, icon: 'plus', label: '미디어 추가' })}
          </div>
          ${media.length
            ? `<div class="asset-manager-media-list">${media.map(entry => renderAssetManagerMedia(prompt.id, id, '', entry)).join('')}</div>`
            : '<div class="asset-manager-empty-slot">기본 사진에 연결된 GIF·동영상이 없습니다.</div>'}
        </div>

        <div class="asset-manager-subsection">
          <div class="asset-manager-subsection-head">
            <h5>어나더 <span>${anothers.length}</span></h5>
            ${renderAssetManagerButton({ action: 'add-another', promptId: prompt.id, variantId: id, icon: 'plus', label: '어나더 추가' })}
          </div>
          ${anothers.length
            ? `<div class="asset-manager-another-list">${anothers.map((another, index) => renderAssetManagerAnother(prompt.id, concept, another, index, orientationLimit)).join('')}</div>`
            : `<div class="asset-manager-empty-slot">'${esc(label)}' 컨셉에 등록된 어나더가 없습니다.</div>`}
        </div>
      </section>
    `;
  }

  function renderAssetManagerAnother(promptId, concept, another, index, orientationLimit) {
    const name = another.anotherKey || `이름 없는 어나더 ${index + 1}`;
    const media = Array.isArray(another.media) ? another.media : [];
    return `
      <article class="asset-manager-another">
        ${renderAssetManagerThumb(another, name, 'is-small', orientationLimit)}
        <div class="asset-manager-another-body">
          <div class="asset-manager-another-head">
            <div class="asset-manager-another-title">
              <strong>${esc(name)}</strong>
              ${another.transitionText ? `<span title="${esc(another.transitionText)}">전환 대사 · ${esc(another.transitionText)}</span>` : ''}
            </div>
            <div class="asset-manager-actions">
              ${renderAssetManagerButton({ action: 'add-media', promptId, variantId: concept.id, anotherId: another.id, icon: 'plus', label: '미디어', ariaLabel: `${name}에 미디어 추가` })}
              ${renderAssetManagerButton({ action: 'edit-another', promptId, variantId: concept.id, anotherId: another.id, icon: 'edit', label: '수정', ariaLabel: `${name} 수정`, iconOnly: true })}
              ${renderAssetManagerButton({ action: 'delete-another', promptId, variantId: concept.id, anotherId: another.id, icon: 'trash', label: '삭제', ariaLabel: `${name} 삭제`, tone: 'danger', iconOnly: true })}
            </div>
          </div>
          ${renderAssetIrpControl({
            promptId,
            variantId: concept.id,
            anotherId: another.id,
            kind: 'another',
            label: '어나더 IRP',
            scope: `'${concept.label}' 컨셉의 '${name}' 공유`,
            value: another.irp,
            placeholder: '이 어나더 사진을 재현하기 위한 프롬프트',
          })}
          ${media.length
            ? `<div class="asset-manager-media-list is-nested">${media.map(entry => renderAssetManagerMedia(promptId, concept.id, another.id, entry)).join('')}</div>`
            : ''}
        </div>
      </article>
    `;
  }

  function renderAssetManagerMedia(promptId, variantId, anotherId, entry) {
    const isVideo = String(entry.mimeType || '').startsWith('video/');
    const name = entry.fileName || entry.mimeType || '미디어';
    const placeholder = `<span class="asset-manager-thumb-placeholder">${ASSET_MANAGER_ICONS[isVideo ? 'play' : 'image']}</span>`;
    const preview = isVideo
      ? placeholder
      : renderAssetManagerImage({ data: entry.data, imageId: entry.mediaId, alt: name, placeholder });
    return `
      <div class="asset-manager-media">
        <button class="asset-manager-media-preview${isVideo ? ' is-video' : ''}" type="button" data-manager-media-preview data-prompt-id="${esc(promptId)}" data-variant-id="${esc(variantId)}" data-another-id="${esc(anotherId)}" data-media-id="${esc(entry.id)}" aria-label="${esc(name)} 재생">
          ${preview}
          <span class="asset-manager-media-type">${isVideo ? '영상' : 'GIF'}</span>
        </button>
        <div class="asset-manager-media-body">
          <span class="asset-manager-media-name" title="${esc(name)}">${esc(name)}</span>
          ${renderAssetIrpControl({
            promptId,
            variantId,
            anotherId,
            mediaId: entry.id,
            kind: 'media',
            label: '미디어 IRP',
            scope: '이 파일 전용',
            value: entry.irp,
            placeholder: '이 GIF·동영상을 재현하기 위한 프롬프트',
          })}
        </div>
        ${renderAssetManagerButton({ action: 'delete-media', promptId, variantId, anotherId, mediaId: entry.id, icon: 'trash', label: '삭제', ariaLabel: `${name} 삭제`, tone: 'danger', iconOnly: true })}
      </div>
    `;
  }

  const ASSET_IRP_EMPTY_PREVIEW = '눌러서 재현 프롬프트 추가';

  function renderAssetIrpControl({ promptId, variantId = 'base', anotherId = '', mediaId = '', kind, label, scope = '', value = '', layout = 'collapsible', placeholder = '' }) {
    const text = String(value || '');
    const head = `
      <span class="asset-admin-irp-tag">IRP</span>
      <span class="asset-admin-irp-title">${esc(label)}</span>
      ${scope ? `<span class="asset-admin-irp-scope">${esc(scope)}</span>` : ''}
      <span class="asset-admin-irp-badge${text ? '' : ' is-empty'}">${text ? '등록됨' : '미등록'}</span>
    `;
    const textarea = `
      <textarea
        rows="${layout === 'block' ? 4 : 3}"
        data-asset-irp="${esc(kind)}"
        data-prompt-id="${esc(promptId)}"
        data-variant-id="${esc(variantId)}"
        data-another-id="${esc(anotherId)}"
        data-media-id="${esc(mediaId)}"
        placeholder="${esc(placeholder || '이 항목을 다시 만들기 위한 재현 프롬프트')} · 입력 후 바깥을 누르면 저장됩니다"
      >${esc(text)}</textarea>
    `;
    if (layout === 'block') {
      return `
        <div class="asset-admin-irp is-block">
          <div class="asset-admin-irp-head">${head}</div>
          ${textarea}
        </div>
      `;
    }
    return `
      <details class="asset-admin-irp">
        <summary>
          <span class="asset-admin-irp-head">${head}</span>
          <span class="asset-admin-irp-chevron">${ASSET_MANAGER_ICONS.chevron}</span>
          <span class="asset-admin-irp-preview${text ? '' : ' is-empty'}">${esc(text || ASSET_IRP_EMPTY_PREVIEW)}</span>
        </summary>
        ${textarea}
      </details>
    `;
  }

  function bindAssetIrpEditors(container) {
    container.querySelectorAll('[data-asset-irp]').forEach(input => {
      input.addEventListener('change', () => {
        const prompt = prompts.find(item => String(item.id) === String(input.dataset.promptId));
        if (!prompt) return;
        const variantId = input.dataset.variantId || 'base';
        const target = variantId === 'base'
          ? prompt
          : (prompt.variants || []).find(item => item.id === variantId);
        if (!target) return;
        const irp = input.value.trim();
        const another = input.dataset.anotherId
          ? (target.another || []).find(item => item.id === input.dataset.anotherId)
          : null;
        const kind = input.dataset.assetIrp;
        if (kind === 'icon') {
          synchronizeGlobalIconIrp(prompts, irp);
        } else if (kind === 'detail-image') {
          synchronizeGlobalDetailImageIrp(prompts, irp);
        } else if (kind === 'concept') {
          synchronizeAssetConceptIrp(prompts, variantId, irp);
        } else if (kind === 'another' && another) {
          synchronizeAssetAnotherIrp(prompts, variantId, another, irp);
        } else if (kind === 'media') {
          const owner = another || target;
          const media = (owner.media || []).find(item => item.id === input.dataset.mediaId);
          if (media) media.irp = irp;
        } else {
          return;
        }
        save();
        updateAssetIrpControlState(input, irp);
        refreshAssetManagerIrpIndicators(prompt);
        showToast(kind === 'media' ? 'IRP를 저장했습니다' : '공유 IRP를 저장했습니다');
      });
    });
  }

  function updateAssetIrpControlState(input, irp) {
    const control = input.closest('.asset-admin-irp');
    const badge = control?.querySelector('.asset-admin-irp-badge');
    if (badge) {
      badge.textContent = irp ? '등록됨' : '미등록';
      badge.classList.toggle('is-empty', !irp);
    }
    const preview = control?.querySelector('.asset-admin-irp-preview');
    if (preview) {
      preview.textContent = irp || ASSET_IRP_EMPTY_PREVIEW;
      preview.classList.toggle('is-empty', !irp);
    }
  }

  function refreshAssetManagerIrpIndicators(prompt) {
    const main = document.getElementById('asset-media-manager-main');
    if (!main || main.dataset.promptId !== String(prompt.id)) return;
    const summary = getAssetManagerSummary(prompt);
    const count = main.querySelector('[data-manager-irp-count]');
    if (count) count.textContent = `${summary.irpFilled}/${summary.irpTotal}`;
    getAssetManagerConcepts(prompt).forEach(({ id, item }) => {
      const dot = [...main.querySelectorAll('[data-manager-concept-irp]')]
        .find(element => element.dataset.managerConceptIrp === id);
      if (!dot) return;
      dot.classList.toggle('is-filled', !!item.irp);
      dot.title = item.irp ? 'IRP 등록됨' : 'IRP 미등록';
    });
  }

  function renderAssetCardIcons(view, promptList) {
    view.querySelectorAll('[data-card-icon-prompt-id]').forEach(async target => {
      const prompt = promptList.find(item => String(item.id) === target.dataset.cardIconPromptId);
      const src = prompt?.iconImageData || (
        prompt?.iconImageId ? await getPromptImageObjectUrl(prompt.iconImageId) : ''
      );
      if (!src || !target.isConnected) return;
      target.classList.remove('is-empty');
      target.innerHTML = `<img src="${esc(src)}" alt="" />`;
    });
  }

  async function renderAssetIcon(prompt, target) {
    if (!target || !prompt) return;
    const src = prompt.iconImageData || (
      prompt.iconImageId ? await getPromptImageObjectUrl(prompt.iconImageId) : ''
    );
    if (!src) {
      target.hidden = false;
      target.classList.add('is-empty');
      target.innerHTML = '<span class="asset-management-icon-missing" aria-label="아이콘 없음">?</span>';
      target.setAttribute('role', 'button');
      target.setAttribute('tabindex', '0');
      target.setAttribute('aria-label', '아이콘 업로드');
      return;
    }
    target.hidden = false;
    target.classList.remove('is-empty');
    target.removeAttribute('role');
    target.removeAttribute('tabindex');
    target.removeAttribute('aria-label');
    target.innerHTML = `<img src="${esc(src)}" alt="${esc(prompt.content || '에셋 아이콘')}" />`;
  }

  function bindAssetDetailIconAction(prompt, target) {
    if (!target || !prompt) return;
    const hasIcon = !target.classList.contains('is-empty');
    const activate = event => {
      event?.preventDefault();
      event?.stopPropagation();
      event?.stopImmediatePropagation();
      const image = target.querySelector('img');
      if (!hasIcon || !image?.src) {
        chooseAssetIcon(prompt.id);
        return;
      }
      openImageViewer({
        gallery: [{
          src: image.src,
          imageId: prompt.iconImageId || '',
          alt: prompt.content || '에셋 아이콘',
          mimeType: 'image/*',
          autoPlay: false,
          transition: null,
        }],
        index: 0,
      });
    };
    target.addEventListener('click', activate);
    target.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      activate();
    });
    if (hasIcon) {
      target.classList.add('is-viewable');
      target.setAttribute('role', 'button');
      target.setAttribute('tabindex', '0');
      target.setAttribute('aria-label', `${prompt.content || '에셋'} 아이콘 크게 보기`);
    }
  }

  async function renderAssetAnotherConfirmIcon(prompt, target) {
    if (!target || !prompt) return;
    const src = prompt.iconImageData || (
      prompt.iconImageId ? await getPromptImageObjectUrl(prompt.iconImageId) : ''
    );
    if (!src) {
      target.classList.remove('has-icon');
      target.textContent = '?';
      return;
    }
    target.classList.add('has-icon');
    target.innerHTML = `<img src="${esc(src)}" alt="${esc(prompt.content || '에셋 아이콘')}" />`;
  }

  function chooseAssetIcon(promptId) {
    let input = document.getElementById('asset-manager-icon-file');
    if (!input) {
      input = document.createElement('input');
      input.id = 'asset-manager-icon-file';
      input.type = 'file';
      input.accept = 'image/*';
      input.hidden = true;
      document.body.appendChild(input);
    }
    input.value = '';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('이미지 파일을 선택하세요');
        return;
      }
      const prompt = prompts.find(item => String(item.id) === String(promptId));
      if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
      const previousId = prompt.iconImageId || '';
      try {
        const iconImageId = await saveImageBlobRecord({
          blob: file,
          mimeType: file.type,
          fileName: file.name,
        });
        prompt.iconImageId = iconImageId;
        prompt.iconImageData = '';
        prompt.iconImageName = file.name;
        save();
        if (previousId && previousId !== iconImageId) await deleteImageIfOrphaned(previousId);
        render();
        renderAssetMediaManagerList();
        showToast('아이콘을 저장했습니다');
      } catch {
        showToast('아이콘 저장 중 오류가 발생했습니다');
      }
    };
    input.click();
  }

  function chooseAssetDetailImage(promptId) {
    let input = document.getElementById('asset-manager-detail-image-file');
    if (!input) {
      input = document.createElement('input');
      input.id = 'asset-manager-detail-image-file';
      input.type = 'file';
      input.accept = 'image/*';
      input.hidden = true;
      document.body.appendChild(input);
    }
    input.value = '';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('이미지 파일을 선택하세요');
        return;
      }
      const prompt = prompts.find(item => String(item.id) === String(promptId));
      if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
      const previousId = prompt.detailImageId || '';
      try {
        const detailImageId = await saveImageBlobRecord({
          blob: file,
          mimeType: file.type,
          fileName: file.name,
        });
        prompt.detailImageId = detailImageId;
        prompt.detailImageData = '';
        prompt.detailImageName = file.name;
        save();
        if (previousId && previousId !== detailImageId) await deleteImageIfOrphaned(previousId);
        render();
        renderAssetMediaManagerList();
        showToast('상세 이미지를 저장했습니다');
      } catch {
        showToast('상세 이미지 저장 중 오류가 발생했습니다');
      }
    };
    input.click();
  }

  // 비어 있는(?) 자리의 IRP를 "에셋 이름, IRP" 형태로 복사한다. IRP는 같은 이름의 컨셉·어나더끼리 공유된다.
  function getAssetSlotIrp(prompt, variantId, anotherId = '') {
    if (anotherId) {
      return getGlobalAnotherDefinitions(prompts, variantId).find(item => item.id === anotherId)?.irp || '';
    }
    if (variantId === 'base') return String(prompt?.irp || '').trim();
    const label = getAssetVariantLabel(variantId);
    const own = findAssetVariantForPrompt(prompt, variantId);
    if (own?.irp) return String(own.irp).trim();
    return String(prompts.flatMap(item => item.variants || [])
      .find(item => item.label === label && item.irp)?.irp || '').trim();
  }

  function copyAssetSlotIrp(prompt, variantId, anotherId = '') {
    const irp = getAssetSlotIrp(prompt, variantId, anotherId);
    if (!irp) {
      showToast('등록된 IRP가 없습니다');
      return;
    }
    const name = String(prompt?.content || '').trim();
    const text = name ? `${name}, ${irp}` : irp;
    Promise.resolve()
      .then(() => copyPromptSilently(text))
      .catch(() => false)
      .then(copied => showToast(copied ? 'IRP를 클립보드에 복사했습니다' : 'IRP 복사에 실패했습니다'));
  }

  // 비어 있는(?) 컨셉·어나더 자리에 모달 없이 현재 방향 사진을 바로 넣는다. 컨셉 레코드가 없으면 같은 이름의 컨셉 설정을 따라 만든다.
  function chooseAssetSlotImage(promptId, variantId, anotherId = '') {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt || !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
    if (variantId !== 'base' && !assetConceptAllowsPrompt(getAssetVariantScope(variantId), prompt.id)) {
      showToast('이 에셋에는 적용되지 않는 컨셉입니다');
      return;
    }
    let input = document.getElementById('asset-slot-image-file');
    if (!input) {
      input = document.createElement('input');
      input.id = 'asset-slot-image-file';
      input.type = 'file';
      input.accept = 'image/*';
      input.hidden = true;
      document.body.appendChild(input);
    }
    input.value = '';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('이미지 파일을 선택하세요');
        return;
      }
      try {
        await saveAssetSlotImage(prompt.id, variantId, anotherId, file);
      } catch {
        showToast('사진 저장 중 오류가 발생했습니다');
      }
    };
    input.click();
  }

  async function saveAssetSlotImage(promptId, variantId, anotherId, file) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt) return;
    let slot = variantId === 'base' ? prompt : findAssetVariantForPrompt(prompt, variantId);
    const label = variantId === 'base' ? '프로필' : (slot?.label || getAssetVariantLabel(variantId));
    if (!slot) {
      if (!label) return;
      const peer = prompts.flatMap(item => item.variants || []).find(item => item.label === label);
      slot = {
        id: uid(),
        label,
        isPrivate: !!peer?.isPrivate,
        orientationLimit: peer?.orientationLimit || null,
        allowedAssetIds: getAssetConceptScope(label),
        imageId: '',
        imageData: '',
        imageName: '',
        portraitImageId: '',
        portraitImageData: '',
        portraitImageName: '',
        imageCrop: normalizeImageCropSettings(),
        useImageCrop: normalizeImageCropUsage(),
        irp: peer?.irp || '',
        media: [],
        another: [],
      };
      prompt.variants = [...(Array.isArray(prompt.variants) ? prompt.variants : []), slot];
      slot.another = getGlobalAnotherDefinitions(prompts, slot.id).map(definition => ({
        ...definition,
        imageId: '',
        imageData: '',
        imageName: '',
        portraitImageId: '',
        portraitImageData: '',
        portraitImageName: '',
        imageCrop: normalizeImageCropSettings(),
        useImageCrop: normalizeImageCropUsage(),
        media: [],
      }));
    }
    let target = slot;
    if (anotherId) {
      target = (slot.another || []).find(item => item.id === anotherId);
      if (!target) {
        const definition = getGlobalAnotherDefinitions(prompts, slot === prompt ? 'base' : slot.id)
          .find(item => item.id === anotherId);
        if (!definition) return;
        target = {
          ...definition,
          imageId: '',
          imageData: '',
          imageName: '',
          portraitImageId: '',
          portraitImageData: '',
          portraitImageName: '',
          media: [],
        };
        slot.another = [...(Array.isArray(slot.another) ? slot.another : []), target];
      }
    }
    const isLandscape = assetImageOrientation === 'landscape';
    const fileName = `${prompt.content} - ${label}${anotherId ? ` - ${target.anotherKey || '어나더'}` : ''} - ${isLandscape ? '가로' : '세로'}`;
    const previousId = isLandscape ? target.imageId : target.portraitImageId;
    const imageId = await saveImageBlobRecord({ blob: file, mimeType: file.type, fileName });
    if (isLandscape) {
      target.imageId = imageId;
      target.imageData = '';
      target.imageName = fileName;
    } else {
      target.portraitImageId = imageId;
      target.portraitImageData = '';
      target.portraitImageName = fileName;
    }
    save();
    if (previousId && previousId !== imageId) await deleteImageIfOrphaned(previousId);
    render();
    renderAssetMediaManagerList();
    showToast(anotherId ? '어나더 사진을 저장했습니다' : `${label} 사진을 저장했습니다`);
  }

  async function deleteAssetIcon(promptId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt?.iconImageId && !prompt?.iconImageData) return;
    if (!confirm('이 에셋 아이콘을 삭제하시겠습니까?')) return;
    const previousId = prompt.iconImageId || '';
    prompt.iconImageId = '';
    prompt.iconImageData = '';
    prompt.iconImageName = '';
    save();
    if (previousId) await deleteImageIfOrphaned(previousId);
    render();
    renderAssetMediaManagerList();
    showToast('아이콘을 삭제했습니다');
  }

  async function deleteAssetDetailImage(promptId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt?.detailImageId && !prompt?.detailImageData) return;
    if (!confirm('이 에셋 상세 이미지를 삭제하시겠습니까?')) return;
    const previousId = prompt.detailImageId || '';
    prompt.detailImageId = '';
    prompt.detailImageData = '';
    prompt.detailImageName = '';
    save();
    if (previousId) await deleteImageIfOrphaned(previousId);
    render();
    renderAssetMediaManagerList();
    showToast('상세 이미지를 삭제했습니다');
  }

  async function deleteAssetVariant(promptId, variantId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    const variant = prompt?.variants?.find(item => item.id === variantId);
    if (!prompt || !variant || !confirm(`"${variant.label}" 컨셉을 삭제하시겠습니까?`)) return;
    const removedIds = [
      variant.imageId,
      variant.portraitImageId,
      ...(Array.isArray(variant.media) ? variant.media.map(item => item.mediaId) : []),
      ...(Array.isArray(variant.another)
        ? variant.another.flatMap(item => [item.imageId, item.portraitImageId])
        : []),
      ...(Array.isArray(variant.another)
        ? variant.another.flatMap(item => (item.media || []).map(media => media.mediaId))
        : []),
    ].filter(Boolean);
    prompt.variants = (prompt.variants || []).filter(item => item.id !== variantId);
    if (activeAssetVariantId === variantId) activeAssetVariantId = 'base';
    save();
    for (const id of removedIds) await deleteImageIfOrphaned(id);
    render();
    renderAssetMediaManagerList();
    showToast('컨셉을 삭제했습니다');
  }

  async function deleteAssetMedia(promptId, variantId, anotherId, mediaId) {
    const prompt = prompts.find(item => String(item.id) === String(promptId));
    if (!prompt) return;
    const target = variantId === 'base'
      ? prompt
      : prompt.variants?.find(item => item.id === variantId);
    const another = anotherId
      ? target?.another?.find(item => item.id === anotherId)
      : null;
    const mediaOwner = another || target;
    const media = mediaOwner?.media?.find(item => item.id === mediaId);
    if (!media || !confirm(`"${media.fileName || '미디어'}"를 삭제하시겠습니까?`)) return;
    mediaOwner.media = (mediaOwner.media || []).filter(item => item.id !== mediaId);
    save();
    if (media.mediaId) await deleteImageIfOrphaned(media.mediaId);
    render();
    renderAssetMediaManagerList();
    showToast('미디어를 삭제했습니다');
  }

  function handleAssetVariantModalBackdrop(event) {
    if (event.target.id === 'asset-variant-modal') closeAssetVariantModal();
  }

  async function openAssetCropModal() {
    const prompt = prompts.find(item => String(item.id) === String(activeAssetPromptId));
    const item = prompt ? getActiveAssetImageOwner(prompt) : null;
    const slot = getPromptImageSlot(item, assetImageOrientation);
    if (!item || !promptHasOrientationImage(item, assetImageOrientation)) {
      showToast('현재 컨셉에 크롭할 사진이 없습니다');
      return;
    }
    if (!getPromptImageSource(item, assetImageOrientation)) {
      await loadAssetImageItem(item, assetImageOrientation);
    }
    const src = getPromptImageSource(item, assetImageOrientation);
    if (!src) {
      showToast('크롭할 이미지를 불러오지 못했습니다');
      return;
    }

    editingAssetCropItem = item;
    editingAssetCropOrientation = slot.orientation || assetImageOrientation;
    const crops = normalizeImageCropSettings(item.imageCrop);
    editingAssetCropDraft = { ...crops[editingAssetCropOrientation] };
    const usage = normalizeImageCropUsage(item.useImageCrop);
    editingAssetCropEnabled = usage[editingAssetCropOrientation];

    const viewport = document.getElementById('asset-crop-viewport');
    const preview = document.getElementById('asset-crop-preview');
    const zoom = document.getElementById('asset-crop-zoom');
    const enabled = document.getElementById('asset-crop-enabled');
    if (!viewport || !preview || !zoom || !enabled) return;
    viewport.classList.toggle('is-landscape', editingAssetCropOrientation === 'landscape');
    preview.src = src;
    zoom.value = String(editingAssetCropDraft.zoom);
    enabled.checked = editingAssetCropEnabled;
    renderAssetCropPreview();
    bindAssetCropDrag(viewport);
    document.getElementById('asset-crop-modal')?.classList.add('open');
  }

  function bindAssetCropDrag(viewport) {
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startCrop = null;

    viewport.onpointerdown = event => {
      if (event.button !== undefined && event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startCrop = { ...editingAssetCropDraft };
      viewport.classList.add('is-dragging');
      viewport.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    };
    viewport.onpointermove = event => {
      if (event.pointerId !== pointerId || !startCrop) return;
      const rect = viewport.getBoundingClientRect();
      const sensitivity = Math.max(1, editingAssetCropDraft.zoom - 0.6);
      editingAssetCropDraft.x = Math.min(1, Math.max(0, startCrop.x - (event.clientX - startX) / rect.width / sensitivity));
      editingAssetCropDraft.y = Math.min(1, Math.max(0, startCrop.y - (event.clientY - startY) / rect.height / sensitivity));
      renderAssetCropPreview();
    };
    const finish = event => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      startCrop = null;
      viewport.classList.remove('is-dragging');
    };
    viewport.onpointerup = finish;
    viewport.onpointercancel = finish;
  }

  function renderAssetCropPreview() {
    const preview = document.getElementById('asset-crop-preview');
    if (!preview) return;
    const x = editingAssetCropDraft.x * 100;
    const y = editingAssetCropDraft.y * 100;
    preview.style.transformOrigin = `${x}% ${y}%`;
    preview.style.transform = `scale(${editingAssetCropDraft.zoom})`;
  }

  function updateAssetCropZoom(value) {
    editingAssetCropDraft.zoom = Math.min(4, Math.max(1, Number(value) || 1));
    editingAssetCropEnabled = true;
    const enabled = document.getElementById('asset-crop-enabled');
    if (enabled) enabled.checked = true;
    renderAssetCropPreview();
  }

  function toggleAssetCropUse(enabled) {
    editingAssetCropEnabled = enabled === true;
  }

  function resetAssetCrop() {
    editingAssetCropDraft = { x: 0.5, y: 0.5, zoom: 1 };
    const zoom = document.getElementById('asset-crop-zoom');
    if (zoom) zoom.value = '1';
    renderAssetCropPreview();
  }

  function closeAssetCropModal() {
    document.getElementById('asset-crop-modal')?.classList.remove('open');
    editingAssetCropItem = null;
  }

  function handleAssetCropModalBackdrop(event) {
    if (event.target.id === 'asset-crop-modal') closeAssetCropModal();
  }

  function saveAssetCrop() {
    if (!editingAssetCropItem) return;
    const crops = normalizeImageCropSettings(editingAssetCropItem.imageCrop);
    const usage = normalizeImageCropUsage(editingAssetCropItem.useImageCrop);
    crops[editingAssetCropOrientation] = { ...editingAssetCropDraft };
    usage[editingAssetCropOrientation] = editingAssetCropEnabled;
    editingAssetCropItem.imageCrop = crops;
    editingAssetCropItem.useImageCrop = usage;
    save();
    closeAssetCropModal();
    render();
    showToast(editingAssetCropEnabled ? '크롭 이미지를 적용했습니다' : '원본 이미지를 사용합니다');
  }

  async function saveAssetVariant() {
    const prompt = prompts.find(item => String(item.id) === String(editingAssetVariantPromptId));
    if (prompt && !isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory)) return;
    const wasEditing = !!editingAssetVariantId;
    const previousVariant = (prompt?.variants || []).find(item => item.id === editingAssetVariantId);
    const label = document.getElementById('asset-variant-name')?.value.trim() || '';
    const orientationLimit = normalizeAssetConceptOrientation(document.getElementById('asset-variant-orientation').value);
    const portraitFile = orientationLimit === 'landscape' ? null : document.getElementById('asset-variant-portrait-file').files[0];
    const landscapeFile = orientationLimit === 'portrait' ? null : document.getElementById('asset-variant-landscape-file').files[0];
    const isPrivate = !!document.getElementById('asset-variant-is-private')?.checked;
    const irp = document.getElementById('asset-variant-irp')?.value.trim() || '';
    if (!prompt) return;
    if (!label) {
      showToast('컨셉 이름을 입력하세요');
      return;
    }
    if ((prompt.variants || []).some(variant => variant.label === label && variant.id !== editingAssetVariantId)) {
      showToast('이미 있는 컨셉 이름입니다');
      return;
    }
    let scope = null;
    if (document.getElementById('asset-variant-scope').value === 'restricted') {
      const checkboxes = [...document.querySelectorAll('#asset-variant-allowed-assets input')];
      const visibleIds = new Set(checkboxes.map(input => input.value));
      scope = [
        ...(getAssetVariantEditorScope(label) || []).filter(id => !visibleIds.has(id)),
        ...checkboxes.filter(input => input.checked).map(input => input.value),
      ];
      if (!scope.length) {
        showToast('적용할 에셋을 하나 이상 선택하세요');
        return;
      }
    }

    try {
      const [portraitImageId, imageId] = await Promise.all([
        portraitFile
          ? saveImageBlobRecord({ blob: portraitFile, mimeType: portraitFile.type, fileName: `${prompt.content} - ${label} - 세로` })
          : Promise.resolve(''),
        landscapeFile
          ? saveImageBlobRecord({ blob: landscapeFile, mimeType: landscapeFile.type, fileName: `${prompt.content} - ${label} - 가로` })
          : Promise.resolve(''),
      ]);
      const variant = {
        id: editingAssetVariantId || uid(),
        label,
        isPrivate,
        orientationLimit,
        allowedAssetIds: scope,
        imageId: imageId || previousVariant?.imageId || '',
        imageData: imageId ? '' : previousVariant?.imageData || '',
        imageName: imageId ? `${prompt.content} - ${label} - 가로` : previousVariant?.imageName || '',
        portraitImageId: portraitImageId || previousVariant?.portraitImageId || '',
        portraitImageData: portraitImageId ? '' : previousVariant?.portraitImageData || '',
        portraitImageName: portraitImageId ? `${prompt.content} - ${label} - 세로` : previousVariant?.portraitImageName || '',
        imageCrop: normalizeImageCropSettings(previousVariant?.imageCrop),
        useImageCrop: normalizeImageCropUsage(previousVariant?.useImageCrop),
        irp,
        media: (prompt.variants || []).find(item => item.id === editingAssetVariantId)?.media || [],
        another: (prompt.variants || []).find(item => item.id === editingAssetVariantId)?.another || [],
      };
      if (imageId) {
        variant.imageCrop.landscape = { x: 0.5, y: 0.5, zoom: 1 };
        variant.useImageCrop.landscape = false;
      }
      if (portraitImageId) {
        variant.imageCrop.portrait = { x: 0.5, y: 0.5, zoom: 1 };
        variant.useImageCrop.portrait = false;
      }
      const nextVariants = editingAssetVariantId
        ? (prompt.variants || []).map(item => item.id === editingAssetVariantId ? variant : item)
        : [...(Array.isArray(prompt.variants) ? prompt.variants : []), variant];
      const updated = { ...prompt, variants: nextVariants };
      prompts = prompts.map(item => String(item.id) === String(prompt.id) ? updated : item);
      synchronizeAssetConceptOrientation(label, orientationLimit);
      synchronizeAssetConceptScope(label, scope);
      synchronizeAssetConceptIrp(prompts, variant.id, irp);
      save();
      const replacedImageIds = [
        previousVariant?.imageId && previousVariant.imageId !== variant.imageId ? previousVariant.imageId : '',
        previousVariant?.portraitImageId && previousVariant.portraitImageId !== variant.portraitImageId ? previousVariant.portraitImageId : '',
      ].filter(Boolean);
      for (const imageId of replacedImageIds) await deleteImageIfOrphaned(imageId);
      const canSelect = scope === null || (activeAssetPromptId
        ? assetConceptAllowsPrompt(scope, activeAssetPromptId)
        : includeRestrictedAssetConcepts);
      if (canSelect && activeAssetVariantId !== variant.id && (!orientationLimit || orientationLimit === assetImageOrientation)) {
        activeAssetVariantId = variant.id;
        resetAssetAnotherState();
      }
      selectedAssetManagerVariantId = variant.id;
      closeAssetVariantModal();
      render();
      renderAssetMediaManagerList();
      showToast(wasEditing ? `${label} 컨셉을 수정했습니다` : `${label} 컨셉을 추가했습니다`);
    } catch {
      showToast('컨셉 이미지 저장 중 오류가 발생했습니다');
    }
  }

  function closeAssetPromptDetail() {
    resetAssetAnotherState();
    activeAssetPromptId = null;
    renderAssetManagement();
    renderLibraryHeader();
  }

  async function playRandomAssetPromptMedia(prompt, container, options = {}) {
    if (!prompt || !container) return;
    const requestId = ++activeAssetMediaRequestId;
    let mediaOwner = options.mediaOwner;
    if (mediaOwner) {
      if (mediaOwner.isPrivate && isPrivateStealthModeEnabled()) return;
    } else {
      const item = getAssetPromptVariant(prompt);
      if (item?.isPrivate && isPrivateStealthModeEnabled()) return;
      const activeAnother = (item?.another || []).find(entry => entry.id === activeAssetAnotherId);
      mediaOwner = activeAnother || item;
    }
    const media = Array.isArray(mediaOwner?.media) ? mediaOwner.media : [];
    if (!media.length) return;

    const key = options.key || `${prompt.id}:${activeAssetVariantId}:${activeAssetAnotherId}`;
    const previousId = lastAssetMediaSelection.get(key);
    let selected;
    if (assetMediaPlaybackMode === 'sequence') {
      activeAssetMediaSequenceIndex = (activeAssetMediaSequenceIndex + 1) % media.length;
      selected = media[activeAssetMediaSequenceIndex];
    } else {
      const candidates = media.length > 1 ? media.filter(entry => entry.id !== previousId) : media;
      selected = candidates[Math.floor(Math.random() * candidates.length)];
    }
    if (!selected) return;

    const src = selected.data || (selected.mediaId ? await getPromptImageObjectUrl(selected.mediaId) : '');
    if (!src) {
      showToast('미디어를 불러오지 못했습니다');
      return;
    }

    lastAssetMediaSelection.set(key, selected.id);
    activeAssetMediaKey = key;

    const staticImage = container.querySelector('img, .empty-state');

    const isVideo = String(selected.mimeType || '').startsWith('video/');
    const player = document.createElement(isVideo ? 'video' : 'img');
    player.className = 'asset-management-live-media';
    player.src = src;
    player.alt = selected.fileName || `${prompt.content} 컨셉 영상`;
    if (isVideo) {
      player.muted = isAssetMediaMuted;
      player.playsInline = true;
      player.autoplay = true;
      player.controls = false;
      player.loop = assetMediaPlaybackMode === 'repeat';
      player.addEventListener('ended', () => {
        if (assetMediaPlaybackMode === 'sequence' || assetMediaPlaybackMode === 'random') {
          playRandomAssetPromptMedia(prompt, container, options);
        } else {
          restoreAssetPromptImage(container, player, key);
        }
      }, { once: true });
    }
    player.classList.add('is-preparing');
    container.appendChild(player);

    const ready = await waitForAssetMediaReady(player, isVideo);
    if (!ready) {
      player.remove();
      return;
    }
    if (requestId !== activeAssetMediaRequestId) {
      player.remove();
      return;
    }

    if (activeAssetMediaTimer) window.clearTimeout(activeAssetMediaTimer);
    const previousPlayer = activeAssetMediaElement;
    if (previousPlayer && previousPlayer !== player) previousPlayer.remove();
    activeAssetMediaElement = player;
    container.classList.add('is-playing-asset-media');
    staticImage?.classList.add('is-leaving-for-media');
    player.classList.remove('is-preparing');
    player.classList.add('is-ready');
    if (staticImage) staticImage.hidden = false;

    if (isVideo) {
      player.play().catch(() => {
        player.muted = true;
        player.play().catch(() => restoreAssetPromptImage(container, player, key));
      });
    } else if (assetMediaPlaybackMode === 'sequence' || assetMediaPlaybackMode === 'random') {
      activeAssetMediaTimer = window.setTimeout(() => playRandomAssetPromptMedia(prompt, container, options), 5000);
    } else if (assetMediaPlaybackMode === 'single') {
      activeAssetMediaTimer = window.setTimeout(() => restoreAssetPromptImage(container, player, key), 5000);
    }
  }

  function syncAssetDetailMediaPlayback(prompt, container) {
    if (!isAssetGridMediaPlaybackEnabled
      || isAssetDetailImageActive
      || !activeAssetPromptId
      || !prompt
      || !container) return;
    window.requestAnimationFrame(() => {
      if (!isAssetGridMediaPlaybackEnabled
        || isAssetDetailImageActive
        || !container.isConnected
        || String(activeAssetPromptId) !== String(prompt.id)
        || container.classList.contains('is-playing-asset-media')) return;
      playRandomAssetPromptMedia(prompt, container);
    });
  }

  function stopAssetDetailMediaPlayback() {
    activeAssetMediaRequestId += 1;
    if (activeAssetMediaTimer) {
      window.clearTimeout(activeAssetMediaTimer);
      activeAssetMediaTimer = null;
    }
    activeAssetMediaSequenceIndex = -1;
    const player = activeAssetMediaElement;
    const container = player?.parentElement;
    if (player) {
      if (player instanceof HTMLVideoElement) player.pause();
      player.remove();
    }
    activeAssetMediaElement = null;
    if (container) {
      container.classList.remove('is-playing-asset-media', 'is-restoring-asset-image');
      const staticImage = container.querySelector('img, .empty-state');
      if (staticImage) {
        staticImage.hidden = false;
        staticImage.classList.remove('is-leaving-for-media', 'is-restoring');
      }
    }
  }

  function waitForAssetMediaReady(player, isVideo) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        resolve(value);
      };
      const timeout = window.setTimeout(() => finish(false), 8000);
      if (isVideo) {
        player.addEventListener('loadeddata', () => finish(true), { once: true });
        player.addEventListener('canplay', () => finish(true), { once: true });
        player.addEventListener('error', () => finish(false), { once: true });
        if (player.readyState >= 2) finish(true);
        return;
      }
      if (player.decode) {
        player.decode().then(() => finish(true)).catch(() => finish(!!player.complete && !!player.naturalWidth));
      } else if (player.complete) {
        finish(!!player.naturalWidth);
      } else {
        player.addEventListener('load', () => finish(true), { once: true });
        player.addEventListener('error', () => finish(false), { once: true });
      }
    });
  }

  function restoreAssetPromptImage(container, player, key) {
    if (!container || !player) return;
    if (key !== activeAssetMediaKey || activeAssetMediaElement !== player) return;
    const staticImage = container.querySelector('img, .empty-state');
    if (activeAssetMediaTimer) window.clearTimeout(activeAssetMediaTimer);
    activeAssetMediaTimer = null;
    activeAssetMediaSequenceIndex = -1;
    container.classList.add('is-restoring-asset-image');
    player.classList.add('is-leaving');
    if (staticImage) {
      staticImage.hidden = false;
      staticImage.classList.remove('is-leaving-for-media');
      staticImage.classList.add('is-restoring');
    }
    window.setTimeout(() => {
      player.remove();
      if (activeAssetMediaElement !== player) return;
      activeAssetMediaElement = null;
      container.classList.remove('is-playing-asset-media', 'is-restoring-asset-image');
      staticImage?.classList.remove('is-leaving-for-media');
      staticImage?.classList.remove('is-restoring');
    }, 360);
  }

  function ensureActiveCategoryState() {
    const mainCategories = getMainCategories();
    if (activeCategoryPrompt && !mainCategories.includes(activeCategoryPrompt)) {
      activeCategoryPrompt = null;
      activeSubCategoryPrompt = null;
      return;
    }

    if (!activeCategoryPrompt) {
      activeSubCategoryPrompt = null;
      return;
    }

    const subCategories = getSubCategories(activeCategoryPrompt);
    if (activeSubCategoryPrompt && !subCategories.includes(activeSubCategoryPrompt)) {
      activeSubCategoryPrompt = null;
    }
  }

  function renderAddFilterTabs() {
    const mainEl = document.getElementById('add-main-tabs');
    const subEl = document.getElementById('add-sub-tabs');
    if (!mainEl || !subEl) return;

    const mainCategories = getMainCategories();
    mainEl.innerHTML = '';
    subEl.innerHTML = '';

    if (mainCategories.length === 0) {
      mainEl.innerHTML = '<span class="tab-empty">아직 저장된 대분류가 없습니다.</span>';
      subEl.innerHTML = '<span class="tab-empty">중분류 탭은 저장 후 표시됩니다.</span>';
      return;
    }

    mainCategories.forEach(category => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-btn' + (activeCategoryPrompt === category ? ' active' : '');
      btn.textContent = category;
      btn.onclick = () => {
        activeCategoryPrompt = category;
        const subCategories = getSubCategories(category);
        if (!subCategories.includes(activeSubCategoryPrompt)) {
          activeSubCategoryPrompt = null;
        }
        render();
      };
      mainEl.appendChild(btn);
    });

    if (!activeCategoryPrompt) {
      subEl.innerHTML = '<span class="tab-empty">대분류 탭을 선택하면 중분류 탭이 표시됩니다.</span>';
      return;
    }

    const subCategories = getSubCategories(activeCategoryPrompt);
    if (subCategories.length === 0) {
      subEl.innerHTML = '<span class="tab-empty">선택한 대분류에 중분류가 없습니다.</span>';
      return;
    }

    subCategories.forEach(subCategory => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-btn' + (activeSubCategoryPrompt === subCategory ? ' active' : '');
      btn.textContent = subCategory;
      btn.onclick = () => {
        clearPromptDescriptionPreview({ feedback: true });
        activeSubCategoryPrompt = subCategory;
        render();
      };
      subEl.appendChild(btn);
    });
  }

  function renderCategorySelectors() {
    renderMainCategorySelect();
    renderSubCategorySelect();
  }

  function focusSubCategoryChip(mainCategory, subCategory) {
    if (!mainCategory || !subCategory) return;
    requestAnimationFrame(() => {
      const chip = document.querySelector(
        `.cat-chip[data-main-category="${CSS.escape(String(mainCategory))}"][data-sub-category="${CSS.escape(String(subCategory))}"]`
      );
      if (!chip) return;
      chip.classList.remove('category-focus');
      void chip.offsetWidth;
      chip.classList.add('category-focus');
      chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      window.setTimeout(() => chip.classList.remove('category-focus'), 900);
    });
  }

  function renderComposedCategorySelectors() {
    renderComposedMainCategorySelect();
    renderComposedSubCategorySelect();
  }

  function syncAddFormSelection() {
    const mainSelect = document.getElementById('input-main-category');
    const subSelect = document.getElementById('input-sub-category');

    if (activeCategoryPrompt) {
      mainSelect.value = activeCategoryPrompt;
    }

    renderSubCategorySelect();

    if (activeCategoryPrompt && activeSubCategoryPrompt) {
      subSelect.value = activeSubCategoryPrompt;
    } else if (activeCategoryPrompt) {
      subSelect.value = '';
    }
  }

  function renderMainCategoryFilter() {
    const el = document.getElementById('main-filter');
    el.innerHTML = '';
    const mainCategories = getMainCategories();
    if (mainCategories.length === 0) {
      el.innerHTML = '<div class="subcategory-filter-empty">아직 대분류가 없습니다. 새 프롬프트를 추가하세요.</div>';
      return;
    }

    const list = document.createElement('div');
    list.className = 'main-category-filter-list';

    mainCategories.forEach(mainCategory => {
      const subCategories = getSubCategories(mainCategory);
      const hideByDefault = getMainCategoryConfig(mainCategory).hiddenByDefault;
      const isHiddenOpen = openedHiddenMainCategories.has(mainCategory);
      const group = document.createElement('div');
      group.className = 'main-category-filter-group';

      if (activeCategoryPrompt === mainCategory) {
        group.classList.add('main-category-filter-active');
      }

      const header = document.createElement('div');
      header.className = 'main-category-filter-header';
      const mainConfig = getMainCategoryConfig(mainCategory);
      const label = document.createElement('span');
      label.textContent = `${mainConfig.emoji ? `${mainConfig.emoji} ` : ''}${mainCategory}`;
      const count = document.createElement('span');
      count.className = 'group-count';
      count.textContent = `${subCategories.length}개`;
      header.appendChild(label);
      header.appendChild(count);
      header.style.cursor = 'pointer';
      header.onclick = () => {
        // 기본숨김 카테고리는 헤더 탭으로 펼침/접힘만 토글한다.
        if (hideByDefault) {
          if (openedHiddenMainCategories.has(mainCategory)) {
            openedHiddenMainCategories.delete(mainCategory);
            if (activeCategoryPrompt === mainCategory) {
              activeCategoryPrompt = null;
              activeSubCategoryPrompt = null;
            }
          } else {
            openedHiddenMainCategories.add(mainCategory);
            activeCategoryPrompt = mainCategory;
            if (!subCategories.includes(activeSubCategoryPrompt)) {
              activeSubCategoryPrompt = null;
            }
          }
          render();
          return;
        }

        activeCategoryPrompt = mainCategory;
        if (!subCategories.includes(activeSubCategoryPrompt)) {
          activeSubCategoryPrompt = null;
        }
        render();
      };
      group.appendChild(header);

      const body = document.createElement('div');
      body.className = 'main-category-filter-body';

      if (hideByDefault && !isHiddenOpen) {
        body.style.display = 'none';
      } else if (subCategories.length === 0) {
        const empty = document.createElement('span');
        empty.className = 'subcategory-filter-empty';
        empty.style.padding = '0';
        empty.textContent = '중분류 없음';
        body.appendChild(empty);
      } else {
        subCategories.forEach(subCategory => {
          const used = isSubCategoryUsed(mainCategory, subCategory);
          const isActive = activeCategoryPrompt === mainCategory && activeSubCategoryPrompt === subCategory;
          const chip = document.createElement('span');
          chip.className = 'cat-chip' + (used ? ' used' : '') + (isActive ? ' active' : '');
          chip.dataset.mainCategory = mainCategory;
          chip.dataset.subCategory = subCategory;
          chip.innerHTML = `<span class="cat-chip-mark${used ? '' : ' hidden'}">✓</span>${esc(subCategory)}`;
          bindPressAction(chip, () => {
            clearSelectedPromptGridMode();
            const isCurrentlyFocused = isActive;
            if (used && !isCurrentlyFocused && jumpToSelectedPromptCardInCategory(mainCategory, subCategory)) {
              return;
            }

            if (isCurrentlyFocused) {
              activePromptCategoryGridMode = !activePromptCategoryGridMode;
              activePromptTagFilter = null;
            } else {
              // 새 카테고리 선택 시에는 태그 브라우저보다 전체 아이템 그리드를 먼저 연다.
              activePromptCategoryGridMode = true;
              activePromptTagFilter = null;
            }
            clearPromptDescriptionPreview({ feedback: true });
            activeCategoryPrompt = mainCategory;
            activeSubCategoryPrompt = subCategory;
            render();
          });
          body.appendChild(chip);
        });
      }

      group.appendChild(body);
      list.appendChild(group);
    });

    el.appendChild(list);
  }

  function renderComposedFilter() {
    const cats = isComposedEditOnlyView
      ? getComposedEditOnlyMainCategories()
      : getStandardComposedCategories();
    const el = document.getElementById('combo-filter');
    el.innerHTML = '';

    if (cats.length === 0) {
      el.innerHTML = `<div class="combo-load-guide">${isComposedEditOnlyView ? '편집용' : '일반'} 커스텀 대분류가 없습니다.</div>`;
      return;
    }

    cats.forEach(c => {
      const chip = document.createElement('span');
      const mainConfig = getComposedMainCategoryConfig(c);
      const isEditOnlyCategory = isComposedEditOnlyView;
      chip.className = 'cat-chip'
        + (activeCategoryComposed === c ? ' active' : '')
        + (isEditOnlyCategory ? ' edit-only-category-chip' : '');
      chip.innerHTML = isEditOnlyCategory
        ? `<span class="cat-chip-edit-label" aria-hidden="true">편집</span><span class="cat-chip-text">${mainConfig.emoji ? `${esc(mainConfig.emoji)} ` : ''}${esc(c)}</span>`
        : `${mainConfig.emoji ? `${esc(mainConfig.emoji)} ` : ''}${esc(c)}`;
      bindPressAction(chip, () => {
        clearSelectedPromptGridMode();
        const isCurrentlySelected = activeCategoryComposed === c;
        if (isCurrentlySelected) {
          if (!activeComposedCategoryGridMode) {
            activeComposedCategoryGridMode = true;
            activeComposedPreviewId = null;
            render();
          }
          return;
        }
        activeComposedCategoryGridMode = true;
        activeCategoryComposed = c;
        activeComposedPreviewId = null;
        render();
      });
      el.appendChild(chip);
    });
  }

  function renderCustomComboCollection() {
    return;
  }

  function addComposedPromptToCustomCombo(item) {
    if (!item || !item.id) return false;
    if (!isComposedPromptVisibleInCurrentMode(item)) {
      showToast('현재 모드에서는 해당 커스텀 조합을 사용할 수 없습니다');
      return false;
    }
    if (selectedCustomCombo.some(entry => entry.id === item.id)) {
      showToast('이미 조합된 커스텀 조합 목록에 있습니다');
      return false;
    }

    const entry = {
      ...item,
      source: 'composed',
      content: item.content || item.subCategory || '커스텀 조합',
    };

    selectedCustomCombo.push(entry);
    activeSelectedCustomComboGridMode = false;
    render();
    showToast('조합된 커스텀 조합에 추가되었습니다');
    return true;
  }

  function loadCustomCombo(customCombo) {
    if (!customCombo?.id) return;
    if (!isCustomComboVisibleInCurrentMode(customCombo)) {
      showToast('현재 모드에서는 해당 커스텀 콤보를 불러올 수 없습니다');
      return;
    }
    const itemIds = Array.isArray(customCombo.items) ? customCombo.items : [];
    selectedCustomCombo = itemIds
      .map(itemId => composedPrompts.find(item => item.id === itemId))
      .filter(item => isComposedPromptVisibleInCurrentMode(item))
      .map(item => ({
        ...item,
        source: 'composed',
        content: item.content || item.subCategory || '커스텀 조합',
      }));
    activeSelectedCustomComboGridMode = false;
    activeCustomComboId = customCombo.id;
    render();
  }

  function clearCustomComboSelection() {
    if (selectedCustomCombo.length === 0) return;
    if (!confirm('선택된 커스텀 조합을 모두 초기화하시겠습니까?')) return;
    selectedCustomCombo = [];
    activeSelectedCustomComboGridMode = false;
    activeCustomComboId = null;
    render();
  }

  function deleteCustomCombo(customCombo) {
    if (!customCombo?.id) return;
    if (!confirm(`'${customCombo.subCategory || '커스텀 콤보'}'을(를) 삭제하시겠습니까?`)) return;
    customCombos = customCombos.filter(item => item.id !== customCombo.id);
    if (activeCustomComboId === customCombo.id) {
      activeCustomComboId = null;
      selectedCustomCombo = [];
      activeSelectedCustomComboGridMode = false;
    }
    save();
    render();
  }

  function buildComposedLoadItem(item, options = {}) {
    const showCategory = options.showCategory !== false;
    const composedText = getComposedItemText(item);
    const row = document.createElement('div');
    row.className = 'combo-load-item clickable' + (activeComposedPreviewId === item.id ? ' active' : '');
    row.title = '터치하면 현재 조합으로 불러옵니다';
    row.innerHTML = `
      <div class="meta">
        ${showCategory ? `<div class="cat">${esc(item.mainCategory || '')}</div>` : ''}
        <div class="title">${esc(item.subCategory || '이름없음')}</div>
        <div class="text">${esc(composedText)}</div>
      </div>
    `;
    bindPressAction(row, () => loadComposedPrompt(item.id));
    return row;
  }

  function loadComposedPrompt(id) {
    const item = composedPrompts.find(p => p.id === id);
    if (!item) {
      showToast('불러올 조합을 찾지 못했습니다');
      return;
    }
    if (!isComposedPromptVisibleInCurrentMode(item)) {
      showToast('현재 모드에서는 해당 커스텀 조합을 불러올 수 없습니다');
      return;
    }
    clearCoreRandomVisualState();
    activeComposedCategoryGridMode = false;
    activeComposedSelectedGridMode = false;
    const shouldArmCoreSelection = !getComposedMainCategoryConfig(item.mainCategory).editOnly;
    if (shouldArmCoreSelection) {
      shouldAutoSelectCoreSubCategoryOnPromptTab = true;
    }
    activeCategoryComposed = item.mainCategory;
    activeComposedPreviewId = id;
    clearOutputOverride();
    selected = item.items.map(entry => ({ ...normalizeSelected(entry), source: 'prompt' })).filter(entry => entry && entry.content);
    applyPrivateStealthModeSanitization();
    render();

    requestAnimationFrame(() => {
      const target = document.querySelector(`.prompt-item.combo-card-item[data-prompt-id="${CSS.escape(String(id))}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    });
  }

  function openComposedPromptCardAndCopy(id) {
    const item = composedPrompts.find(p => p.id === id);
    if (!item) {
      showToast('해당 커스텀 조합을 찾지 못했습니다');
      return;
    }

    activeCustomComboFocusId = id;
    if (customComboFocusTimer) {
      window.clearTimeout(customComboFocusTimer);
    }
    customComboFocusTimer = window.setTimeout(() => {
      activeCustomComboFocusId = null;
      render();
    }, 1200);

    loadComposedPrompt(id);

    const copyText = getComposedOutputText();
    copyPromptSilently(copyText)
      .then((copied) => {
        showToast(copied ? '커스텀 조합 카드로 이동해 클립보드에 복사했습니다' : '커스텀 조합으로 이동했지만 복사할 내용이 없습니다');
      })
      .catch(() => showToast('클립보드 복사에 실패했습니다'));
  }

  async function deleteComposedPrompt(id, e) {
    if (e) e.stopPropagation();
    if (!confirm('정말 삭제하시겠습니까?')) return;
    clearOutputOverride();
    const removed = composedPrompts.find(p => p.id === id);
    const removedImageIds = [
      removed?.imageId || '',
      removed?.portraitImageId || '',
      removed?.beforeImageId || '',
      removed?.beforePortraitImageId || '',
    ].filter(Boolean);
    composedPrompts = composedPrompts.filter(p => p.id !== id);
    if (activeComposedPreviewId === id) {
      activeComposedPreviewId = null;
    }
    if (armedCoreRandomComposedId === id || morphingCoreRandomComposedId === id) {
      clearCoreRandomVisualState();
    }
    selected = selected.filter(s => !(s.id === id && s.source === 'composed'));
    for (const imageId of removedImageIds) {
      await deleteImageIfOrphaned(imageId);
    }
    save();
    render();
    showToast('커스텀 조합이 삭제되었습니다');
  }

  function closeAllPromptSwipeActions(exceptPromptId = null) {
    const items = document.querySelectorAll('.prompt-item.actions-open');
    items.forEach(item => {
      if (exceptPromptId && item.dataset.promptId === exceptPromptId) return;
      item.classList.remove('actions-open');
      const swipeContent = item.querySelector('.prompt-item-swipe-content');
      if (swipeContent) {
        swipeContent.style.transform = '';
        swipeContent.style.opacity = '';
        swipeContent.style.transition = '';
      }
      item.classList.remove('swipe-commit');
    });
  }

  function getSortedPromptsForSubCategory(mainCategory, subCategory) {
    return prompts.filter(p => {
      if (!isPromptVisibleInCurrentMode(p)) return false;
      if (mainCategory && p.mainCategory !== mainCategory) return false;
      if (subCategory && p.subCategory !== subCategory) return false;
      return true;
    }).sort((a, b) => {
      const byContent = String(a.content || '').localeCompare(String(b.content || ''), 'ko');
      if (byContent !== 0) return byContent;
      return String(a.id || '').localeCompare(String(b.id || ''), 'ko');
    });
  }

  function applyRandomSelectionForSubCategory(mainCategory, subCategory) {
    const filteredPrompts = getSortedPromptsForSubCategory(mainCategory, subCategory);
    if (filteredPrompts.length === 0) {
      showToast('선택 가능한 프롬프트가 없습니다');
      return false;
    }

    const previousSelections = selected.filter(item => item.source === 'prompt' && item.mainCategory === mainCategory && item.subCategory === subCategory);
    if (previousSelections.length > 0) {
      selected = selected.filter(item => !(item.source === 'prompt' && item.mainCategory === mainCategory && item.subCategory === subCategory));
    }

    const availablePrompts = filteredPrompts.filter(p => !selected.some(s => s.id === p.id && s.source === 'prompt'));
    const targetPrompt = availablePrompts.length > 0
      ? availablePrompts[Math.floor(Math.random() * availablePrompts.length)]
      : null;
    if (!targetPrompt) {
      showToast('선택 가능한 프롬프트가 없습니다');
      if (previousSelections.length > 0) render();
      return false;
    }

    const added = addPromptToComposition(targetPrompt, { suppressToast: true, scrollToCard: true });
    if (!added) {
      return false;
    }

    if (isSubCategoryCoreEnabled(mainCategory, subCategory)) {
      copyPromptSilently(getComposedOutputText())
        .then((copied) => {
          showToast(copied ? '핵심 분류 무작위 선택이 조합에 추가되고 클립보드에 복사되었습니다' : '핵심 분류 무작위 선택은 추가되었지만 복사에 실패했습니다');
        })
        .catch(() => showToast('핵심 분류 무작위 선택은 추가되었지만 복사에 실패했습니다'));
    }
    return true;
  }

  function applyRandomSelectionForActiveTag() {
    const tag = activePromptTagFilter || '';
    if (!tag) {
      showToast('선택된 태그가 없습니다');
      return false;
    }

    const filteredPrompts = prompts.filter(prompt => {
      if (!isPromptVisibleInCurrentMode(prompt)) return false;
      if (!normalizePromptTags(prompt.tags).includes(tag)) return false;
      if (activeCategoryPrompt && prompt.mainCategory !== activeCategoryPrompt) return false;
      if (activeSubCategoryPrompt && prompt.subCategory !== activeSubCategoryPrompt) return false;
      return true;
    }).sort((a, b) => {
      const byContent = String(a.content || '').localeCompare(String(b.content || ''), 'ko');
      if (byContent !== 0) return byContent;
      return String(a.id || '').localeCompare(String(b.id || ''), 'ko');
    });

    if (filteredPrompts.length === 0) {
      showToast('이 태그 안에 선택 가능한 프롬프트가 없습니다');
      return false;
    }

    const previousSelections = selected.filter(item => (
      item.source === 'prompt'
      && item.mainCategory === activeCategoryPrompt
      && item.subCategory === activeSubCategoryPrompt
    ));
    if (previousSelections.length > 0) {
      selected = selected.filter(item => !(item.source === 'prompt'
        && item.mainCategory === activeCategoryPrompt
        && item.subCategory === activeSubCategoryPrompt));
    }

    const availablePrompts = filteredPrompts.filter(p => !selected.some(s => s.id === p.id && s.source === 'prompt'));
    const targetPrompt = availablePrompts.length > 0
      ? availablePrompts[Math.floor(Math.random() * availablePrompts.length)]
      : null;
    if (!targetPrompt) {
      showToast('이 태그 안에 선택 가능한 프롬프트가 없습니다');
      if (previousSelections.length > 0) render();
      return false;
    }

    const added = addPromptToComposition(targetPrompt, { suppressToast: true, scrollToCard: true });
    if (!added) {
      return false;
    }

    copyPromptSilently(getComposedOutputText())
      .then((copied) => {
        showToast(copied ? '태그 무작위 선택이 조합에 추가되고 클립보드에 복사되었습니다' : '태그 무작위 선택은 추가되었지만 복사에 실패했습니다');
      })
      .catch(() => showToast('태그 무작위 선택은 추가되었지만 복사에 실패했습니다'));
    return true;
  }

  function setFrozenComboCardHeight(composedPromptId, height) {
    if (!composedPromptId || !height) return;
    frozenComboCardId = composedPromptId;
    frozenComboCardHeight = height;
  }

  function getFrozenComboCardHeight(composedPromptId) {
    return frozenComboCardId === composedPromptId ? frozenComboCardHeight : 0;
  }

  function clearFrozenComboCardHeight() {
    frozenComboCardId = null;
    frozenComboCardHeight = 0;
  }

  function clearCoreRandomVisualState() {
    armedCoreRandomComposedId = null;
    morphingCoreRandomComposedId = null;
    armedComposedCopyId = null;
    clearFrozenComboCardHeight();
    if (coreRandomMorphTimer) {
      window.clearTimeout(coreRandomMorphTimer);
      coreRandomMorphTimer = null;
    }
    isCoreRandomFadeOutRunning = false;
  }

  function dismissArmedComposedCardAction() {
    if (!armedCoreRandomComposedId && !armedComposedCopyId) return;
    clearCoreRandomVisualState();
    render();
  }

  document.addEventListener('pointerdown', event => {
    const openActionCards = document.querySelectorAll('.prompt-item.combo-card-item.actions-open');
    const armedCard = document.querySelector('.prompt-item.combo-card-item.core-random-armed');
    if (!openActionCards.length && !armedCard) return;

    const activeCard = event.target.closest?.('.prompt-item.combo-card-item.actions-open, .prompt-item.combo-card-item.core-random-armed');
    if (activeCard) return;

    openActionCards.forEach(card => {
      card.classList.remove('actions-open');
      const swipeContent = card.querySelector('.prompt-item-swipe-content');
      if (swipeContent) {
        swipeContent.style.transform = '';
        swipeContent.style.opacity = '';
        swipeContent.style.transition = '';
      }
    });
    dismissArmedComposedCardAction();
    event.preventDefault();
    event.stopPropagation();
  }, true);

  function fadeOutArmedCoreRandomCard(onAfterFade) {
    const runNext = () => {
      clearCoreRandomVisualState();
      if (typeof onAfterFade === 'function') {
        onAfterFade();
      }
    };

    const armedId = armedCoreRandomComposedId;
    if (!armedId || leftPanelTab !== 'combo') {
      runNext();
      return;
    }
    if (isCoreRandomFadeOutRunning) return;

    const cards = Array.from(document.querySelectorAll('.prompt-item.combo-card-item'));
    const armedCard = cards.find(card => card.dataset.promptId === armedId);
    if (!armedCard) {
      runNext();
      return;
    }

    isCoreRandomFadeOutRunning = true;
    armedCard.classList.remove('core-random-morph');
    armedCard.classList.add('core-random-fade-out');
    window.setTimeout(() => {
      runNext();
    }, 120);
  }

  function armComposedCardCoreRandomShortcut(composedPromptId, options = {}) {
    const skipFadeOut = options.skipFadeOut === true;
    const item = composedPrompts.find(p => p.id === composedPromptId);
    if (!item) {
      showToast('선택한 커스텀 카드를 찾지 못했습니다');
      return;
    }

    if (!skipFadeOut && armedCoreRandomComposedId && armedCoreRandomComposedId !== composedPromptId) {
      fadeOutArmedCoreRandomCard(() => {
        armComposedCardCoreRandomShortcut(composedPromptId, { skipFadeOut: true, frozenHeight: options.frozenHeight });
      });
      return;
    }

    const shouldArmCoreSelection = !getComposedMainCategoryConfig(item.mainCategory).editOnly;
    if (shouldArmCoreSelection) {
      shouldAutoSelectCoreSubCategoryOnPromptTab = true;
    }

    activeCategoryComposed = item.mainCategory;
    activeComposedPreviewId = composedPromptId;
    armedCoreRandomComposedId = composedPromptId;
    morphingCoreRandomComposedId = composedPromptId;
    armedComposedCopyId = null;
    if (options.frozenHeight) {
      setFrozenComboCardHeight(composedPromptId, options.frozenHeight);
    }
    if (coreRandomMorphTimer) {
      window.clearTimeout(coreRandomMorphTimer);
    }
    coreRandomMorphTimer = window.setTimeout(() => {
      if (morphingCoreRandomComposedId === composedPromptId) {
        morphingCoreRandomComposedId = null;
        render();
      }
      coreRandomMorphTimer = null;
    }, 190);
    render();
    showToast('핵심 분류 무작위 선택 카드로 전환되었습니다');
  }

  function armComposedCardCopyShortcut(composedPromptId, options = {}) {
    const item = composedPrompts.find(p => p.id === composedPromptId);
    if (!item) {
      showToast('선택한 커스텀 카드를 찾지 못했습니다');
      return;
    }

    const isEditOnly = !!getComposedMainCategoryConfig(item.mainCategory).editOnly;
    if (!isEditOnly) {
      armComposedCardCoreRandomShortcut(composedPromptId, options);
      return;
    }

    activeCategoryComposed = item.mainCategory;
    activeComposedPreviewId = composedPromptId;
    armedCoreRandomComposedId = null;
    morphingCoreRandomComposedId = null;
    armedComposedCopyId = composedPromptId;
    if (options.frozenHeight) {
      setFrozenComboCardHeight(composedPromptId, options.frozenHeight);
    }
    render();
    showToast('클립보드 복사 버튼으로 전환되었습니다');
  }

  function focusComposedCardFromTagGrid(composedPromptId) {
    const item = composedPrompts.find(entry => String(entry.id) === String(composedPromptId));
    if (!item) return;

    activeComposedCategoryGridMode = false;
    activeCategoryComposed = item.mainCategory;
    const isEditOnlyCategory = !!getComposedMainCategoryConfig(item.mainCategory).editOnly;
    if (isEditOnlyCategory) {
      armComposedCardCopyShortcut(item.id);
    } else {
      armComposedCardCoreRandomShortcut(item.id);
    }

    window.setTimeout(() => {
      const card = Array.from(document.querySelectorAll('.combo-card-item'))
        .find(entry => String(entry.dataset.promptId) === String(item.id));
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 220);
  }

  function runComposedCopyAndOpenCoreShortcut(composedPromptId) {
    const item = composedPrompts.find(p => p.id === composedPromptId);
    if (!item) {
      showToast('선택한 커스텀 카드를 찾지 못했습니다');
      return;
    }

    loadComposedPrompt(composedPromptId);
    const coreSelection = findCoreSubCategorySelection();
    if (!coreSelection) {
      showToast('핵심 분류가 설정되지 않았습니다');
      return;
    }

    copyPromptSilently(getComposedOutputText())
      .then((copied) => {
        showToast(copied ? '클립보드에 복사되었습니다' : '복사할 내용이 없습니다');
      })
      .catch(() => showToast('클립보드 복사에 실패했습니다'));

    activeCategoryPrompt = coreSelection.mainCategory;
    activeSubCategoryPrompt = coreSelection.subCategory;
    if (getMainCategoryConfig(coreSelection.mainCategory).hiddenByDefault) {
      openedHiddenMainCategories.add(coreSelection.mainCategory);
    }
    if (leftPanelTab !== 'prompt') {
      setLeftPanelTab('prompt');
    } else {
      render();
    }
  }

  function runComposedCopyShortcut(composedPromptId) {
    const item = composedPrompts.find(p => p.id === composedPromptId);
    if (!item) {
      showToast('선택한 커스텀 카드를 찾지 못했습니다');
      return;
    }

    armedComposedCopyId = null;
    loadComposedPrompt(composedPromptId);
    const text = getComposedOutputText();
    copyPromptSilently(text)
      .then((copied) => {
        if (copied) {
          showToast('클립보드에 복사되었습니다');
        } else {
          showToast('복사할 내용이 없습니다');
        }
      })
      .catch(() => showToast('클립보드 복사에 실패했습니다'));
  }

  function runComposedSwipeShortcut(composedPromptId) {
    const item = composedPrompts.find(p => p.id === composedPromptId);
    if (!item) {
      showToast('선택한 커스텀 카드를 찾지 못했습니다');
      return;
    }

    loadComposedPrompt(composedPromptId);

    const coreSelection = findCoreSubCategorySelection();
    if (!coreSelection) {
      showToast('핵심 분류가 설정되지 않았습니다');
      return;
    }

    activeCategoryPrompt = coreSelection.mainCategory;
    activeSubCategoryPrompt = coreSelection.subCategory;
    if (getMainCategoryConfig(coreSelection.mainCategory).hiddenByDefault) {
      openedHiddenMainCategories.add(coreSelection.mainCategory);
    }

    if (!isSubCategoryRandomSelectionEnabled(coreSelection.mainCategory, coreSelection.subCategory)) {
      if (leftPanelTab !== 'prompt') {
        setLeftPanelTab('prompt');
      } else {
        render();
      }
      showToast('핵심 분류 중분류의 무작위 선택 카드가 비활성화되어 있습니다');
      return;
    }

    if (leftPanelTab !== 'prompt') {
      setLeftPanelTab('prompt');
    } else {
      render();
    }

    isPromptPreviewSuppressed = false;
    applyRandomSelectionForSubCategory(coreSelection.mainCategory, coreSelection.subCategory);
  }

  function bindPromptItemSwipe(item, promptData, options = {}) {
    const swipeContent = item.querySelector('.prompt-item-swipe-content');
    if (!swipeContent) return;
    const onTap = typeof options.onTap === 'function'
      ? options.onTap
      : () => handlePromptTap(promptData);
    const onSwipeCommit = typeof options.onSwipeCommit === 'function'
      ? options.onSwipeCommit
      : () => addPromptToComposition(promptData);
    const allowRightSwipeCommit = options.allowRightSwipeCommit !== false;
    const allowLeftSwipeActions = options.allowLeftSwipeActions !== false;
    const requireSwipeComposeMode = options.requireSwipeComposeMode !== false;
    const onSwipeDismiss = typeof options.onSwipeDismiss === 'function' ? options.onSwipeDismiss : null;
    const canCommitRightSwipe = () => allowRightSwipeCommit && (!requireSwipeComposeMode || isSwipeComposeMode());

    const closedX = 0;
    const openedX = -PROMPT_SWIPE_ACTION_WIDTH;
    const rightSwipeLimitX = 92;
    const rightSwipeCommitX = 56;
    let pointerId = null;
    let tracking = false;
    let swiping = false;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let currentX = 0;

    const setSwipeX = (x) => {
      const minX = allowLeftSwipeActions ? openedX : closedX;
      const maxX = canCommitRightSwipe() ? rightSwipeLimitX : closedX;
      currentX = Math.min(maxX, Math.max(minX, x));
      swipeContent.style.transform = `translateX(${currentX}px)`;
    };

    const openActions = () => {
      closeAllPromptSwipeActions(promptData.id);
      item.classList.add('actions-open');
      item._swipeActionTransitionUntil = performance.now() + 180;
      swipeContent.style.transition = '';
      setSwipeX(openedX);
    };

    const closeActions = () => {
      item.classList.remove('actions-open');
      swipeContent.style.transition = '';
      setSwipeX(closedX);
    };

    const triggerSwipeMissFeedback = () => {
      notifyInvalidSwipeTouch(item);
    };

    const commitAddAnimation = () => {
      if (item.classList.contains('swipe-commit')) return;
      item.classList.add('swipe-commit');
      const startCommitX = Math.max(0, currentX);
      swipeContent.style.transition = 'none';
      swipeContent.style.transform = `translateX(${startCommitX}px) scale(1)`;
      swipeContent.style.opacity = '1';
      swipeContent.style.filter = 'saturate(1)';

      requestAnimationFrame(() => {
        swipeContent.style.transition = 'transform .32s cubic-bezier(0.16, 1, 0.3, 1), opacity .24s ease-out, filter .28s ease-out';
        swipeContent.style.transform = 'translateX(128px) scale(0.972)';
        swipeContent.style.opacity = '0';
        swipeContent.style.filter = 'saturate(1.05)';
      });

      // 스와이프 커밋 후 짧은 지연 뒤 조합에 반영한다.
      window.setTimeout(() => {
        if (item.classList.contains('combo-card-item')) {
          composedCardActionTransitionUntil.set(promptData.id, performance.now() + 240);
        }
        onSwipeCommit();
      }, 80);

      window.setTimeout(() => {
        swipeContent.style.transition = '';
        swipeContent.style.transform = '';
        swipeContent.style.opacity = '';
        swipeContent.style.filter = '';
        item.classList.remove('swipe-commit');
      }, 320);
    };

    item.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('.prompt-item-actions')) return;
      if (isDoubleTapTouchCooldownActive()) return;

      pointerId = e.pointerId;
      tracking = true;
      swiping = false;
      startX = e.clientX;
      startY = e.clientY;
      baseX = item.classList.contains('actions-open') && allowLeftSwipeActions ? openedX : closedX;
      currentX = baseX;
      swipeContent.style.transition = 'none';
      try { item.setPointerCapture(pointerId); } catch {}
    });

    item.addEventListener('pointermove', (e) => {
      if (!tracking || e.pointerId !== pointerId) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!swiping) {
        if (Math.abs(dx) < 8) return;
        if (Math.abs(dx) <= Math.abs(dy)) {
          tracking = false;
          swipeContent.style.transition = '';
          return;
        }
        swiping = true;
      }

      e.preventDefault();
      setSwipeX(baseX + dx);
    });

    const onPointerEnd = (e) => {
      if (!tracking || e.pointerId !== pointerId) return;
      tracking = false;
      swipeContent.style.transition = '';

      if (swiping) {
        const swipeDx = e.clientX - startX;
        if (onSwipeDismiss && swipeDx < 0) {
          onSwipeDismiss();
          return;
        }
        if (canCommitRightSwipe() && currentX >= rightSwipeCommitX) {
          closeAllPromptSwipeActions(promptData.id);
          commitAddAnimation();
          return;
        }

        if (swipeDx > 0 && !(item.classList.contains('combo-card-item') && item.classList.contains('actions-open'))) {
          triggerSwipeMissFeedback();
        }

        if (allowLeftSwipeActions && currentX <= openedX / 2) openActions();
        else closeActions();
        return;
      }

      if (item.classList.contains('actions-open')) {
        closeActions();
        return;
      }

      closeAllPromptSwipeActions();
      onTap(e);
    };

    item.addEventListener('pointerup', onPointerEnd);
    item.addEventListener('pointercancel', onPointerEnd);
  }

  function renderPromptList() {
    const list = document.getElementById('prompt-list');
    const randomSlot = document.getElementById('prompt-random-slot');
    const libraryHeader = document.querySelector('.panel-library .panel-header');

    const setLibraryHeaderVisible = (visible) => {
      if (!libraryHeader) return;
      libraryHeader.style.display = visible ? '' : 'none';
    };

    setLibraryHeaderVisible(true);

    if (randomSlot) {
      randomSlot.innerHTML = '';
      randomSlot.classList.remove('active');
    }

    if (leftPanelTab === 'combo') {
      if (!activeCategoryComposed) {
        list.innerHTML = '<div class="empty-state">좌측에서 대분류를 선택하면 커스텀 조합 카드가 표시됩니다.</div>';
        return;
      }

      const filteredComposed = composedPrompts.filter(item => item.mainCategory === activeCategoryComposed);
      const visibleComposed = filteredComposed.filter(item => isComposedPromptVisibleInCurrentMode(item));
      if (visibleComposed.length === 0) {
        list.innerHTML = '<div class="empty-state">선택한 대분류에 표시할 커스텀 조합 카드가 없습니다.</div>';
        return;
      }

      list.innerHTML = '';
      visibleComposed.forEach(item => {
        const composedText = getComposedItemText(item);
        const isPreview = activeComposedPreviewId === item.id;
        const isArmedRandomCard = armedCoreRandomComposedId === item.id;
        const isArmedCopyCard = armedComposedCopyId === item.id;
        const isMorphingRandomCard = morphingCoreRandomComposedId === item.id;
        const isEditOnlyCategory = !!getComposedMainCategoryConfig(item.mainCategory).editOnly;
        const card = document.createElement('div');
        card.dataset.promptId = item.id;
        card.className = 'prompt-item combo-card-item'
          + (isPreview ? ' preview' : '')
          + (isArmedRandomCard ? ' core-random-armed' : '')
          + (isArmedCopyCard ? ' core-random-armed' : '')
          + (isArmedCopyCard ? ' copy-armed' : '')
          + (isMorphingRandomCard ? ' core-random-morph' : '');
        const actionTransitionUntil = composedCardActionTransitionUntil.get(item.id) || 0;
        if (actionTransitionUntil > performance.now()) {
          card._swipeActionTransitionUntil = actionTransitionUntil;
        }
        card.title = isArmedRandomCard
          ? '왼쪽은 클립보드 복사, 오른쪽은 핵심 분류 무작위 선택'
          : isArmedCopyCard
            ? '탭하면 클립보드에 복사합니다'
            : '클릭하면 현재 조합으로 불러옵니다';
        if (isArmedRandomCard || isArmedCopyCard) {
          // 스와이프 직전 카드 높이를 유지해 전환 시 크기가 줄어들며 출렁이지 않게 한다.
          const frozenHeight = getFrozenComboCardHeight(item.id);
          if (frozenHeight) card.style.minHeight = `${frozenHeight}px`;
        }
        const isFocusedFlowCard = activeCustomComboFocusId === item.id;
        card.classList.toggle('custom-combo-focus-target', isFocusedFlowCard);
        card.innerHTML = isArmedRandomCard
          ? `
          <div class="prompt-item-swipe-content">
            <div class="prompt-item-body">
              <div class="combo-card-text">
                <div class="combo-card-choice-row">
                  <button class="combo-card-choice-btn copy" type="button" data-combo-choice="copy">
                    📋 클립보드 복사
                  </button>
                  <button class="combo-card-choice-btn" type="button" data-combo-choice="random">
                    🎲 핵심 분류 무작위 선택
                  </button>
                </div>
              </div>
            </div>
          </div>
          `
          : isArmedCopyCard
            ? `
          <div class="prompt-item-swipe-content">
            <div class="prompt-item-body">
              <div class="combo-card-text">
                <span class="combo-card-name combo-card-random-name"><span class="combo-card-random-icon">📋</span><span>클립보드 복사</span></span>
              </div>
            </div>
          </div>
          `
            : `
          <div class="prompt-item-swipe-content">
            <div class="prompt-item-body">
              <div class="combo-card-text">
                <span class="combo-card-name">${esc(item.subCategory || '이름없음')}</span>
                <span class="combo-card-preview" title="${esc(composedText)}">${esc(composedText)}</span>
              </div>
            </div>
          </div>
          <div class="prompt-item-actions">
            <button class="edit-btn" title="편집" type="button">편집</button>
            <button class="del-btn" title="삭제" type="button">삭제</button>
          </div>
        `;

        if (isArmedRandomCard) {
          bindPromptItemSwipe(card, item, {
            allowRightSwipeCommit: false,
            allowLeftSwipeActions: false,
            requireSwipeComposeMode: true,
            onSwipeDismiss: dismissArmedComposedCardAction,
            onTap: (event) => {
              const tappedChoice = event
                ? (document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-combo-choice]')
                  || event.target?.closest?.('[data-combo-choice]'))
                : null;
              if (tappedChoice?.dataset.comboChoice === 'copy') {
                runComposedCopyAndOpenCoreShortcut(item.id);
                return;
              }
              runComposedSwipeShortcut(item.id);
            },
          });
        } else if (isArmedCopyCard) {
          bindPromptItemSwipe(card, item, {
            allowRightSwipeCommit: false,
            allowLeftSwipeActions: false,
            requireSwipeComposeMode: true,
            onSwipeDismiss: dismissArmedComposedCardAction,
            onTap: () => runComposedCopyShortcut(item.id),
          });
        } else {
          const editBtn = card.querySelector('.edit-btn');
          const delBtn = card.querySelector('.del-btn');
          if (editBtn) {
            editBtn.addEventListener('click', (e) => {
              if (isSwipeActionTransitioning(card)) {
                e.preventDefault();
                e.stopPropagation();
                notifyInvalidSwipeTouch(card);
                return;
              }
              openEditComposedPromptModal(item.id, e);
            });
          }
          if (delBtn) {
            delBtn.addEventListener('click', (e) => {
              if (isSwipeActionTransitioning(card)) {
                e.preventDefault();
                e.stopPropagation();
                notifyInvalidSwipeTouch(card);
                return;
              }
              deleteComposedPrompt(item.id, e);
            });
          }

          bindPromptItemSwipe(card, item, {
            allowRightSwipeCommit: true,
            requireSwipeComposeMode: true,
            onSwipeCommit: () => {
              if (isCustomComboTabOpen) {
                addComposedPromptToCustomCombo(item);
                return;
              }
              const frozenHeight = card.getBoundingClientRect().height;
              if (isEditOnlyCategory) {
                armComposedCardCopyShortcut(item.id, { frozenHeight });
              } else {
                armComposedCardCoreRandomShortcut(item.id, { frozenHeight });
              }
            },
            onTap: () => {
              if (isCustomComboTabOpen) {
                if (tapComposeMode === PROMPT_ADD_MODE.TAP) {
                  addComposedPromptToCustomCombo(item);
                  return;
                }
                if (activeComposedPreviewId === item.id) {
                  activeSelectedCustomComboGridMode = !activeSelectedCustomComboGridMode;
                } else {
                  activeSelectedCustomComboGridMode = false;
                  activeComposedPreviewId = item.id;
                }
                render();
                return;
              }
              if (isArmedRandomCard) {
                runComposedSwipeShortcut(item.id);
                return;
              }
              if (isArmedCopyCard) {
                runComposedCopyShortcut(item.id);
                return;
              }
              if (activeComposedPreviewId === item.id) {
                activeComposedSelectedGridMode = !activeComposedSelectedGridMode;
                render();
                return;
              }
              if (armedCoreRandomComposedId && armedCoreRandomComposedId !== item.id) {
                fadeOutArmedCoreRandomCard(() => {
                  if (tapComposeMode === PROMPT_ADD_MODE.TAP) {
                    if (isEditOnlyCategory) {
                      armComposedCardCopyShortcut(item.id);
                    } else {
                      armComposedCardCoreRandomShortcut(item.id);
                    }
                  } else if (tapComposeMode === PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW) {
                    activeComposedSelectedGridMode = false;
                    activeComposedPreviewId = item.id;
                    render();
                  } else {
                    activeComposedSelectedGridMode = false;
                    activeComposedPreviewId = item.id;
                    render();
                  }
                });
                return;
              }
              if (armedComposedCopyId && armedComposedCopyId !== item.id) {
                armedComposedCopyId = null;
              }
              if (tapComposeMode === PROMPT_ADD_MODE.DOUBLE_TAP_PREVIEW) {
                if (activeComposedPreviewId === item.id) {
                  activateDoubleTapTouchCooldown();
                  if (isEditOnlyCategory) {
                    armComposedCardCopyShortcut(item.id);
                  } else {
                    armComposedCardCoreRandomShortcut(item.id);
                  }
                } else {
                  activeComposedSelectedGridMode = false;
                  activeComposedPreviewId = item.id;
                  render();
                }
                return;
              }
              if (tapComposeMode === PROMPT_ADD_MODE.TAP) {
                if (isEditOnlyCategory) {
                  armComposedCardCopyShortcut(item.id);
                } else {
                  armComposedCardCoreRandomShortcut(item.id);
                }
                return;
              }
              loadComposedPrompt(item.id);
            },
          });
        }
        list.appendChild(card);
      });
      return;
    }

    if (!activeCategoryPrompt || !activeSubCategoryPrompt) {
      list.innerHTML = '<div class="empty-state">중분류 칩을 선택하면 개별 프롬프트가 표시됩니다.</div>';
      return;
    }

    const filteredPrompts = prompts.filter(p => {
      if (!isPromptVisibleInCurrentMode(p)) return false;
      if (activeCategoryPrompt && p.mainCategory !== activeCategoryPrompt) return false;
      if (activeSubCategoryPrompt && p.subCategory !== activeSubCategoryPrompt) return false;
      return true;
    }).sort((a, b) => {
      const byContent = String(a.content || '').localeCompare(String(b.content || ''), 'ko');
      if (byContent !== 0) return byContent;
      return String(a.id || '').localeCompare(String(b.id || ''), 'ko');
    });

    if (filteredPrompts.length === 0) {
      list.innerHTML = '<div class="empty-state">표시할 개별 프롬프트가 없습니다.</div>';
      return;
    }

    list.innerHTML = '';

    const randomSelectionEnabled = isSubCategoryRandomSelectionEnabled(activeCategoryPrompt, activeSubCategoryPrompt);
    if (randomSelectionEnabled && filteredPrompts.length > 0) {
      setLibraryHeaderVisible(false);
      const randomCard = document.createElement('div');
      randomCard.dataset.promptId = `__random__:${activeCategoryPrompt || ''}:${activeSubCategoryPrompt || ''}`;
      randomCard.className = 'prompt-item random-card' + (activePromptPreviewId === randomCard.dataset.promptId ? ' preview' : '') + (selectingFromPreviewId === randomCard.dataset.promptId ? ' select-feedback' : '');
      randomCard.innerHTML = `
        <div class="prompt-item-swipe-content">
          <div class="prompt-item-body">
            <span class="random-content"><span class="random-icon">🎲</span><span>무작위로 선택</span></span>
          </div>
        </div>
      `;

      const applyRandomSelection = () => {
        applyRandomSelectionForSubCategory(activeCategoryPrompt, activeSubCategoryPrompt);
      };

      const handleRandomCardTap = () => {
        isPromptPreviewSuppressed = false;
        applyRandomSelection();
      };

      bindPromptItemSwipe(randomCard, { id: randomCard.dataset.promptId, content: '무작위로 선택' }, {
        onTap: handleRandomCardTap,
        onSwipeCommit: applyRandomSelection,
        allowLeftSwipeActions: false,
      });
      if (randomSlot) {
        randomSlot.appendChild(randomCard);
        randomSlot.classList.add('active');
      } else {
        list.appendChild(randomCard);
      }
    }

    filteredPrompts.forEach(p => {
      const isSelected = selected.some(s => s.id === p.id && s.source === 'prompt');
      const isPreview = activePromptPreviewId === p.id;
      const item = document.createElement('div');
      item.dataset.promptId = p.id;
      item.className = 'prompt-item'
        + (isSelected ? ' selected' : '')
        + (isPreview ? ' preview' : '')
        + (selectingFromPreviewId === p.id ? ' select-feedback' : '');
      item.innerHTML = `
        <div class="prompt-item-swipe-content">
          <div class="prompt-item-body">
            <div class="prompt-item-meta">
              <span class="cat-badge">${esc(p.mainCategory)}</span>
              <span class="cat-badge sub">${esc(p.subCategory)}</span>
            </div>
            <span class="content">${esc(p.content)}</span>
          </div>
          <span class="prompt-item-indicator">✓</span>
        </div>
        <div class="prompt-item-actions">
          <button class="edit-btn" title="편집" type="button">편집</button>
          <button class="del-btn" title="삭제" type="button">삭제</button>
        </div>
      `;

      const editBtn = item.querySelector('.edit-btn');
      const delBtn = item.querySelector('.del-btn');
      if (editBtn) {
        editBtn.addEventListener('click', (e) => {
          if (isSwipeActionTransitioning(item)) {
            e.preventDefault();
            e.stopPropagation();
            notifyInvalidSwipeTouch(item);
            return;
          }
          openEditPromptModal(p.id, e);
        });
      }
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          if (isSwipeActionTransitioning(item)) {
            e.preventDefault();
            e.stopPropagation();
            notifyInvalidSwipeTouch(item);
            return;
          }
          deletePrompt(p.id, 'prompt', e);
        });
      }

      bindPromptItemSwipe(item, p);
      list.appendChild(item);
    });
  }

  function render() {
    applyPrivateStealthModeSanitization();
    const orientationLimit = getAssetVariantOrientation(activeAssetVariantId);
    if ((orientationLimit && orientationLimit !== assetImageOrientation)
      || (activeAssetPromptId && !assetConceptAllowsPrompt(getAssetVariantScope(activeAssetVariantId), activeAssetPromptId))) {
      activeAssetVariantId = 'base';
      resetAssetAnotherState();
    }
    renderTapComposeToggle();
    renderCoreCategoryWideCardToggle();
    renderLargeItemGridToggle();
    renderExportMetadataSanitizationToggle();
    renderCoreQuickAccessRow();
    renderPreviewTransitionMode();
    ensureActiveCategoryState();
    renderMainCategoryFilter();
    renderAddFilterTabs();
    renderComposedFilter();
    renderLibraryHeader();
    renderLibraryLayout();
    renderAssetManagement();
    renderCategorySelectors();
    renderComposedCategorySelectors();
    renderPrivateFeatureControlVisibility();
    syncAddFormSelection();
    renderPromptList();
    renderSelected();
    renderComposedModalItemEditor();
    renderCustomComboCollection();
    renderPromptDescriptionPreview();
    renderComposedDescriptionPreview();
    renderSettingsDrawer();
    if (document.getElementById('category-manage-modal')?.classList.contains('open')) {
      renderCategoryManageTabs();
      renderCategoryManageList();
    }
    const countBadge = document.getElementById('count-badge');
    if (leftPanelTab === 'combo') {
      const count = activeCategoryComposed
        ? composedPrompts.filter(item => item.mainCategory === activeCategoryComposed && isComposedPromptVisibleInCurrentMode(item)).length
        : 0;
      countBadge.textContent = count ? `(${count})` : '';
    } else {
      const visiblePromptCount = prompts.filter(item => isPromptVisibleInCurrentMode(item)).length;
      countBadge.textContent = visiblePromptCount ? `(${visiblePromptCount})` : '';
    }
  }

  function isSubCategoryUsed(mainCategory, subCategory) {
    return selected.some(item => {
      if (item.source === 'prompt') {
        return item.mainCategory === mainCategory && item.subCategory === subCategory;
      }
      return false;
    });
  }

  function jumpToSelectedPromptCardInCategory(mainCategory, subCategory) {
    const selectedPrompt = selected.find(item => (
      item.source === 'prompt'
      && item.mainCategory === mainCategory
      && item.subCategory === subCategory
    ));
    if (!selectedPrompt) return false;

    activePromptCategoryGridMode = false;
    activePromptTagFilter = null;
    activePromptTagBrowser = false;
    activePromptComposedGridMode = false;
    activePromptPreviewId = selectedPrompt.id;
    isPromptPreviewSuppressed = false;
    activeCategoryPrompt = mainCategory;
    activeSubCategoryPrompt = subCategory;
    render();
    focusSubCategoryChip(mainCategory, subCategory);

    requestAnimationFrame(() => {
      const card = document.querySelector(`.prompt-item[data-prompt-id="${CSS.escape(String(selectedPrompt.id))}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    });
    return true;
  }

  function scrollSelectedPromptChipIntoView(promptId) {
    if (!promptId) return;
    requestAnimationFrame(() => {
      const chip = document.querySelector(`#selected-chips .selected-chip[data-prompt-id="${CSS.escape(String(promptId))}"]`);
      if (!chip) return;
      chip.classList.remove('scroll-focus');
      void chip.offsetWidth;
      chip.classList.add('scroll-focus');
      chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      window.setTimeout(() => chip.classList.remove('scroll-focus'), 620);
    });
  }

  function highlightSelectedPromptChip(promptId) {
    if (!promptId) return;
    requestAnimationFrame(() => {
      const chip = document.querySelector(`.selected-chip[data-prompt-id="${CSS.escape(String(promptId))}"]`);
      if (!chip) return;
      chip.classList.remove('scroll-focus');
      void chip.offsetWidth;
      chip.classList.add('scroll-focus');
      window.setTimeout(() => chip.classList.remove('scroll-focus'), 620);
    });
  }

  function renderSelected() {
    const container = document.getElementById('selected-chips');
    if (!container) return;
    const coreContainer = document.getElementById('selected-chips-core');
    const customPreviewContainer = document.getElementById('custom-combo-preview-chips');

    container.innerHTML = '';
    if (coreContainer) {
      coreContainer.innerHTML = '';
      coreContainer.hidden = true;
    }

    if (leftPanelTab === 'combo' && isCustomComboTabOpen) {
      const visibleCustomCombos = customCombos.filter(item => isCustomComboVisibleInCurrentMode(item));
      const renderCustomComboChips = (target, includeEmptyId) => {
        target.innerHTML = '';
        if (selectedCustomCombo.length === 0) {
          const empty = document.createElement('span');
          if (includeEmptyId) empty.id = 'chips-empty';
          empty.className = 'empty-state';
          empty.textContent = '선택된 커스텀 조합이 없습니다';
          target.appendChild(empty);
          return;
        }

        selectedCustomCombo.forEach((item, index) => {
          const chip = document.createElement('div');
          chip.className = 'selected-chip';
          chip.dataset.idx = String(index);
          chip.title = '이 커스텀 조합 카드를 제거합니다';
          chip.innerHTML = `
            <span class="chip-cat">커스텀 조합</span>
            <span>${esc(item.subCategory || item.content || '커스텀 조합')}</span>
            <button class="chip-remove" title="제거" data-custom-combo-index="${index}">×</button>
          `;
          const removeBtn = chip.querySelector('.chip-remove');
          if (removeBtn) {
            removeBtn.addEventListener('click', (event) => {
              event.stopPropagation();
              selectedCustomCombo.splice(index, 1);
              render();
            });
          }
          target.appendChild(chip);
        });
      };

      container.innerHTML = '';
      if (visibleCustomCombos.length === 0) {
        const empty = document.createElement('span');
        empty.id = 'chips-empty';
        empty.className = 'empty-state';
        empty.textContent = '저장된 커스텀 콤보가 없습니다';
        container.appendChild(empty);
      } else {
        visibleCustomCombos.forEach((customCombo) => {
          const comboCard = document.createElement('div');
          const isActive = activeCustomComboId === customCombo.id;
          comboCard.className = `prompt-item custom-combo-selected-card${isActive ? ' selected' : ''}`;
          comboCard.dataset.customComboId = customCombo.id;
          comboCard.innerHTML = `
            <div class="prompt-item-swipe-content">
              <div class="prompt-item-body">
                <div class="custom-combo-selected-card-body">
                  <div class="custom-combo-selected-card-title">
                    ${isActive ? '<span class="custom-combo-selected-mark">✓</span>' : ''}
                    <span class="custom-combo-selected-card-order">${esc(customCombo.subCategory || '이름없는 커스텀 콤보')}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="prompt-item-actions">
              <button class="edit-btn" title="편집" type="button">편집</button>
              <button class="del-btn" title="삭제" type="button">삭제</button>
            </div>
          `;
          comboCard.querySelector('.edit-btn')?.addEventListener('click', (event) => {
            event.stopPropagation();
            openEditCustomComboModal(customCombo);
          });
          comboCard.querySelector('.del-btn')?.addEventListener('click', (event) => {
            event.stopPropagation();
            deleteCustomCombo(customCombo);
          });
          bindPromptItemSwipe(comboCard, customCombo, {
            allowRightSwipeCommit: false,
            requireSwipeComposeMode: false,
            onTap: () => loadCustomCombo(customCombo),
          });
          container.appendChild(comboCard);
        });
      }
      if (customPreviewContainer) {
        customPreviewContainer.innerHTML = '';
        if (selectedCustomCombo.length === 0) {
          const empty = document.createElement('span');
          empty.className = 'empty-state';
          empty.textContent = '선택된 커스텀 조합이 없습니다';
          customPreviewContainer.appendChild(empty);
        } else {
          selectedCustomCombo.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'custom-combo-flow-card';
            card.title = '이 커스텀 조합 카드를 제거합니다';
            const composedCategoryConfig = getComposedMainCategoryConfig(item.mainCategory);
            const composedCategoryEmoji = String(composedCategoryConfig.emoji || '').trim();
            card.innerHTML = `
              <span class="custom-combo-flow-order">${index + 1}</span>
              <span class="custom-combo-flow-label">${esc(item.subCategory || item.content || '커스텀 조합')}</span>
              <span class="custom-combo-flow-category">${composedCategoryEmoji ? `<span class="custom-combo-flow-category-emoji" aria-hidden="true">${esc(composedCategoryEmoji)}</span>` : ''}<span>${esc(item.mainCategory || '대분류 없음')}</span></span>
              <button class="chip-remove" title="제거" data-custom-combo-index="${index}">×</button>
            `;
            const removeBtn = card.querySelector('.chip-remove');
            if (removeBtn) {
              removeBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                selectedCustomCombo.splice(index, 1);
                render();
              });
            }
            card.addEventListener('click', (event) => {
              if (event.target.closest('.chip-remove')) return;
              openComposedPromptCardAndCopy(item.id);
            });
            customPreviewContainer.appendChild(card);

            if (index < selectedCustomCombo.length - 1) {
              const arrow = document.createElement('span');
              arrow.className = 'custom-combo-flow-arrow';
              arrow.setAttribute('aria-hidden', 'true');
              arrow.textContent = '↓';
              customPreviewContainer.appendChild(arrow);
            }
          });
        }
      }
      updateOutput();
      return;
    }

    if (customPreviewContainer) customPreviewContainer.innerHTML = '';

    if (selected.length === 0) {
      const e = document.createElement('span');
      e.id = 'chips-empty';
      e.className = 'empty-state';
      e.textContent = '선택된 프롬프트가 없습니다';
      container.appendChild(e);
    } else {
      const mainCategoryRank = new Map(categoryConfig.mainOrder.map((category, index) => [category, index]));
      const selectedForRender = selected
        .map((prompt, index) => ({ prompt, index }))
        .sort((a, b) => {
          const aMainRank = mainCategoryRank.get(a.prompt.mainCategory) ?? Number.MAX_SAFE_INTEGER;
          const bMainRank = mainCategoryRank.get(b.prompt.mainCategory) ?? Number.MAX_SAFE_INTEGER;
          if (aMainRank !== bMainRank) return aMainRank - bMainRank;

          const aSubOrder = getMainCategoryConfig(a.prompt.mainCategory).subOrder || [];
          const bSubOrder = getMainCategoryConfig(b.prompt.mainCategory).subOrder || [];
          const aSubRank = aSubOrder.indexOf(a.prompt.subCategory);
          const bSubRank = bSubOrder.indexOf(b.prompt.subCategory);
          if (aSubRank !== bSubRank) return aSubRank - bSubRank;

          return a.index - b.index;
        });

      selectedForRender.forEach(({ prompt: p, index: i }) => {
        const isCore = isSubCategoryCoreEnabled(p.mainCategory, p.subCategory);
        const chip = document.createElement('div');
        chip.className = `selected-chip${isCore ? ' core' : ''}`;
        chip.dataset.idx = i;
        chip.dataset.promptId = p.id;
        chip.title = '탭하면 중앙 목록의 해당 프롬프트 카드로 이동합니다';
        chip.innerHTML = `
          ${isCore ? '<span class="chip-core-mark">핵심</span>' : ''}
          <span class="chip-category-stack"><span class="chip-cat">${esc(p.mainCategory || p.category)}</span><span class="chip-cat">${esc(p.subCategory || '')}</span></span>
          <span class="chip-label">${esc(p.content)}</span>
          <button class="chip-remove" title="제거" onclick="removeSelected(${i})">×</button>
        `;
        const removeBtn = chip.querySelector('.chip-remove');
        if (removeBtn) {
          removeBtn.addEventListener('click', (event) => {
            event.stopPropagation();
          });
        }
        chip.addEventListener('click', (event) => {
          if (event.target.closest('.chip-remove')) return;
          jumpToPromptCardFromSelected(i);
        });
        if (isCore && coreContainer) {
          coreContainer.hidden = false;
          coreContainer.appendChild(chip);
        } else {
          container.appendChild(chip);
        }
      });
    }

    updateOutput();
  }

