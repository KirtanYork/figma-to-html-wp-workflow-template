<?php
/**
 * Section: Resources (source: sections/resources.html)
 * Editable fields: title, feature_badge, feature_title, feature_excerpt, feature_image, author_avatar, author_name, date
 */
?>
<!-- ===== Section: Resources (Figma 10443:1271) ===== -->
<section class="resources">
  <header class="resources__header">
    <h2 class="resources__title"><?php echo dt_rich( 'title', 'Latest <span class="resources__title-accent">Resources</span>' ); ?></h2>
  </header>
  <div class="resources__grid">
    <!-- Large feature card (10443:1275) -->
    <article class="resources__feature">
      <div class="resources__feature-media">
        <?php $feature_img = dt_img( 'feature_image', 'assets/img/resource-image-10443-1276.png', 'Chess pieces on a board, dramatic black and white photograph' ); ?>
        <img src="<?php echo esc_url( $feature_img['url'] ); ?>" alt="<?php echo esc_attr( $feature_img['alt'] ); ?>" width="617" height="420">
      </div>
      <div class="resources__feature-content">
        <span class="resources__badge"><?php echo esc_html( dt_field( 'feature_badge', 'Live Data' ) ); ?></span>
        <h3 class="resources__feature-title"><?php echo esc_html( dt_field( 'feature_title', 'Maximize ROI with Live Data: DISTINCT\'s Success Story' ) ); ?></h3>
        <p class="resources__feature-excerpt"><?php echo esc_html( dt_field( 'feature_excerpt', 'Discover how DISTINCT helped a global brand increase ROI by 30% using live data intelligence. Learn about their innovative strategies and the future of event marketing.' ) ); ?></p>
        <div class="resources__meta">
          <div class="resources__author">
            <?php $author_img = dt_img( 'author_avatar', 'assets/img/headshot-of-a-young-man-peter-parker-style-smiling-professio-10443-1285.png', 'Ava Sharma' ); ?>
            <img class="resources__avatar" src="<?php echo esc_url( $author_img['url'] ); ?>" alt="<?php echo esc_attr( $author_img['alt'] ); ?>" width="40" height="40">
            <span class="resources__author-name"><?php echo esc_html( dt_field( 'author_name', 'Ava Sharma' ) ); ?></span>
          </div>
          <span class="resources__date"><?php echo esc_html( dt_field( 'date', 'November 7, 2024' ) ); ?></span>
        </div>
      </div>
    </article>
    <!-- Small resource list (10443:1290) -->
    <div class="resources__list">
      <article class="resources__item">
        <img class="resources__thumb" src="<?php echo dt_asset( 'assets/img/thumbnail-10443-1292.png' ); ?>" alt="Speaker presenting to an audience at a corporate event" width="200" height="200">
        <div class="resources__item-body">
          <p class="resources__item-meta">November 6, 2024 &bull; 5 min read</p>
          <h3 class="resources__item-title">Acme Corp. revolutionizes event marketing with DISTINCT's live data platform</h3>
          <p class="resources__item-excerpt">The global leader in consumer electronics has transformed its event strategy, achieving unprecedented customer engagement and ROI.</p>
        </div>
      </article>
      <article class="resources__item">
        <img class="resources__thumb" src="<?php echo dt_asset( 'assets/img/thumbnail-10443-1299.png' ); ?>" alt="Busy retail space viewed from above" width="200" height="200">
        <div class="resources__item-body">
          <p class="resources__item-meta">November 5, 2024 &bull; 4 min read</p>
          <h3 class="resources__item-title">Global Retailer Sees 40% Increase in Customer Engagement with DISTINCT</h3>
          <p class="resources__item-excerpt">Learn how a leading retailer leveraged live data to personalize the customer experience and drive sales at its flagship event.</p>
        </div>
      </article>
      <article class="resources__item">
        <img class="resources__thumb" src="<?php echo dt_asset( 'assets/img/thumbnail-10443-1306.png' ); ?>" alt="Crowd of sports fans at a live game" width="200" height="200">
        <div class="resources__item-body">
          <p class="resources__item-meta">November 4, 2024 &bull; 6 min read</p>
          <h3 class="resources__item-title">Sports League Enhances Fan Experience with Real-Time Data Insights</h3>
          <p class="resources__item-excerpt">A major sports league uses DISTINCT to capture fan behavior, personalize interactions, and boost engagement during live games.</p>
        </div>
      </article>
    </div>
  </div>
</section>
