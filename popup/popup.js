const loginPage = document.getElementById('login-container');
const unlockPage = document.getElementById('unlock-container');
const registerPage = document.getElementById('register-container');
const addPage = document.getElementById('add-container');
const addFolderPage = document.getElementById('add-folder-container');
const addBookmarkPage = document.getElementById('add-bookmark-container');

const editFolderPage = document.getElementById('edit-folder-container');
const editBookmarkPage = document.getElementById('edit-bookmark-container');

let pendingFolderId = null;
let pendingBookmarkId = null;

const editFolderSaveButton = document.getElementById('save-button-edit-folder');
const addsubFolderSaveButton = document.getElementById('save-button-add-folder');
const addBookmarkSaveButton = document.getElementById('save-button-add-bookmark');
const editBookmarkSaveButton = document.getElementById('save-button-edit-bookmark');
const addSaveButton = document.getElementById('save-button-add');
const registerSendCodeButton = document.getElementById('register-email-send');

let secondCount = 0;
const secondMax = 60;
const secondDelay = 1000;

function countSendCode() {
    if (secondCount < secondMax) {
        const secondStr = (secondMax - secondCount).toString() + "s";
        registerSendCodeButton.textContent = secondStr;
        registerSendCodeButton.disabled = true;
        registerSendCodeButton.style.backgroundColor = "#cccccc";
        secondCount++;
        setTimeout(countSendCode, secondDelay);
    } else {
        registerSendCodeButton.disabled = false;
        registerSendCodeButton.style.backgroundColor = "";
        registerSendCodeButton.textContent = "Send Code";
    }
}

// register Send Code
registerSendCodeButton.addEventListener('click', () => {
    const email = document.getElementById('reg-email').value;
    if (!email) {
        alert("Please fill the blank!");
        return;
    }

    browser.runtime.sendMessage({ action: 'verifyEmail', email }, (response) => {
        if (browser.runtime.lastError) {
            console.error('Error:', browser.runtime.lastError);
            return;
        }
        if (response.action === 'verifyEmail') {
            if (response.status === "Succeed") {
                secondCount = 0;
                countSendCode();
            } else {
                alert(response.status);
            }
        } else {
            alert("Failed");
        }
    });
});

