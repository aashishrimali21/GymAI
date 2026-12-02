import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-refund-policy',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="legal-page-wrapper">
      <div class="legal-container">
        
        <!-- Header Banner -->
        <header class="legal-header">
          <div class="header-badge awaken-badge awaken-badge-cyan">COMMERCIAL DISCLOSURE & BILLING</div>
          <h1>Billing & Refund Policy</h1>
          <p class="last-updated">Last Updated: September 2026 • Local Project Demo Version</p>
          <div class="demo-notice-callout">
            <span class="notice-icon">💳</span>
            <div>
              <strong>Academic Project Disclosure:</strong>
              <span> AWAKEN GymAI is a college software project demonstration. No real financial payments, recurring subscriptions, or commercial transactions are processed online.</span>
            </div>
          </div>
        </header>

        <!-- Main Content Article -->
        <article class="legal-content awaken-card">
          
          <section class="legal-section">
            <h2>1. Non-Commercial Academic Demonstration</h2>
            <p>
              AWAKEN GymAI operates as an academic software engineering capstone and prototype. The application does not integrate active commercial payment gateways (such as Stripe, Razorpay, or PayPal) and does not accept or charge credit cards, debit cards, UPI, or bank accounts.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Dashboard Payment & Membership Records</h2>
            <p>
              The payment history and membership plan indicators displayed in member and administrator dashboards serve exclusively as:
            </p>
            <ul>
              <li><strong>UI/UX Prototyping:</strong> Demonstrating how a full-scale gym management system tracks membership tiers, fee statuses, and payment modes.</li>
              <li><strong>Mock / Seeded Data:</strong> Showing sample billing history for system testing and evaluation purposes.</li>
            </ul>
            <p>
              No actual funds are deducted, and no recurring credit card billing schedules exist.
            </p>
          </section>

          <section class="legal-section">
            <h2>3. Refund Statement</h2>
            <p>
              Because no real monetary transactions occur through this website:
            </p>
            <ul>
              <li>No real purchase fees are collected.</li>
              <li>No commercial refund claims, chargebacks, or return processing mechanisms are applicable to this demonstration environment.</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>4. Future Commercial Launch Terms</h2>
            <p>
              Should AWAKEN GymAI ever be deployed as a commercial fitness center platform in the future, formal commercial terms, transparent pricing tiers, payment gateway integrations, and clear statutory refund/cancellation policies under consumer protection laws will be published prior to accepting any live transactions.
            </p>
          </section>

          <section class="legal-section">
            <h2>5. Contact</h2>
            <p>
              If you have any questions regarding this disclosure, please contact:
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
          <a routerLink="/cookie-policy" class="legal-nav-link">Cookie Policy →</a>
          <a routerLink="/auth/login" class="legal-nav-link">Back to Sign In</a>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .legal-page-wrapper {
      min-height: calc(100vh - 160px);
      padding: 3rem 1.5rem 4rem;
      background: radial-gradient(circle at top center, rgba(0, 242, 254, 0.04) 0%, transparent 70%);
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
      background: rgba(0, 242, 254, 0.08);
      border: 1px solid rgba(0, 242, 254, 0.25);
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
export class RefundPolicyComponent {}
