// Central registry: add or remove butterfly designs here.
// Keep each id unique. The SVG file must exist inside assets/.
//
// When adding a design:
// 1. Add its SVG to assets/.
// 2. Add one entry below.
// 3. Set enabledByDefault to control whether existing users automatically
//    receive the new design in their selection.

const butterflyCollection = [
    { id: "fantasy", name: "Original Fantasy", file: "butterfly.svg", enabledByDefault: true },
    { id: "monarch", name: "Monarch", file: "butterfly_monarch.svg", enabledByDefault: true },
    { id: "peacock", name: "Peacock", file: "butterfly_peacock.svg", enabledByDefault: true },
    { id: "swallowtail", name: "Swallowtail", file: "butterfly_swallowtail.svg", enabledByDefault: true },
    { id: "blue_morpho", name: "Blue Morpho", file: "butterfly_blue_morpho.svg", enabledByDefault: true },
    { id: "luna_moth", name: "Luna Moth", file: "butterfly_luna_moth.svg", enabledByDefault: true },
    { id: "leaf_wing", name: "Leaf Wing", file: "butterfly_leaf_wing.svg", enabledByDefault: true },
    { id: "stained_glass", name: "Stained Glass", file: "butterfly_stained_glass.svg", enabledByDefault: true },
    { id: "phoenix_feather", name: "Phoenix Feather", file: "butterfly_phoenix_feather.svg", enabledByDefault: true },
    { id: "circuit_board", name: "Circuit Board", file: "butterfly_circuit_board.svg", enabledByDefault: true },
    { id: "butterfly_circuit_neon", name: "Chip Circuit Board", file: "butterfly_circuit_neon.svg", enabledByDefault: true },
    { id: "butterfly_celestial_aurora", name: "Celestial Aurora", file: "butterfly_celestial_aurora.svg", enabledByDefault: true }
];

// The collection present in v1.1, before automatic collection migration.
// This lets v1.2 distinguish newly added designs from old designs that a
// user deliberately unchecked before knownButterflyIds was introduced.
const legacyButterflyIds = [
    "fantasy",
    "monarch",
    "peacock",
    "swallowtail",
    "blue_morpho",
    "luna_moth",
    "leaf_wing",
    "stained_glass",
    "phoenix_feather",
    "circuit_board"
];

function getDefaultSelectedButterflyIds() {
    return butterflyCollection
        .filter(butterfly => butterfly.enabledByDefault)
        .map(butterfly => butterfly.id);
}

// Reconcile saved preferences with the current registry.
// - Preserve the user's existing choices.
// - Add newly introduced designs only when enabledByDefault is true.
// - Remove IDs that no longer exist in the registry.
// - Remember the current IDs for the next extension update.
function reconcileButterflySelection(savedSettings) {
    const currentIds = butterflyCollection.map(
        butterfly => butterfly.id
    );

    const currentIdSet = new Set(currentIds);
    const hasSavedSelection = Array.isArray(
        savedSettings.selectedButterflyIds
    );

    const previousKnownIds = Array.isArray(
        savedSettings.knownButterflyIds
    )
        ? savedSettings.knownButterflyIds
        : (hasSavedSelection ? legacyButterflyIds : []);

    const previousKnownSet = new Set(previousKnownIds);

    const selectedIds = new Set(
        hasSavedSelection
            ? savedSettings.selectedButterflyIds
            : getDefaultSelectedButterflyIds()
    );

    // Add newly registered designs according to their default preference.
    butterflyCollection.forEach(butterfly => {
        const isNew = !previousKnownSet.has(butterfly.id);

        if (hasSavedSelection && isNew && butterfly.enabledByDefault) {
            selectedIds.add(butterfly.id);
        }
    });

    // Prune designs removed from the registry.
    let reconciledSelection = [...selectedIds].filter(
        id => currentIdSet.has(id)
    );

    // Keep at least one available design selected.
    if (reconciledSelection.length === 0 && currentIds.length > 0) {
        reconciledSelection = getDefaultSelectedButterflyIds();

        if (reconciledSelection.length === 0) {
            reconciledSelection = [currentIds[0]];
        }
    }

    const knownButterflyIds = currentIds;

    const selectionChanged =
        JSON.stringify(savedSettings.selectedButterflyIds ?? null) !==
            JSON.stringify(reconciledSelection) ||
        JSON.stringify(savedSettings.knownButterflyIds ?? null) !==
            JSON.stringify(knownButterflyIds);

    return {
        selectedButterflyIds: reconciledSelection,
        knownButterflyIds,
        changed: selectionChanged
    };
}
