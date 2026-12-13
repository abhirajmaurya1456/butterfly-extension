console.log("Butterfly extension loaded!");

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
// 2. BUTTERFLY CONFIGURATION
// ========================================

const butterflyConfig = {
    ...defaultSettings,

    growthDuration: 550,
    fadeStart: 0.78,

    minDuration: 2600,
    maxDuration: 4200
};

// Track all active butterflies.
// There is NO maximum count restriction.

const activeButterflies = new Set();

// ========================================
// 3. SETTINGS VALIDATION
// ========================================

function sanitizeSettings(settings) {
    const validSpeeds = ["slow", "normal", "fast"];
    const validButterflyIds = new Set(
        butterflyCollection.map(butterfly => butterfly.id)
    );

    const selectedButterflyIds = Array.isArray(settings.selectedButterflyIds)
        ? [...new Set(settings.selectedButterflyIds)].filter(
            id => validButterflyIds.has(id)
        )
        : [...defaultSettings.selectedButterflyIds];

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

        selectedButterflyIds
    };
}

// ========================================
// 4. LOAD SETTINGS
// ========================================

const settingsReady = chrome.storage.sync
    .get(null)
    .then(async settings => {
        const collectionState = reconcileButterflySelection(settings);

        Object.assign(
            butterflyConfig,
            sanitizeSettings({
                ...settings,
                selectedButterflyIds: collectionState.selectedButterflyIds
            })
        );

        if (collectionState.changed) {
            await chrome.storage.sync.set({
                selectedButterflyIds: collectionState.selectedButterflyIds,
                knownButterflyIds: collectionState.knownButterflyIds
            });
        }

        console.log("Butterfly settings loaded:", butterflyConfig);
    })
    .catch(error => {
        console.error("Failed to load settings:", error);
    });

// ========================================
// 5. BUTTERFLY CLEANUP
// ========================================

function removeButterfly(butterfly) {
    activeButterflies.delete(butterfly);
    butterfly.remove();
}

// ========================================
// 6. LISTEN FOR SETTINGS CHANGES
// ========================================

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync") {
        return;
    }

    const updatedSettings = {};

    for (const [key, change] of Object.entries(changes)) {
        if (key in defaultSettings) {
            updatedSettings[key] = change.newValue;
        }
    }

    Object.assign(
        butterflyConfig,
        sanitizeSettings({
            ...butterflyConfig,
            ...updatedSettings
        })
    );

    console.log("Butterfly settings updated:", butterflyConfig);

    if (!butterflyConfig.enabled) {
        activeButterflies.forEach(butterfly => butterfly.remove());
        activeButterflies.clear();
        return;
    }

    // Apply size changes to butterflies already in flight.
    activeButterflies.forEach(butterfly => {
        if (!butterfly.isConnected) {
            activeButterflies.delete(butterfly);
            return;
        }

        butterfly.style.width = `${butterflyConfig.size}px`;
        butterfly.style.height = `${butterflyConfig.size}px`;
    });

    // selectedButterflyIds affects butterflies created by future clicks.
});

// ========================================
// 7. UTILITY FUNCTIONS
// ========================================

function randomBetween(min, max) {
    return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;

    return 1 +
        c3 * Math.pow(t - 1, 3) +
        c1 * Math.pow(t - 1, 2);
}

// ========================================
// 8. RANDOM BUTTERFLY SELECTION
// ========================================

function getRandomButterfly() {
    const selectedIds = new Set(butterflyConfig.selectedButterflyIds);

    const availableButterflies = butterflyCollection.filter(
        butterfly => selectedIds.has(butterfly.id)
    );

    if (availableButterflies.length === 0) {
        return null;
    }

    const randomIndex = Math.floor(
        Math.random() * availableButterflies.length
    );

    return availableButterflies[randomIndex];
}

// ========================================
// 9. BEZIER CURVE
// ========================================

function getBezierPoint(t, p0, p1, p2, p3) {
    const u = 1 - t;

    const x =
        Math.pow(u, 3) * p0.x +
        3 * Math.pow(u, 2) * t * p1.x +
        3 * u * Math.pow(t, 2) * p2.x +
        Math.pow(t, 3) * p3.x;

    const y =
        Math.pow(u, 3) * p0.y +
        3 * Math.pow(u, 2) * t * p1.y +
        3 * u * Math.pow(t, 2) * p2.y +
        Math.pow(t, 3) * p3.y;

    return { x, y };
}

// ========================================
// 10. BEZIER TANGENT
// ========================================

function getBezierTangent(t, p0, p1, p2, p3) {
    const u = 1 - t;

    const dx =
        3 * Math.pow(u, 2) * (p1.x - p0.x) +
        6 * u * t * (p2.x - p1.x) +
        3 * Math.pow(t, 2) * (p3.x - p2.x);

    const dy =
        3 * Math.pow(u, 2) * (p1.y - p0.y) +
        6 * u * t * (p2.y - p1.y) +
        3 * Math.pow(t, 2) * (p3.y - p2.y);

    return { dx, dy };
}

