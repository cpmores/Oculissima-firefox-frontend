// const Backend = "localhost";
const Backend = "oculissima.cloud";

const MAX_CONTENT_SIZE = 5 * 1024 * 1024;
let pendingFolderData = null;
let pendingBookmarkData = null;
let isEditFolderOpen = false;
let isAddsubFolderOpen = false;
let isAddBookmarkOpen = false;
let isEditBookmarkOpen = false;
let isLogoutOpen = false;
let idFolder = 1;
let idBookmark = 0;
var isFresh = false;
let isValid = null;
let cachedKey = null;
let unlockCount = 0;
// only for folders
// var options = [
//     { parentTitle: "cpmores", parentId: "0", title: '前端资源', id: "1", type: 'folder' },
//     { parentTitle: "Personal", parentId: "-1", title: 'cpmores', id: "0", type: 'folder' },
//     { parentTitle: "cpmores", parentId: "0", title: '另一个', id: "3", type: 'folder' },
//     { parentTitle: "前端资源", parentId: "1", title: '另一个资源', id: "2", type: 'folder' }
// ];

let options = [{}];

const salt = "HachimiNameiluduo";

let data = [{}];
let bookmarkDataFilter = [];
function nameBookmarkSearch(resultData, message) {
    for (let i = 0; i < bookmarkDataFilter.length; ++i) {
        let checkStr = bookmarkDataFilter[i];
        if (checkStr.title.toLowerCase().includes(message.toLowerCase())) {
            resultData.push(checkStr);
        }
    }
}
function bookSearchFilter(resultId, message) {
    let resultData = [];
    nameBookmarkSearch(resultData, message);
    for (let i = 0; i < resultId.length; ++i) {
        const firstId = resultId[i];
        const found = bookmarkDataFilter.find(o => o.id === firstId);
        if (!resultData.find(o => o.id === firstId) && found) {
            resultData.push(found);
        }
    }
    return resultData;
}

function bookTitleSearchFilter(message) {
    let resultData = [];
    nameBookmarkSearch(resultData, message);
    return resultData;
}

// set Bookmark Content
async function getNewBookmarkContent(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            return { action: "getUrlContent", status: "Failed" };
        } else {
            const content = await response.text();
            return { action: "getUrlContent", status: "Succeed", content };
        }
    } catch (err) {
        console.warn("Error: ", err);
        return { action: "getUrlContent", status: "Failed" };
    }
}

async function filterBookmark(node) {
    if (node.type === "bookmark") {
        bookmarkDataFilter.push(node);
        return;
    }

    node.children.forEach(child => {
        filterBookmark(child);
    });
}
// var data = [{
//     id: "0",
//     type: "folder",
//     title: "cpmores",
//     children: [
//         {
//             id: "1",
//             type: 'folder',
//             title: '前端资源',
//             children: [
//                 { parentId: "1", id: "1", type: 'bookmark', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', date: '2024-05-20' },
//                 {
//                     id: "2",
//                     type: 'folder',
//                     title: '另一个资源',
//                     children: [
//                         { parentId: "2", id: "3", type: 'bookmark', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', date: '2024-05-20' },
//                         { parentId: "2", id: "4", type: 'bookmark', title: 'Example Domain', url: 'https://example.com', date: '2024-06-01' }
//                     ]
//                 },
//                 { parentId: "1", id: "2", type: 'bookmark', title: 'Example Domain', url: 'https://example.com', date: '2024-06-01' }
//             ]
//         },
//         {
//             id: "3",
//             type: 'folder',
//             title: '另一个',
//             children: [
//                 { parentId: "3", id: "5", type: 'bookmark', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', date: '2024-05-20' },
//                 { parentId: "3", id: "6", type: 'bookmark', title: 'Example Domain', url: 'https://example.com', date: '2024-06-01' }
//             ]
//         },
//         { parentId: "0", id: "7", type: 'bookmark', title: '独立书签', url: 'https://caniuse.com', date: '2024-04-30' },
//         { parentId: "0", id: "8", type: 'bookmark', title: 'PastOnline', url: 'https://www.pastonline.com', date: '2025-04-30' },
//         { parentId: "0", id: "9", type: 'bookmark', title: 'Zjuers', url: 'https://zjuers.com/', date: '2024-05-30' }
//     ]
// }];

