<?php
/**
 * Section: CTA (source: sections/cta.html)
 * Editable fields: title, copy, cta_label, cta_url
 */
?>
<!-- ===== Section: CTA (Figma 10443:1315) ===== -->
<section class="cta above-lines">
  <div class="cta__panel container">
    <!-- Equalizer bar silhouettes (Figma Group 3 / Frame 2, masked by Rectangle 6 gradient) -->
    <div class="cta__bars" aria-hidden="true">
      <svg viewBox="0 0 1738.6 434" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <rect x="0" y="184.1" width="41.7" height="92.5" fill="#4d55fd"/>
        <rect x="44.3" y="126.3" width="41.7" height="208.2" fill="#4d55fd"/>
        <rect x="88.7" y="161" width="41.7" height="138.8" fill="#4d55fd"/>
        <rect x="133" y="91.6" width="41.7" height="277.6" fill="#4d55fd"/>
        <rect x="177.4" y="33.7" width="41.7" height="393.2" fill="#4d55fd"/>
        <rect x="221.7" y="137.8" width="41.7" height="185.1" fill="#4d55fd"/>
        <rect x="266.1" y="172.5" width="41.7" height="115.7" fill="#4d55fd"/>
        <rect x="310.4" y="103.1" width="41.7" height="254.4" fill="#4d55fd"/>
        <rect x="354.7" y="22.2" width="41.7" height="416.4" fill="#4d55fd"/>
        <rect x="399.1" y="68.4" width="41.7" height="323.8" fill="#4d55fd"/>
        <rect x="443.4" y="149.4" width="41.7" height="161.9" fill="#4d55fd"/>
        <rect x="487.8" y="114.7" width="41.7" height="231.3" fill="#4d55fd"/>
        <rect x="532.1" y="45.3" width="41.7" height="370.1" fill="#4d55fd"/>
        <rect x="576.4" y="184.1" width="41.7" height="92.5" fill="#4d55fd"/>
        <rect x="620.8" y="126.3" width="41.7" height="208.2" fill="#4d55fd"/>
        <rect x="665.1" y="161" width="41.7" height="138.8" fill="#4d55fd"/>
        <rect x="709.5" y="91.6" width="41.7" height="277.6" fill="#4d55fd"/>
        <rect x="753.8" y="184.1" width="41.7" height="92.5" fill="#4d55fd"/>
        <rect x="798.2" y="33.7" width="41.7" height="393.2" fill="#4d55fd"/>
        <rect x="842.5" y="126.3" width="41.7" height="208.2" fill="#4d55fd"/>
        <rect x="886.8" y="137.8" width="41.7" height="185.1" fill="#4d55fd"/>
        <rect x="931.2" y="161" width="41.7" height="138.8" fill="#4d55fd"/>
        <rect x="975.5" y="172.5" width="41.7" height="115.7" fill="#4d55fd"/>
        <rect x="1019.9" y="91.6" width="41.7" height="277.6" fill="#4d55fd"/>
        <rect x="1064.2" y="103.1" width="41.7" height="254.4" fill="#4d55fd"/>
        <rect x="1108.6" y="33.7" width="41.7" height="393.2" fill="#4d55fd"/>
        <rect x="1152.9" y="22.2" width="41.7" height="416.4" fill="#4d55fd"/>
        <rect x="1197.2" y="137.8" width="41.7" height="185.1" fill="#4d55fd"/>
        <rect x="1241.6" y="68.4" width="41.7" height="323.8" fill="#4d55fd"/>
        <rect x="1285.9" y="172.5" width="41.7" height="115.7" fill="#4d55fd"/>
        <rect x="1330.3" y="149.4" width="41.7" height="161.9" fill="#4d55fd"/>
        <rect x="1374.6" y="103.1" width="41.7" height="254.4" fill="#4d55fd"/>
        <rect x="1418.9" y="114.7" width="41.7" height="231.3" fill="#4d55fd"/>
        <rect x="1463.3" y="22.2" width="41.7" height="416.4" fill="#4d55fd"/>
        <rect x="1507.6" y="45.3" width="41.7" height="370.1" fill="#4d55fd"/>
        <rect x="1552" y="184.1" width="41.7" height="92.5" fill="#4d55fd"/>
        <rect x="1596.3" y="126.3" width="41.7" height="208.2" fill="#4d55fd"/>
        <rect x="1640.7" y="161" width="41.7" height="138.8" fill="#4d55fd"/>
        <rect x="1685" y="91.6" width="41.7" height="277.6" fill="#4d55fd"/>
      </svg>
    </div>
    <div class="cta__copy">
      <h2 class="cta__title"><?php echo dt_rich( 'title', 'Every <span class="cta__title-accent">Live Moment.</span>' ); ?></h2>
      <p class="cta__subtitle"><?php echo esc_html( dt_field( 'copy', 'Reach out to see how DISTINCT closes your live data gap.' ) ); ?></p>
    </div>
    <a href="<?php echo esc_url( dt_field( 'cta_url', '#' ) ); ?>" class="btn-primary cta__btn"><?php echo esc_html( dt_field( 'cta_label', 'Unlock Your Live Moments' ) ); ?> <img class="btn-arrow" src="<?php echo dt_asset( 'assets/svg/arrow-I10443-1364;10206:5959.svg' ); ?>" alt="" width="24" height="24"></a>
  </div>
</section>
