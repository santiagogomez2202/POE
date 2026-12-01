import fs from 'fs/promises';
import path from 'path';
import { Serializer } from './Serializer.js';

// Lee y escribe archivos sin bloquear el servidor (fs/promises, asincrono); se usa para el log de auditoria.
export class FileManager {
    static async ensureJsonArray(filePath) {
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        try {
            await fs.access(filePath);
        } catch {
            await fs.writeFile(filePath, '[]', 'utf-8');
        }
    }

    static async readJsonArray(filePath) {
        await this.ensureJsonArray(filePath);
        const content = await fs.readFile(filePath, 'utf-8');
        try {
            const data = Serializer.fromJSON(content);
            return Array.isArray(data) ? data : [];
        } catch {
            // el archivo se corrompio: guarda una copia de respaldo y empieza uno nuevo para que la app siga funcionando
            await fs.rename(filePath, `${filePath}.corrupt-${Date.now()}`);
            await fs.writeFile(filePath, '[]', 'utf-8');
            return [];
        }
    }

    static async appendToJsonArray(filePath, entry) {
        const entries = await this.readJsonArray(filePath);
        entries.push(entry);
        await fs.writeFile(filePath, Serializer.toJSON(entries), 'utf-8');
    }
}
