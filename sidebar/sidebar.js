const profileButton = document.getElementById('profileButton');
const profileBox = document.getElementById('profileBox');
const logoutButton = document.getElementById('logout-button');
const searchKeyword = document.getElementById('search-keyword');
const searchBookmarkList = document.getElementById('search-bookmark-list');
searchBookmarkList.classList.add('tree');

let text = "Oculissima";
let index = 0;
const speed = 300;
const speedStay = 5000;

function typeWriter() {
    if (index < text.length) {
        document.getElementById("typed-text").textContent += text.charAt(index);
        index++;
        setTimeout(typeWriter, speed);
    } else {
        setTimeout(() => {
            document.getElementById("typed-text").textContent = "";
            index = 0;
            typeWriter();
        }, speedStay);
    }
}

typeWriter();

profileButton.addEventListener('click', () => {
    profileBox.classList.toggle('hide');
});

logoutButton.addEventListener('click', () => {
    browser.browserAction.openPopup();
    browser.runtime.sendMessage({
        action: "logout"
    }, () => { });
    usernameLabel.textContent = "User";
    markTree.textContent = '';
});


let timeOutId;
let searchTitleTimeoutId;
let count = 0;
const delay = 400;

function askforSearchData(dataSearch) {
    searchBookmarkList.innerHTML = '';
    if (dataSearch) {
        dataSearch.forEach(node => searchBookmarkList.appendChild(nodeCreate(node)));
    }
}

searchKeyword.addEventListener('input', () => {
    clearTimeout(timeOutId);
    clearTimeout(searchTitleTimeoutId);
    const keyword = String(searchKeyword.value || '');
    markTree.style.display = "none";
    searchBookmarkList.style.display = "block";
    if (!keyword) {
        markTree.style.display = "block";
        searchBookmarkList.innerHTML = '';
        searchBookmarkList.style.display = "none";
        return;
    }
    searchTitleTimeoutId = setTimeout(() => {
        try {
            browser.runtime.sendMessage({ action: "searchTitle", message: keyword }, (response) => {
                if (response.action === "searchTitle" && response.status === "Succeed") {
                    askforSearchData(response.data);
                    timeOutId = setTimeout(async () => {
                        try {
                            browser.runtime.sendMessage({ action: "searchKey", message: keyword }, async (response) => {
                                if (response.action === "searchKey" && response.status === "Succeed") {
                                    const data = response.data;
                                    askforSearchData(data);
                                } else {
                                    console.log("message");
                                }
                            });
                        } catch (err) {
                            console.error('搜索出错:', err);
                        }
                    }, delay);
                } else {
                    console.log("searchTitle failed:", response);
                }
            });
        } catch (err) {
            console.error('searchTitle 出错:', err);
        }
    }, 300);
});
