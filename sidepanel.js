
document.getElementById('startBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) {
            document.getElementById('status').innerText = "Error: No active tab found.";
            return;
        }
        const activeTab = tabs[0];
        console.log("Attempting to message tab:", activeTab.id, activeTab.url);

        chrome.tabs.sendMessage(activeTab.id, { action: "start" }, (response) => {
            if (chrome.runtime.lastError) {
                const errMsg = chrome.runtime.lastError.message;
                document.getElementById('status').innerText = `Error: ${errMsg}. Please ensure you are on coze.cn/store and the page is refreshed.`;
                console.error("SendMessage Error:", errMsg);
                console.log("Current Tab Info:", activeTab);
            }
        });
    });
});

document.getElementById('stopBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) return;
        chrome.tabs.sendMessage(tabs[0].id, { action: "stop" });
    });
});

document.getElementById('downloadBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) return;
        chrome.tabs.sendMessage(tabs[0].id, { action: "download" });
    });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "updateStatus") {
        document.getElementById('status').innerText = request.message;
        if (request.count > 0) {
            document.getElementById('downloadBtn').disabled = false;
        }

        // Update live preview if there is new data content
        if (request.lastItem) {
            const list = document.getElementById('previewList');
            const itemDiv = document.createElement('div');
            itemDiv.className = 'data-item';
            itemDiv.innerHTML = `
                <div class="data-title">${request.lastItem.name}</div>
                <div class="data-desc">${request.lastItem.description.substring(0, 50)}...</div>
            `;
            list.prepend(itemDiv); // Add to top
        }
    }
});
