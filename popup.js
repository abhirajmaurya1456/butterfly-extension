// ========================================
// 1. DEFAULT SETTINGS
// ========================================

const defaultSettings = {
    enabled: true,
    opacity: 85,
    size: 120,
    speed: "normal",
    selectedButterflyIds: getDefaultSelectedButterflyIds()
};

// ========================================
// 2. DOM ELEMENTS
// ========================================

const enabledInput = document.getElementById("enabled");
const opacityInput = document.getElementById("opacity");
const sizeInput = document.getElementById("size");
const speedInput = document.getElementById("speed");

const opacityValue = document.getElementById("opacityValue");
const sizeValue = document.getElementById("sizeValue");

const butterflyGrid = document.getElementById("butterflyGrid");
const selectedCount = document.getElementById("selectedCount");
const selectionMessage = document.getElementById("selectionMessage");

const selectAllButton = document.getElementById("selectAll");
const resetSelectionButton = document.getElementById("resetSelection");

// Current selected butterfly IDs.
let selectedButterflyIds = [...defaultSettings.selectedButterflyIds];

// ========================================
// 3. SETTINGS VALIDATION
// ========================================

function sanitizeSettings(settings) {
    const validSpeeds = ["slow", "normal", "fast"];
    const validIds = new Set(
        butterflyCollection.map(butterfly => butterfly.id)
    );

    const savedIds = Array.isArray(settings.selectedButterflyIds)
        ? settings.selectedButterflyIds
        : defaultSettings.selectedButterflyIds;

    return {
        enabled:
            typeof settings.enabled === "boolean"
                ? settings.enabled
                : defaultSettings.enabled,

        opacity:
            Number.isFinite(Number(settings.opacity))
                ? Math.min(100, Math.max(20, Number(settings.opacity)))
                : defaultSettings.opacity,

        size:
            Number.isFinite(Number(settings.size))
                ? Math.min(200, Math.max(60, Number(settings.size)))
                : defaultSettings.size,

        speed:
            validSpeeds.includes(settings.speed)
                ? settings.speed
                : defaultSettings.speed,

        selectedButterflyIds: [...new Set(savedIds)].filter(
            id => validIds.has(id)
        )
    };
}

// ========================================
// 4. UPDATE DISPLAY LABELS
// ========================================

function updateLabels() {
    opacityValue.textContent = `${opacityInput.value}%`;
    sizeValue.textContent = `${sizeInput.value} px`;
}

// ========================================
// 5. RENDER BUTTERFLY COLLECTION
// ========================================

function renderButterflyCollection() {
    butterflyGrid.replaceChildren();

    butterflyCollection.forEach(butterfly => {
        const card = document.createElement("label");
        card.className = "butterfly-card";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = butterfly.id;
        checkbox.checked = selectedButterflyIds.includes(butterfly.id);
        checkbox.setAttribute(
            "aria-label",
            `Enable ${butterfly.name}`
        );

        const image = document.createElement("img");
        image.src = `assets/${butterfly.file}`;
        image.alt = "";
        image.loading = "lazy";

        const name = document.createElement("span");
        name.textContent = butterfly.name;

        checkbox.addEventListener("change", () => {
            const nextSelection = checkbox.checked
                ? [...selectedButterflyIds, butterfly.id]
                : selectedButterflyIds.filter(id => id !== butterfly.id);

            if (nextSelection.length === 0) {
                checkbox.checked = true;
                selectionMessage.textContent =
                    "Please keep at least one butterfly selected.";
                selectionMessage.classList.add("warning");
                return;
            }

            selectedButterflyIds = nextSelection;
            updateSelectionDisplay();
            saveSettings();
        });

        card.classList.toggle(
            "selected",
            selectedButterflyIds.includes(butterfly.id)
        );

        card.append(checkbox, image, name);
        butterflyGrid.appendChild(card);
    });

    updateSelectionDisplay();
}

