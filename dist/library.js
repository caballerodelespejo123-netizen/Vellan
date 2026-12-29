const databaseName = 'yebian-library';
const all = 'all';
const uncategorized = 'uncategorized';
const viewKey = 'yebian:library-view';
let databasePromise;

function getDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('files', { keyPath: 'id' });
        request.result.createObjectStore('categories', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          databasePromise = null;
        };
        resolve(database);
      };
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function write(storeName, update) {
  const database = await getDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Library write was aborted.'));
    update(transaction.objectStore(storeName));
  });
}

async function snapshot() {
  const database = await getDatabase();
  const transaction = database.transaction(['files', 'categories'], 'readonly');
  return Promise.all([
    requestResult(transaction.objectStore('files').getAll()),
    requestResult(transaction.objectStore('categories').getAll()),
  ]);
}

function updateFile(id, update) {
  return write('files', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const record = update(request.result);
      if (record) store.put(record);
    };
  });
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function coverTone(record) {
  if (record.blankNote) return 'note';
  const label = (record.label || '').toUpperCase();
  if (label === 'PDF' || label === 'EPUB' || label === 'MOBI' || label === 'FB2') return 'pdf';
  if (label === 'MD' || label === 'TXT' || label === 'DOCX' || label === 'HTML' || label === 'RTF') return 'text';
  if (record.label === '图片') return 'image';
  return 'default';
}

function buildCover(record) {
  const box = make('div', `library-cover tone-${coverTone(record)}`);
  if (record.cover) {
    const img = make('img', 'library-cover-img');
    img.src = record.cover;
    img.alt = '';
    img.loading = 'lazy';
    box.append(img);
  } else {
    const fallback = make('div', 'library-cover-fallback');
    const badge = make('span', 'library-cover-badge', record.blankNote ? '笔记' : (record.file ? record.label : '仅笔记'));
    const title = make('strong', 'library-cover-title', record.name);
    const lines = make('div', 'library-cover-lines');
    const excerpt = record.blankNote?.pages?.[0]?.trim().slice(0, 48);
    if (excerpt) {
      lines.append(make('p', 'library-cover-excerpt', excerpt));
    } else {
      for (let i = 0; i < 4; i++) lines.append(make('i'));
    }
    fallback.append(badge, title, lines);
    box.append(fallback);
  }
  return box;
}

