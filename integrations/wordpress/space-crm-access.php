<?php
/**
 * Plugin Name: Space CRM — accès Sales
 * Description: Ajoute à la réponse /oauth/me de WP OAuth Server si la personne est inscrite à un cours Tutor LMS de la catégorie « Sales » (accès au CRM Freelance).
 * Version: 1.2.0
 *
 * Installation : Extensions → Ajouter → Téléverser (zip du dossier space-crm-access/).
 * La catégorie se règle avec la constante SPACE_CRM_COURSE_CATEGORY dans wp-config.php
 * (slug de la catégorie de cours, « sales » par défaut).
 * La page de connexion montrée aux participants se règle avec SPACE_CRM_LOGIN_PATH
 * (« /dashboard/ » par défaut : la connexion Tutor LMS aux couleurs du site).
 */

if (!defined('ABSPATH')) {
    exit;
}

/** true si l'utilisateur est inscrit à au moins un cours de la catégorie Sales. */
function space_crm_has_sales_access($user_id)
{
    $user_id = (int) $user_id;
    if ($user_id <= 0) {
        return false;
    }
    // Les administrateurs du site ont toujours accès (pratique pour tester).
    if (user_can($user_id, 'manage_options')) {
        return true;
    }
    if (!function_exists('tutor_utils')) {
        return false;
    }

    $category = defined('SPACE_CRM_COURSE_CATEGORY') ? SPACE_CRM_COURSE_CATEGORY : 'sales';
    $post_type = function_exists('tutor') ? tutor()->course_post_type : 'courses';

    $course_ids = get_posts(array(
        'post_type'      => $post_type,
        'post_status'    => 'any',
        'fields'         => 'ids',
        'posts_per_page' => -1,
        'tax_query'      => array(array(
            'taxonomy'         => 'course-category',
            'field'            => 'slug',
            'terms'            => $category,
            'include_children' => true,
        )),
    ));

    foreach ($course_ids as $course_id) {
        if (tutor_utils()->is_enrolled($course_id, $user_id)) {
            return true;
        }
    }
    return false;
}

add_filter('wo_me_resource_return', function ($data) {
    if (!is_array($data)) {
        return $data;
    }
    $user_id = isset($data['ID']) ? (int) $data['ID'] : 0;
    $user = $user_id ? get_userdata($user_id) : false;
    $data['first_name'] = $user ? $user->first_name : '';
    $data['space_sales_access'] = space_crm_has_sales_access($user_id);
    return $data;
}, 10, 1);

/**
 * Sur ce site, un autre plugin (serveur OAuth du MCP) occupe déjà /oauth/authorize.
 * Le CRM passe donc par /?oauth=authorize. Mais après la connexion, WP OAuth Server
 * renvoie vers /oauth/authorize?oauth=authorize… : on corrige cette adresse ici.
 */
function space_crm_fix_authorize_url($location)
{
    if (!is_string($location) || strpos($location, 'oauth=authorize') === false) {
        return $location;
    }
    $parts = wp_parse_url($location);
    $path = isset($parts['path']) ? untrailingslashit($parts['path']) : '';
    $home_path = untrailingslashit((string) wp_parse_url(home_url('/'), PHP_URL_PATH));
    if ($path !== $home_path . '/oauth/authorize' || empty($parts['query'])) {
        return $location;
    }
    return home_url('/?' . $parts['query']);
}
add_filter('wp_redirect', 'space_crm_fix_authorize_url', 10, 1);
add_filter('login_redirect', 'space_crm_fix_authorize_url', 99, 1);

/**
 * Quand une personne non connectée arrive depuis le CRM, WP OAuth Server l'envoie vers la page
 * de connexion WordPress classique. On la remplace par la connexion Tutor LMS du site.
 * Tutor renvoie ensuite vers cette même page : space_crm_next indique où reprendre.
 */
add_filter('login_url', function ($login_url, $redirect) {
    if (!is_string($redirect) || strpos($redirect, 'oauth=authorize') === false) {
        return $login_url;
    }
    $path = defined('SPACE_CRM_LOGIN_PATH') ? SPACE_CRM_LOGIN_PATH : '/dashboard/';
    return add_query_arg(
        'space_crm_next',
        rawurlencode(space_crm_fix_authorize_url($redirect)),
        home_url($path)
    );
}, 100, 2);

add_action('template_redirect', function () {
    if (empty($_GET['space_crm_next']) || !is_user_logged_in()) {
        return;
    }
    $next = space_crm_fix_authorize_url(wp_unslash($_GET['space_crm_next']));
    // Seulement vers l'autorisation OAuth de ce site.
    if (strpos($next, home_url('/?')) !== 0 || strpos($next, 'oauth=authorize') === false) {
        return;
    }
    wp_safe_redirect($next);
    exit;
}, 1);
