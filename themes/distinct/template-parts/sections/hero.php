<?php
/**
 * Section: Hero (source: sections/hero.html)
 * Editable fields: title (wysiwyg), copy, cta_label, cta_url, photo_1, photo_2, photo_3
 */
?>
<!-- ===== Section: Hero (Figma 10443:971) ===== -->
<section class="hero">
  <!-- Group 1 — blurred gradient glow rectangles (Figma 10850:2232) -->
  <div class="hero__glow" aria-hidden="true">
    <div class="hero__glow-rect hero__glow-rect--1"></div>
    <div class="hero__glow-rect hero__glow-rect--2"></div>
  </div>

  <!-- Left text container (Figma 12884:2908) -->
  <div class="hero__content">
    <h1 class="hero__title"><?php echo dt_rich( 'title', 'Live Data Intelligence for <span class="hero__title-accent">Global Brands</span>' ); ?></h1>
    <p class="hero__copy"><?php echo esc_html( dt_field( 'copy', "Concerts. Tournaments. Fan zones. Consumers choose to show up. Then it's over. Intelligence from those moments disappear as quickly as it appeared. DISTINCT is built to turn what actually happened into declared behavioral intelligence that gets sharper with every moment." ) ); ?></p>
    <div class="hero__cta-row">
      <a class="btn-primary hero__cta" href="<?php echo esc_url( dt_field( 'cta_url', '#' ) ); ?>">
        <?php echo esc_html( dt_field( 'cta_label', 'Unlock Your Live Moments' ) ); ?>
        <img class="btn-arrow" src="<?php echo dt_asset( 'assets/svg/arrow-I12884-2913;10206:5959.svg' ); ?>" alt="" width="24" height="24">
      </a>
    </div>
  </div>

  <!-- Right collage "Hero Layout 3" (Figma 12884:2920) -->
  <div class="hero__collage">
    <!-- BG circles (Figma I12884:2920;11082:7595) -->
    <div class="hero__ring hero__ring--solid" aria-hidden="true"></div>
    <svg class="hero__ring hero__ring--gradient" width="580" height="580" viewBox="0 0 580 580" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="hero-ring-grad" x1="580" y1="174" x2="522" y2="464" gradientUnits="userSpaceOnUse">
          <stop stop-color="#31C4CE"/>
          <stop offset="1" stop-color="#31C4CE" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <circle cx="290" cy="290" r="289.4" stroke="url(#hero-ring-grad)" stroke-width="1.2"/>
    </svg>

    <!-- Photo frames (Figma Tech Environment 11082:7284 / 7285 / 7286) -->
    <?php $photo_1 = dt_img( 'photo_1', 'assets/img/tech-environment-I12884-2920;11082:7284.png', 'Fans photographing a football match' ); ?>
    <img class="hero__photo hero__photo--1" src="<?php echo esc_url( $photo_1['url'] ); ?>" alt="<?php echo esc_attr( $photo_1['alt'] ); ?>">
    <?php $photo_2 = dt_img( 'photo_2', 'assets/img/tech-environment-I12884-2920;11082:7285.png', 'Concert crowd under stage lights' ); ?>
    <img class="hero__photo hero__photo--2" src="<?php echo esc_url( $photo_2['url'] ); ?>" alt="<?php echo esc_attr( $photo_2['alt'] ); ?>">
    <div class="hero__photo hero__photo--3">
      <?php $photo_3 = dt_img( 'photo_3', 'assets/img/tech-environment-I12884-2920;11082:7286.png', 'Woman checking her phone in an event crowd' ); ?>
      <img src="<?php echo esc_url( $photo_3['url'] ); ?>" alt="<?php echo esc_attr( $photo_3['alt'] ); ?>">
    </div>

    <!-- Hero card 2 — equalizer glass card (Figma 11082:7287) -->
    <div class="hero__eq-card">
      <p class="hero__eq-title">Get Data In Seconds, Not Weeks</p>
      <div class="hero__eq-bars">
        <div class="hero__eq-col">
          <div class="hero__eq-bar hero__eq-bar--1"></div>
          <p class="hero__eq-label">Booth Visits</p>
        </div>
        <div class="hero__eq-col">
          <div class="hero__eq-bar hero__eq-bar--2"></div>
          <p class="hero__eq-label">Dwell Time</p>
        </div>
        <div class="hero__eq-col">
          <div class="hero__eq-bar hero__eq-bar--3"></div>
          <p class="hero__eq-label">Prize Redemptions</p>
        </div>
      </div>
    </div>

    <!-- Glassmorphism Notification Card (Figma 11082:7300) -->
    <div class="hero__notif">
      <div class="hero__notif-header">
        <img src="<?php echo dt_asset( 'assets/svg/overlay-I12884-2920;11082:7302.svg' ); ?>" alt="" width="27" height="27">
        <p class="hero__notif-title">Welcome back, Emily!</p>
      </div>
      <p class="hero__notif-body">Because you were at our London event, here is an exclusive offer for today.</p>
      <div class="hero__notif-footer">
        <div class="hero__notif-expiry">
          <img src="<?php echo dt_asset( 'assets/svg/container-I12884-2920;11082:7310.svg' ); ?>" alt="" width="10" height="12">
          <span class="hero__notif-expiry-text">Expires in 29:59</span>
        </div>
        <span class="hero__notif-claim">Claim</span>
      </div>
    </div>

    <!-- ACT Capture chip card (Figma 11082:7316) -->
    <div class="hero__act">
      <div class="hero__act-chip">
        <img src="<?php echo dt_asset( 'assets/svg/container-I12884-2920;11082:7318.svg' ); ?>" alt="" width="30" height="30">
        <p class="hero__act-title">ACT Capture</p>
      </div>
      <div class="hero__act-rows">
        <p class="hero__act-row"><span class="hero__act-key">IDENTITY:</span><span class="hero__act-value">Emily, Profile Recognized</span></p>
        <p class="hero__act-row"><span class="hero__act-key">ACT:</span><span class="hero__act-value">QR code Scan, Sport Event</span></p>
      </div>
    </div>

    <!-- Counter Ticket ACT captured (Figma 11082:7611) -->
    <div class="hero__counter">
      <div class="hero__counter-head">
        <p class="hero__counter-title">Captured in the Moment.</p>
        <p class="hero__live"><span class="hero__live-dot"></span><span class="hero__live-text">Live</span></p>
      </div>
      <div class="hero__counter-stat">
        <p class="hero__counter-number">9,000</p>
        <p class="hero__counter-caption">Actionable Consumer Touchpoints (ACTs)</p>
      </div>
      <img class="hero__counter-icon" src="<?php echo dt_asset( 'assets/svg/icon-I12884-2920;11082:7618.svg' ); ?>" alt="" width="16" height="21">
    </div>
  </div>

  <!-- Circle pulse instances (Figma 10487:2792 / 10487:2899) -->
  <img class="hero__pulse hero__pulse--1" src="<?php echo dt_asset( 'assets/svg/circle-pulse-10487-2792.svg' ); ?>" alt="" width="96" height="96" aria-hidden="true">
  <img class="hero__pulse hero__pulse--2" src="<?php echo dt_asset( 'assets/svg/circle-pulse-10487-2899.svg' ); ?>" alt="" width="96" height="96" aria-hidden="true">
</section>
