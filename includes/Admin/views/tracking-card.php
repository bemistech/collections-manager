<?php
/**
 * Tracking destination form.
 *
 * @var string $destination Saved destination: gtm, ga or none.
 *
 * @package CollectionsManager
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$choices = array(
	'gtm'  => array( __( 'Google Tag Manager', 'collections-manager' ), __( 'Adds events to the data layer. Your container needs a tag to forward them.', 'collections-manager' ) ),
	'ga'   => array( __( 'Google Analytics', 'collections-manager' ), __( 'Sends events straight to the Google tag already on your site.', 'collections-manager' ) ),
	'none' => array( __( 'Browser event only', 'collections-manager' ), __( 'Sends nothing to Google. Use the event below to connect another tool.', 'collections-manager' ) ),
);
$example = "document.addEventListener( 'collections-manager:track', ( { detail } ) => {\n\tconst { event, ...details } = detail;\n\tposthog.capture( event, details );\n} );";
$updated = isset( $_GET['updated'] ) ? sanitize_key( wp_unslash( $_GET['updated'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
?>
<div class="cm-dash-card">
	<h2><?php esc_html_e( 'Tracking', 'collections-manager' ); ?></h2>
	<p><?php esc_html_e( 'The Collections Browser reports collection_view when half a collection has been on screen for one second, collection_open when it is opened, and collection_click when an item in it is clicked. Each includes collection_placement, collection_name and collection_id. Clicks add collection_item (the title) and collection_item_url.', 'collections-manager' ); ?></p>
	<?php if ( 'tracking-saved' === $updated ) : ?>
		<div class="notice notice-success inline"><p><?php esc_html_e( 'Tracking saved.', 'collections-manager' ); ?></p></div>
	<?php endif; ?>
	<form method="post" action="<?php echo esc_url( \CollectionsManager\Admin\SettingsPage::url() ); ?>">
		<?php wp_nonce_field( 'collections_manager_save_tracking' ); ?>
		<input type="hidden" name="collections_manager_save_tracking" value="1">
		<fieldset>
			<legend><strong><?php esc_html_e( 'Send stats to', 'collections-manager' ); ?></strong></legend>
			<?php foreach ( $choices as $value => $choice ) : ?>
				<p>
					<label>
						<input type="radio" name="collections_manager_tracking" value="<?php echo esc_attr( $value ); ?>" <?php checked( $destination, $value ); ?>>
						<?php echo esc_html( $choice[0] ); ?>
					</label><br>
					<span class="description"><?php echo esc_html( $choice[1] ); ?></span>
				</p>
			<?php endforeach; ?>
		</fieldset>
		<p class="description"><?php esc_html_e( 'If your site uses a page cache, clear it after changing this.', 'collections-manager' ); ?></p>
		<?php submit_button( __( 'Save tracking', 'collections-manager' ) ); ?>
	</form>
	<p><strong><?php esc_html_e( 'Other analytics tools', 'collections-manager' ); ?></strong></p>
	<p><?php esc_html_e( 'Every choice above also fires a collections-manager:track event in the browser. For example, with PostHog:', 'collections-manager' ); ?></p>
	<pre style="overflow:auto;padding:12px;background:#f6f7f7;"><code style="padding:0;background:none;"><?php echo esc_html( $example ); ?></code></pre>
</div>
