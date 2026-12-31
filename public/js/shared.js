(() => {
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }
  function formatPoints(value) {
    return new Intl.NumberFormat('de-DE').format(value);
  }
  function renderIllustration(image, imageElement, creditElement, sourceLink, licenseLink) {
    imageElement.hidden = !image;
    creditElement.hidden = !image;
    if (!image) {
      imageElement.removeAttribute('src');
      imageElement.alt = '';
      sourceLink.removeAttribute('href');
      licenseLink.removeAttribute('href');
      sourceLink.textContent = '';
      licenseLink.textContent = '';
      return;
    }

    imageElement.src = image.src;
    imageElement.alt = image.alt;
    sourceLink.href = image.source;
    sourceLink.textContent = image.credit;
    licenseLink.href = image.licenseUrl;
    licenseLink.textContent = image.license;
  }
  window.QuizUI = { escapeHtml, formatPoints, renderIllustration };
})();