export function createLibrary({ openFile, openNotes, openBlankNote, createBlankNote, openInMiniWindow, triggerLocalFile, getCurrentId, getAppMode, notify, icon }) {
  const drawer = document.getElementById('bookshelf-drawer');
  const backdrop = document.getElementById('bookshelf-backdrop');
  const bookshelfBtn = document.getElementById('open-bookshelf');
  const categoriesBox = document.getElementById('library-categories');
  const filesList = document.getElementById('library-files');
  const status = document.getElementById('library-status');
  const categoryForm = document.getElementById('category-form');
  const categoryName = document.getElementById('category-name');
  const newCategory = document.getElementById('new-category');
  const categorySubmit = categoryForm.querySelector('[type=submit]');
  const searchInput = document.getElementById('library-search');
  const sortSelect = document.getElementById('library-sort');
  const viewListBtn = document.getElementById('library-view-list');
  const viewGridBtn = document.getElementById('library-view-grid');
  const libraryNewNote = document.getElementById('library-new-note');
  const libraryOpenFile = document.getElementById('library-open-file');

  let activeFilter = all;
  let searchQuery = '';
  let sortMode = 'recent';
  let viewMode = 'grid';
  let revision = 0;
  let isDrawerOpen = false;

  function openDrawer() {
    if (isDrawerOpen) return;
    isDrawerOpen = true;
    drawer.hidden = false;
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('open');
      backdrop.classList.add('open');
    });
    bookshelfBtn?.setAttribute('aria-expanded', 'true');
    status.textContent = '正在读取书架…';
    void render();
  }

  function closeDrawer() {
    if (!isDrawerOpen) return;
    isDrawerOpen = false;
    revision++;
    showCategoryForm(false);
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    bookshelfBtn?.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      if (!isDrawerOpen) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 200);
  }

  try {
    const savedView = localStorage.getItem(viewKey);
    if (savedView === 'list' || savedView === 'grid') viewMode = savedView;
  } catch {
    // Session-only preference.
  }

  function syncViewMode() {
    filesList.dataset.view = viewMode;
    viewListBtn.setAttribute('aria-pressed', String(viewMode === 'list'));
    viewGridBtn.setAttribute('aria-pressed', String(viewMode === 'grid'));
  }
  syncViewMode();

  function setViewMode(next) {
    if (next === viewMode) return;
    viewMode = next;
    try { localStorage.setItem(viewKey, next); } catch { /* ignore */ }
    syncViewMode();
  }

  function showCategoryForm(show) {
    categoryForm.hidden = !show;
    newCategory.setAttribute('aria-expanded', String(show));
    if (show) categoryName.focus();
    else categoryForm.reset();
  }

  async function renameCategory(category) {
    const next = window.prompt('重命名分类：', category.name)?.trim();
    if (!next || next === category.name) return;
    if (next.length > 40) {
      status.textContent = '分类名称不能超过 40 个字符。';
      return;
    }
    try {
      await write('categories', (store) => store.put({ ...category, name: next }));
      await render(`已将分类重命名为「${next}」。`);
    } catch {
      status.textContent = '重命名分类失败，请重试。';
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`删除分类「${category.name}」？该分类下的资料会移回「未分类」，不会被删除。`)) return;
    try {
      const database = await getDatabase();
      await new Promise((resolve, reject) => {
        const tx = database.transaction(['categories', 'files'], 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new Error('Delete category aborted.'));
        tx.objectStore('categories').delete(category.id);
        const filesStore = tx.objectStore('files');
        const req = filesStore.getAll();
        req.onsuccess = () => {
          for (const rec of req.result) {
            if (rec.category === category.id) filesStore.put({ ...rec, category: uncategorized });
          }
        };
      });
      if (activeFilter === category.id) activeFilter = all;
      await render(`已删除分类「${category.name}」。`);
    } catch {
      status.textContent = '无法删除分类，请重试。';
    }
  }

  function renderCategories(files, categories) {
    const counts = new Map();
    let uncatCount = 0;
    const validIds = new Set(categories.map((c) => c.id));
    for (const file of files) {
      if (file.category && validIds.has(file.category)) {
        counts.set(file.category, (counts.get(file.category) ?? 0) + 1);
      } else {
        uncatCount++;
      }
    }
    categoriesBox.replaceChildren();

    const makePill = (id, label, count, customCategory = null) => {
      const wrap = make('div', 'category-pill-wrap' + (activeFilter === id ? ' active' : ''));
      const btn = make('button', 'category-pill');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activeFilter === id));
      btn.append(make('span', 'category-pill-name', label), make('span', 'category-pill-count', String(count)));
      btn.addEventListener('click', () => {
        activeFilter = id;
        void render();
      });
      wrap.append(btn);
      if (customCategory) {
        const edit = make('button', 'category-pill-action');
        edit.type = 'button';
        edit.title = `重命名「${label}」`;
        edit.setAttribute('aria-label', `重命名分类 ${label}`);
        edit.innerHTML = icon('edit');
        edit.addEventListener('click', (e) => {
          e.stopPropagation();
          void renameCategory(customCategory);
        });
        const del = make('button', 'category-pill-action danger-icon');
        del.type = 'button';
        del.title = `删除「${label}」`;
        del.setAttribute('aria-label', `删除分类 ${label}`);
        del.innerHTML = icon('close');
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          void deleteCategory(customCategory);
        });
        wrap.append(edit, del);
      }
      return wrap;
    };

    categoriesBox.append(
      makePill(all, '全部', files.length),
      makePill(uncategorized, '未分类', uncatCount),
      ...categories.map((cat) => makePill(cat.id, cat.name, counts.get(cat.id) ?? 0, cat)),
    );
  }

  function fileRow(record, categories, currentId) {
    const isCurrent = currentId && record.id === currentId;
    const row = make('li', 'library-file' + (isCurrent ? ' is-current' : ''));
    const open = make('button', 'library-file-open');
    open.type = 'button';
    open.title = record.name;

    const cover = buildCover(record);
    if (isCurrent) cover.append(make('span', 'library-current-badge', '阅读中'));

    const text = make('span', 'library-file-text');
    const name = make('span', 'library-filename', record.name);
    const time = new Date(record.lastOpened).toLocaleDateString('zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric' });
    const kindText = record.blankNote
      ? `空白笔记 · ${record.blankNote.pages?.length || 1} 页`
      : (record.file ? record.label : '仅笔记');
    text.append(name, make('span', 'library-file-meta', `${kindText} · ${time}`));
    open.append(cover, text);
    open.addEventListener('click', () => {
      closeDrawer();
      if (record.blankNote) void openBlankNote?.(record.blankNote);
      else if (record.file) void openFile(record.file, record);
      else openNotes(record.noteDocument);
    });

    const footer = make('div', 'library-file-actions');
    const category = make('select', 'width-select library-category');
    category.setAttribute('aria-label', `为 ${record.name} 设置分类`);
    category.add(new Option('未分类', uncategorized));
    categories.forEach((item) => category.add(new Option(item.name, item.id)));
    category.value = categories.some((item) => item.id === record.category) ? record.category : uncategorized;
    category.addEventListener('change', async () => {
      category.disabled = true;
      try {
        const selected = category.value;
        await updateFile(record.id, (current) => current && { ...current, category: selected });
        record.category = selected;
        await render('分类已保存。');
      } catch {
        category.value = record.category;
        category.disabled = false;
        status.textContent = '无法保存分类，请重试。';
      }
    });

    const popMini = make('button', 'tool icon-only library-mini-open');
    popMini.type = 'button';
    popMini.title = '在小窗中打开';
    popMini.setAttribute('aria-label', `在小窗中打开 ${record.name}`);
    popMini.innerHTML = icon('miniwin');
    popMini.hidden = !record.file && !record.blankNote;
    popMini.addEventListener('click', () => {
      closeDrawer();
      void openInMiniWindow?.(record);
    });

    const remove = make('button', 'tool icon-only library-remove');
    remove.type = 'button';
    remove.title = '从书架移除';
    remove.setAttribute('aria-label', `从书架移除 ${record.name}`);
    remove.innerHTML = icon('close');
    remove.addEventListener('click', async () => {
      const tip = record.blankNote
        ? `删除空白笔记「${record.name}」？移除后将无法从书架找回文字内容。`
        : `从书架移除「${record.name}」？已保存的批注和原文件会保留。`;
      if (!window.confirm(tip)) return;
      try {
        await write('files', (store) => store.delete(record.id));
        await render('已从书架移除。');
      } catch {
        status.textContent = '无法移除文件，请重试。';
      }
    });

    footer.append(category, popMini, remove);
    row.append(open, footer);
    return row;
  }

  async function render(message = '') {
    const current = ++revision;
    try {
      const [allFiles, categories] = await snapshot();
      if (revision !== current || !isDrawerOpen) return;
      const notebookOnly = getAppMode?.() === 'notebook';
      const files = notebookOnly ? allFiles.filter((r) => Boolean(r.blankNote)) : allFiles;
      if (libraryOpenFile) libraryOpenFile.hidden = notebookOnly;
      categories.sort((first, second) => first.name.localeCompare(second.name, 'zh-CN'));
      const validIds = new Set(categories.map((item) => item.id));
      if (activeFilter !== all && activeFilter !== uncategorized && !validIds.has(activeFilter)) {
        activeFilter = all;
      }
      renderCategories(files, categories);

      const query = searchQuery.trim().toLowerCase();
      let list = files.filter((record) => {
        const recordCat = validIds.has(record.category) ? record.category : uncategorized;
        if (activeFilter !== all && activeFilter !== recordCat) return false;
        if (query && !record.name.toLowerCase().includes(query)) return false;
        return true;
      });

      if (sortMode === 'name') {
        list.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      } else if (sortMode === 'type') {
        list.sort((a, b) => (a.label || '').localeCompare(b.label || '', 'zh-CN') || b.lastOpened - a.lastOpened);
      } else {
        list.sort((a, b) => b.lastOpened - a.lastOpened);
      }

      const currentId = getCurrentId?.();
      filesList.replaceChildren(...list.map((record) => fileRow(record, categories, currentId)));
      status.textContent = message || (list.length
        ? `共 ${list.length} 份资料`
        : query ? '没有匹配搜索词的资料。' : files.length ? '该分类暂无资料。' : '还没有资料。打开文件或新建空白笔记后，它会出现在这里。');
    } catch {
      if (revision === current) status.textContent = '浏览器无法打开资料库。请检查站点存储设置。';
    }
  }

  bookshelfBtn?.addEventListener('click', () => (isDrawerOpen ? closeDrawer() : openDrawer()));
  document.getElementById('close-library').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  libraryNewNote?.addEventListener('click', () => {
    closeDrawer();
    createBlankNote?.();
  });
  libraryOpenFile?.addEventListener('click', () => {
    closeDrawer();
    triggerLocalFile?.();
  });
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    void render();
  });
  sortSelect.addEventListener('change', () => {
    sortMode = sortSelect.value;
    void render();
  });
  viewListBtn.addEventListener('click', () => setViewMode('list'));
  viewGridBtn.addEventListener('click', () => setViewMode('grid'));
  newCategory.addEventListener('click', () => showCategoryForm(categoryForm.hidden));
  document.getElementById('cancel-category').addEventListener('click', () => {
    showCategoryForm(false);
    newCategory.focus();
  });
  categoryForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = categoryName.value.trim();
    if (!name) {
      status.textContent = '请输入分类名称。';
      return;
    }
    categorySubmit.disabled = true;
    try {
      const id = `category:${name.normalize('NFKC').toLowerCase()}`;
      await write('categories', (store) => store.add({ id, name }));
      showCategoryForm(false);
      await render('已创建分类。可在资料卡片或列表右侧选择分类。');
      newCategory.focus();
    } catch (error) {
      status.textContent = error?.name === 'ConstraintError' ? '已有同名分类。' : '分类创建失败，请重试。';
    } finally {
      categorySubmit.disabled = false;
    }
  });

  return {
    open: openDrawer,
    close: closeDrawer,
    async listAll() {
      const [files] = await snapshot();
      files.sort((a, b) => b.lastOpened - a.lastOpened);
      return files;
    },
    async remember(file, id, label, cover) {
      try {
        await updateFile(id, (current) => ({
          ...current,
          id, file, label, name: file.name, lastOpened: Date.now(),
          category: current?.category ?? uncategorized,
          cover: cover ?? current?.cover ?? null,
        }));
        if (isDrawerOpen) await render();
      } catch {
        notify('文件已打开，浏览器存储不可用或已满，未能加入书架。', 5000);
      }
    },
    async saveCover(id, cover) {
      if (!cover) return;
      try {
        await updateFile(id, (current) => current && { ...current, cover });
        if (isDrawerOpen) await render();
      } catch {
        // Cover caching is best-effort.
      }
    },
    async rememberBlankNote(blankNote, cover) {
      try {
        await updateFile(blankNote.id, (current) => ({
          ...current,
          id: blankNote.id,
          blankNote,
          label: '笔记',
          name: blankNote.title,
          lastOpened: Date.now(),
          category: current?.category ?? uncategorized,
          cover: cover ?? current?.cover ?? null,
        }));
        if (isDrawerOpen) await render();
      } catch {
        notify('空白笔记已打开，但浏览器存储空间不足，未能同步到书架。', 5000);
      }
    },
    async find(id) {
      const database = await getDatabase();
      return requestResult(database.transaction('files', 'readonly').objectStore('files').get(id));
    },
    async rememberNotes(document) {
      await updateFile(document.id, (current) => ({
        ...current, id: document.id, name: current?.name ?? document.name,
        label: current?.label ?? document.label, noteDocument: document,
        category: current?.category ?? uncategorized, lastOpened: Date.now(),
      }));
    },
    get isOpen() { return isDrawerOpen; },
  };
}
