import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-cookie-policy',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="legal-page-wrapper">
      <div class="legal-container">
        
        <!-- Header Banner -->
        <header class="legal-header">
          <div class="header-badge awaken-badge awaken-badge-emerald">STORAGE & LOCAL INTEGRITY</div>
          <h1>Cookie & Storage Policy</h1>
          <p class="last-updated">Last Updated: September 2026 • Local Project Demo Version</p>
          <div class="demo-notice-callout">
            <span class="notice-icon">🍪</span>
            <div>
              <strong>Storage Transparency:</strong>
              <span> AWAKEN GymAI operates strictly with first-party essential local storage. We do NOT deploy tracking cookies, third-party analytics, or advertising pixels.</span>
            </div>
          </div>
        </header>

        <!-- Main Content Article -->
        <article class="legal-content awaken-card">
          
          <section class="legal-section">
            <h2>1. What Are Cookies & Local Storage?</h2>
            <p>
              Cookies and browser local storage are mechanisms that allow web applications to store small amounts of data locally in your browser to remember your preferences and maintain your logged-in session between page navigations.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. What AWAKEN GymAI Actually Uses</h2>
            <p>
              The table below lists every single storage item utilized by the AWAKEN GymAI application:
            </p>
            
            <div class="storage-table-wrapper">
              <table class="storage-table">
                <thead>
                  <tr>
                    <th>Storage Key</th>
                    <th>Type</th>
                    <th>Exact Purpose</th>
                    <th>Duration</th>
                    <th>Essential?</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>gymai_access_token</code></td>
                    <td>Browser LocalStorage</td>
                    <td>Stores the cryptographic JSON Web Token (JWT) authorizing API requests to the backend server.</td>
                    <td>24 hours or until sign-out</td>
                    <td><span class="badge-essential">Strictly Necessary</span></td>
                  </tr>
                  <tr>
                    <td><code>gymai_current_user</code></td>
                    <td>Browser LocalStorage</td>
                    <td>Caches user profile summary (Name, Email, Role) to display navigation avatar and role badges without continuous network roundtrips.</td>
                    <td>Session lifetime</td>
                    <td><span class="badge-essential">Strictly Necessary</span></td>
                  </tr>
                  <tr>
                    <td><code>gymai_profile_complete</code></td>
                    <td>Browser LocalStorage</td>
                    <td>Caches the boolean completion status of the fitness profile calibration.</td>
                    <td>Session lifetime</td>
                    <td><span class="badge-functional">Functional</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="legal-section">
            <h2>3. Third-Party Trackers & Advertising Pixels</h2>
            <div class="zero-tracking-box">
              <span class="check-icon">✓</span>
              <div>
                <strong>Zero Tracking Assurance:</strong>
                <p>
                  AWAKEN GymAI contains <strong>no Google Analytics, no Meta / Facebook Pixel, no Hotjar, and no commercial ad networks</strong>. No cross-site tracking or behavioral profiling is performed.
                </p>
              </div>
            </div>
          </section>

          <section class="legal-section">
            <h2>4. Managing & Clearing Your Storage</h2>
            <p>
              Because only essential authentication items are stored, you can completely clear all stored data at any time by:
            </p>
            <ul>
              <li>Clicking the <strong>Exit / Logout</strong> button in the top navigation bar.</li>
              <li>Or clearing your browser cache and local storage in your browser developer settings (Application &gt; Storage).</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>5. Contact</h2>
            <p>
              For questions regarding our storage practices, please contact:
            </p>
            <div class="contact-card">
              <span class="contact-email">✉ support&#64;awakengymai.com</span>
              <span class="contact-note">AWAKEN GymAI Academic Prototype Support</span>
            </div>
          </section>

        </article>

        <!-- Navigation Footer Links -->
        <div class="legal-nav-footer">
          <a routerLink="/privacy-policy" class="legal-nav-link">Privacy Policy →</a>
          <a routerLink="/terms" class="legal-nav-link">Terms of Service →</a>
          <a routerLink="/refund-policy" class="legal-nav-link">Refund Policy →</a>
          <a routerLink="/auth/login" class="legal-nav-link">Back to Sign In</a>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .legal-page-wrapper {
      min-height: calc(100vh - 160px);
      padding: 3rem 1.5rem 4rem;
      background: radial-gradient(circle at top center, rgba(16, 185, 129, 0.04) 0%, transparent 70%);
    }
    .legal-container {
      max-width: 860px;
      margin: 0 auto;
    }
    .legal-header {
      text-align: center;
      margin-bottom: 2.5rem;
    }
    .header-badge {
      margin-bottom: 0.75rem;
    }
    .legal-header h1 {
      font-size: 2.25rem;
      color: #ffffff;
      margin: 0 0 0.5rem 0;
    }
    .last-updated {
      color: var(--awaken-text-dim);
      font-size: 0.85rem;
      margin: 0 0 1.25rem 0;
    }
    .demo-notice-callout {
      display: inline-flex;
      align-items: center;
      gap: 0.75rem;
      text-align: left;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.25);
      border-radius: var(--awaken-radius-md);
      padding: 0.85rem 1.25rem;
      font-size: 0.85rem;
      color: var(--awaken-text-sub);
    }
    .notice-icon {
      font-size: 1.25rem;
      flex-shrink: 0;
    }
    .legal-content {
      padding: 2.5rem 2.5rem;
      border: 1px solid var(--awaken-border);
      background: var(--awaken-bg-card);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-radius: var(--awaken-radius-lg);
    }
    .legal-section {
      margin-bottom: 2.5rem;
    }
    .legal-section:last-child {
      margin-bottom: 0;
    }
    .legal-section h2 {
      font-size: 1.3rem;
      color: #ffffff;
      border-bottom: 1px solid var(--awaken-border);
      padding-bottom: 0.5rem;
      margin-bottom: 1rem;
    }
    .legal-section p {
      color: var(--awaken-text-sub);
      line-height: 1.7;
      margin-bottom: 1rem;
    }
    .legal-section ul {
      color: var(--awaken-text-sub);
      line-height: 1.7;
      padding-left: 1.25rem;
      margin-bottom: 1rem;
    }
    .legal-section li {
      margin-bottom: 0.5rem;
    }
    .storage-table-wrapper {
      overflow-x: auto;
      margin: 1.25rem 0;
    }
    .storage-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
      color: var(--awaken-text-sub);
    }
    .storage-table th {
      text-align: left;
      padding: 0.75rem 1rem;
      background: var(--awaken-bg-elevated);
      color: #ffffff;
      font-weight: 600;
      border-bottom: 1px solid var(--awaken-border-elevated);
    }
    .storage-table td {
      padding: 0.85rem 1rem;
      border-bottom: 1px solid var(--awaken-border);
      vertical-align: top;
    }
    .storage-table code {
      color: var(--awaken-cyan);
      background: rgba(0, 242, 254, 0.08);
      padding: 0.2rem 0.4rem;
      border-radius: 4px;
      font-size: 0.8rem;
    }
    .badge-essential {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: var(--awaken-emerald);
      border-radius: var(--awaken-radius-full);
      font-size: 0.75rem;
      font-weight: 600;
    }
    .badge-functional {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      background: rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(56, 189, 248, 0.3);
      color: var(--awaken-blue);
      border-radius: var(--awaken-radius-full);
      font-size: 0.75rem;
      font-weight: 600;
    }
    .zero-tracking-box {
      display: flex;
      gap: 1rem;
      align-items: flex-start;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.25);
      border-radius: var(--awaken-radius-md);
      padding: 1.25rem;
      color: #a7f3d0;
      font-size: 0.9rem;
    }
    .check-icon {
      font-size: 1.25rem;
      color: var(--awaken-emerald);
      font-weight: 800;
    }
    .zero-tracking-box p {
      color: #a7f3d0;
      margin: 0.35rem 0 0 0;
    }
    .contact-card {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      background: var(--awaken-bg-elevated);
      border: 1px solid var(--awaken-border);
      border-radius: var(--awaken-radius-md);
      padding: 1rem 1.25rem;
      margin-top: 1rem;
    }
    .contact-email {
      font-weight: 700;
      color: var(--awaken-cyan);
    }
    .contact-note {
      font-size: 0.8rem;
      color: var(--awaken-text-dim);
    }
    .legal-nav-footer {
      display: flex;
      justify-content: center;
      gap: 2rem;
      margin-top: 2.5rem;
      flex-wrap: wrap;
    }
    .legal-nav-link {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--awaken-text-muted);
    }
    .legal-nav-link:hover {
      color: var(--awaken-cyan);
    }
    @media (max-width: 768px) {
      .legal-content {
        padding: 1.75rem 1.25rem;
      }
      .legal-header h1 {
        font-size: 1.75rem;
      }
    }
  `]
})
export class CookiePolicyComponent {}
