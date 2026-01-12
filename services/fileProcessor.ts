
import type { KnowledgeBaseFile } from '../types';

declare const pdfjsLib: any;

const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/**
 * Processes a list of files, extracting text content from them.
 * Supports plain text files and PDFs.
 * @param fileList The FileList object from a file input.
 * @returns A promise that resolves to an array of KnowledgeBaseFile objects.
 * @throws An error if any file is invalid (too large, unreadable, or unsupported type).
 */
export const processFiles = async (fileList: FileList): Promise<KnowledgeBaseFile[]> => {
    const filePromises = Array.from(fileList).map(file => {
        return new Promise<KnowledgeBaseFile>((resolve, reject) => {
            if (file.size > MAX_FILE_SIZE_BYTES) {
                return reject(new Error(`File "${file.name}" (${(file.size / 1024 / 1024).toFixed(1)}MB) is too large. The maximum size is ${MAX_FILE_SIZE_MB}MB.`));
            }

            try {
                if (file.type === 'application/pdf') {
                    const reader = new FileReader();
                    reader.onload = async (event) => {
                        try {
                            if (event.target?.result) {
                                const pdf = await pdfjsLib.getDocument(event.target.result).promise;
                                let content = '';
                                for (let i = 1; i <= pdf.numPages; i++) {
                                    const page = await pdf.getPage(i);
                                    const textContent = await page.getTextContent();
                                    content += textContent.items.map((item: any) => item.str).join(' ');
                                    content += '\n\n'; // Page break
                                }
                                resolve({ name: file.name, content });
                            } else {
                                reject(new Error(`Failed to read file: ${file.name}`));
                            }
                        } catch (pdfError) {
                            console.error(`Error processing PDF ${file.name}:`, pdfError);
                            reject(new Error(`Could not process PDF file: ${file.name}`));
                        }
                    };
                    reader.onerror = () => reject(new Error(`Could not read file: ${file.name}`));
                    reader.readAsArrayBuffer(file);
                } else if (file.type.startsWith('text/') || /\.(prg|nc|gcode|txt)$/i.test(file.name) ) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        if (event.target?.result) {
                            resolve({ name: file.name, content: event.target.result as string });
                        } else {
                           reject(new Error(`Failed to read file: ${file.name}`));
                        }
                    };
                    reader.onerror = () => reject(new Error(`Could not read file: ${file.name}`));
                    reader.readAsText(file);
                } else {
                    reject(new Error(`Unsupported file type: "${file.name}". Please upload .prg, .pdf, .txt, .nc, or .gcode files.`));
                }
            } catch (error) {
                console.error(`Error processing file ${file.name}:`, error);
                reject(new Error(`Failed to process file: ${file.name}`));
            }
        });
    });

    return Promise.all(filePromises);
};
