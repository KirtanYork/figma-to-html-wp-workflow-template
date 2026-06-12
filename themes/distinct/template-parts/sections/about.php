<?php
/**
 * Section: About (source: sections/about.html)
 * Editable fields: pill, title, para_1, para_2, cta_label, cta_url
 */
?>
<!-- ===== Section: About (Figma 10443:1219) ===== -->
<section class="about">
  <div class="container">
    <div class="about__inner">

      <!-- Unified profile diagram (Figma instance 10508:3779) -->
      <div class="about__visual" aria-hidden="true">
        <svg class="about__orbit" width="470" height="470" viewBox="0 0 470 470" fill="none">
          <defs>
            <linearGradient id="about-orbit-grad" x1="0.9" y1="0.8" x2="0.9" y2="0.2">
              <stop offset="0" stop-color="#31c4ce" stop-opacity="0"/>
              <stop offset="1" stop-color="#31c4ce"/>
            </linearGradient>
          </defs>
          <circle cx="235" cy="235" r="234.5" stroke="#0f2d6d"/>
          <circle cx="235" cy="235" r="234.5" stroke="url(#about-orbit-grad)"/>
        </svg>

        <!-- Central profile card -->
        <div class="about__card">
          <div class="about__card-head">
            <span class="about__avatar">
              <img src="<?php echo dt_asset( 'assets/svg/avatar-I10508-3779;10508:4038.svg' ); ?>" alt="" width="64" height="64">
            </span>
            <span class="about__name">
              <strong>Alex T.</strong>
              <small>Unified Profile</small>
            </span>
          </div>
          <div class="about__chips">
            <span class="about__chip"><img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10508:4047.svg' ); ?>" alt="" width="14" height="14">Identity</span>
            <span class="about__chip"><img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10508:4052.svg' ); ?>" alt="" width="14" height="14">Location</span>
            <span class="about__chip"><img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10508:4057.svg' ); ?>" alt="" width="14" height="14">Interests</span>
            <span class="about__chip"><img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10508:4061.svg' ); ?>" alt="" width="14" height="14">Events Attended</span>
            <span class="about__chip"><img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10508:4068.svg' ); ?>" alt="" width="14" height="14">Purchase Intent</span>
          </div>
          <div class="about__progress">
            <span class="about__progress-row">
              <span class="about__progress-label">Profile Enrichment</span>
              <b class="about__progress-pct">100%</b>
            </span>
            <span class="about__progress-bar"><i></i></span>
          </div>
        </div>

        <!-- Orbiting app icons -->
        <div class="about__app" style="left: 248.2px; top: 13px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4131.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: -29.9px;">Basketball Final Four</span>
        </div>
        <div class="about__app" style="left: 450px; top: 124px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4120.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: -1.4px;">Fan Fest</span>
        </div>
        <div class="about__app" style="left: 462px; top: 334px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4080.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: -21.7px;">Amusement Park</span>
        </div>
        <div class="about__app" style="left: 306.8px; top: 460px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4147.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: 0.4px;">F1 Race</span>
        </div>
        <div class="about__app" style="left: 48.8px; top: 352px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4095.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: -21.5px;">European Soccer</span>
        </div>
        <div class="about__app" style="left: 31px; top: 106px;">
          <img src="<?php echo dt_asset( 'assets/svg/container-I10508-3779;10508:4107.svg' ); ?>" alt="" width="78" height="78">
          <span class="about__dots"><i></i><i></i><i></i></span>
          <span class="about__app-label" style="left: -14.9px;">Music Festival</span>
        </div>

        <!-- Email pill -->
        <div class="about__email">
          <img src="<?php echo dt_asset( 'assets/svg/icon-I10508-3779;10548:4276.svg' ); ?>" alt="" width="14" height="14">
          <span>alex.t@example.com</span>
          <i></i>
        </div>
      </div>

      <!-- Copy column -->
      <div class="about__content">
        <div class="about__head">
          <span class="about__pill"><?php echo esc_html( dt_field( 'pill', 'About Us' ) ); ?></span>
          <h2 class="about__title"><?php echo dt_rich( 'title', 'We Help <span class="about__accent">Brands ACT</span> on What&rsquo;s Happening Now' ); ?></h2>
          <p class="about__para"><?php echo esc_html( dt_field( 'para_1', 'Live engagement has always been the most powerful space a brand can occupy. For the first time, it\'s also the most intelligent.' ) ); ?></p>
          <p class="about__para"><?php echo esc_html( dt_field( 'para_2', 'At DISTINCT, we&rsquo;re making every live brand moment measurable and transforming them into actionable intelligence, bringing you closer than ever to your customers.' ) ); ?></p>
        </div>

        <div class="about__stats">
          <div class="about__stat about__stat--tall">
            <b>150+ ACTs</b>
            <span>Actionable Consumer Touchpoints</span>
          </div>
          <div class="about__stat about__stat--tall">
            <b>#M</b>
            <span>ACTs collected</span>
          </div>
          <div class="about__stat">
            <b>#%</b>
            <span>client retention</span>
          </div>
          <div class="about__stat">
            <b>#</b>
            <span>global markets served</span>
          </div>
        </div>

        <a class="btn-primary about__cta" href="<?php echo esc_url( dt_field( 'cta_url', '#' ) ); ?>"><?php echo esc_html( dt_field( 'cta_label', 'Learn More About DISTINCT' ) ); ?></a>
      </div>

    </div>
  </div>
</section>
