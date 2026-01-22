import { FB2Metadata } from "../types";

export const parseFB2 = async (file: File): Promise<{ metadata: FB2Metadata; content: string[] }> => {
  const text = await file.text();
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(text, "text/xml");

  // Extract Metadata
  const description = xmlDoc.querySelector("description");
  const titleInfo = description?.querySelector("title-info");
  
  const bookTitle = titleInfo?.querySelector("book-title")?.textContent || file.name.replace('.fb2', '');
  
  // Author can be complex, simplifying here
  const firstName = titleInfo?.querySelector("author first-name")?.textContent || "";
  const lastName = titleInfo?.querySelector("author last-name")?.textContent || "";
  const author = `${firstName} ${lastName}`.trim() || "Unknown Author";

  // Cover image
  let cover: string | null = null;
  const coverPageId = titleInfo?.querySelector("coverpage image")?.getAttribute("l:href")?.replace('#', '');
  if (coverPageId) {
    const binary = xmlDoc.querySelector(`binary[id="${coverPageId}"]`);
    if (binary && binary.textContent) {
      cover = `data:image/jpeg;base64,${binary.textContent}`;
    }
  }

  // Extract Content
  // FB2 usually has <body> -> <section> -> <p>
  const bodies = Array.from(xmlDoc.querySelectorAll("body"));
  const content: string[] = [];

  bodies.forEach(body => {
    const paragraphs = body.querySelectorAll("p");
    paragraphs.forEach(p => {
      if (p.textContent) {
        content.push(p.textContent.trim());
      }
    });
  });

  return {
    metadata: {
      title: bookTitle,
      author,
      cover,
    },
    content: content.filter(c => c.length > 0),
  };
};