// test
browser.runtime.sendMessage({ action: "firstLoad" }, (response) => {
    if (response.action === "firstLoad" && response.status === "Succeed") {
        browser.runtime.sendMessage({ action: "getFolderData" }, (folderResponse) => {
            if (folderResponse && folderResponse.isEditFolderOpen) {
                pendingFolderId = folderResponse.pendingFolderId;
                var selectElement = document.getElementById('select-folder-edit');
                var options = [];
                browser.runtime.sendMessage({ action: "getFolderSelection" }, (response) => {
                    if (response) {
                        options = response;
                    }

                    options.forEach(opt => {
                        if (opt.parentId === '' || opt.parentId == null) {
                            console.warn("Invalid parentId found:", opt);
                        }
                    });
                    const groupMap = {};
                    options.forEach(opt => {
                        if (opt.parentId != null && !groupMap[opt.parentId]) {
                            groupMap[opt.parentId] = opt.parentTitle || `Group ${opt.parentId}`;
                        }
                    });

                    const selectize = $(selectElement).selectize({
                        options: options,
                        optionGroupRegister: function (optgroup) {
                            const example = options.find(opt => opt.parentId === optgroup);
                            const label = example ? example.parentTitle : groupMap[optgroup] || `Unknown Group (${optgroup})`;

                            return {
                                label: label,
                                [this.settings.optgroupValueField]: optgroup
                            };
                        },
                        optgroupField: 'parentId',
                        labelField: 'title',
                        valueField: 'id',
                        searchField: ['title'],
                        sortField: 'title'
                    })[0].selectize;

                    if (!pendingFolderId) return;
                    let targetOption = options.find(o => o.id === pendingFolderId.id && o.type === pendingFolderId.type);
                    if (targetOption) {
                        selectize.setValue(targetOption.parentId);
                    } else {
                        selectize.setValue(options[0]?.id);
                    }

                    browser.tabs.query({ active: true, currentWindow: true })
                        .then((tabs) => {
                            if (tabs[0]) {
                                document.getElementById("save-name-edit-folder").value = pendingFolderId.title;
                            }
                        })
                        .catch((err) => {
                            console.error("获取标题失败:", err);
                            document.getElementById("save-name-edit-folder").value = "default";
                        });

                    editFolderSaveButton.addEventListener('click', () => {
                        let selected = selectize.options[selectize.getValue()];
                        let newparentId = selected ? selected.id : undefined;
                        let newparentTitle = selected ? selected.title : undefined;
                        let newTitle = document.getElementById('save-name-edit-folder').value;
                        let oldparentId = targetOption.parentId;

                        browser.runtime.sendMessage({ action: "editFolderSave", id: targetOption.id, type: targetOption.type, newparentId: newparentId, newTitle: newTitle, oldparentId: oldparentId, newparentTitle: newparentTitle }, (response) => {
                            if (response) {
                                alert("Succeed");
                                window.close();
                            } else {
                                alert("Failed");
                            }
                        });
                    })
                });
                openEditFolder();
            } else {
                browser.runtime.sendMessage({ action: "getSubFolderData" }, (subFolderResponse) => {
                    if (subFolderResponse && subFolderResponse.isAddsubFolderOpen) {
                        pendingFolderId = subFolderResponse.pendingFolderId;
                        openAddsubFolder();

                        var selectElement = document.getElementById('select-add-folder');
                        var options = [];
                        browser.runtime.sendMessage({ action: "getFolderSelection" }, (response) => {
                            if (response) {
                                options = response;
                            }

                            options.forEach(opt => {
                                if (opt.parentId === '' || opt.parentId == null) {
                                    console.warn("Invalid parentId found:", opt);
                                }
                            });
                            const groupMap = {};
                            options.forEach(opt => {
                                if (opt.parentId != null && !groupMap[opt.parentId]) {
                                    groupMap[opt.parentId] = opt.parentTitle || `Group ${opt.parentId}`;
                                }
                            });

                            const selectize = $(selectElement).selectize({
                                options: options,
                                optionGroupRegister: function (optgroup) {
                                    const example = options.find(opt => opt.parentId === optgroup);
                                    const label = example ? example.parentTitle : groupMap[optgroup] || `Unknown Group (${optgroup})`;

                                    return {
                                        label: label,
                                        [this.settings.optgroupValueField]: optgroup
                                    };
                                },
                                optgroupField: 'parentId',
                                labelField: 'title',
                                valueField: 'id',
                                searchField: ['title'],
                                sortField: 'title'
                            })[0].selectize;

                            if (!pendingFolderId) return;
                            let targetOption = options.find(o => o.id === pendingFolderId.id && o.type === pendingFolderId.type);
                            if (targetOption) {
                                selectize.setValue(targetOption.id);
                            } else {
                                selectize.setValue(options[0]?.id);
                            }

                            addsubFolderSaveButton.addEventListener('click', () => {
                                let selected = selectize.options[selectize.getValue()];
                                let newparentId = selected ? selected.id : undefined;
                                let newparentTitle = selected ? selected.title : undefined;
                                let newTitle = document.getElementById('save-name-add-folder').value;


                                browser.runtime.sendMessage({ action: "addsubFolderSave", type: targetOption.type, newparentId: newparentId, newTitle: newTitle, newparentTitle: newparentTitle }, (response) => {
                                    if (response) {
                                        alert("Succeed");
                                        window.close();
                                    } else {
                                        alert("Failed");
                                    }
                                });
                            })
                        });
                    } else {
                        browser.runtime.sendMessage({ action: "getBookmarkData" }, (bookmarkResponse) => {
                            if (bookmarkResponse && bookmarkResponse.isAddBookmarkOpen) {
                                pendingFolderId = bookmarkResponse.pendingFolderId;
                                var selectElement = document.getElementById('select-add-bookmark-folder');
                                var options = [];
                                browser.runtime.sendMessage({ action: "getFolderSelection" }, (response) => {
                                    if (response) {
                                        options = response;
                                    }

                                    options.forEach(opt => {
                                        if (opt.parentId === '' || opt.parentId == null) {
                                            console.warn("Invalid parentId found:", opt);
                                        }
                                    });
                                    const groupMap = {};
                                    options.forEach(opt => {
                                        if (opt.parentId != null && !groupMap[opt.parentId]) {
                                            groupMap[opt.parentId] = opt.parentTitle || `Group ${opt.parentId}`;
                                        }
                                    });

                                    const selectize = $(selectElement).selectize({
                                        options: options,
                                        optionGroupRegister: function (optgroup) {
                                            const example = options.find(opt => opt.parentId === optgroup);
                                            const label = example ? example.parentTitle : groupMap[optgroup] || `Unknown Group (${optgroup})`;

                                            return {
                                                label: label,
                                                [this.settings.optgroupValueField]: optgroup
                                            };
                                        },
                                        optgroupField: 'parentId',
                                        labelField: 'title',
                                        valueField: 'id',
                                        searchField: ['title'],
                                        sortField: 'title'
                                    })[0].selectize;

                                    if (!pendingFolderId) return;
                                    let targetOption = options.find(o => o.id === pendingFolderId.id && o.type === pendingFolderId.type);
                                    if (targetOption) {
                                        selectize.setValue(targetOption.id);
                                    } else {
                                        selectize.setValue(options[0]?.id);
                                    }

                                    addBookmarkSaveButton.addEventListener('click', () => {
                                        let selected = selectize.options[selectize.getValue()];
                                        let newparentId = selected ? selected.id : undefined;
                                        let newTitle = document.getElementById('save-name-add-bookmark').value;
                                        let newUrl = document.getElementById('save-url-add-bookmark').value;

                                        browser.runtime.sendMessage({ action: "addBookmarkSave", type: targetOption.type, newparentId: newparentId, newTitle: newTitle, newUrl: newUrl }, (response) => {
                                            if (response) {
                                                alert("Succeed");
                                                window.close();
                                            } else {
                                                alert("Failed");
                                            }
                                        });
                                    })
                                });
                                openAddBookmark();
                            } else {
                                browser.runtime.sendMessage({ action: "getEditBookmarkData" }, (editBookmarkResponse) => {
                                    if (editBookmarkResponse && editBookmarkResponse.isEditBookmarkOpen) {
                                        pendingBookmarkId = editBookmarkResponse.pendingBookmarkId;
                                        var selectElement = document.getElementById('select-bookmark-edit');
                                        var options = [];
                                        browser.runtime.sendMessage({ action: "getFolderSelection" }, (response) => {
                                            if (response) {
                                                options = response;
                                            }

                                            options.forEach(opt => {
                                                if (opt.parentId === '' || opt.parentId == null) {
                                                    console.warn("Invalid parentId found:", opt);
                                                }
                                            });
                                            const groupMap = {};
                                            options.forEach(opt => {
                                                if (opt.parentId != null && !groupMap[opt.parentId]) {
                                                    groupMap[opt.parentId] = opt.parentTitle || `Group ${opt.parentId}`;
                                                }
                                            });

                                            const selectize = $(selectElement).selectize({
                                                options: options,
                                                optionGroupRegister: function (optgroup) {
                                                    const example = options.find(opt => opt.parentId === optgroup);
                                                    const label = example ? example.parentTitle : groupMap[optgroup] || `Unknown Group (${optgroup})`;

                                                    return {
                                                        label: label,
                                                        [this.settings.optgroupValueField]: optgroup
                                                    };
                                                },
                                                optgroupField: 'parentId',
                                                labelField: 'title',
                                                valueField: 'id',
                                                searchField: ['title'],
                                                sortField: 'title'
                                            })[0].selectize;

                                            if (!pendingBookmarkId) return;
                                            let targetOption = options.find(o => o.id === pendingBookmarkId.oldparentId && o.type === "folder");
                                            if (targetOption) {
                                                selectize.setValue(targetOption.id);
                                            } else {
                                                selectize.setValue(options[0]?.id);
                                            }

                                            document.getElementById('save-name-edit-bookmark').value = pendingBookmarkId.title;


                                            editBookmarkSaveButton.addEventListener('click', () => {
                                                let selected = selectize.options[selectize.getValue()];
                                                let newparentId = selected ? selected.id : undefined;
                                                let newTitle = document.getElementById('save-name-edit-bookmark').value;
                                                let newUrl = pendingBookmarkId.url;
                                                let id = pendingBookmarkId.id;
                                                let oldparentId = pendingBookmarkId.oldparentId;


                                                browser.runtime.sendMessage({ action: "editBookmarkSave", id: id, type: targetOption.type, newparentId: newparentId, newTitle: newTitle, newUrl: newUrl, oldparentId: oldparentId }, (response) => {
                                                    if (response) {
                                                        alert("Succeed");
                                                        window.close();
                                                    } else {
                                                        alert("Failed");
                                                    }
                                                });
                                            })
                                        });
                                        openEditBookmark();
                                    } else {
                                        browser.runtime.sendMessage({ action: "getlogout" }, (response) => {
                                            if (response && response.isLogoutOpen) {
                                                openLogin();
                                            }
                                            else {
                                                openAdd();
                                            }
                                        })

                                    }
                                });
                            }
                        });
                    }
                });
            }
        });
    } else if (response.action === "firstLoad" && response.status === "Locked") {
        openUnlock();
    } else if (response.action === "firstLoad" && response.status === "Failed") {
        openLogin();
    }
});

