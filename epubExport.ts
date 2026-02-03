
import JSZip from 'jszip';
import { Story } from '../types';

export const exportAsEPUB = async (story: Story) => {
  const zip = new JSZip();

  // 1. mimetype
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });

  // 2. META-INF/container.xml
  zip.file("META-INF/container.xml", `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

  // 3. OEBPS folder content
  const oebps = zip.folder("OEBPS");
  if (!oebps) return;

  // Process Images
  const imageFiles: string[] = [];
  for (let i = 0; i < story.pages.length; i++) {
    const page = story.pages[i];
    if (page.imageUrl) {
      const base64Data = page.imageUrl.split(',')[1];
      const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
      oebps.file(`images/page_${i}.png`, binaryData);
      imageFiles.push(`page_${i}.png`);
    }
  }

  // Create XHTML pages
  const xhtmlPages: string[] = [];
  story.pages.forEach((page, i) => {
    const filename = `page_${i}.xhtml`;
    xhtmlPages.push(filename);
    oebps.file(filename, `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <title>${story.title} - Page ${i + 1}</title>
  <style>
    body { font-family: sans-serif; padding: 5%; text-align: center; }
    img { max-width: 100%; height: auto; margin-bottom: 20px; border-radius: 10px; }
    p { font-size: 1.2em; line-height: 1.6; color: #333; }
  </style>
</head>
<body>
  ${page.imageUrl ? `<img src="images/page_${i}.png" alt="Illustration" />` : ''}
  <p>${page.text}</p>
</body>
</html>`);
  });

  // OPF metadata
  const opfContent = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.openapis.org/opf/2007/opf" unique-identifier="bookid" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${story.title}</dc:title>
    <dc:creator>${story.author}</dc:creator>
    <dc:language>en</dc:language>
    <dc:identifier id="bookid">urn:uuid:${Math.random().toString(36).substring(2)}</dc:identifier>
    <meta property="dcterms:modified">${new Date().toISOString().split('.')[0]}Z</meta>
  </metadata>
  <manifest>
    ${xhtmlPages.map((p, i) => `<item id="page${i}" href="${p}" media-type="application/xhtml+xml"/>`).join('\n')}
    ${imageFiles.map((img, i) => `<item id="img${i}" href="images/${img}" media-type="image/png"/>`).join('\n')}
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
  </manifest>
  <spine toc="ncx">
    ${xhtmlPages.map((_, i) => `<itemref idref="page${i}"/>`).join('\n')}
  </spine>
</package>`;
  oebps.file("content.opf", opfContent);

  // TOC (NCX)
  const ncxContent = `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="urn:uuid:12345"/></head>
  <docTitle><text>${story.title}</text></docTitle>
  <navMap>
    ${xhtmlPages.map((p, i) => `
      <navPoint id="nav${i}" playOrder="${i + 1}">
        <navLabel><text>Page ${i + 1}</text></navLabel>
        <content src="${p}"/>
      </navPoint>`).join('')}
  </navMap>
</ncx>`;
  oebps.file("toc.ncx", ncxContent);

  const content = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${story.title.replace(/\s+/g, '_')}.epub`;
  link.click();
};
