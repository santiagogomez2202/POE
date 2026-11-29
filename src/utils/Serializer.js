// Utility to serialize and deserialize data (rubric requirement)
export class Serializer {
    // Converts an object or an array of objects to JSON
    static toJSON(data) {
        try {
            // Use the instance's toJSON() when it has one; otherwise plain JSON.stringify
            const payload = Array.isArray(data)
                ? data.map(item => typeof item?.toJSON === 'function' ? item.toJSON() : item)
                : (typeof data?.toJSON === 'function' ? data.toJSON() : data);

            return JSON.stringify(payload, null, 2);
        } catch (error) {
            throw new Error(`Error serializing to JSON: ${error.message}`);
        }
    }

    // Converts a JSON string back into a JavaScript object
    static fromJSON(jsonString) {
        try {
            return JSON.parse(jsonString);
        } catch (error) {
            throw new Error(`Error deserializing from JSON: ${error.message}`);
        }
    }
}
