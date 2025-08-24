const selection = document.getElementById('sort-select');
const markTree = document.getElementById('bookmark-list')
const usernameLabel = document.getElementById('username');
markTree.classList.add('tree');

function lazyLoadIcon(icon) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.src = entry.target.dataset.src;
                observer.unobserve(entry.target);
            }
        });
    });

    observer.observe(icon);
}

browser.runtime.onMessage.addListener(msg => {
    if (msg.action === 'refreshSidebar') {
        askforData();
    }
});

// test data
var data;

function askforData() {
    browser.runtime.sendMessage({ action: "askforData" }, async (response) => {
        if (response && response.action == "askforData" && response.data) {
            data = response.data;
        }
        markTree.innerHTML = '';
        if (data) {
            data.forEach(node => markTree.appendChild(nodeCreate(node)));
        }

        const { username } = await browser.storage.local.get(["username"]);
        if (username === "") {
            usernameLabel.textContent = "User";
        } else if (usernameLabel.textContent !== username) {
            usernameLabel.textContent = username;
        }
    });
}

// TODO:render changes instead of whole
askforData();
selection.addEventListener('change', async () => {
    askforData();
});
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('.close-popup').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('context-menu').style.display = 'none';
        });
    });
});
function nodeCreate(node) {
    if (!node || typeof node !== 'object') {
        return document.createDocumentFragment();
    }

    const li = document.createElement('li');
    li.className = node.type || '';
    li._nodeData = node;

    if ((node.type || '').toLowerCase() === 'folder') {
        const label = document.createElement('span');
        label.className = "folder";
        li.classList.toggle('open');

        const arrow = document.createElement('span');
        arrow.className = "arrow";
        arrow.textContent = '\u{1F4C1}';

        const space = document.createTextNode('\u00A0');
        const title = document.createTextNode(node.title || '');

        label.appendChild(arrow);
        label.appendChild(space);
        label.appendChild(title);

        label.onclick = () => {
            li.classList.toggle('open');
            arrow.textContent = li.classList.contains('open') ? '\u{1F4C2}' : '\u{1F4C1}';
        };
        li.appendChild(label);

        const subList = document.createElement('ol');
        const children = Array.isArray(node.children) ? node.children : [];
        sortItems(children).forEach(child => subList.appendChild(nodeCreate(child)));
        li.append(subList);
    } else {
        const single = document.createElement('a');
        single.className = "bookmark";
        single.href = node.url || '#';

        if (node.url) {
            const icon = document.createElement('img');
            icon.src = getFaviconUrl(node.url);
            icon.onerror = function () {
                this.src = '../icons/icon-file-16.png';
                this.onerror = null;
            };

            icon.alt = node.title || '';
            icon.width = 16;
            icon.height = 16;

            const title = document.createTextNode(node.title || '');

            const br = document.createElement('span');
            br.textContent = " ";
            single.appendChild(icon);
            single.appendChild(br);
            single.appendChild(title);

            li.appendChild(single);
        }
    }

    return li;
}


