<?php
/**
 * Section: Who Uses DISTINCT (source: sections/who-uses.html)
 * Editable fields: pill, title, panel_title, panel_desc, cta_label, cta_url, photo
 * Hardcoded: 3 tab cards (repeated items, first pass), panel bullet list (repeated items),
 * profile/POS mock-UI cards (decorative, aria-hidden), tab interaction script.
 */
?>
<!-- ===== Section: Who Uses DISTINCT (Figma 10443:1043) ===== -->
<section class="who" id="who-uses">
  <div class="who__inner container">
    <header class="who__header">
      <span class="who__pill"><?php echo esc_html( dt_field( 'pill', 'Who Uses DISTINCT?' ) ); ?></span>
      <h2 class="who__title"><?php echo dt_rich( 'title', '<span class="who__title-teal">Global Brands, Venues, and Agencies</span><br>Grow with DISTINCT' ); ?></h2>
    </header>

    <div class="who__tabs">
      <div class="who__tablist" role="tablist" aria-label="Who Uses DISTINCT?">
        <button class="who__tab" type="button" role="tab" aria-selected="false">
          <span class="who__tab-img"><img src="<?php echo dt_asset( 'assets/img/image-I10443-1051;10302:3169.png' ); ?>" alt="Consumer brand activation"></span>
          <span class="who__tab-name">Consumer Brands</span>
          <span class="who__tab-sub">CPG, telecom, beverage, financial institutions.</span>
        </button>
        <button class="who__tab" type="button" role="tab" aria-selected="false">
          <span class="who__tab-img"><img src="<?php echo dt_asset( 'assets/img/image-I10443-1051;10302:3176.png' ); ?>" alt="Sports and entertainment venue"></span>
          <span class="who__tab-name">Sports &amp; Entertainment</span>
          <span class="who__tab-sub">Leagues, teams, venues, rightsholders.</span>
        </button>
        <button class="who__tab who__tab--active" type="button" role="tab" aria-selected="true">
          <span class="who__tab-img"><img src="<?php echo dt_asset( 'assets/img/image-I10443-1051;10302:3183.png' ); ?>" alt="Experiential agency brand booth"></span>
          <span class="who__tab-name">Experiential Agencies &amp; Vendors</span>
          <span class="who__tab-sub">Brand marketing partners, activation technology providers.</span>
        </button>
      </div>

      <div class="who__panel" role="tabpanel">
        <div class="who__glow" aria-hidden="true"></div>
        <div class="who__panel-grid">
          <div class="who__panel-copy">
            <h3 class="who__panel-title"><?php echo esc_html( dt_field( 'panel_title', 'Experiential Agencies & Vendors' ) ); ?></h3>
            <p class="who__panel-desc"><?php echo esc_html( dt_field( 'panel_desc', 'Agencies and tech vendors need to be able to show clear value to the brands they work with. Experiential Managers and Analytics Leads use DISTINCT as an activation platform to:' ) ); ?></p>
            <ul class="who__panel-list">
              <li>Win more brand pitches by offering richer measurement and reporting</li>
              <li>Grow account revenue with high-margin data strategy services</li>
              <li>Simplify compliance with a single framework across every client</li>
            </ul>
            <a class="btn-primary who__btn" href="<?php echo esc_url( dt_field( 'cta_url', '#' ) ); ?>"><?php echo esc_html( dt_field( 'cta_label', 'Learn More' ) ); ?></a>
          </div>

          <div class="who__collage">
            <?php $who_photo = dt_img( 'photo', 'assets/img/experiential-agencies-vendors-I10443-1051;10467:1563.png', 'Urban Bites Co. experiential brand booth activation' ); ?>
            <img class="who__photo" src="<?php echo esc_url( $who_photo['url'] ); ?>" alt="<?php echo esc_attr( $who_photo['alt'] ); ?>">
            <img class="who__pulse" src="<?php echo dt_asset( 'assets/svg/circle-pulse-I10443-1051;10504:1820.svg' ); ?>" alt="" aria-hidden="true">

            <div class="who__profile" aria-hidden="true">
              <div class="who__profile-head">
                <span class="who__avatar-frame">
                  <img class="who__avatar" src="<?php echo dt_asset( 'assets/img/sarah-avatar-I10443-1051;10467:1514.png' ); ?>" alt="">
                </span>
                <span class="who__profile-info">
                  <span class="who__profile-name">Sarah</span>
                  <span class="who__badges">
                    <span class="who__badge who__badge--recognized">RECOGNIZED</span>
                    <span class="who__badge who__badge--opted">OPTED-IN</span>
                  </span>
                </span>
              </div>
              <div class="who__profile-stats">
                <div class="who__stat">
                  <span class="who__stat-bar"></span>
                  <span class="who__stat-text">
                    <span class="who__stat-label">CROSS-EVENT CORRELATION</span>
                    <span class="who__stat-value">4 Profile Matches (F1 Race, MusicFest)</span>
                  </span>
                </div>
                <div class="who__stat">
                  <span class="who__stat-bar who__stat-bar--alt"></span>
                  <span class="who__stat-text">
                    <span class="who__stat-label">BRAND AFFINITY INDEX</span>
                    <span class="who__stat-value">High Preference: Luxury Automotive</span>
                  </span>
                </div>
              </div>
            </div>

            <div class="who__pos" aria-hidden="true">
              <img class="who__pos-icon" src="<?php echo dt_asset( 'assets/svg/container-I10443-1051;10467:1645.svg' ); ?>" alt="">
              <span class="who__pos-text">
                <span class="who__pos-title">POS Interaction: Verified</span>
                <span class="who__pos-sub">Time: 19:14 | Street Booth #12.</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    (function () {
      /* Tabs: Figma has ON_CLICK -> CHANGE_TO on cards 1 & 2 (dest variants
         10302:3209 / 10302:3208 not in fetched frame), so only the active-card
         styling toggles; the detail panel content stays as fetched. */
      var tabs = document.querySelectorAll('.who__tab');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (t) {
            t.classList.toggle('who__tab--active', t === tab);
            t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
          });
        });
      });
    })();
  </script>
</section>
