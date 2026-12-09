const databaseName = 'yebian-library';
const all = 'all';
const uncategorized = 'uncategorized';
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

export function createLibrary({ openFile, openNotes, notify, icon }) {
  const dialog = document.getElementById('library-dialog');
  const filter = document.getElementById('library-filter');
  const filesList = document.getElementById('library-files');
  const status = document.getElementById('library-status');
  const categoryForm = document.getElementById('category-form');
  const categoryName = document.getElementById('category-name');
  const newCategory = document.getElementById('new-category');
  const categorySubmit = categoryForm.querySelector('[type=submit]');
  let activeFilter = all;
  let revision = 0;

  function showCategoryForm(show) {
    categoryForm.hidden = !show;
    newCategory.setAttribute('aria-expanded', String(show));
    if (show) categoryName.focus();
    else categoryForm.reset();
  }

  function fileRow(record, categories) {
    const row = make('li', 'library-file');
    const open = make('button', 'library-file-open');
    open.type = 'button';
    open.title = record.name;
    const fileIcon = make('span', 'library-file-icon');
    fileIcon.innerHTML = icon('file');
    const text = make('span', 'library-file-text');
    const name = make('span', 'library-filename', record.name);
    const time = new Date(record.lastOpened).toLocaleDateString('zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric' });
    text.append(name, make('span', 'library-file-meta', `${record.file ? record.label : '仅笔记'} · ${time}`));
    open.append(fileIcon, text);
    open.addEventListener('click', () => {
      dialog.close();
      if (record.file) void openFile(record.file, record);
      else openNotes(record.noteDocument);
    });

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
        if (activeFilter === all) {
          status.textContent = '分类已保存。';
          category.disabled = false;
        } else await render('分类已保存。');
      } catch {
        category.value = record.category;
        category.disabled = false;
        status.textContent = '无法保存分类，请重试。';
      }
    });

    const remove = make('button', 'tool icon-only library-remove');
    remove.type = 'button';
    remove.title = '从资料库移除';
    remove.setAttribute('aria-label', `从资料库移除 ${record.name}`);
    remove.innerHTML = icon('close');
    remove.addEventListener('click', async () => {
      if (!window.confirm(`从资料库移除「${record.name}」？已保存的批注和原文件会保留。`)) return;
      try {
        await write('files', (store) => store.delete(record.id));
        await render('已从资料库移除。');
      } catch {
        status.textContent = '无法移除文件，请重试。';
      }
    });
    row.append(open, category, remove);
    return row;
  }

  async function render(message = '') {
    const current = ++revision;
    try {
      const [files, categories] = await snapshot();
      if (revision !== current || !dialog.open) return;
      categories.sort((first, second) => first.name.localeCompare(second.name, 'zh-CN'));
      if (activeFilter !== all && activeFilter !== uncategorized && !categories.some((item) => item.id === activeFilter)) {
        activeFilter = all;
      }
      filter.replaceChildren(new Option('全部分类', all), new Option('未分类', uncategorized));
      categories.forEach((item) => filter.add(new Option(item.name, item.id)));
      filter.value = activeFilter;
      const list = files.filter((record) => activeFilter === all || activeFilter === record.category);
      list.sort((first, second) => second.lastOpened - first.lastOpened);
      filesList.replaceChildren(...list.map((record) => fileRow(record, categories)));
      status.textContent = message || (list.length
        ? `${list.length} 份资料` : files.length ? '该分类暂无资料。' : '还没有资料。打开文件后，它会出现在这里。');
    } catch {
      if (revision === current) status.textContent = '浏览器无法打开资料库。请检查站点存储设置。';
    }
  }

  document.getElementById('open-library').addEventListener('click', () => {
    dialog.showModal();
    status.textContent = '正在读取资料库…';
    void render();
  });
  document.getElementById('close-library').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    revision++;
    showCategoryForm(false);
  });
  filter.addEventListener('change', () => {
    activeFilter = filter.value;
    void render();
  });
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
      await render('已创建分类。可在文件右侧选择分类。');
      newCategory.focus();
    } catch (error) {
      status.textContent = error?.name === 'ConstraintError' ? '已有同名分类。' : '分类创建失败，请重试。';
    } finally {
      categorySubmit.disabled = false;
    }
  });

  return {
    async remember(file, id, label) {
      try {
        await updateFile(id, (current) => ({
          id, file, label, name: file.name, lastOpened: Date.now(),
          category: current?.category ?? uncategorized,
        }));
        if (dialog.open) await render();
      } catch {
        notify('文件已打开，浏览器存储不可用或已满，未能加入资料库。', 5000);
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
    get isOpen() { return dialog.open; },
  };
}
