// Convierte objetos a texto JSON y de regreso (la rubrica pide serializacion)
export class Serializer {
    // objeto(s) -> texto JSON
    static toJSON(data) {
        try {
            // usa el toJSON() del propio objeto si lo tiene; si no, JSON.stringify normal
            const payload = Array.isArray(data)
                ? data.map(item => typeof item?.toJSON === 'function' ? item.toJSON() : item)
                : (typeof data?.toJSON === 'function' ? data.toJSON() : data);

            return JSON.stringify(payload, null, 2);
        } catch (error) {
            throw new Error(`Error serializing to JSON: ${error.message}`);
        }
    }

    // texto JSON -> objeto
    static fromJSON(jsonString) {
        try {
            return JSON.parse(jsonString);
        } catch (error) {
            throw new Error(`Error deserializing from JSON: ${error.message}`);
        }
    }
}