function checkUrl(newUrl) {
    if (!newUrl) {
        console.warn("URL is empty or undefined");
        return { isValid: false, error: "URL cannot be empty" };
    }

    if (typeof newUrl !== "string") {
        console.warn("URL must be a string, received:", typeof newUrl);
        return { isValid: false, error: "URL must be a string" };
    }

    newUrl = newUrl.trim();
    if (!newUrl) {
        console.warn("URL is empty after trimming");
        return { isValid: false, error: "URL cannot be empty" };
    }

    let normalizedUrl = newUrl;
    if (!newUrl.match(/^https?:\/\//)) {
        normalizedUrl = `https://${newUrl}`;
    }

    try {
        const parsedUrl = new URL(normalizedUrl);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            console.warn("Unsupported protocol:", parsedUrl.protocol);
            return { isValid: false, error: "Only http or https URLs are supported" };
        }
        return { isValid: true, normalizedUrl: parsedUrl.href };
    } catch (error) {
        console.warn("Invalid URL:", newUrl, "Error:", error.message);
        return { isValid: false, error: "Invalid URL format" };
    }
}

function isFolderDeleteValid(node) {
    if (node.id === "0") return false;
    return true;
}

function isFolderMoveValid(node, targetId, type, newParentId) {
    if (node.type !== type) return true;
    if (targetId === "0") return false;

    if (node.id === targetId && node.type === type) {
        return !isIdInSubtree(node, newParentId);
    }

    if (node.children) {
        for (const child of node.children) {
            if (!isFolderMoveValid(child, targetId, type, newParentId)) {
                return false;
            }
        }
    }

    return true;
}


function isIdInSubtree(node, searchId) {
    if (node.type === "folder" && node.id === searchId) return true;
    if (node.children) {
        for (const child of node.children) {
            if (isIdInSubtree(child, searchId)) {
                return true;
            }
        }
    }
    return false;
}

function deleteFolder(node, id, type, parentId) {
    if (node.type !== type) return null;
    if (id === "0") return null;

    if (node.id === parentId && node.type === "folder") {
        if (!node.children) return null;

        for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i];
            if (child.id === id && child.type === type) {
                const deletedChild = node.children.splice(i, 1)[0];
                return deletedChild;
            }
        }
    }

    if (node.children && node.children.length > 0) {
        for (const child of node.children) {
            const result = deleteFolder(child, id, type, parentId);
            if (result) return result;
        }
    }

    return null;
}

function addFolder(node, found, parentId, title) {
    if (node.type !== found.type) return null;
    if (!found || found.type != "folder") return null;
    if (found.id === "0") return null;

    if (node.id === parentId && node.type === "folder") {
        for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i];
            if (child.id === found.id && child.type === found.type) {
                return null;
            }
        }

        found.title = title;
        node.children.push(found);
        return found;
    }

    if (node.children && node.children.length > 0) {
        for (const child of node.children) {
            const result = addFolder(child, found, parentId, title);
            if (result) return result;
        }
    }

    return null;
}

function updateOptions(parentId, parentTitle, title, id, type) {
    // serve for title change
    for (let i = 0; i < options.length; i++) {
        let option = options[i];
        if (option.parentId === id && option.type === type) {
            option.parentId = id;
            option.parentTitle = title;
        }
    }
    // serve for self parent change
    for (let i = 0; i < options.length; i++) {
        let option = options[i];
        if (option.id === id && option.type === type) {
            option.parentId = parentId;
            option.parentTitle = parentTitle;
            option.title = title;

            return true;
        }
    }
    return false;
}

// { parentTitle: "cpmores", parentId: "0", title: '前端资源', id: "1", type: 'folder' },
function addOptions(parentId, parentTitle, title, id, type) {
    let option = { parentId: parentId, parentTitle: parentTitle, title: title, id: id, type: type };
    options.push(option);
    return true;
}

function deleteOption(id, type) {
    for (let i = 0; i < options.length; ++i) {
        let option = options[i];
        if (option.id === id && option.type === type) {
            options.splice(i, 1);
        }
    }
}


function searchParent(id, type) {
    for (let i = 0; i < options.length; ++i) {
        let child = options[i];
        if (child.id === id && type === child.type) {
            return child.parentId;
        }
    }

    return "-1";
}

