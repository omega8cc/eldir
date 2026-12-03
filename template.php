<?php

/**
 * Puts the colour mode script at the top of the page head.
 *
 * It sets data-theme on <html> from the choice colour-mode.js keeps (light,
 * dark, or the device's own setting) before the first paint, so a dark
 * choice never shows a white page first. A browser without :where(), which
 * dark.css needs, keeps the light page.
 */
function _eldir_colour_mode_head() {
  $script = "(function(){if(!(window.CSS&&CSS.supports&&CSS.supports('selector(:where(a))')))return;"
    . "var c=null;try{c=localStorage.getItem('eldir-theme')}catch(e){}if(c!=='light'&&c!=='dark')c='system';"
    . "var d=c==='dark'||(c==='system'&&!!window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);"
    . "var r=document.documentElement;r.setAttribute('data-theme',d?'dark':'light');r.setAttribute('data-theme-choice',c)})();";
  drupal_add_html_head(array(
    '#type' => 'html_tag',
    '#tag' => 'script',
    '#value' => $script,
    // Right after the character set, before every stylesheet.
    '#weight' => -999,
  ), 'eldir_colour_mode');
}

/**
 * Preprocessor for theme_page().
 */
function eldir_preprocess_page(&$variables, $hook) {
  // Prepare the svg URL
  if (strpos($variables['logo'], 'eldir')) {
    $variables['svg_logo'] = str_replace('logo.png', 'images-source/aegir_logo_horizontal.svg', $variables['logo']);
  }

  // Overlay is enabled.
  $variables['overlay'] = (module_exists('overlay') && overlay_get_mode() === 'child');

  $variables['tabs2'] = $variables['tabs'];
  unset($variables['tabs']['#secondary']);
  unset($variables['tabs2']['#primary']);

  // Move the local actions into place of the secondary tabs, for now.
  if (is_array($variables['action_links'])) {
    foreach ($variables['action_links'] as $link) {
      if (!is_array($variables['tabs2']['#secondary'])) {
        $variables['tabs2']['#secondary'] = array();
      }
      $variables['tabs2']['#secondary'][] = $link;
      $variables['tabs2']['#theme'] = 'menu_local_tasks';
    }
    $variables['action_links']['#access'] = FALSE;
  }

  if (!isset($variables['title'])) {
    $variables['title'] = isset($variables['node']) ? $variables['node']->title : drupal_get_title();
  }

  $node = menu_get_object();
  if (!empty($node) && !$variables['overlay']) {
    // Add a node type label on node pages to help users.
    $types = node_type_get_types();
    $type = $node->type;
    if (!empty($types[$type])) {
      $variables['title'] = "<span class='label'>{$types[$type]->name}</span>" . $variables['title'];

    }
  }
}

/**
 * Preprocessor for maintenance-page.tpl.php.
 *
 * The maintenance pipeline never runs eldir_preprocess_page(), so the two
 * things page.tpl.php's shell takes from it are prepared here: the SVG logo
 * and the front-page breadcrumb the navigation band shows on every other page.
 */
function eldir_preprocess_maintenance_page(&$variables, $hook) {
  // Prepare the svg URL
  if (!empty($variables['logo']) && strpos($variables['logo'], 'eldir')) {
    $variables['svg_logo'] = str_replace('logo.png', 'images-source/aegir_logo_horizontal.svg', $variables['logo']);
  }

  if (empty($variables['breadcrumb'])) {
    $variables['breadcrumb'] = theme('breadcrumb', array('breadcrumb' => array(l(t('Home'), '<front>'))));
  }

  // Core reads the head in template_process_maintenance_page(), after this.
  _eldir_colour_mode_head();
}

/**
 * Implements hook_css_alter().
 * @TODO: Do this in .info once http://drupal.org/node/575298 is committed.
 */
function eldir_css_alter(&$css) {
  if (isset($css['modules/overlay/overlay-child.css'])) {
    $css['modules/overlay/overlay-child.css']['data'] = drupal_get_path('theme', 'eldir') . '/overlay-child.css';
  }
}

/**
 * Implements hook_menu_local_tasks_alter().
 *
 * BOA blocks system sendmail, so the core "Request new password" flow at
 * user/password cannot deliver reset mail. Drop its local-task tab so it is
 * never offered; control-panel password resets are requested from host support.
 */
function eldir_menu_local_tasks_alter(&$data, $router_item, $root_path) {
  if (isset($data['tabs'][0]['output']) && is_array($data['tabs'][0]['output'])) {
    foreach ($data['tabs'][0]['output'] as $key => $tab) {
      if (isset($tab['#link']['path']) && $tab['#link']['path'] == 'user/password') {
        unset($data['tabs'][0]['output'][$key]);
      }
    }
  }
}

function eldir_preprocess_html(&$variables, $hook) {
  // Core reads the head in template_process_html(), after this.
  _eldir_colour_mode_head();

  $node = menu_get_object();
  if (!empty($node)) {
    $type = $node->type;
    if (!is_array($variables['classes_array'])) {
      $variables['classes_array'] = array();
    }
    $variables['classes_array'][] = " node-page";
    $variables['classes_array'][] = " ntype-{$type}";
  }

  // Add path-based class for a last line of defense
  $current_path = current_path();
  if (!empty($current_path)) {
    if (!is_array($variables['classes_array'])) {
      $variables['classes_array'] = array();
    }
    $variables['classes_array'][] = ' path-' . drupal_html_class(current_path());
  }

  // Add special body class for error pages
#  if (menu_get_active_item() === 0) {
#    $variables['body_classes'] .= ' error-page';
#  }

}

/**
 * Preprocessor for theme_node().
 */
function eldir_preprocess_node(&$variables, $hook) {

  if (!empty($variables['node'])) {
    // Add a node type label on node pages to help users.
    $types = node_type_get_types();
    $type = $variables['node']->type;
    if (!empty($types[$type])) {
      $variables['title'] = "<span class='label'>{$types[$type]->name}</span>" . $variables['title'];
    }
  }
}
