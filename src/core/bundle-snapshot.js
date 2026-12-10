// Chrome storage can change object key order. Keep bundle and rule array order
// because the popup uses the snapshot to decide whether an index is still safe.
export function serializeBundleSnapshot(bundles) {
    return JSON.stringify(bundles, (_key, value) => {
        if (value === null || typeof value !== "object" || Array.isArray(value)) {
            return value;
        }
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
    });
}