function deleteOptionsTree(node) {
    if (node.type !== "folder") return;

    node.children.forEach(child => {
        if (child.type === "folder") {
            deleteOptionsTree(child);
        }
    });

    deleteOption(node.id, node.type);
}

function deleteFolderOptions(node, id, type, parentId) {
    if (node.type !== type) return false;
    if (id === "0") return false;

    if (node.id === parentId && node.type === "folder") {
        if (!node.children) return false;

        for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i];
            if (child.id === id && child.type === type) {
                deleteOptionsTree(node.children[i]);
                node.children.splice(i, 1)[0];
                return true;
            }
        }
    }

    if (node.children && node.children.length > 0) {
        for (const child of node.children) {
            const result = deleteFolderOptions(child, id, type, parentId);
            if (result) return result;
        }
    }

    return false;
}

// for add bookmark
function insertData(node, newparentId, insertdata) {
    if (newparentId === "-1") {
        return false;
    }

    if (node.type !== "folder") {
        return false;
    }

    if (node.id === newparentId) {
        node.children.push(insertdata);
        return true;
    }

    for (let i = 0; i < node.children.length; ++i) {
        let check = insertData(node.children[i], newparentId, insertdata);
        if (check) return check;
    }

    return false;
}

// for delete bookmark
function deleteData(node, oldparentId, insertdata) {
    if (oldparentId === "-1") {
        return false;
    }

    if (node.type !== "folder") {
        return false;
    }

    if (node.id === oldparentId) {
        for (let i = 0; i < node.children.length; ++i) {
            let child = node.children[i];
            if (child.id === insertdata.id && child.type === insertdata.type) {
                node.children.splice(i, 1)
                return true;
            }
        }
        return false;
    }

    for (let i = 0; i < node.children.length; ++i) {
        let check = deleteData(node.children[i], oldparentId, insertdata);
        if (check) return check;
    }

    return false;
}

// firstloading
// encrypted key

async function checkUnlock(primaryKey) {
    const derivedKeyBits = await safeDeriveKey(primaryKey, salt);
    const { encryptedToken, iv } = await browser.storage.local.get(["encryptedToken", "iv"]);
    const token = await decryptToken(encryptedToken, iv, derivedKeyBits);

    if (!token) {
        return { action: "unlock", status: "Failed" };
    }

    const response = await fetch(`http://${Backend}:7890/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", token })
    })

    const data = await response.json();
    if (response.ok && data.action === "unlock" && data.status === "Succeed") {
        cachedKey = derivedKeyBits;
        return { action: "unlock", status: "Succeed", data: data.data, options: data.options };
    }
    return { action: "unlock", status: "Failed" };
}

async function safeDeriveKey(password, salt) {
    const iterations = 210000;
    const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
    );
    return crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt: new TextEncoder().encode(salt),
            iterations,
            hash: 'SHA-256'
        },
        key,
        256
    );
}

async function encryptedTokenFunc(token, key) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encodedKey = await window.crypto.subtle.importKey(
        "raw",
        key,
        { name: "AES-GCM" },
        false,
        ["encrypt"]
    );
    const encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        encodedKey,
        new TextEncoder().encode(token)
    );
    return {
        encryptedToken: arrayBufferToBase64(encrypted),
        iv: arrayBufferToBase64(iv)
    };
}

function arrayBufferToBase64(buffer) {
    return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

async function decryptToken(encryptedToken, iv, key) {
    try {
        const encryptedData = base64ToArrayBuffer(encryptedToken);
        const ivBuffer = base64ToArrayBuffer(iv);

        const encodedKey = await crypto.subtle.importKey(
            "raw",
            key,
            { name: "AES-GCM" },
            false,
            ["decrypt"]
        );

        const decrypted = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: ivBuffer
            },
            encodedKey,
            encryptedData
        );

        return new TextDecoder().decode(decrypted);
    } catch (err) {
        console.error("Decryption failed:", err);
        // throw new Error("Failed to decrypt token");
    }
}

function base64ToArrayBuffer(base64) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function performRegister(username, email, password, verifyCode) {
    try {
        const res = await fetch(`http://${Backend}:7890/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, verifyCode })
        });

        const data = await res.json();

        if (data.action === 'doRegister') {
            return { action: data.action, status: data.status };
        }
    } catch (err) {
        console.error(err);
        return { action: 'doRegister', status: 'Failed' };
    }
}