// ========================================
// 11. RANDOM FLIGHT PATH
// ========================================

function createFlightPath(startX, startY) {
    const width = window.innerWidth;
    const height = window.innerHeight;

    const distance = Math.hypot(width, height);
    const padding = 150;
    const side = Math.floor(Math.random() * 4);

    let endX;
    let endY;

    switch (side) {
        case 0:
            endX = randomBetween(0, width);
            endY = -padding;
            break;

        case 1:
            endX = width + padding;
            endY = randomBetween(0, height);
            break;

        case 2:
            endX = randomBetween(0, width);
            endY = height + padding;
            break;

        default:
            endX = -padding;
            endY = randomBetween(0, height);
            break;
    }

    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.hypot(dx, dy) || 1;

    const perpX = -dy / length;
    const perpY = dx / length;
    const curveStrength = distance * 0.30;

    const p0 = { x: startX, y: startY };

    const p1 = {
        x: startX + dx * 0.30 +
            perpX * randomBetween(-curveStrength, curveStrength),

        y: startY + dy * 0.30 +
            perpY * randomBetween(-curveStrength, curveStrength)
    };

    const p2 = {
        x: startX + dx * 0.70 +
            perpX * randomBetween(-curveStrength, curveStrength),

        y: startY + dy * 0.70 +
            perpY * randomBetween(-curveStrength, curveStrength)
    };

    const p3 = { x: endX, y: endY };

    return { p0, p1, p2, p3 };
}

// ========================================
// 12. FLIGHT ANIMATION ENGINE
// ========================================

function animateButterfly(butterfly, path) {
    const durationMultiplier = {
        slow: 1 / 0.65,
        normal: 1,
        fast: 1 / 1.5
    };

    const multiplier =
        durationMultiplier[butterflyConfig.speed] ?? 1;

    const duration = randomBetween(
        butterflyConfig.minDuration,
        butterflyConfig.maxDuration
    ) * multiplier;

    const startTime = performance.now();

    function animate(currentTime) {
        if (!butterfly.isConnected) {
            activeButterflies.delete(butterfly);
            return;
        }

        const elapsed = currentTime - startTime;

        const progress = clamp(
            elapsed / duration,
            0,
            1
        );

        const position = getBezierPoint(
            progress,
            path.p0,
            path.p1,
            path.p2,
            path.p3
        );

        const tangent = getBezierTangent(
            progress,
            path.p0,
            path.p1,
            path.p2,
            path.p3
        );

        const angle =
            Math.atan2(tangent.dy, tangent.dx) *
            180 / Math.PI + 90;

        const growthProgress = clamp(
            elapsed / butterflyConfig.growthDuration,
            0,
            1
        );

        const scale = growthProgress < 1
            ? 0.08 + 0.92 * easeOutBack(growthProgress)
            : 1;

        const fadeIn = clamp(
            progress / 0.08,
            0,
            1
        );

        const fadeOut = clamp(
            (1 - progress) /
            (1 - butterflyConfig.fadeStart),
            0,
            1
        );

        const opacity =
            (butterflyConfig.opacity / 100) *
            fadeIn *
            fadeOut;

        butterfly.style.left = `${position.x}px`;
        butterfly.style.top = `${position.y}px`;

        butterfly.style.transform =
            `translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`;

        butterfly.style.opacity = opacity;

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            removeButterfly(butterfly);
        }
    }

    requestAnimationFrame(animate);
}

// ========================================
// 13. CREATE BUTTERFLY
// ========================================

function createButterfly(x, y) {
    if (!butterflyConfig.enabled) {
        return;
    }

    const selectedDesign = getRandomButterfly();

    if (!selectedDesign) {
        console.warn("No butterflies are selected.");
        return;
    }

    const butterfly = document.createElement("img");

    butterfly.className = "butterfly-effect";
    butterfly.alt = "";
    butterfly.setAttribute("aria-hidden", "true");
    butterfly.draggable = false;

    butterfly.style.width = `${butterflyConfig.size}px`;
    butterfly.style.height = `${butterflyConfig.size}px`;

    const flightPath = createFlightPath(x, y);

    activeButterflies.add(butterfly);
    document.documentElement.appendChild(butterfly);

    butterfly.addEventListener("load", function () {
        if (butterfly.isConnected && butterflyConfig.enabled) {
            animateButterfly(butterfly, flightPath);
        } else {
            removeButterfly(butterfly);
        }
    }, { once: true });

    butterfly.addEventListener("error", function () {
        removeButterfly(butterfly);
        console.error(
            `Unable to load butterfly asset: ${selectedDesign.file}`
        );
    }, { once: true });

    butterfly.src = chrome.runtime.getURL(
        `assets/${selectedDesign.file}`
    );

    console.log("Selected butterfly:", selectedDesign.name);
}

// ========================================
// 14. CLICK DETECTION
// ========================================

document.addEventListener(
    "click",
    async function (event) {
        await settingsReady;

        if (!butterflyConfig.enabled) {
            return;
        }

        createButterfly(
            event.clientX,
            event.clientY
        );
    },
    true
);