// for edit operations
// for edit folder
// browser.runtime.sendMessage({ action: "getFolderData" }, (response) => {
//     if (response) {
//         if (response.action == "getFolderData" && response.isEditFolderOpen) {
//             pendingFolderId = response.pendingFolderId;
//             openEditFolder();
//         }
//     }
// });

// // for add new folder operation
// browser.runtime.sendMessage({ action: "getSubFolderData" }, (response) => {
//     if (response) {
//         if (response.action == "getSubFolderData" && response.isAddsubFolderOpen) {
//             pendingFolderId = response.pendingFolderId;
//             openAddsubFolder();
//         }
//     }
// });

// // for add new bookmark operation
// browser.runtime.sendMessage({ action: "getBookmarkData" }, (response) => {
//     if (response) {
//         if (response.action == "getBookmarkData" && response.isAddBookmarkOpen) {
//             pendingFolderId = response.pendingFolderId;
//             openAddBookmark();
//         }
//     }
// });

// // for edit exist bookmark operation
// browser.runtime.sendMessage({ action: "getEditBookmarkData" }, (response) => {
//     if (response) {
//         if (response.action == "getEditBookmarkData" && response.isEditBookmarkOpen) {
//             pendingBookmarkId = response.pendingBookmarkId;
//             openEditBookmark();
//         }
//     }
// });

