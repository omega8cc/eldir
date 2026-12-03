/**
 * Module Filter's tabs on the modules page.
 *
 * A tab selection filters the table and then scrolls the page to the top of
 * the modules box, which Module Filter reads only once, at its first
 * selection. Below 960px this theme stacks the tabs above the box
 * (style.css), so that top moves when the window crosses that width or the
 * tab list changes. It is read again at the end of every filter pass, which
 * each selection runs just before it scrolls.
 *
 * Module Filter also gives the box a minimum height from the tab list's
 * height, and a list measured while stacked (full width, capped) is shorter
 * than the column it becomes beside the box. That height is measured again
 * at every resize, so crossing that width (a widened window, a turned tablet,
 * a zoom) leaves the box at least as tall as the column.
 *
 * Module Filter's dynamic save position (on by default) moves the Save block
 * into the tabs. Below 960px style.css makes that block a bar at the foot of
 * the window and keeps room for it, so the page that has the block there is
 * marked: the modules page's confirm step and its Uninstall tab, which share
 * its path, have no tabs and no bar.
 */
(function ($) {
  'use strict';

  function refresh() {
    var box = document.getElementById('module-filter-modules');
    // Unset until the first selection, which reads it itself.
    if (box && Drupal.ModuleFilter && Drupal.ModuleFilter.modulesTop) {
      Drupal.ModuleFilter.modulesTop = $(box).offset().top;
    }
  }

  Drupal.behaviors.eldirModuleFilter = {
    attach: function (context) {
      $('#module-filter-tabs', context).once('eldir-module-filter', function () {
        // Module Filter's scripts run before the theme's, so the block has
        // moved by now.
        if ($('#module-filter-submit', this).length) {
          $('html').addClass('eldir-module-filter-bar');
        }

        var filter = $('input[name="module_filter[name]"]').data('moduleFilter');
        if (!filter) {
          return;
        }
        // Bound after Module Filter's own handlers on the same element, so
        // the box is read with the empty tabs hidden and its height set.
        filter.element.bind('moduleFilter:finish', refresh);

        // Every resize, not only the crossing: while Module Filter's scroll
        // script fixes the tabs in place their float reads none at any
        // width, so the crossing cannot be told from it. The measure is two
        // heights, and Module Filter places its Save button on every resize
        // already.
        $(window).bind('resize.eldir-module-filter', function () {
          filter.adjustHeight();
        });
      });
    }
  };
})(jQuery);
