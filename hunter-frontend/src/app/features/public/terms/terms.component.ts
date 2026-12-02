import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="legal-page-wrapper">
      <div class="legal-container">
        
        <!-- Header Banner -->
        <header class="legal-header">
          <div class="header-badge awaken-badge awaken-badge-purple">TERMS & RESPONSIBILITIES</div>
          <h1>Terms of Service</h1>
          <p class="last-updated">Last Updated: September 2026 • Local Project Demo Version</p>
          <div class="demo-notice-callout">
            <span class="notice-icon">ℹ️</span>
            <div>
              <strong>Academic Project Agreement:</strong>
              <span> These terms govern the use of the AWAKEN GymAI fitness management prototype for demonstration and testing purposes.</span>
            </div>
          </div>
        </header>

        <!-- Main Content Article -->
        <article class="legal-content awaken-card">
          
          <section class="legal-section">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or creating an account on the AWAKEN GymAI platform, you acknowledge and agree to these Terms of Service. If you do not agree with these terms, you should discontinue use of the platform.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Fitness, Health & AI Disclaimers</h2>
            <div class="disclaimer-box">
              <strong>⚠️ Critical Health & Medical Notice:</strong>
              <p>
                AWAKEN GymAI provides automated fitness routines, caloric suggestions, BMI calculators, and interactive chat responses powered by heuristic and machine learning models. 
              </p>
              <p>
                <strong>The platform does NOT provide medical advice, diagnosis, or treatment.</strong> We do not guarantee specific fitness outcomes, weight loss, muscle hypertrophy, or injury prevention. Physical exercise involves inherent risks of injury. You are solely responsible for ensuring you are in adequate physical health before executing any suggested exercises.
              </p>
            </div>
          </section>

          <section class="legal-section">
            <h2>3. Account Registration & Responsibilities</h2>
            <ul>
              <li><strong>Credentials Confidentiality:</strong> You are responsible for maintaining the confidentiality of your login credentials and password.</li>
              <li><strong>Accuracy of Biometric Information:</strong> You agree to provide reasonably accurate height, weight, and health parameters so that automated formulas (such as BMI and BMR calculations) function accurately.</li>
              <li><strong>Age Requirement:</strong> The platform is intended for individuals aged 18 and older. Minors should use gym facilities only under certified trainer or parental supervision.</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>4. Role-Based Capabilities & System Usage</h2>
            <div class="role-grid">
              <div class="role-card">
                <h3>Gym Members</h3>
                <p>Access personal dashboard, track biometric progress, complete daily workout challenges, log attendance, and interact with AI Gym Buddy.</p>
              </div>
              <div class="role-card">
                <h3>Trainers / Coaches</h3>
                <p>Review assigned member performance, record gym session attendance, verify workout challenge submissions, and assign customized workout & nutrition plans.</p>
              </div>
              <div class="role-card">
                <h3>Administrators</h3>
                <p>Manage user accounts, assign trainers to members, monitor operational KPIs, and oversee system configurations.</p>
              </div>
            </div>
          </section>

          <section class="legal-section">
            <h2>5. Intellectual Property & Academic Project Status</h2>
            <p>
              The AWAKEN GymAI codebase, interface layouts, styling tokens, algorithms, and documentation are authored for academic and software engineering evaluation. All third-party libraries (Angular, Spring Boot, MySQL, Google Fonts) remain the property of their respective copyright holders.
            </p>
          </section>

          <section class="legal-section">
            <h2>6. Limitation of Liability</h2>
            <p>
              To the fullest extent permitted by applicable law, AWAKEN GymAI, its student authors, and contributors shall not be liable for any direct, indirect, incidental, or consequential injuries or damages arising out of your participation in physical exercise, adherence to generated diets, or reliance on automated recommendations.
            </p>
          </section>

          <section class="legal-section">
            <h2>7. Contact & Support</h2>
            <p>
              For inquiries or questions regarding these terms, please contact:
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
          <a routerLink="/cookie-policy" class="legal-nav-link">Cookie Policy →</a>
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
      background: radial-gradient(circle at top center, rgba(139, 92, 246, 0.04) 0%, transparent 70%);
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
      background: rgba(139, 92, 246, 0.08);
      border: 1px solid rgba(139, 92, 246, 0.25);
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
    .role-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }
    .role-card {
      background: var(--awaken-bg-elevated);
      border: 1px solid var(--awaken-border);
      border-radius: var(--awaken-radius-md);
      padding: 1.25rem;
    }
    .role-card h3 {
      font-size: 0.95rem;
      color: var(--awaken-purple);
      margin: 0 0 0.5rem 0;
    }
    .role-card p {
      font-size: 0.85rem;
      margin: 0;
      color: var(--awaken-text-muted);
    }
    .disclaimer-box {
      background: rgba(244, 63, 94, 0.08);
      border: 1px solid rgba(244, 63, 94, 0.25);
      border-radius: var(--awaken-radius-md);
      padding: 1.25rem;
      margin: 1.25rem 0;
      color: #fecdd3;
      font-size: 0.9rem;
    }
    .disclaimer-box p {
      color: #fecdd3;
      margin: 0.5rem 0 0 0;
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
export class TermsComponent {}