function getFaviconUrl(url) {
    if (!url) {
        console.warn("URL is empty or undefined");
        return null;
    }

    if (typeof url !== "string") {
        console.warn("URL must be a string");
        return null;
    }

    try {
        const normalizedUrl = url.match(/^https?:\/\//) ? url : `https://${url}`;
        const parsedUrl = new URL(normalizedUrl);
        const faviconUrl = new URL('/favicon.ico', parsedUrl).href;

        return faviconUrl;
    } catch (error) {
        console.warn("Invalid URL:", url, error.message);
        return null;
    }
}

function sortItems(children) {
    const [key, order] = selection.value.split('-');
    const sorted = [...children];

    sorted.sort((a, b) => {
        const typeA = a.type === 'folder' ? 0 : 1;
        const typeB = b.type === 'folder' ? 0 : 1;
        if (typeA !== typeB) return typeA - typeB;
        if (key === 'title') {
            const titleA = a.title.toLowerCase();
            const titleB = b.title.toLowerCase();
            return order === 'asc'
                ? titleA.localeCompare(titleB)
                : titleB.localeCompare(titleA);
        } else if (key === 'date') {
            const dateA = new Date(a.date || 0);
            const dateB = new Date(b.date || 0);
            return order === 'asc' ? dateA - dateB : dateB - dateA;
        }
        return 0;
    });

    return sorted;
}

let contextMenu = document.getElementById('context-menu');
let editFolderOption = document.getElementById('edit-folder');
let deleteFolderOption = document.getElementById('delete-folder');
let addsubFolderOption = document.getElementById('add-subfolder');
let addBookmarkOption = document.getElementById('add-bookmark');
let editBookmarkOption = document.getElementById('edit-bookmark');
let deleteBookmarkOption = document.getElementById('delete-bookmark');

let currentFolderElement = null;
let currentFolderData = null;
let currentBookmarkElement = null;
let currentBookmarkData = null;
let isFolder = false;
let isBookmark = false;

let checkList = {
    editFolderOption: false,
    editBookmarkOption: false,
    deleteBookmarkOption: false,
    deleteFolderOption: false,
    addBookmarkOption: false,
    addsubFolderOption: false
};


function hideProperties(id) {
    const el = document.getElementById(id);
    el.style.setProperty('--li-normal-fg', '#c7c7c7');
    el.style.setProperty('--li-hover-bg', '#F8F9FA');
    el.style.setProperty('--li-hover-fg', '#c7c7c7');
}

function stateProperties(id) {
    const el = document.getElementById(id);
    el.style.setProperty('--li-normal-fg', '#333');
    el.style.setProperty('--li-hover-bg', '#333');
    el.style.setProperty('--li-hover-fg', 'white');
}
function whenFolder() {
    checkList.editFolderOption = true;
    checkList.addsubFolderOption = true;
    checkList.deleteFolderOption = true;
    checkList.addBookmarkOption = true;

    checkList.editBookmarkOption = false;
    checkList.deleteBookmarkOption = false;

    hideProperties('edit-bookmark');
    hideProperties('delete-bookmark');

    stateProperties('edit-folder');
    stateProperties('add-subfolder');
    stateProperties('delete-folder');
    stateProperties('add-bookmark');
}
function whenBookmark() {
    checkList.editFolderOption = false;
    checkList.addsubFolderOption = false;
    checkList.deleteFolderOption = false;
    checkList.addBookmarkOption = false;

    checkList.editBookmarkOption = true;
    checkList.deleteBookmarkOption = true;

    stateProperties('edit-bookmark');
    stateProperties('delete-bookmark');

    hideProperties('edit-folder');
    hideProperties('add-subfolder');
    hideProperties('add-bookmark');
    hideProperties('delete-folder');
}

// right-click event
function setupContextMenu() {
    // hide context-menu
    document.addEventListener('click', (e) => {
        if (e.target !== contextMenu && !contextMenu.contains(e.target)) {
            contextMenu.style.display = 'none';
        }
    });

    document.addEventListener('contextmenu', (e) => {
        const row = e.target.closest('li');
        if (!row) return;
        isFolder = row.classList.contains('folder');
        isBookmark = row.classList.contains('bookmark');

        let folderLi = e.target.closest('.folder');
        let bookmarkLi = e.target.closest('.bookmark');

        if (!isFolder && !isBookmark) {
            return;
        }

        const targetLi = folderLi || bookmarkLi;
        if (targetLi) {
            e.preventDefault();
            if (isFolder) {
                currentFolderElement = folderLi.closest('li');
                currentFolderData = currentFolderElement._nodeData;
                whenFolder();
            } else if (isBookmark) {
                currentBookmarkElement = bookmarkLi.closest('li');
                currentBookmarkData = currentBookmarkElement._nodeData;
                whenBookmark();
            }
            contextMenu.style.display = 'block';
            contextMenu.style.left = `${e.pageX}px`;
            contextMenu.style.top = `${e.pageY}px`;
        } else {
            contextMenu.style.display = 'none';
        }
    })


    editFolderOption.addEventListener('click', () => {
        if (!checkList.editFolderOption) return;
        if (!currentFolderElement || !currentFolderData) return;

        browser.browserAction.openPopup();
        browser.runtime.sendMessage({
            action: "editFolder",
            data: JSON.parse(JSON.stringify(currentFolderData))
        }, () => { });
        contextMenu.style.display = 'none';
    });

    // TODO:reverse delete history
    deleteFolderOption.addEventListener('click', () => {
        if (!checkList.deleteFolderOption) return;
        if (!currentFolderElement || !currentFolderData) return;

        browser.runtime.sendMessage({
            action: "deleteFolder",
            data: JSON.parse(JSON.stringify(currentFolderData))
        }, () => { });
        contextMenu.style.display = 'none';
    });

    addsubFolderOption.addEventListener('click', async () => {
        if (!checkList.addsubFolderOption) return;
        if (!currentFolderElement || !currentFolderData) return;

        await browser.browserAction.openPopup();
        browser.runtime.sendMessage({
            action: "addsubFolder",
            data: JSON.parse(JSON.stringify(currentFolderData))
        }, () => { });
        contextMenu.style.display = 'none';
    });

    addBookmarkOption.addEventListener('click', async () => {
        if (!checkList.addBookmarkOption) return;
        if (!currentFolderElement || !currentFolderData) return;

        await browser.browserAction.openPopup();
        browser.runtime.sendMessage({
            action: "addBookmark",
            data: JSON.parse(JSON.stringify(currentFolderData))
        }, () => { });
        contextMenu.style.display = 'none';

    });

    editBookmarkOption.addEventListener('click', () => {
        if (!checkList.editBookmarkOption) return;
        if (!currentBookmarkElement || !currentBookmarkData) return;

        browser.browserAction.openPopup();
        browser.runtime.sendMessage({
            action: "editBookmark",
            data: JSON.parse(JSON.stringify(currentBookmarkData))
        }, () => { });
        contextMenu.style.display = 'none';
    });

    deleteBookmarkOption.addEventListener('click', () => {
        if (!checkList.deleteBookmarkOption) return;
        if (!currentBookmarkElement || !currentBookmarkData) return;

        browser.runtime.sendMessage({
            action: "deleteBookmark",
            data: JSON.parse(JSON.stringify(currentBookmarkData))
        }, () => { });
        contextMenu.style.display = 'none';
    });
}

setupContextMenu();