async function performEmailVerify(email) {
    try {
        const res = await fetch(`http://${Backend}:7890/verify-email`, {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: "verifyEmail", email })
        });
        const data = await res.json();

        if (data.action !== "verifyEmail") {
            return { action: "verifyEmail", status: "Failed" };
        } else {
            if (data.status === "InvalidEmail") {
                return { action: "verifyEmail", status: "Please check your Email!" };
            } else if (data.status === "EmailExists") {
                return { action: "verifyEmail", status: "Email already exists." };
            } else if (data.status === "CodeSended") {
                return { action: "verifyEmail", status: "Email already sent." };
            } else if (data.status === "Succeed") {
                return { action: "verifyEmail", status: "Succeed" };
            } else {
                return { action: "verifyEmail", status: "Failed" };
            }
        }

    } catch (err) {
        console.error(err);
        return { action: "verifyEmail", status: "Failed" };
    }
}

async function performLogin(email, password) {
    try {
        const response = await fetch(`http://${Backend}:7890/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "doLogin", email, password })
        });
        const result = await response.json();
        if (response.ok && result.status === "Succeed" && result.token) {
            data = result.data;
            options = result.options;
            bookmarkDataFilter = [];
            await filterBookmark(data[0]);
            return { action: "doLogin", status: "Succeed", token: result.token, data: result.data, options: result.options, username: result.username };
        } else {
            return { action: "doLogin", status: "Failed", error: result.error || "Invalid credentials" };
        }
    } catch (err) {
        console.log("Error: ", err);
        return { action: "doLogin", status: "Failed", error: "Network error" };
    }
}

async function validateToken(token) {
    try {
        const response = await fetch(`http://${Backend}:7890/verify-token`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "verify", token })
        });
        const data = await response.json();
        if (response.ok && data.status === "Succeed") {
            return true;
        } else {
            return false;
        }
    } catch (err) {
        console.log("Error: ", err);
        return false;
    }
}

async function refreshDataOptionsToBackend() {
    const { encryptedToken, iv } = await browser.storage.local.get(["encryptedToken", "iv"])
    if (!encryptedToken || !iv || !cachedKey) {
        return false;
    }
    try {
        const token = await decryptToken(encryptedToken, iv, cachedKey);
        const response = await fetch(`http://${Backend}:7890/refreshDataOptions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "refreshDataOptions", data, options, token })
        });

        const result = await response.json();
        if (response.ok && result.status === "Succeed") {
            return true;
        }
        return false;
    } catch (err) {
        console.log("Error: ", err);
        return false;
    }
}



async function appendBookmarkToBackend(insertdata, content) {
    const { encryptedToken, iv } = await browser.storage.local.get(["encryptedToken", "iv"])
    if (!encryptedToken || !iv || !cachedKey) {
        return false;
    }
    try {
        const operation = "append";
        const token = await decryptToken(encryptedToken, iv, cachedKey);
        const response = await fetch(`http://${Backend}:7890/api/storage/personal`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "appendBookmarkToBackend", content, insertdata, operation, token })
        });

        const result = await response.json();
        if (response.ok && result.status === "Succeed") {
            return true;
        }
        return false;
    } catch (err) {
        console.log("Error: ", err);
        return false;
    }
}

