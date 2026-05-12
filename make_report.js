const fs = require('fs');

const md = fs.readFileSync(
  'C:/Users/Dell/.gemini/antigravity/brain/8705a498-71f6-4878-ba3f-d77ace1acfac/BCA_Project_Report.md',
  'utf8'
);

function convert(text) {
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  html = html.replace(/(\|.+\|\n)+/g, match => {
    const rows = match.trim().split('\n');
    let table = '<table>';
    rows.forEach((row, i) => {
      if (row.match(/^\|[-| ]+\|$/)) return;
      const cells = row.split('|').filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      const tag = i === 0 ? 'th' : 'td';
      table += '<tr>' + cells.map(c => `<${tag}>${c.trim()}</${tag}>`).join('') + '</tr>';
    });
    return table + '</table>';
  });

  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  html = html.replace(/^## (.+)$/gm, '<div class="pb"></div><h2>$1</h2>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');

  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/`(.+?)`/g, '<code>$1</code>');

  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.+<\/li>\n?)+/g, m => '<ul>' + m + '</ul>');

  html = html.replace(/^---$/gm, '<hr>');
  html = html.replace(/\n{2,}/g, '</p><p>');
  html = '<p>' + html + '</p>';

  html = html.replace(/\*(Take screenshot[^*]+)\*/g,
    '<div class="ssbox">📷 $1</div>');

  html = html.replace(/```[\w]*\n([\s\S]+?)```/g,
    '<pre><code>$1</code></pre>');

  return html;
}

const body = convert(md);

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Library Management System - BCA Project Report</title>
<style>
  @page { size: A4; margin: 1in 1in 1in 1.5in; }
  body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.5; color: #000; }
  h1 { font-size: 16pt; font-weight: bold; text-transform: uppercase; text-align: center; margin-top: 24pt; }
  h2 { font-size: 16pt; font-weight: bold; text-transform: uppercase; margin-top: 20pt; }
  h3 { font-size: 14pt; font-weight: bold; margin-top: 14pt; }
  table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
  th, td { border: 1px solid #000; padding: 6pt; font-size: 11pt; }
  th { background: #eee; font-weight: bold; }
  ul, ol { margin-left: 20pt; }
  li { margin-bottom: 4pt; }
  code { font-family: "Courier New", monospace; font-size: 10pt; background: #f5f5f5; padding: 1pt 3pt; }
  pre { font-family: "Courier New", monospace; font-size: 9pt; background: #f5f5f5; padding: 8pt; overflow-x: auto; white-space: pre-wrap; border: 1px solid #ccc; }
  hr { border: none; border-top: 1px solid #000; margin: 16pt 0; }
  .pb { page-break-before: always; }
  .ssbox { border: 2px dashed #999; min-height: 180pt; margin: 12pt 0; padding: 12pt; color: #555; font-style: italic; text-align: center; display: flex; align-items: center; justify-content: center; }
  @media print { .pb { page-break-before: always; } }
</style>
</head>
<body>
${body}
</body>
</html>`;

fs.writeFileSync('Project_Report.html', fullHtml, 'utf8');
console.log('Project_Report.html generated successfully!');
