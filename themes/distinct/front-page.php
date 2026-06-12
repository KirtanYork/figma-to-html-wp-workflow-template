<?php get_header(); ?>
<?php
$dt_default_sections = array( 'hero', 'value', 'who-uses', 'compliance', 'how-it-works', 'about', 'resources', 'cta' );
if ( function_exists( 'have_rows' ) && have_rows( 'page_sections' ) ) {
	while ( have_rows( 'page_sections' ) ) {
		the_row();
		get_template_part( 'template-parts/sections/' . sanitize_file_name( get_row_layout() ) );
	}
} else {
	foreach ( $dt_default_sections as $dt_section ) {
		get_template_part( 'template-parts/sections/' . $dt_section );
	}
}
?>
<?php get_footer(); ?>
