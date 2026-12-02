import fs from 'node:fs';
import https from 'node:https';

const fileId = '1dVymtt_XrOPGhdTZYCZSpZl6O0JdrRbt';
const url = `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`;

console.log('Downloading from:', url);

function downloadFile(targetUrl, destPath, redirects = 0) {
  if (redirects > 10) throw new Error('Too many redirects');
  https.get(targetUrl, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      console.log(`Redirecting (${res.statusCode}) to:`, res.headers.location);
      return downloadFile(res.headers.location, destPath, redirects + 1);
    }
    if (res.statusCode !== 200) {
      console.error(`Failed with status code: ${res.statusCode}`);
      res.resume();
      return;
    }
    const fileStream = fs.createWriteStream(destPath);
    res.pipe(fileStream);
    fileStream.on('finish', () => {
      fileStream.close();
      console.log(`Saved to ${destPath}, size: ${fs.statSync(destPath).size} bytes`);
    });
  }).on('error', (err) => {
    console.error('Error downloading:', err.message);
  });
}

downloadFile(url, 'temp_sheet.xlsx');
