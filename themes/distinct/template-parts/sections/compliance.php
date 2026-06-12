<?php
/**
 * Section: Compliance (source: sections/compliance.html)
 * Editable fields: heading
 * Hardcoded: 5 compliance badge SVGs (repeated items, first pass).
 */
?>
<!-- ===== Section: Compliance (Figma 10443:1052) ===== -->
<section class="compliance">
  <div class="container">
    <h2 class="compliance__heading"><?php echo dt_rich( 'heading', '<span class="compliance__heading-lead">Fully Compliant</span> Data Intelligence' ); ?></h2>
  </div>
  <div class="container compliance__badges">
    <img class="compliance__badge" src="<?php echo dt_asset( 'assets/svg/ccpa-36a9820b-1-11156-8690.svg' ); ?>" alt="GDPR compliant" width="100" height="100">
    <img class="compliance__badge" src="<?php echo dt_asset( 'assets/svg/ccpa-36a9820b-3-11156-8701.svg' ); ?>" alt="SOC 2 compliant" width="100" height="100">
    <img class="compliance__badge" src="<?php echo dt_asset( 'assets/svg/ccpa-36a9820b-2-11156-8712.svg' ); ?>" alt="SSO secured" width="100" height="100">
    <img class="compliance__badge" src="<?php echo dt_asset( 'assets/svg/cpra-4c995206-2-11156-8722.svg' ); ?>" alt="PCI DSS compliant" width="100" height="100">
    <img class="compliance__badge" src="<?php echo dt_asset( 'assets/svg/cpra-4c995206-1-11156-8735.svg' ); ?>" alt="CPRA compliant" width="100" height="100">
  </div>
</section>
