chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs.length === 0) {
        document.getElementById('status').innerText = "Error: No active tab found.";
        return;
    }
    const activeTab = tabs[0];
    console.log("Popup: Attempting to message tab:", activeTab.id, activeTab.url);

    chrome.tabs.sendMessage(activeTab.id, { action: "start" }, (response) => {
        if (chrome.runtime.lastError) {
            const errMsg = chrome.runtime.lastError.message;
            document.getElementById('status').innerText = `Error: ${errMsg}. Please refresh the page.`;
            console.error("Popup SendMessage Error:", errMsg);
            console.log("Popup Current Tab Info:", activeTab);
        }
    });
});

document.getElementById('stopBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "stop" });
    });
});

document.getElementById('downloadBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: "download" });
    });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "updateStatus") {
        document.getElementById('status').innerText = request.message;
        if (request.count > 0) {
            document.getElementById('downloadBtn').disabled = false;
        }
    }
});
