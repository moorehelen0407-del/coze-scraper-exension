
console.log("Coze Scraper content script loaded!");
let isScraping = false;
let scrapedData = [];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "start") {
        if (!isScraping) {
            isScraping = true;
            scrapeLoop();
            sendResponse({ status: "started" });
        } else {
            sendResponse({ status: "already_running" });
        }
    } else if (request.action === "stop") {
        isScraping = false;
        console.log("Scraping stopped.");
        sendResponse({ status: "stopped" });
    } else if (request.action === "download") {
        downloadCSV();
        sendResponse({ status: "downloading" });
    }
    return true; // Keep channel open for async if needed
});

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getElementText(root, selector) {
    const el = root.querySelector(selector);
    return el ? el.innerText.trim() : "";
}

function getElementSrc(root, selector) {
    const el = root.querySelector(selector);
    return el ? el.src : "";
}

function downloadCSV() {
    if (scrapedData.length === 0) {
        alert("No data to download");
        return;
    }

    // Get headers from first object
    const headers = Object.keys(scrapedData[0]);
    const csvContent = [
        headers.join(','), // Header row
        ...scrapedData.map(row =>
            headers.map(fieldName => {
                let cellData = row[fieldName] || '';
                // Escape quotes and wrap in quotes for CSV format
                return `"${String(cellData).replace(/"/g, '""')}"`;
            }).join(',')
        )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "coze_skills.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function scrapeLoop() {
    console.log("Starting Virtual List Scraping (v4)...");
    let processedKeys = new Set();
    let stepsWithoutNew = 0;
    const MAX_STEPS_WITHOUT_NEW = 10;

    while (isScraping) {
        const grid = document.querySelector('div[data-state="active"][role="tabpanel"] .grid');
        const container = findScrollableParent(grid) || window;

        // Pick up all items that LOOK like cards. Virtual list may have wrappers.
        const items = Array.from(document.querySelectorAll('div[data-state="active"][role="tabpanel"] .grid .group.cursor-pointer, div[role="tabpanel"] .grid > div > div.group'));
        let foundNewInStep = false;

        console.log(`Scanning step: ${items.length} cards in DOM.`);

        for (let item of items) {
            if (!isScraping) break;

            const titleEl = item.querySelector('span.text-text-1.text-base.font-medium.truncate') ||
                item.querySelector('.line-clamp-1') ||
                item.querySelector('.font-medium');

            const tempKey = titleEl ? titleEl.innerText.trim() : null;
            if (!tempKey || processedKeys.has(tempKey)) continue;

            console.log("Attempting to scrape:", tempKey);

            // 1. Scroll and wait for stabilization
            item.scrollIntoView({ behavior: 'auto', block: 'center' });
            await sleep(300);

            // 2. Robust Click with Retries
            let dialogOpened = false;
            for (let attempt = 1; attempt <= 3; attempt++) {
                simulateClick(item);
                const dialog = await waitForElement('div[role="dialog"][data-state="open"]', 3000); // Increased from 2000
                if (dialog) {
                    dialogOpened = true;
                    await waitForDialogContent(dialog, 5000);
                    const data = extractDataFromDialog(dialog);

                    const finalKey = `${data.name}-${data.developer}`;
                    if (!processedKeys.has(finalKey)) {
                        scrapedData.push(data);
                        processedKeys.add(tempKey);
                        processedKeys.add(finalKey);
                        foundNewInStep = true;
                        stepsWithoutNew = 0;

                        console.log(`[${scrapedData.length}] Scraped: ${data.name}`);

                        chrome.runtime.sendMessage({
                            action: "updateStatus",
                            message: `Scraped ${scrapedData.length} items`,
                            count: scrapedData.length,
                            lastItem: data
                        });
                    } else {
                        processedKeys.add(tempKey);
                    }

                    // Close dialog
                    const closeBtn = dialog.querySelector('button[data-slot="dialog-close"]');
                    if (closeBtn) {
                        closeBtn.click();
                        await waitForDialogClose();
                    } else {
                        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
                        await sleep(500);
                    }
                    break; // Success, exit retry loop
                } else {
                    console.log(`Retry opening dialog (${attempt}/3) for: ${tempKey}`);
                    await sleep(500);
                }
            }

            if (!dialogOpened) {
                console.log("Skipping item (dialog failed to open after 3 attempts):", tempKey);
                processedKeys.add(tempKey);
            }

            await sleep(400); // Cool down after each card
        }

        // Scroll step
        const scrollAmount = 700;
        if (container === window) window.scrollBy(0, scrollAmount);
        else container.scrollBy(0, scrollAmount);

        if (!foundNewInStep) {
            stepsWithoutNew++;
            console.log(`Scroll step ${stepsWithoutNew}/${MAX_STEPS_WITHOUT_NEW}: No new items.`);
            // Aggressive scroll if stuck
            if (stepsWithoutNew > 4) {
                if (container === window) window.scrollBy(0, 1500);
                else container.scrollBy(0, 1500);
            }
        }

        if (stepsWithoutNew >= MAX_STEPS_WITHOUT_NEW) break;
        await sleep(1000);
    }

    isScraping = false;
    chrome.runtime.sendMessage({ action: "updateStatus", message: `Scraping finished. Total: ${scrapedData.length}`, count: scrapedData.length });
}

function simulateClick(element) {
    const props = {
        view: window,
        bubbles: true,
        cancelable: true,
        buttons: 1
    };
    // Coze/React might listen for various pointer/mouse events
    // Dispatch mousemove first to simulate a more natural user interaction
    element.dispatchEvent(new MouseEvent('mousemove', props));
    element.dispatchEvent(new PointerEvent('pointerdown', props));
    element.dispatchEvent(new MouseEvent('mousedown', props));
    element.dispatchEvent(new PointerEvent('pointerup', props));
    element.dispatchEvent(new MouseEvent('mouseup', props));
    element.dispatchEvent(new MouseEvent('click', props));
}

function waitForElement(selector, timeout) {
    return new Promise((resolve) => {
        if (document.querySelector(selector)) {
            return resolve(document.querySelector(selector));
        }

        const observer = new MutationObserver((mutations) => {
            if (document.querySelector(selector)) {
                observer.disconnect();
                resolve(document.querySelector(selector));
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        if (timeout) {
            setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeout);
        }
    });
}

function findScrollableParent(node) {
    if (!node || node === document.body || node === document.documentElement) return null;
    if (node.scrollHeight > node.clientHeight + 10) {
        const style = window.getComputedStyle(node);
        if (style.overflowY !== 'visible' && style.overflowY !== 'hidden') {
            return node;
        }
    }
    return findScrollableParent(node.parentNode);
}

function waitForDialogContent(dialog, timeout) {
    return new Promise((resolve) => {
        const check = () => {
            const name = dialog.querySelector('div.text-\\[20px\\].font-medium') || dialog.querySelector('div.font-medium.text-lg');
            if (name && name.innerText.trim()) {
                resolve();
                return true;
            }
            return false;
        };

        if (check()) return;

        const observer = new MutationObserver(() => {
            if (check()) observer.disconnect();
        });

        observer.observe(dialog, { childList: true, subtree: true, characterData: true });

        setTimeout(() => {
            observer.disconnect();
            resolve();
        }, timeout);
    });
}

function waitForDialogClose() {
    return new Promise((resolve) => {
        const dialog = document.querySelector('div[role="dialog"][data-state="open"]');
        if (!dialog) {
            return resolve();
        }

        const observer = new MutationObserver((mutations) => {
            if (!document.querySelector('div[role="dialog"][data-state="open"]')) {
                observer.disconnect();
                resolve();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true // Check for attribute changes (popup might just lose data-state="open")
        });

        setTimeout(() => {
            observer.disconnect();
            resolve();
        }, 3000); // Timeout for closing
    });
}

function extractDataFromDialog(dialog) {
    // Helper to find text based on label
    const getTextByLabel = (labelText) => {
        const labels = Array.from(dialog.querySelectorAll('.text-xs.text-text-3'));
        const labelEl = labels.find(el => el.innerText.trim() === labelText);
        if (labelEl && labelEl.previousElementSibling) {
            return labelEl.previousElementSibling.innerText.trim();
        }
        return "";
    };

    // Use a more robust way to select the name if the exact class selector fails
    // div.text-[20px].font-medium -> brackets need escaping: div.text-\[20px\].font-medium
    const getName = () => {
        let el = dialog.querySelector('div.text-\\[20px\\].font-medium');
        if (!el || !el.innerText.trim()) el = dialog.querySelector('div.font-medium.text-lg');
        if (!el || !el.innerText.trim()) el = dialog.querySelector('.flex.flex-col.items-center .font-medium');
        if (!el || !el.innerText.trim()) el = dialog.querySelector('h2');
        return (el && el.innerText.trim()) ? el.innerText.trim() : "Unknown Name";
    };

    return {
        name: getName(),
        // Description follows the title in the flex column
        description: getElementText(dialog, '.flex.flex-col.items-center > .text-text-3.text-sm') || getElementText(dialog, '.text-text-3.text-sm'),

        iconUrl: getElementSrc(dialog, 'img[alt="Large"]') || getElementSrc(dialog, 'img'),

        category: getTextByLabel('分类'),
        developer: getTextByLabel('开发者'),
        version: getTextByLabel('版本'),
        userCount: getTextByLabel('用户'),
        openSource: getTextByLabel('是否开源'),

        // Detailed content HTML - Try specific class first, then generic html class
        detailHtml: (dialog.querySelector('.html.content-kj82c8') || dialog.querySelector('div.html')) ? (dialog.querySelector('.html.content-kj82c8') || dialog.querySelector('div.html')).innerHTML : "",

        // Example images
        exampleImages: Array.from(dialog.querySelectorAll('div.grid.grid-cols-3 img')).map(img => img.src).join('; ')
    };
}
