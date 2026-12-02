(function (root, factory) {
  const sceneManager = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = sceneManager;
  } else {
    root.VideoStudioSceneManager = sceneManager;
  }
}(globalThis, function () {
  function reorder(scenes, sourceId, targetId) {
    if (!Array.isArray(scenes)) return null;
    const sourceIndex = scenes.findIndex((scene) => scene.id === sourceId);
    if (sourceIndex < 0 || sourceId === targetId) return null;
    const targetIndex = targetId ? scenes.findIndex((scene) => scene.id === targetId) : scenes.length;
    if ((targetId && targetIndex < 0) || (!targetId && sourceIndex === scenes.length - 1) || targetIndex === sourceIndex + 1) {
      return null;
    }

    const reordered = [...scenes];
    const [scene] = reordered.splice(sourceIndex, 1);
    const destination = targetId ? reordered.findIndex((item) => item.id === targetId) : reordered.length;
    reordered.splice(destination, 0, scene);
    return reordered;
  }

  function moveBy(scenes, sceneId, direction) {
    if (!Array.isArray(scenes) || ![-1, 1].includes(direction)) return null;
    const index = scenes.findIndex((scene) => scene.id === sceneId);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= scenes.length) return null;

    const reordered = [...scenes];
    const [scene] = reordered.splice(index, 1);
    reordered.splice(destination, 0, scene);
    return reordered;
  }

  function clone(scene, id) {
    if (!scene || typeof scene !== 'object' || !id) return null;
    const duplicate = { ...scene, id, localMediaSaved: false, localMediaKey: '' };
    if (scene.transition && typeof scene.transition === 'object') duplicate.transition = { ...scene.transition };
    return duplicate;
  }

  return Object.freeze({ reorder, moveBy, clone });
}));