function updateSelectionDisplay() {
    const count = selectedButterflyIds.length;

    selectedCount.textContent =
        `${count} selected`;

    selectionMessage.classList.remove("warning");

    if (count === 1) {
        const onlyButterfly = butterflyCollection.find(
            butterfly => butterfly.id === selectedButterflyIds[0]
        );

        selectionMessage.textContent =
            `${onlyButterfly.name} will appear on every click.`;
    } else {
        selectionMessage.textContent =
            `A random butterfly will appear from your ${count} selected designs on every click.`;
    }

    butterflyGrid.querySelectorAll(".butterfly-card").forEach(card => {
        const checkbox = card.querySelector("input");
        card.classList.toggle("selected", checkbox.checked);
    });
}

// ========================================
// 6. APPLY SETTINGS TO POPUP
// ========================================

function applySettings(settings) {
    enabledInput.checked = settings.enabled;
    opacityInput.value = settings.opacity;
    sizeInput.value = settings.size;
    speedInput.value = settings.speed;

    selectedButterflyIds = [...settings.selectedButterflyIds];

    updateLabels();
    renderButterflyCollection();
}

// ========================================
// 7. LOAD SAVED SETTINGS
// ========================================

async function loadSettings() {
    try {
        const savedSettings = await chrome.storage.sync.get(null);
        const collectionState = reconcileButterflySelection(savedSettings);

        const settings = sanitizeSettings({
            ...savedSettings,
            selectedButterflyIds: collectionState.selectedButterflyIds
        });

        // Persist migration only when the collection has actually changed.
        if (collectionState.changed) {
            await chrome.storage.sync.set({
                selectedButterflyIds: collectionState.selectedButterflyIds,
                knownButterflyIds: collectionState.knownButterflyIds
            });
        }

        // If saved preferences contain no valid IDs (for example, after
        // removing old collection entries), restore the current defaults.
        if (settings.selectedButterflyIds.length === 0) {
            settings.selectedButterflyIds = [
                ...defaultSettings.selectedButterflyIds
            ];
        }

        applySettings(settings);
        console.log("Settings loaded:", settings);
    } catch (error) {
        console.error("Failed to load settings:", error);
        applySettings(defaultSettings);
    }
}

// ========================================
// 8. SAVE SETTINGS
// ========================================

let saveQueue = Promise.resolve();

function saveSettings() {
    const settings = sanitizeSettings({
        enabled: enabledInput.checked,
        opacity: Number(opacityInput.value),
        size: Number(sizeInput.value),
        speed: speedInput.value,
        selectedButterflyIds,
        knownButterflyIds: butterflyCollection.map(butterfly => butterfly.id)
    });

    updateLabels();

    saveQueue = saveQueue
        .then(async () => {
            await chrome.storage.sync.set({
                ...settings,
                knownButterflyIds: butterflyCollection.map(
                    butterfly => butterfly.id
                )
            });
            console.log("Settings saved:", settings);
        })
        .catch(error => {
            console.error("Failed to save settings:", error);
        });

    return saveQueue;
}

// ========================================
// 9. COLLECTION ACTIONS
// ========================================

selectAllButton.addEventListener("click", () => {
    selectedButterflyIds = butterflyCollection.map(
        butterfly => butterfly.id
    );

    renderButterflyCollection();
    saveSettings();
});

resetSelectionButton.addEventListener("click", () => {
    selectedButterflyIds = getDefaultSelectedButterflyIds();

    if (selectedButterflyIds.length === 0 && butterflyCollection.length > 0) {
        selectedButterflyIds = [butterflyCollection[0].id];
    }

    renderButterflyCollection();
    saveSettings();
});

// ========================================
// 10. SETTINGS EVENT LISTENERS
// ========================================

enabledInput.addEventListener("change", saveSettings);

opacityInput.addEventListener("input", updateLabels);
opacityInput.addEventListener("change", saveSettings);

sizeInput.addEventListener("input", updateLabels);
sizeInput.addEventListener("change", saveSettings);

speedInput.addEventListener("change", saveSettings);

// ========================================
// 11. INITIALIZATION
// ========================================

async function initializePopup() {
    await loadSettings();
    console.log("Butterfly popup initialized!");
}

initializePopup();
