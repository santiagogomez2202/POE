import fs from 'fs/promises';
import path from 'path';
import { Serializer } from './Serializer.js';

// Asynchronous file I/O (fs/promises) for logs and JSON exports.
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
            // Corrupted file: back it up and start over so the service keeps running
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
