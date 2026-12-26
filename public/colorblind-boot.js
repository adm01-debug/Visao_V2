// Aplica o modo daltonico antes do React montar, evitando um flash com a paleta padrao.
// Chave e classe devem casar com src/contexts/ThemeProvider.tsx e src/index.css.
try {
  var storedTheme = JSON.parse(localStorage.getItem('visao-theme') || '{}');
  if (storedTheme && storedTheme.colorBlindMode === true) {
    document.documentElement.classList.add('colorblind');
  }
} catch (e) {}
