/**
 * Colour mode switch: Light, System or Dark.
 *
 * The choice is kept in localStorage under eldir-theme; System follows the
 * device's prefers-color-scheme and changes with it. The script that
 * _eldir_colour_mode_head() in template.php puts at the top of the page
 * head sets data-theme on <html> before the first paint; this one builds
 * the switch into the
 * header, marks the chosen button, takes clicks and arrow keys (one tab stop,
 * as a radio group), and follows the device setting and a choice made in
 * another tab or pop-up, or before going Back. Storage can be refused
 * (private browsing, blocked cookies): the choice then holds for the page
 * only. A browser without :where(), which dark.css needs, keeps the light
 * page and gets no switch, as the head script decides.
 */
(function () {
  'use strict';

  if (!(window.CSS && window.CSS.supports && window.CSS.supports('selector(:where(a))'))) {
    return;
  }

  var KEY = 'eldir-theme';
  var CHOICES = ['light', 'system', 'dark'];
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var t = (window.Drupal && typeof window.Drupal.t === 'function') ? window.Drupal.t : function (s) { return s; };

  // Heroicons outline: sun, computer desktop, moon.
  var ICONS = {
    light: 'M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z',
    system: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
    dark: 'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z'
  };
  var LABELS = {
    light: t('Light mode'),
    system: t('System theme'),
    dark: t('Dark mode')
  };

  function stored() {
    var value = null;
    try { value = window.localStorage.getItem(KEY); } catch (e) { value = null; }
    return CHOICES.indexOf(value) < 0 ? 'system' : value;
  }

  var current = stored();

  function paint(dark) {
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
  }

  // Core's overlay takes the page's controls out of the tab order while it
  // is open, and on closing it removes every tabindex it did not record,
  // these buttons' included.
  function overlayOpen() {
    return !!(window.Drupal && window.Drupal.overlay && window.Drupal.overlay.isOpen);
  }

  function apply(choice) {
    current = choice;
    paint(choice === 'dark' || (choice === 'system' && !!media && media.matches));
    root.setAttribute('data-theme-choice', choice);
    var behind = overlayOpen();
    var buttons = document.querySelectorAll('.eldir-mode .eldir-mode-btn');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-mode') === choice;
      buttons[i].setAttribute('aria-checked', on ? 'true' : 'false');
      buttons[i].tabIndex = (on && !behind) ? 0 : -1;
    }
  }

  function choose(choice) {
    if (CHOICES.indexOf(choice) < 0) {
      return;
    }
    try { window.localStorage.setItem(KEY, choice); } catch (e) { /* page-only choice */ }
    apply(choice);
  }

  function onClick(ev) {
    var target = ev.target;
    while (target && target !== this && !(target.classList && target.classList.contains('eldir-mode-btn'))) {
      target = target.parentNode;
    }
    if (target && target !== this) {
      choose(target.getAttribute('data-mode'));
    }
  }

  var STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Right: 1, Down: 1, Left: -1, Up: -1 };

  function onKey(ev) {
    var step = STEP[ev.key];
    // Alt or Cmd with an arrow is the browser's Back and Forward.
    if (!step || ev.altKey || ev.ctrlKey || ev.metaKey) {
      return;
    }
    ev.preventDefault();
    // From the focused button: a choice made in another tab moves the
    // marked one, not the focus.
    var at = ev.target.closest ? ev.target.closest('.eldir-mode-btn') : null;
    var from = at ? at.getAttribute('data-mode') : current;
    var next = CHOICES[(CHOICES.indexOf(from) + step + CHOICES.length) % CHOICES.length];
    choose(next);
    var button = this.querySelector('.eldir-mode-btn[data-mode="' + next + '"]');
    if (button) {
      button.focus();
    }
  }

  function build() {
    // The header is hidden in pop-ups; they follow the page's choice.
    var host = document.querySelector('#header .limiter');
    if (!host || host.querySelector('.eldir-mode')) {
      return;
    }
    var group = document.createElement('div');
    group.className = 'eldir-mode';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', t('Theme selection'));
    for (var i = 0; i < CHOICES.length; i++) {
      var mode = CHOICES[i];
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'eldir-mode-btn';
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', 'false');
      button.setAttribute('data-mode', mode);
      button.setAttribute('aria-label', LABELS[mode]);
      button.setAttribute('title', LABELS[mode]);
      button.tabIndex = -1;
      button.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + ICONS[mode] + '"/></svg>';
      group.appendChild(button);
    }
    group.addEventListener('click', onClick);
    group.addEventListener('keydown', onKey);
    host.appendChild(group);
  }

  function wire() {
    build();
    apply(current);
  }

  if (media) {
    var follow = function () {
      if (current === 'system') {
        apply('system');
      }
    };
    if (media.addEventListener) {
      media.addEventListener('change', follow);
    }
    else if (media.addListener) {
      media.addListener(follow);
    }
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key === KEY || ev.key === null) {
      apply(stored());
    }
  });
  // A page restored by Back keeps the colours it was left with.
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) {
      apply(stored());
    }
  });
  // The overlay fires this after it has put the tab order back.
  if (window.jQuery) {
    window.jQuery(document).bind('drupalOverlayClose', function () {
      apply(current);
    });
  }

  window.eldirTheme = { get: function () { return current; }, set: choose, paint: paint };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  }
  else {
    wire();
  }
})();