function openLogin() {
    loginPage.style.display = 'flex';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}

function openRegister() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'flex';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}
function openAdd() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'flex';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}
function openEditFolder() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'flex';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}
function openAddsubFolder() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'flex';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}
function openEditBookmark() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'flex';
}
function openAddBookmark() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'none';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'flex';
    editBookmarkPage.style.display = 'none';
}
function openUnlock() {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    unlockPage.style.display = 'flex';
    addPage.style.display = 'none';
    editFolderPage.style.display = 'none';
    addFolderPage.style.display = 'none';
    addBookmarkPage.style.display = 'none';
    editBookmarkPage.style.display = 'none';
}

// click unlock page
document.getElementById('unlock').addEventListener('click', () => {
    const primaryKey = document.getElementById('password-unlock').value;
    if (!primaryKey) {
        alert("Cannot be empty!");
        return;
    }
    browser.runtime.sendMessage({ action: "unlock", primaryKey }, (repsonse) => {
        if (repsonse.action === "unlock" && repsonse.status === "Succeed") {
            browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            openAdd();
        } else if (repsonse.action === "unlock" && repsonse.status === "tryAgain") {
            alert("Try Again!");
            openUnlock();
        } else {
            alert("Login first");
            openLogin();
        }
    })
});

document.getElementById('login').addEventListener('click', () => {
    const email = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
        alert("Email or Password cannot be empty!");
        return;
    }

    browser.runtime.sendMessage({ action: 'doLogin', email, password }, response => {
        if (browser.runtime.lastError) {
            console.error('Error:', browser.runtime.lastError);
            return;
        }
        if (response.action === 'doLogin' && response.status === 'Succeed') {
            browser.runtime.sendMessage({ action: "refreshSidebar" }, () => { });
            openAdd();
            alert("Succeed");
        } else {
            alert("Failed");
            openLogin();
        }
    });
});

