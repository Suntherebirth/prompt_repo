  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function normalizePromptTags(tags) {
    const values = Array.isArray(tags) ? tags : String(tags ?? '').split(/[\n,]/);
    return uniqueInOrder(values.map(tag => String(tag).trim()).filter(Boolean));
  }

  function normalizeAssetConceptOrientation(orientation) {
    return orientation === 'portrait' || orientation === 'landscape' ? orientation : null;
  }

  function normalizeImageCropSettings(crop) {
    const normalizeEntry = entry => {
      const x = Number(entry?.x);
      const y = Number(entry?.y);
      const zoom = Number(entry?.zoom);
      return {
        x: Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0.5,
        y: Number.isFinite(y) ? Math.min(1, Math.max(0, y)) : 0.5,
        zoom: Number.isFinite(zoom) ? Math.min(4, Math.max(1, zoom)) : 1,
      };
    };
    return {
      portrait: normalizeEntry(crop?.portrait),
      landscape: normalizeEntry(crop?.landscape),
    };
  }

  function normalizeImageCropUsage(value) {
    return {
      portrait: value?.portrait === true,
      landscape: value?.landscape === true,
    };
  }

  function getAssetConceptOrientation(label) {
    if (!label) return null;
    for (const prompt of prompts) {
      const variant = (prompt.variants || []).find(item =>
        item.label === label && normalizeAssetConceptOrientation(item.orientationLimit));
      if (variant) return variant.orientationLimit;
    }
    return null;
  }

  function synchronizeAssetConceptOrientation(label, orientation) {
    for (const prompt of prompts) {
      for (const variant of prompt.variants || []) {
        if (variant.label === label) variant.orientationLimit = orientation;
      }
    }
  }

  function getAssetConceptScope(label) {
    if (!label) return null;
    for (const prompt of prompts) {
      const variant = (prompt.variants || []).find(item => item.label === label && Array.isArray(item.allowedAssetIds));
      if (variant) return variant.allowedAssetIds;
    }
    return null;
  }

  function assetConceptAllowsPrompt(scope, promptId) {
    return scope === null || scope.includes(String(promptId));
  }

  function synchronizeAssetConceptScope(label, scope) {
    for (const prompt of prompts) {
      for (const variant of prompt.variants || []) {
        if (variant.label === label) variant.allowedAssetIds = scope;
      }
    }
  }

  function normalizePromptVariant(variant) {
    if (!variant || typeof variant !== 'object') return null;
    const id = String(variant.id || '').trim();
    const label = String(variant.label || '').trim();
    if (!id || !label) return null;
    const normalized = {
      id,
      label,
      isPrivate: !!variant.isPrivate,
      orientationLimit: normalizeAssetConceptOrientation(variant.orientationLimit),
      allowedAssetIds: Array.isArray(variant.allowedAssetIds)
        ? uniqueInOrder(variant.allowedAssetIds.filter(id => typeof id === 'string' || typeof id === 'number').map(id => String(id).trim()).filter(Boolean))
        : null,
      imageId: String(variant.imageId || '').trim(),
      imageData: sanitizeLocalMediaUrl(variant.imageData, 'image'),
      imageName: String(variant.imageName || '').trim(),
      portraitImageId: String(variant.portraitImageId || '').trim(),
      portraitImageData: sanitizeLocalMediaUrl(variant.portraitImageData, 'image'),
      portraitImageName: String(variant.portraitImageName || '').trim(),
      imageCrop: normalizeImageCropSettings(variant.imageCrop),
      useImageCrop: normalizeImageCropUsage(variant.useImageCrop),
      irp: String(variant.irp || '').trim(),
      media: Array.isArray(variant.media)
        ? variant.media.map(normalizePromptMedia).filter(Boolean)
        : [],
      another: Array.isArray(variant.another)
        ? variant.another.map(normalizePromptAnother).filter(Boolean)
        : [],
    };
    return normalized;
  }

  function normalizePromptAnother(item) {
    if (!item || typeof item !== 'object') return null;
    const id = String(item.id || '').trim();
    if (!id) return null;
    return {
      id,
      anotherKey: String(item.anotherKey || '').trim(),
      transitionText: String(item.transitionText || '').trim(),
      imageId: String(item.imageId || '').trim(),
      imageData: sanitizeLocalMediaUrl(item.imageData, 'image'),
      imageName: String(item.imageName || '').trim(),
      portraitImageId: String(item.portraitImageId || '').trim(),
      portraitImageData: sanitizeLocalMediaUrl(item.portraitImageData, 'image'),
      portraitImageName: String(item.portraitImageName || '').trim(),
      imageCrop: normalizeImageCropSettings(item.imageCrop),
      useImageCrop: normalizeImageCropUsage(item.useImageCrop),
      irp: String(item.irp || '').trim(),
      media: Array.isArray(item.media)
        ? item.media.map(normalizePromptMedia).filter(Boolean)
        : [],
    };
  }

  function normalizePromptMedia(media) {
    if (!media || typeof media !== 'object') return null;
    const id = String(media.id || '').trim();
    if (!id) return null;
    const normalized = {
      id,
      mediaId: String(media.mediaId || '').trim(),
      data: sanitizeLocalMediaUrl(
        media.data,
        String(media.mimeType || '').startsWith('video/') ? 'video' : 'image'
      ),
      mimeType: String(media.mimeType || '').trim(),
      fileName: String(media.fileName || '').trim(),
      irp: String(media.irp || '').trim(),
    };
    return normalized;
  }

  function getAssetPhotoSlots(promptList) {
    return (Array.isArray(promptList) ? promptList : []).flatMap(prompt => [
      prompt,
      ...(Array.isArray(prompt?.variants) ? prompt.variants : []),
    ]);
  }

  function getAssetConceptSlots(promptList) {
    return (Array.isArray(promptList) ? promptList : []).flatMap(prompt => [
      { slot: prompt, variantId: 'base', promptId: String(prompt?.id) },
      ...(Array.isArray(prompt?.variants)
        ? prompt.variants.map(variant => ({ slot: variant, variantId: variant.id, label: variant.label, promptId: String(prompt?.id) }))
        : []),
    ]);
  }

  // 같은 이름의 컨셉 레코드를 하나로 묶되, 제한 컨셉은 적용 대상에 포함된 에셋끼리만 묶는다.
  function getAssetConceptPeerFilter(slots, variantId) {
    if (variantId === null) return () => true;
    const source = variantId === 'base' ? null : slots.find(entry => entry.variantId === variantId);
    if (!source?.label) return entry => entry.variantId === variantId;
    const scope = slots.find(entry => entry.label === source.label && Array.isArray(entry.slot?.allowedAssetIds))
      ?.slot.allowedAssetIds.map(String) || null;
    const isAllowed = promptId => scope === null || scope.includes(promptId);
    return entry => entry.variantId === variantId
      || (entry.label === source.label && isAllowed(source.promptId) && isAllowed(entry.promptId));
  }

  function getGlobalAnotherDefinitions(promptList, variantId = null) {
    const definitions = new Map();
    const slots = getAssetConceptSlots(promptList);
    slots
      .filter(getAssetConceptPeerFilter(slots, variantId))
      .forEach(({ slot }) => {
      (slot?.another || []).forEach(item => {
        const id = String(item.id || '').trim();
        const anotherKey = String(item.anotherKey || '').trim();
        const identity = anotherKey ? `key:${anotherKey}` : `id:${id}`;
        if (!id) return;
        const existing = definitions.get(identity);
        if (existing) {
          if (!existing.irp && item.irp) existing.irp = String(item.irp).trim();
          if (!existing.transitionText && item.transitionText) {
            existing.transitionText = String(item.transitionText).trim();
          }
          return;
        }
        definitions.set(identity, {
          id,
          anotherKey,
          transitionText: String(item.transitionText || '').trim(),
          irp: String(item.irp || '').trim(),
        });
      });
    });
    return [...definitions.values()];
  }

  function synchronizeGlobalAnotherSlots(promptList) {
    const entries = getAssetConceptSlots(promptList);
    entries.forEach(({ slot, variantId }) => {
      const definitions = getGlobalAnotherDefinitions(promptList, variantId);
      if (!definitions.length) return;
      const current = Array.isArray(slot.another) ? slot.another : [];
      const synchronized = definitions.map(definition => {
        const matches = current.filter(item =>
          item.id === definition.id
          || (definition.anotherKey && item.anotherKey === definition.anotherKey)
        );
        const existing = matches.find(item =>
          item.imageId || item.portraitImageId || item.imageData || item.portraitImageData
        ) || matches[0];
        return {
          id: definition.id,
          anotherKey: definition.anotherKey,
          transitionText: definition.transitionText,
          imageId: existing?.imageId || '',
          imageData: existing?.imageData || '',
          imageName: existing?.imageName || '',
          portraitImageId: existing?.portraitImageId || '',
          portraitImageData: existing?.portraitImageData || '',
          portraitImageName: existing?.portraitImageName || '',
          imageCrop: normalizeImageCropSettings(existing?.imageCrop),
          useImageCrop: normalizeImageCropUsage(existing?.useImageCrop),
          irp: definition.irp || '',
          media: Array.isArray(existing?.media) ? existing.media : [],
        };
      });
      slot.another = synchronized;
    });
  }

  function synchronizeAnotherDefinition(promptList, variantId, definition) {
    const id = String(definition?.id || '').trim();
    if (!id) return;
    const key = String(definition?.anotherKey || '').trim();
    const irp = String(definition?.irp || '').trim();
    const slots = getAssetConceptSlots(promptList);
    slots
      .filter(getAssetConceptPeerFilter(slots, variantId ?? ''))
      .forEach(({ slot }) => {
      let found = false;
      slot.another = (Array.isArray(slot.another) ? slot.another : []).map(item => {
        if (item.id !== id && !(key && item.anotherKey === key)) return item;
        found = true;
        return {
          ...item,
          id,
          anotherKey: key,
          transitionText: String(definition.transitionText || '').trim(),
          irp,
        };
      });
      if (!found) {
        slot.another.push({
          id,
          anotherKey: key,
          transitionText: String(definition.transitionText || '').trim(),
          imageId: '',
          imageData: '',
          imageName: '',
          portraitImageId: '',
          portraitImageData: '',
          portraitImageName: '',
          imageCrop: normalizeImageCropSettings(),
          useImageCrop: normalizeImageCropUsage(),
          irp,
          media: [],
        });
      }
    });
  }

  function synchronizeAssetConceptIrp(promptList, variantId, irp) {
    const nextIrp = String(irp || '').trim();
    const entries = getAssetConceptSlots(promptList);
    const source = entries.find(entry => entry.variantId === variantId);
    const conceptIdentity = variantId === 'base'
      ? 'base'
      : String(source?.slot?.label || '').trim() || variantId;
    entries
      .filter(entry => (
        entry.variantId === 'base'
          ? conceptIdentity === 'base'
          : String(entry.slot?.label || '').trim() === conceptIdentity
      ))
      .forEach(({ slot }) => {
        slot.irp = nextIrp;
      });
  }

  function synchronizeGlobalIconIrp(promptList, irp) {
    const nextIrp = String(irp || '').trim();
    (Array.isArray(promptList) ? promptList : []).forEach(prompt => {
      prompt.iconIrp = nextIrp;
    });
  }

  function synchronizeGlobalDetailImageIrp(promptList, irp) {
    const nextIrp = String(irp || '').trim();
    (Array.isArray(promptList) ? promptList : []).forEach(prompt => {
      prompt.detailImageIrp = nextIrp;
    });
  }

  function synchronizeGlobalAssetIrps(promptList) {
    const list = Array.isArray(promptList) ? promptList : [];
    const iconIrp = list.find(prompt => String(prompt.iconIrp || '').trim())?.iconIrp || '';
    synchronizeGlobalIconIrp(list, iconIrp);
    const detailImageIrp = list.find(prompt => String(prompt.detailImageIrp || '').trim())?.detailImageIrp || '';
    synchronizeGlobalDetailImageIrp(list, detailImageIrp);

    const entries = getAssetConceptSlots(list);
    const conceptIrps = new Map();
    entries.forEach(({ slot, variantId }) => {
      const irp = String(slot.irp || '').trim();
      const identity = variantId === 'base' ? 'base' : String(slot.label || '').trim() || variantId;
      if (irp && !conceptIrps.has(identity)) conceptIrps.set(identity, irp);
    });
    entries.forEach(({ slot, variantId }) => {
      const identity = variantId === 'base' ? 'base' : String(slot.label || '').trim() || variantId;
      if (conceptIrps.has(identity)) slot.irp = conceptIrps.get(identity);
    });

    synchronizeGlobalAnotherSlots(list);
    const anotherIrps = new Map();
    entries.forEach(({ slot, variantId }) => {
      const conceptIdentity = variantId === 'base' ? 'base' : String(slot.label || '').trim() || variantId;
      (slot.another || []).forEach(another => {
        const anotherIdentity = String(another.anotherKey || '').trim() || String(another.id || '').trim();
        const irp = String(another.irp || '').trim();
        if (!anotherIdentity || !irp) return;
        const identity = `${conceptIdentity}\u0000${anotherIdentity}`;
        if (!anotherIrps.has(identity)) anotherIrps.set(identity, irp);
      });
    });
    entries.forEach(({ slot, variantId }) => {
      const conceptIdentity = variantId === 'base' ? 'base' : String(slot.label || '').trim() || variantId;
      (slot.another || []).forEach(another => {
        const anotherIdentity = String(another.anotherKey || '').trim() || String(another.id || '').trim();
        const identity = `${conceptIdentity}\u0000${anotherIdentity}`;
        if (anotherIrps.has(identity)) another.irp = anotherIrps.get(identity);
      });
    });
  }

  function synchronizeAssetAnotherIrp(promptList, variantId, another, irp) {
    const entries = getAssetConceptSlots(promptList);
    const sourceEntry = entries.find(entry => entry.variantId === variantId);
    const conceptIdentity = variantId === 'base'
      ? 'base'
      : String(sourceEntry?.slot?.label || '').trim() || variantId;
    const anotherKey = String(another?.anotherKey || '').trim();
    const anotherId = String(another?.id || '').trim();
    entries
      .filter(entry => (
        entry.variantId === 'base'
          ? conceptIdentity === 'base'
          : String(entry.slot?.label || '').trim() === conceptIdentity
      ))
      .forEach(({ slot }) => {
        (slot.another || []).forEach(item => {
          if (item.id === anotherId || (anotherKey && item.anotherKey === anotherKey)) {
            item.irp = String(irp || '').trim();
          }
        });
      });
  }

  function normalizePrompt(prompt) {
    if (!prompt) return null;
    const mainCategory = (prompt.mainCategory ?? '').trim();
    const subCategory = (prompt.subCategory ?? prompt.category ?? '').trim();
    const content = (prompt.content ?? '').trim();
    if (!content) return null;
    const normalized = {
      id: prompt.id || uid(),
      mainCategory: mainCategory || '기타',
      subCategory: subCategory || '기타',
      isPrivate: !!prompt.isPrivate,
      content,
      tags: normalizePromptTags(prompt.tags),
      description: String(prompt.description ?? '').trim(),
      additionalInfo: normalizeAdditionalInfoValues(prompt.additionalInfo),
      // 기존 image* 필드는 기본 이미지 슬롯으로 보존한다.
      imageId: (prompt.imageId ?? '').trim(),
      // 레거시 데이터 호환용. 새 저장에서는 사용하지 않는다.
      imageData: sanitizeLocalMediaUrl(prompt.imageData, 'image'),
      imageName: (prompt.imageName ?? '').trim(),
      portraitImageId: (prompt.portraitImageId ?? '').trim(),
      // 레거시 데이터 호환용. 새 저장에서는 사용하지 않는다.
      portraitImageData: sanitizeLocalMediaUrl(prompt.portraitImageData, 'image'),
      portraitImageName: (prompt.portraitImageName ?? '').trim(),
      imageCrop: normalizeImageCropSettings(prompt.imageCrop),
      useImageCrop: normalizeImageCropUsage(prompt.useImageCrop),
      iconImageId: String(prompt.iconImageId || '').trim(),
      iconImageData: sanitizeLocalMediaUrl(prompt.iconImageData, 'image'),
      iconImageName: String(prompt.iconImageName || '').trim(),
      detailImageId: String(prompt.detailImageId || '').trim(),
      detailImageData: sanitizeLocalMediaUrl(prompt.detailImageData, 'image'),
      detailImageName: String(prompt.detailImageName || '').trim(),
      detailImageIrp: String(prompt.detailImageIrp || '').trim(),
      iconIrp: String(prompt.iconIrp || '').trim(),
      irp: String(prompt.irp || '').trim(),
      variants: Array.isArray(prompt.variants)
        ? prompt.variants.map(normalizePromptVariant).filter(Boolean)
        : [],
      media: Array.isArray(prompt.media)
        ? prompt.media.map(normalizePromptMedia).filter(Boolean)
        : [],
      another: Array.isArray(prompt.another)
        ? prompt.another.map(normalizePromptAnother).filter(Boolean)
        : [],
    };
    return normalized;
  }

  function cleanPrompt(prompt) {
    const isCore = !!prompt && isSubCategoryCoreEnabled(prompt.mainCategory, prompt.subCategory);
    const cleaned = {
      id: prompt.id,
      mainCategory: prompt.mainCategory,
      subCategory: prompt.subCategory,
      isPrivate: !!prompt.isPrivate,
      content: prompt.content,
      tags: normalizePromptTags(prompt.tags),
      description: isCore ? (prompt.description || '').trim() : '',
      additionalInfo: normalizeAdditionalInfoValues(prompt.additionalInfo),
      imageId: prompt.imageId || '',
      imageData: !prompt.imageId && prompt.imageData ? prompt.imageData : '',
      imageName: prompt.imageName,
      portraitImageId: prompt.portraitImageId || '',
      portraitImageData: !prompt.portraitImageId && prompt.portraitImageData ? prompt.portraitImageData : '',
      portraitImageName: prompt.portraitImageName,
      imageCrop: normalizeImageCropSettings(prompt.imageCrop),
      useImageCrop: normalizeImageCropUsage(prompt.useImageCrop),
      iconImageId: prompt.iconImageId || '',
      iconImageData: !prompt.iconImageId && prompt.iconImageData ? prompt.iconImageData : '',
      iconImageName: prompt.iconImageName || '',
      detailImageId: isCore ? (prompt.detailImageId || '') : '',
      detailImageData: isCore && !prompt.detailImageId && prompt.detailImageData ? prompt.detailImageData : '',
      detailImageName: isCore ? (prompt.detailImageName || '') : '',
      detailImageIrp: isCore ? String(prompt.detailImageIrp || '').trim() : '',
      iconIrp: String(prompt.iconIrp || '').trim(),
      irp: String(prompt.irp || '').trim(),
      variants: Array.isArray(prompt.variants)
        ? prompt.variants.map(normalizePromptVariant).filter(Boolean)
        : [],
      media: Array.isArray(prompt.media)
        ? prompt.media.map(normalizePromptMedia).filter(Boolean)
        : [],
      another: Array.isArray(prompt.another)
        ? prompt.another.map(normalizePromptAnother).filter(Boolean)
        : [],
    };
    return cleaned;
  }

  function normalizeAdditionalInfoValues(values) {
    if (!values || typeof values !== 'object' || Array.isArray(values)) return {};
    return Object.fromEntries(
      Object.entries(values)
        .map(([id, fieldValues]) => {
          const normalizedId = String(id || '').trim();
          const list = Array.isArray(fieldValues) ? fieldValues : [fieldValues];
          return [normalizedId, uniqueInOrder(
            list.map(value => String(value ?? '').trim()).filter(Boolean)
          )];
        })
        .filter(([id, fieldValues]) => id && fieldValues.length > 0)
    );
  }

  function normalizeAdditionalInfoFields(fields) {
    const seenIds = new Set();
    const seenLabels = new Set();
    return (Array.isArray(fields) ? fields : [])
      .map(field => {
        const id = String(field?.id || '').trim() || uid();
        const label = String(field?.label || '').trim();
        return {
          id,
          label,
          multiple: field?.multiple !== false,
        };
      })
      .filter(field => {
        const labelKey = field.label.toLocaleLowerCase('ko-KR');
        if (!field.label || seenIds.has(field.id) || seenLabels.has(labelKey)) return false;
        seenIds.add(field.id);
        seenLabels.add(labelKey);
        return true;
      });
  }

  function syncPromptUpdateToComposedPrompts(prompt) {
    const updatedPrompt = cleanPrompt(prompt);
    composedPrompts = composedPrompts.map(composed => {
      if (!Array.isArray(composed.items)) return composed;

      let wasUpdated = false;
      const items = composed.items.map(item => {
        if (item.id !== updatedPrompt.id) return item;
        wasUpdated = true;
        return updatedPrompt;
      });

      if (!wasUpdated) return composed;
      const sortedItems = sortPromptsByCategoryOrder(items);
      return {
        ...composed,
        items: sortedItems,
        content: sortedItems.map(item => item.content).join(', '),
      };
    });
  }

  function getPromptDisplayName(mainCategory, subCategory) {
    return [mainCategory, subCategory].filter(Boolean).join(' / ');
  }

  function sanitizePromptImageNamePart(value) {
    return String(value ?? '')
      .trim()
      .replace(/[\\/:*?"<>|]/g, '_')
      .replace(/\s+/g, ' ')
      .replace(/\s*\/\s*/g, ' / ')
      .trim();
  }

  function buildPromptImageName(mainCategory, subCategory, content) {
    const parts = [mainCategory, subCategory, content]
      .map(sanitizePromptImageNamePart)
      .filter(Boolean);
    if (parts.length === 0) return '프롬프트 설명 이미지';
    const fileName = parts.join(' - ');
    return fileName.length > 120 ? fileName.slice(0, 120).trim() : fileName;
  }

  function buildComposedImageName(mainCategory, subCategory, content) {
    const parts = [mainCategory, subCategory, content]
      .map(sanitizePromptImageNamePart)
      .filter(Boolean);
    if (parts.length === 0) return '커스텀 조합 설명 이미지';
    const fileName = parts.join(' - ');
    return fileName.length > 120 ? fileName.slice(0, 120).trim() : fileName;
  }

  function normalizeSelected(item) {
    if (!item) return null;
    return {
      ...item,
      mainCategory: (item.mainCategory ?? item.category ?? '기타').trim() || '기타',
      subCategory: (item.subCategory ?? item.category ?? '기타').trim() || '기타',
      content: (item.content ?? '').trim(),
    };
  }

  function sortPromptsByCategoryOrder(items) {
    if (!Array.isArray(items)) return [];
    const mainRank = new Map((categoryConfig.mainOrder || []).map((category, index) => [category, index]));
    return items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const aMainRank = mainRank.get(a.item.mainCategory) ?? Number.MAX_SAFE_INTEGER;
        const bMainRank = mainRank.get(b.item.mainCategory) ?? Number.MAX_SAFE_INTEGER;
        if (aMainRank !== bMainRank) return aMainRank - bMainRank;

        const aSubOrder = getMainCategoryConfig(a.item.mainCategory).subOrder || [];
        const bSubOrder = getMainCategoryConfig(b.item.mainCategory).subOrder || [];
        const aSubRank = aSubOrder.indexOf(a.item.subCategory);
        const bSubRank = bSubOrder.indexOf(b.item.subCategory);
        if (aSubRank !== bSubRank) {
          return (aSubRank < 0 ? Number.MAX_SAFE_INTEGER : aSubRank)
            - (bSubRank < 0 ? Number.MAX_SAFE_INTEGER : bSubRank);
        }
        return a.index - b.index;
      })
      .map(({ item }) => item);
  }

  function normalizeComposedPromptItemOrder() {
    composedPrompts = composedPrompts.map((composed) => {
      if (!Array.isArray(composed.items)) return composed;
      const items = sortPromptsByCategoryOrder(composed.items);
      return { ...composed, items, content: items.map(item => item.content).join(', ') };
    });
  }

  function normalizeComposedPrompt(item, composedSourceById = null) {
    if (!item) return null;
    const mainCategory = (item.mainCategory ?? item.category ?? '').trim() || '커스텀 조합';
    const subCategory = (item.subCategory ?? item.name ?? '').trim() || '이름없음';
    let items = Array.isArray(item.items)
      ? item.items.map((entry) => {
        if (typeof entry === 'string' || typeof entry === 'number') {
          const referencedComposed = composedSourceById?.get(String(entry))
            || composedPrompts.find(composed => String(composed.id) === String(entry));
          if (!referencedComposed) return null;
          return {
            id: referencedComposed.id,
            mainCategory: referencedComposed.mainCategory,
            subCategory: referencedComposed.subCategory,
            isPrivate: !!referencedComposed.isPrivate,
            content: String(referencedComposed.content || '').trim() || getComposedItemText(referencedComposed),
          };
        }
        return normalizePrompt(entry);
      }).filter(Boolean)
      : [];

    // 이전 포맷({category, content}) 호환: 단일 문자열을 1개 프롬프트 아이템으로 변환
    if (items.length === 0 && typeof item.content === 'string' && item.content.trim()) {
      items = [{
        id: uid(),
        mainCategory,
        subCategory,
        isPrivate: false,
        content: item.content.trim(),
      }];
    }

    if (items.length === 0) return null;

    return {
      id: item.id || uid(),
      mainCategory,
      subCategory,
      isPrivate: !!item.isPrivate,
      category: mainCategory,
      items,
      content: items.map(p => p.content).join(', '),
      imageId: (item.imageId ?? '').trim(),
      // 레거시 데이터 호환용. 새 저장에서는 사용하지 않는다.
      imageData: sanitizeLocalMediaUrl(item.imageData, 'image'),
      imageName: (item.imageName ?? '').trim(),
      portraitImageId: (item.portraitImageId ?? '').trim(),
      // 레거시 데이터 호환용. 새 저장에서는 사용하지 않는다.
      portraitImageData: sanitizeLocalMediaUrl(item.portraitImageData, 'image'),
      portraitImageName: (item.portraitImageName ?? '').trim(),
      // 편집용(editOnly) 대분류에서 사용하는 편집 전 이미지. 일반 조합에서는 비어 있다.
      beforeImageId: (item.beforeImageId ?? '').trim(),
      beforeImageData: sanitizeLocalMediaUrl(item.beforeImageData, 'image'),
      beforeImageName: (item.beforeImageName ?? '').trim(),
      beforePortraitImageId: (item.beforePortraitImageId ?? '').trim(),
      beforePortraitImageData: sanitizeLocalMediaUrl(item.beforePortraitImageData, 'image'),
      beforePortraitImageName: (item.beforePortraitImageName ?? '').trim(),
    };
  }

  function normalizeCustomCombo(item) {
    const itemImages = Object.fromEntries(
      Object.entries(item.itemImages && typeof item.itemImages === 'object' ? item.itemImages : {}).map(([itemId, image]) => [itemId, {
        imageId: String(image?.imageId || '').trim(),
        imageData: sanitizeLocalMediaUrl(image?.imageData, 'image'),
        imageName: String(image?.imageName || '').trim(),
      }])
    );
    return {
      id: item.id || uid(),
      mainCategory: '콤보',
      subCategory: String(item.subCategory || '').trim(),
      isPrivate: !!item.isPrivate,
      category: '콤보',
      items: Array.isArray(item.items) ? item.items.filter(Boolean) : [],
      content: String(item.content || '').trim(),
      itemImages,
      imageId: String(item.imageId || '').trim(),
      imageData: sanitizeLocalMediaUrl(item.imageData, 'image'),
      imageName: String(item.imageName || '').trim(),
      portraitImageId: String(item.portraitImageId || '').trim(),
      portraitImageData: sanitizeLocalMediaUrl(item.portraitImageData, 'image'),
      portraitImageName: String(item.portraitImageName || '').trim(),
      comboImagePosition: item.comboImagePosition === 'end' ? 'end' : 'start',
    };
  }

  function cleanCustomCombo(item) {
    const normalized = normalizeCustomCombo(item);
    return {
      ...normalized,
      imageData: normalized.imageId ? '' : normalized.imageData,
      portraitImageData: normalized.portraitImageId ? '' : normalized.portraitImageData,
      itemImages: Object.fromEntries(Object.entries(normalized.itemImages).map(([itemId, image]) => [itemId, {
        ...image,
        imageData: image.imageId ? '' : image.imageData,
      }])),
    };
  }

  function getComposedItemText(item) {
    if (!item) return '';
    if (Array.isArray(item.items) && item.items.length > 0) {
      return item.items.map(p => p.content).join(', ');
    }
    return (item.content ?? '').trim();
  }

  // ── Categories ──
