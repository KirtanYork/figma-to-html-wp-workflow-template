<?php
/**
 * Section: How It Works (source: sections/how-it-works.html)
 * Editable fields: pill, title, subtitle, cta_label, cta_url, photo
 */
?>
<!-- ===== Section: How It Works (Figma 10443:1140) ===== -->
<section class="how">
  <div class="container">
    <div class="how__panel">
      <!-- Decorative bar chart background (Figma "Group 1", opacity 0.26) -->
      <svg class="how__bars" width="1433.4" height="385" viewBox="0 0 1433.4 385" fill="none" aria-hidden="true">
        <g fill="#0c2457">
          <rect x="0" y="299.5" width="45.6" height="85.5"/>
          <rect x="47.9" y="192.5" width="45.6" height="192.5"/>
          <rect x="95.7" y="256.7" width="45.6" height="128.3"/>
          <rect x="143.6" y="128.3" width="45.6" height="256.7"/>
          <rect x="191.4" y="21.4" width="45.6" height="363.6"/>
          <rect x="239.3" y="213.9" width="45.6" height="171.1"/>
          <rect x="287.1" y="278.1" width="45.6" height="106.9"/>
          <rect x="335" y="149.7" width="45.6" height="235.3"/>
          <rect x="382.8" y="0" width="45.6" height="385"/>
          <rect x="430.7" y="85.6" width="45.6" height="299.4"/>
          <rect x="478.5" y="235.3" width="45.6" height="149.7"/>
          <rect x="526.4" y="171.1" width="45.6" height="213.9"/>
          <rect x="574.3" y="42.8" width="45.6" height="342.2"/>
          <rect x="622.1" y="299.5" width="45.6" height="85.5"/>
          <rect x="670" y="192.5" width="45.6" height="192.5"/>
          <rect x="717.8" y="256.7" width="45.6" height="128.3"/>
          <rect x="765.7" y="128.3" width="45.6" height="256.7"/>
          <rect x="813.5" y="21.4" width="45.6" height="363.6"/>
          <rect x="861.4" y="213.9" width="45.6" height="171.1"/>
          <rect x="909.2" y="278.1" width="45.6" height="106.9"/>
          <rect x="957.1" y="149.7" width="45.6" height="235.3"/>
          <rect x="1004.9" y="0" width="45.6" height="385"/>
          <rect x="1052.8" y="85.6" width="45.6" height="299.4"/>
          <rect x="1100.7" y="235.3" width="45.6" height="149.7"/>
          <rect x="1148.5" y="171.1" width="45.6" height="213.9"/>
          <rect x="1196.4" y="42.8" width="45.6" height="342.2"/>
          <rect x="1244.2" y="299.5" width="45.6" height="85.5"/>
          <rect x="1292.1" y="192.5" width="45.6" height="192.5"/>
          <rect x="1339.9" y="256.7" width="45.6" height="128.3"/>
          <rect x="1387.8" y="128.3" width="45.6" height="256.7"/>
        </g>
      </svg>

      <header class="how__header">
        <span class="how__pill"><?php echo esc_html( dt_field( 'pill', 'How It Works' ) ); ?></span>
        <h2 class="how__title"><?php echo dt_rich( 'title', 'From Follow-Up to <span class="how__accent">Follow-Through</span>' ); ?></h2>
        <p class="how__subtitle"><?php echo esc_html( dt_field( 'subtitle', 'DISTINCT moves you from post-event follow-up to live event follow-through.' ) ); ?></p>
      </header>

      <div class="how__body">
        <div class="how__steps">
          <div class="how__grid">
            <article class="how__step">
              <span class="how__num">01</span>
              <h3 class="how__step-title">Capture</h3>
              <p class="how__step-text">DISTINCT captures and consolidates your live ACT data, from all touchpoints, into one unified platform infrastructure.</p>
            </article>
            <article class="how__step">
              <span class="how__num">02</span>
              <h3 class="how__step-title">Deliver</h3>
              <p class="how__step-text">DISTINCT instantly routes the data to your CRM and other existing customer platforms, ensuring every live interaction flows across your entire MarTech stack.</p>
            </article>
            <article class="how__step">
              <span class="how__num">03</span>
              <h3 class="how__step-title">Engage</h3>
              <p class="how__step-text">With live, sequential interaction data in-hand, DISTINCT enables you to trigger personalized engagement actions to each customer in real-time.</p>
            </article>
            <article class="how__step">
              <span class="how__num">04</span>
              <h3 class="how__step-title">Analyze</h3>
              <p class="how__step-text">DISTINCT provides rich analytics and AI-powered insights that transform static event data into actionable intelligence for long-term customer engagement.</p>
            </article>
          </div>
          <a class="btn-primary how__cta" href="<?php echo esc_url( dt_field( 'cta_url', '#' ) ); ?>">
            <?php echo esc_html( dt_field( 'cta_label', 'Unlock Your Live Moments' ) ); ?>
            <img class="btn-arrow" src="<?php echo dt_asset( 'assets/svg/arrow-I10443-1217;10206:5959.svg' ); ?>" alt="" width="24" height="24">
          </a>
        </div>

        <figure class="how__media">
          <?php $photo = dt_img( 'photo', 'assets/img/imagewithfallback-I10443-1218;10332:1110.png', 'Crowd at a night fair with a lit ferris wheel' ); ?>
          <img class="how__photo" src="<?php echo esc_url( $photo['url'] ); ?>" alt="<?php echo esc_attr( $photo['alt'] ); ?>" width="364" height="485">
          <aside class="how__notif">
            <div class="how__notif-head">
              <img class="how__notif-icon" src="<?php echo dt_asset( 'assets/svg/overlay-I10443-1218;10332:1176.svg' ); ?>" alt="" width="37" height="37">
              <strong class="how__notif-title">Welcome back, Sarah!</strong>
            </div>
            <p class="how__notif-sub">Claim your 30-minute exclusive offer</p>
            <div class="how__notif-foot">
              <span class="how__expires">
                <img src="<?php echo dt_asset( 'assets/svg/container-I10443-1218;10332:1184.svg' ); ?>" alt="" width="12" height="14">
                Expires in 29:59
              </span>
              <a class="how__claim" href="#">Claim</a>
            </div>
          </aside>
        </figure>
      </div>
    </div>
  </div>
</section>