// register button
document.getElementById('submit-register').addEventListener('click', () => {
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    const verifyCode = document.getElementById('reg-email-verifycode').value;

    if (!username || !email || !password || !confirmPassword || !verifyCode) {
        alert("Please fill the blank!");
        return;
    }

    if (password !== confirmPassword) {
        alert("Check Your Password!");
        return;
    }

    browser.runtime.sendMessage({ action: 'doRegister', username, email, password, verifyCode }, (response) => {
        if (browser.runtime.lastError) {
            console.error('Error:', browser.runtime.lastError);
            return;
        }
        if (response.action === 'doRegister') {
            alert(response.status);
            openLogin();
        } else {
            alert("Failed");
            openRegister();
        }
    });
});

function back2add() {
    document.getElementById('add-container').style.display = 'flex';
}
function returnFadd() {
    document.getElementById('add-container').style.display = 'none';
}

document.getElementById('register').addEventListener('click', () => {
    openRegister();
});

document.getElementById('back-to-login').addEventListener('click', () => {
    openLogin();
});

document.getElementById('back-to-login-unlock').addEventListener('click', () => {
    openLogin();
});
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('.close-popup').forEach(btn => {
        btn.addEventListener('click', () => {
            window.close();
        });
    });
});

document.addEventListener('DOMContentLoaded', function () {
    var selectElement = document.getElementById('select-console');
    var options = [];
    browser.runtime.sendMessage({ action: "getFolderSelection" }, (response) => {
        if (response) {
            options = response;
        }
        const selectize = $(selectElement).selectize({
            options: options,
            optionGroupRegister: function (optgroup) {
                const example = options.find(opt => opt.parentId === optgroup);
                const label = example ? example.parentTitle : optgroup;

                var group = {
                    label: label
                };

                group[this.settings.optgroupValueField] = optgroup;
                return group;
            },
            items: [options[0]?.id],
            valueField: 'id',
            optgroupField: 'parentId',
            labelField: 'title',
            searchField: ['title'],
            sortField: 'title'
        })[0].selectize;

        browser.tabs.query({ active: true, currentWindow: true })
            .then((tabs) => {
                if (tabs[0]) {
                    document.getElementById("save-name").value = tabs[0].title;
                    document.getElementById("save-url").value = tabs[0].url;
                }
            })
            .catch((err) => {
                console.error("获取标签页信息失败:", err);
                document.getElementById("save-name").value = "default";
                document.getElementById("save-url").value = "www.example.com";
            });

        addSaveButton.addEventListener('click', () => {
            let selected = selectize.options[selectize.getValue()];
            let newparentId = selected ? selected.id : undefined;
            let newTitle = document.getElementById('save-name').value;
            let newUrl = document.getElementById('save-url').value;
            let type = "bookmark";


            browser.runtime.sendMessage({
                action: "addBookmarkTab",
                data: JSON.parse(JSON.stringify(selected))
            }, () => {
                browser.runtime.sendMessage({ action: "addBookmarkSave", type: type, newparentId: newparentId, newTitle: newTitle, newUrl: newUrl }, (response) => {
                    if (response) {
                        alert("Succeed");
                        window.close();
                    } else {
                        alert("Failed");
                    }
                });
            });


        });
    });
});