async function removeBookmarkFromBackend(insertdata) {
    const { encryptedToken, iv } = await browser.storage.local.get(["encryptedToken", "iv"])
    if (!encryptedToken || !iv || !cachedKey) {
        return false;
    }
    try {
        const operation = "remove";
        const token = await decryptToken(encryptedToken, iv, cachedKey);
        const response = await fetch(`http://${Backend}:7890/api/storage/personal`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "removeBookmarkFromBackend", insertdata, operation, token })
        });

        const result = await response.json();
        if (response.ok && result.status === "Succeed") {
            return true;
        }
        return false;
    } catch (err) {
        console.log("Error: ", err);
        return false;
    }
}
async function sendSearch(message) {
    let searchResult = [];
    const { encryptedToken, iv } = await browser.storage.local.get(["encryptedToken", "iv"])
    if (!encryptedToken || !iv || !cachedKey) {
        return searchResult;
    }
    try {
        const token = await decryptToken(encryptedToken, iv, cachedKey);
        const response = await fetch(`http:/${Backend}:7890/api/search/personal`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "searchKey", message, token })
        });

        const result = await response.json();
        if (response.ok && result.status === "Succeed") {
            searchResult = result.searchOutput;
            return searchResult;
        }
        return searchResult;
    } catch (err) {
        console.log("Error: ", err);
        return searchResult;
    }
}
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "firstLoad") {
        browser.storage.local.get(["encryptedToken", "iv"]).then(async (data) => {
            if (data.encryptedToken && data.iv) {
                // 如果unlock过了
                if (cachedKey) {
                    try {
                        const token = await decryptToken(data.encryptedToken, data.iv, cachedKey);
                        if (!isValid)
                            isValid = await validateToken(token);
                        if (isValid) {
                            sendResponse({ action: "firstLoad", status: "Succeed" });
                        } else {
                            sendResponse({ action: "firstLoad", status: "Failed" });
                        }
                    } catch (err) {
                        console.log("Error: ", err);
                        sendResponse({ action: "firstLoad", status: "Failed" });
                    }
                } else {
                    if (data.encryptedToken === "" && data.iv === "") {
                        sendResponse({ action: "firstLoad", status: "Failed" });
                    } else {
                        sendResponse({ action: "firstLoad", status: "Locked" });
                    }
                }
            } else {
                sendResponse({ action: "firstLoad", status: "Failed" });
            }
        });
        return true;
    } else if (message.action === "verifyEmail") {
        const email = message.email;
        performEmailVerify(email).then(async (result) => {
            sendResponse(result);
        });
        return true;
    } else if (message.action === "doRegister") {
        const email = message.email;
        const password = message.password;
        const username = message.username;
        const verifyCode = message.verifyCode;

        performRegister(username, email, password, verifyCode).then(async (result) => {
            sendResponse(result);
        });

        return true;
    } else if (message.action === "doLogin") {
        const email = message.email;
        const password = message.password;

        performLogin(email, password).then(async (result) => {
            if (result.action === "doLogin" && result.status === "Succeed" && result.token) {
                const derivedKeyBits = await safeDeriveKey(password, salt);
                cachedKey = derivedKeyBits;
                try {
                    const { encryptedToken, iv } = await encryptedTokenFunc(result.token, derivedKeyBits)
                    await browser.storage.local.set({
                        encryptedToken,
                        iv,
                        username: result.username
                    });

                    idFolder = parseInt(result.data[0].idFolder, 10);
                    idBookmark = parseInt(result.data[0].idBookmark, 10);
                    sendResponse({ action: "doLogin", status: "Succeed" });
                } catch (err) {
                    console.log("Failed at performLogin: ", err);
                    sendResponse({ action: "doLogin", status: "Failed" });
                }
            } else {
                sendResponse({ action: "doLogin", status: "Failed" });
            }
        })

        return true;
    } else if (message.action === "unlock") {
        const primaryKey = message.primaryKey;
        checkUnlock(primaryKey).then(async (result) => {
            if (result.action === "unlock" && result.status === "Succeed" && unlockCount <= 5) {
                unlockCount = 0;
                data = result.data;
                bookmarkDataFilter = [];
                await filterBookmark(data[0]);
                options = result.options;
                idFolder = parseInt(data[0].idFolder, 10);
                idBookmark = parseInt(data[0].idBookmark, 10);
                sendResponse({ action: "unlock", status: "Succeed" });
            } else if (unlockCount <= 5) {
                unlockCount++;
                sendResponse({ action: "unlock", status: "tryAgain" });
            } else {
                sendResponse({ action: "unlock", status: "Failed" });
            }
        });

        return true;
    } else if (message.action === "askforData") {
        sendResponse({ action: "askforData", data: data });
    } else if (message.action === "logout") {
        isLogoutOpen = true;
    } else if (message.action === "getlogout") {
        if (isLogoutOpen) {
            browser.storage.local.set({
                encryptedToken: "",
                iv: "",
                username: ""
            });
        }
        sendResponse({ action: "getlogout", isLogoutOpen });
        isLogoutOpen = false;
    }
    // three operations for folders
    else if (message.action === "editFolder") {
        isEditFolderOpen = true;
        pendingFolderData = message.data;
    } else if (message.action === "editFolderSave") {
        let id = message.id;
        let type = message.type;
        let newparentId = message.newparentId;
        let newTitle = message.newTitle;
        let oldparentId = message.oldparentId;
        let newparentTitle = message.newparentTitle;

        isFresh = false;
        if (!isFolderMoveValid(data[0], id, type, newparentId)) { sendResponse(false); return; }
        let deleteFound = deleteFolder(data[0], id, type, oldparentId);
        let addFound = addFolder(data[0], deleteFound, newparentId, newTitle);
        if (deleteFound && addFound) {
            isFresh = updateOptions(newparentId, newparentTitle, newTitle, id, type);
        }

        refreshDataOptionsToBackend().then(async (check) => {
            if (isFresh)
                browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            isFresh = isFresh && check;
            sendResponse(isFresh);
            isFresh = false;
        });
        return true;

    } else if (message.action === "deleteFolder") {
        if (message.data === null || !isFolderDeleteValid(message.data)) return;
        const id = message.data.id;
        const type = message.data.type;
        const parentId = searchParent(id, type);
        if (parentId === "-1") {
            sendResponse(false);
            return;
        }
        isFresh = deleteFolderOptions(data[0], id, type, parentId);
        refreshDataOptionsToBackend().then(async (check) => {
            if (isFresh)
                browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            isFresh = isFresh && check;
            sendResponse(isFresh);
            isFresh = false;
        });
        return true;
    } else if (message.action === "addsubFolder") {
        isAddsubFolderOpen = true;
        pendingFolderData = message.data;
    } else if (message.action === "addsubFolderSave") {
        let id = idFolder.toString();
        let type = message.type;
        let newparentId = message.newparentId;
        let newTitle = message.newTitle;
        let newparentTitle = message.newparentTitle;

        const newData = { id: id, type: type, title: newTitle, children: [] };
        if (id === "0") {
            sendResponse(false);
            return;
        }

        const addFound = addFolder(data[0], newData, newparentId, newTitle);
        if (addFound) {
            idFolder++;
            data[0].idFolder = String(idFolder);
            isFresh = addOptions(newparentId, newparentTitle, newTitle, id, type);
        }

        refreshDataOptionsToBackend().then(async (check) => {
            if (isFresh)
                browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            isFresh = isFresh && check;
            sendResponse(isFresh);
            isFresh = false;
        });
        return true;
    } else if (message.action === "addBookmark") {
        isAddBookmarkOpen = true;
        pendingFolderData = message.data;
    } else if (message.action === "addBookmarkSave") {
        let type = "bookmark";
        let newparentId = message.newparentId;
        let newTitle = message.newTitle;
        let newUrl = message.newUrl;
        let date = new Date().toISOString().slice(0, 10);
        let id = idBookmark.toString();
        let content = "";

        getNewBookmarkContent(newUrl).then(async (result_content) => {
            if (result_content.status === "Succeed") {
                content = result_content.content;
                if (content.length > MAX_CONTENT_SIZE) {
                    content = "";
                }
            }

            const urlCheck = checkUrl(newUrl);
            if (!urlCheck.isValid) {
                console.error("URL validation failed:", urlCheck.error);
                isFresh = false;
                sendResponse(false);
                return;
            }

            const insertdata = {
                id: id,
                type: type,
                title: newTitle,
                url: urlCheck.normalizedUrl,
                date: date,
                parentId: newparentId
            };

            isFresh = insertData(data[0], newparentId, insertdata);
            appendBookmarkToBackend(insertdata, content).then(async (check) => {
                isFresh = check && isFresh;
            });
            if (isFresh) {
                idBookmark++;
                data[0].idBookmark = String(idBookmark);
            }
            refreshDataOptionsToBackend().then(async (check) => {
                if (isFresh) {
                    browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
                }
                isFresh = isFresh && check;
                bookmarkDataFilter = [];
                await filterBookmark(data[0]);
                sendResponse(isFresh);
                isFresh = false;
            });
        });


        return true;
    } else if (message.action === "addBookmarkTab") {
        pendingFolderData = message.data;
    }
    // for bookmark operations
    else if (message.action === "editBookmark") {
        isEditBookmarkOpen = true;
        pendingBookmarkData = message.data;
    } else if (message.action === "editBookmarkSave") {
        let type = "bookmark";
        let newparentId = message.newparentId;
        let newTitle = message.newTitle;
        let newUrl = message.newUrl;
        let date = new Date().toISOString().slice(0, 10);
        let oldparentId = message.oldparentId;
        let id = message.id;

        const urlCheck = checkUrl(newUrl);
        if (!urlCheck.isValid) {
            console.error("URL validation failed:", urlCheck.error);
            isFresh = false;
            sendResponse(false);
            return;
        }
        const insertdata = {
            id: id,
            type: type,
            title: newTitle,
            url: urlCheck.normalizedUrl,
            date: date,
            parentId: newparentId
        };
        const deleteFound = deleteData(data[0], oldparentId, insertdata);
        if (!deleteFound) {
            isFresh = false;
            sendResponse(isFresh);
            return;
        }
        const insertFound = insertData(data[0], newparentId, insertdata);

        isFresh = deleteFound && insertFound;
        refreshDataOptionsToBackend().then(async (check) => {
            if (isFresh) {
                browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            }
            isFresh = isFresh && check;
            sendResponse(isFresh);
            isFresh = false;
        });
        return true;
    } else if (message.action === "deleteBookmark") {
        let type = "bookmark";
        let oldparentId = message.data.parentId;
        let id = message.data.id;
        let url = message.data.url;


        const insertdata = { id: id, type: type, oldparentId: oldparentId, url };

        isFresh = deleteData(data[0], oldparentId, insertdata);
        removeBookmarkFromBackend(insertdata).then(async (check) => {
            isFresh = isFresh && check;
        });
        refreshDataOptionsToBackend().then(async (check) => {
            if (isFresh)
                browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            isFresh = isFresh && check;
            bookmarkDataFilter = [];
            await filterBookmark(data[0]);
            sendResponse(isFresh);
            isFresh = false;
        });
        return true;
    }
    // for popup.js
    else if (message.action === "getFolderData") {
        if (!pendingFolderData) {
            sendResponse({ action: "getFolderData", isEditFolderOpen: isEditFolderOpen, pendingFolderId: null });
        } else {
            sendResponse({ action: "getFolderData", isEditFolderOpen: isEditFolderOpen, pendingFolderId: { id: pendingFolderData.id, type: pendingFolderData.type, title: pendingFolderData.title } });
        }
        isEditFolderOpen = false;
    } else if (message.action === "getSubFolderData") {
        if (!pendingFolderData) {
            sendResponse({ action: "getSubFolderData", isAddsubFolderOpen: isAddsubFolderOpen, pendingFolderId: null });
        } else {
            sendResponse({ action: "getSubFolderData", isAddsubFolderOpen: isAddsubFolderOpen, pendingFolderId: { id: pendingFolderData.id, type: pendingFolderData.type, title: pendingFolderData.title } });
        }
        isAddsubFolderOpen = false;
    } else if (message.action === "getBookmarkData") {
        if (!pendingFolderData) {
            sendResponse({ action: "getBookmarkData", isAddBookmarkOpen: isAddBookmarkOpen, pendingFolderId: null });
        } else {
            sendResponse({ action: "getBookmarkData", isAddBookmarkOpen: isAddBookmarkOpen, pendingFolderId: { id: pendingFolderData.id, type: pendingFolderData.type, title: pendingFolderData.title } });
        }
        isAddBookmarkOpen = false;
    } else if (message.action === "getEditBookmarkData") {
        if (!pendingBookmarkData) {
            sendResponse({ action: "getEditBookmarkData", isEditBookmarkOpen: isEditBookmarkOpen, pendingBookmarkId: null });
        } else {
            sendResponse({ action: "getEditBookmarkData", isEditBookmarkOpen: isEditBookmarkOpen, pendingBookmarkId: { oldparentId: pendingBookmarkData.parentId, url: pendingBookmarkData.url, id: pendingBookmarkData.id, type: pendingBookmarkData.type, title: pendingBookmarkData.title } });
        }
        isEditBookmarkOpen = false;
    } else if (message.action === "getFolderSelection") {
        sendResponse(options);
    } else if (message.action === "searchKey") {
        sendSearch(message.message).then(async (result) => {
            const filteredSearchOption = bookSearchFilter(result, message.message);
            sendResponse({ action: "searchKey", status: "Succeed", data: filteredSearchOption });
        });

        return true;
    } else if (message.action === "searchTitle") {
        const result = bookTitleSearchFilter(message.message);
        sendResponse({ action: "searchTitle", status: "Succeed", data: result });
    }
});

