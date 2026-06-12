<?php
/**
 * Section: Footer (source: sections/footer.html)
 * Theme chrome — no ACF fields; links/text hardcoded, asset URLs via dt_asset().
 */
?>
<!-- ===== Section: Footer (Figma 10863:8201) ===== -->
<footer class="footer above-lines">
  <div class="footer__inner">
    <!-- Brand column (10863:8151) -->
    <div class="footer__brand">
      <a class="footer__logo" href="#"><img src="<?php echo dt_asset( 'assets/svg/distinct-logo-I10863-8201;10863:8152.svg' ); ?>" alt="DISTINCT Technologies" width="131" height="32"></a>
      <p class="footer__blurb">DISTINCT empowers brands with live data intelligence, transforming every moment into actionable insights.</p>
      <p class="footer__copyright">Copyright &copy; 2026 All rights reserved.</p>
      <a class="footer__social" href="#" aria-label="LinkedIn"><img src="<?php echo dt_asset( 'assets/svg/linkedin-I10863-8201;10863:8156.svg' ); ?>" alt="" width="32" height="32"></a>
    </div>
    <!-- Link columns (10863:8157) -->
    <nav class="footer__nav" aria-label="Footer">
      <div class="footer__col">
        <h3 class="footer__heading">Quick links</h3>
        <ul class="footer__links">
          <li><a href="#">Home</a></li>
          <li><a href="#">Product</a></li>
          <li><a href="#">Solutions</a></li>
          <li><a href="#">About Us</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h3 class="footer__heading">Support</h3>
        <ul class="footer__links">
          <li><a href="#">Contact Us</a></li>
          <li><a href="#">Cookie Policy</a></li>
          <li><a href="#">Privacy Policy</a></li>
          <li><a href="#">Terms of Service</a></li>
        </ul>
      </div>
    </nav>
    <!-- CTA column (10863:8170) -->
    <div class="footer__cta">
      <p class="footer__cta-text">Ready to see DISTINCT in action? Schedule a demo today.</p>
      <a href="#" class="btn-primary">Unlock Your Live Moments <img class="btn-arrow" src="<?php echo dt_asset( 'assets/svg/arrow-I10863-8201;10863:8172;10206:5959.svg' ); ?>" alt="" width="24" height="24"></a>
    </div>
  </div>
</footer>
