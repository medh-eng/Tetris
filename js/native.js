/* PRISMFALL Android glue (Capacitor). Runs only inside the app; in a browser it does nothing.
   Back button: pauses a game, backs out of a screen, and leaves the app from the main menu.
   App switching: pauses the game and silences audio. Status bar: hidden for full-screen play. */
(function () {
  if (!NATIVE) return;
  const P = window.Capacitor.Plugins, App = P.App;
  const open = () => { const o = document.querySelector('.ov.show'); return o ? o.id : ''; };
  if (App) {
    App.addListener('backButton', () => {
      const o = open();
      if (state === 'play') { pause(); return; }
      if (o === 'ovPause') { resume(); return; }
      if (o === 'ovIntro') { $('#bIntroOk').click(); return; }
      if (o === 'ovHow' && state === 'count') { $('#bHowOk').click(); return; }
      if (o === 'ovMenu' && state === 'pause') { resume(); return; }
      if (o === 'ovMenu' || (!o && state === 'menu')) { App.exitApp(); return; }
      if (o === 'ovEnd' || o === 'ovHow' || o === 'ovWorld' || o === 'ovAbout') { state = state === 'over' ? 'menu' : state; menu(); }
    });
    App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) { pause(); if (AU.c) AU.c.suspend().catch(() => {}); }
      else if (AU.c) AU.c.resume().catch(() => {});
    });
  }
  if (P.StatusBar) P.StatusBar.hide().catch(() => {});
})();
