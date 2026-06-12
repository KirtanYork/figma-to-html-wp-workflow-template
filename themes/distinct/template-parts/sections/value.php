<?php
/**
 * Section: DISTINCT Value (source: sections/value.html)
 * Editable fields: pill, heading, lede
 * Hardcoded: comparison diagram (decorative mock-UI), 4-card value grid (repeated items, first pass).
 */
?>
<!-- ===== Section: DISTINCT Value (Figma 10443:988) ===== -->
<section class="value">
  <div class="container value__intro">
    <div class="value__copy">
      <span class="value__pill"><?php echo esc_html( dt_field( 'pill', 'DISTINCT Value' ) ); ?></span>
      <h2 class="value__heading"><?php echo dt_rich( 'heading', 'The Data You&rsquo;re Missing at Every <span class="value__accent">Live Event</span>' ); ?></h2>
      <p class="value__lede"><?php echo esc_html( dt_field( 'lede', 'Traditional marketing technology was built for digital customer interactions. DISTINCT brings that rich, online level of intelligence to offline brand experiences.' ) ); ?></p>
    </div>

    <!-- Diagram: District Unified 2 (Figma 10500:1461) -->
    <div class="value__diagram" role="img" aria-label="Traditional data: disconnected, linear, incomplete. DISTINCT data: unified, continuous, compounding.">
      <div class="value__diagram-inner">
        <div class="value__diag-side value__diag-side--traditional">
          <div class="value__diag-lines">
            <div class="value__diag-line value__diag-line--1">
              <span class="value__diag-label value__diag-label--qr">QR scan</span>
              <span class="value__diag-dot value__diag-dot--1"></span>
            </div>
            <div class="value__diag-line value__diag-line--2">
              <span class="value__diag-label value__diag-label--checkin">Event check-in</span>
              <span class="value__diag-dot value__diag-dot--2"></span>
            </div>
            <div class="value__diag-line value__diag-line--3">
              <span class="value__diag-dot value__diag-dot--3"></span>
            </div>
            <div class="value__diag-line value__diag-line--4">
              <span class="value__diag-label value__diag-label--pos">POS transaction</span>
              <span class="value__diag-dot value__diag-dot--4"></span>
            </div>
          </div>
          <div class="value__diag-caption">
            <p class="value__diag-caption-title">Traditional</p>
            <p class="value__diag-caption-sub">Disconnected. Linear. Incomplete.</p>
          </div>
        </div>

        <div class="value__diag-divider"></div>

        <div class="value__diag-side value__diag-side--distinct">
          <div class="value__diag-radial">
            <img class="value__diag-rings" src="<?php echo dt_asset( 'assets/svg/svg-I10500-1461;10500:1385.svg' ); ?>" alt="" width="160" height="160">
            <img class="value__diag-core" src="<?php echo dt_asset( 'assets/svg/overlay-border-shadow-overlayblur-I10500-1461;10500:1389.svg' ); ?>" alt="" width="112" height="112">
            <span class="value__orbit-dot value__orbit-dot--1"></span>
            <span class="value__orbit-dot value__orbit-dot--2"></span>
            <span class="value__orbit-dot value__orbit-dot--3"></span>
            <span class="value__radial-label value__radial-label--qr">QR scan</span>
            <span class="value__radial-label value__radial-label--pos">POS transaction</span>
            <span class="value__radial-label value__radial-label--checkin">Event check-in</span>
          </div>
          <div class="value__diag-caption value__diag-caption--distinct">
            <p class="value__diag-caption-title">DISTINCT</p>
            <p class="value__diag-caption-sub">Unified. Continuous. Compounding.</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="container value__grid">
    <article class="value__card">
      <img class="value__card-icon" src="<?php echo dt_asset( 'assets/svg/frame-11318-1650.svg' ); ?>" alt="" width="64" height="64">
      <div class="value__card-body">
        <h3 class="value__card-title">Collect Deeper Live Data</h3>
        <p class="value__card-text">Live event data is usually spotty or missing altogether. DISTINCT captures data from every <strong class="value__em">Actionable Consumer Touchpoint (ACT)</strong> &mdash; from merch stations, photo booths, and more &mdash; so you can start truly understanding consumer behavior at your live experiences.</p>
      </div>
    </article>
    <article class="value__card">
      <img class="value__card-icon" src="<?php echo dt_asset( 'assets/svg/frame-11318-1655.svg' ); ?>" alt="" width="64" height="64">
      <div class="value__card-body">
        <h3 class="value__card-title">Unify All Data in One Platform</h3>
        <p class="value__card-text">When ACT data does get collected today, it disappears into multiple separate systems where it often sits unused. DISTINCT turns siloed, disjointed activation metrics into standardized customer journey data that flows directly into your existing MarTech stack.</p>
      </div>
    </article>
    <article class="value__card">
      <img class="value__card-icon" src="<?php echo dt_asset( 'assets/svg/frame-11318-1661.svg' ); ?>" alt="" width="64" height="64">
      <div class="value__card-body">
        <h3 class="value__card-title">Get Data In Seconds, Not Weeks</h3>
        <p class="value__card-text">Analyzing activation data a month after the experience does little to grow your experiential marketing ROI. DISTINCT routes first-party interaction data to your CRM in real-time, giving you the intelligence needed to present your customers with relevant, personalized offers while they&rsquo;re still on-site.</p>
      </div>
    </article>
    <article class="value__card">
      <img class="value__card-icon" src="<?php echo dt_asset( 'assets/svg/frame-11318-1665.svg' ); ?>" alt="" width="64" height="64">
      <div class="value__card-body">
        <h3 class="value__card-title">Eliminate Compliance Exposure</h3>
        <p class="value__card-text">Most activation vendors collecting consumer data lack proper data processing coverage and security, creating compliance exposure for your brand. DISTINCT comes with built-in GDPR, CCPA, and SOC II certification frameworks to mitigate your data privacy risk.</p>
      </div>
    </article>
  </div>
</section>
