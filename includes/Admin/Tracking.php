<?php
/**
 * Tracking destination setting.
 *
 * @package CollectionsManager
 */

namespace CollectionsManager\Admin;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Chooses where collection views, opens and clicks are sent.
 */
class Tracking {

	const OPTION       = 'collections_manager_tracking';
	const DESTINATIONS = array( 'gtm', 'ga', 'none' );

	/**
	 * Register the save handler.
	 */
	public static function register() {
		add_action( 'admin_init', array( __CLASS__, 'handle_save' ) );
	}

	/**
	 * Where stats go: gtm, ga or none. The browser event fires for all three.
	 *
	 * @return string
	 */
	public static function destination() {
		$saved = get_option( self::OPTION, 'gtm' );
		return in_array( $saved, self::DESTINATIONS, true ) ? $saved : 'gtm';
	}

	/**
	 * Persist the destination.
	 */
	public static function handle_save() {
		if ( ! isset( $_POST['collections_manager_save_tracking'] ) ) {
			return;
		}
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to change Collections settings.', 'collections-manager' ) );
		}
		check_admin_referer( 'collections_manager_save_tracking' );

		$destination = isset( $_POST['collections_manager_tracking'] ) ? sanitize_key( wp_unslash( $_POST['collections_manager_tracking'] ) ) : '';
		if ( in_array( $destination, self::DESTINATIONS, true ) ) {
			update_option( self::OPTION, $destination );
		}

		wp_safe_redirect( SettingsPage::url( array( 'updated' => 'tracking-saved' ) ) );
		exit;
	}

	/**
	 * Output the Tracking card on the Settings tab.
	 */
	public static function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$destination = self::destination();
		require COLLECTIONS_MANAGER_PATH . 'includes/Admin/views/tracking-card.php';
	}
}
