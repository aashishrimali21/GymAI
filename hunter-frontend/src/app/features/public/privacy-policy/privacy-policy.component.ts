import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="legal-page-wrapper">
      <div class="legal-container">
        
        <!-- Header Banner -->
        <header class="legal-header">
          <div class="header-badge awaken-badge awaken-badge-cyan">TRANSPARENCY & DATA PRIVACY</div>
          <h1>Privacy Policy</h1>
          <p class="last-updated">Last Updated: September 2026 • Local Project Demo Version</p>
          <div class="demo-notice-callout">
            <span class="notice-icon">ℹ️</span>
            <div>
              <strong>Academic Project Notice:</strong>
              <span> AWAKEN GymAI is an educational demonstration application developed for academic evaluation. This policy describes the actual data processing mechanisms implemented in this system.</span>
            </div>
          </div>
        </header>

        <!-- Main Content Article -->
        <article class="legal-content awaken-card">
          
          <section class="legal-section">
            <h2>1. Introduction</h2>
            <p>
              AWAKEN GymAI ("we", "our", or "the platform") is committed to transparent, privacy-conscious data practices. This Privacy Policy explains what information is collected when you use the AWAKEN GymAI web application, why it is collected, how it is stored, and how you can exercise control over your personal data.
            </p>
          </section>

          <section class="legal-section">
            <h2>2. Information We Collect</h2>
            <p>We adhere to strict data minimization principles. We only collect information that is directly necessary to deliver gym management and fitness training features:</p>
            
            <div class="data-grid">
              <div class="data-card">
                <h3>A. Account Credentials</h3>
                <ul>
                  <li><strong>Full Name:</strong> Used for account personalization and role-based access.</li>
                  <li><strong>Email Address:</strong> Used as your unique login identifier and for password recovery tokens.</li>
                  <li><strong>Password:</strong> Stored strictly as a cryptographically salted one-way hash using BCrypt. Plain-text passwords are never stored or logged.</li>
                  <li><strong>Phone Number (Optional):</strong> Stored if voluntarily provided during registration for member contact.</li>
                </ul>
              </div>

              <div class="data-card">
                <h3>B. Fitness & Biometric Calibration</h3>
                <ul>
                  <li><strong>Date of Birth & Gender:</strong> Used exclusively to compute basal metabolic rate (BMR) using standard Harris-Benedict physiological equations.</li>
                  <li><strong>Height (cm) & Weight (kg):</strong> Used to calculate Body Mass Index (BMI) and track physical conditioning progress.</li>
                  <li><strong>Activity Level & Fitness Goals:</strong> Used to adjust total daily energy expenditure (TDEE) and generate relevant workout split recommendations.</li>
                  <li><strong>Dietary Preferences:</strong> Used to filter meal suggestions (e.g., vegetarian, vegan, non-vegetarian).</li>
                  <li><strong>Medical / Injury Notes (Optional):</strong> Voluntarily provided to help tailor safe exercise alternatives.</li>
                </ul>
              </div>

              <div class="data-card">
                <h3>C. Training & Operational Records</h3>
                <ul>
                  <li><strong>Progress Logs:</strong> Date-stamped body weight and body fat percentage entries logged by the member.</li>
                  <li><strong>Gym Attendance:</strong> Check-in and check-out timestamps recorded for gym facility sessions.</li>
                  <li><strong>Workout Challenges:</strong> Daily gamified exercise mission progress and XP rewards.</li>
                  <li><strong>AI Chat Logs:</strong> Question queries submitted to the AI Gym Buddy assistant to provide conversational fitness guidance.</li>
                </ul>
              </div>
            </div>
          </section>

          <section class="legal-section">
            <h2>3. AI Recommendations & Data Processing</h2>
            <p>
              AWAKEN GymAI provides automated workout routine generation, nutrition target estimation, and interactive fitness assistance ("AI Gym Buddy").
            </p>
            <div class="disclaimer-box">
              <strong>⚠️ Non-Medical Informational Disclaimer:</strong>
              <p>
                All AI-generated workouts, calorie estimates, and assistant answers are general educational fitness suggestions. They do not constitute certified medical advice, clinical diagnosis, physical therapy, or guaranteed health outcomes. Always consult a qualified physician before initiating intensive physical training or making major dietary changes.
              </p>
            </div>
            <p>
              When generating routines or answering queries, only non-identifiable physiological parameters (e.g., goal, activity level, dietary preference) are processed. Passwords, contact details, and financial identifiers are never sent to AI processing models.
            </p>
          </section>

          <section class="legal-section">
            <h2>4. Storage, Security & Access Controls</h2>
            <p>
              Your data is stored in a structured relational database (MySQL) and secured through the following technical safeguards:
            </p>
            <ul>
              <li><strong>Authentication:</strong> Cryptographic JSON Web Tokens (JWT) with automatic expiration.</li>
              <li><strong>Role-Based Access Control (RBAC):</strong> Strict separation between <code>MEMBER</code>, <code>TRAINER</code>, and <code>ADMIN</code> roles ensuring users can only access authorized endpoints.</li>
              <li><strong>Local Storage Usage:</strong> The frontend only uses browser <code>localStorage</code> to maintain your active authentication session (<code>gymai_access_token</code>) and user role status. No third-party tracking cookies or advertising pixels are used.</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>5. Third-Party Services & Analytics</h2>
            <p>
              AWAKEN GymAI respects your digital privacy:
            </p>
            <ul>
              <li><strong>No Third-Party Trackers:</strong> We do NOT use Google Analytics, Meta Pixel, Hotjar, or advertising tracking networks.</li>
              <li><strong>No Commercial Data Sales:</strong> Personal data is never sold, rented, or monetized.</li>
              <li><strong>External Typography:</strong> Standard Google Fonts are loaded for typography rendering.</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>6. Your Rights & Data Choices</h2>
            <p>Under applicable data protection principles, including India's Digital Personal Data Protection (DPDP) Act, 2023:</p>
            <ul>
              <li><strong>Right to Access & Rectify:</strong> You can review and update your biometric parameters and preferences at any time via the <a routerLink="/member/profile" class="inline-link">Health Profile</a> settings.</li>
              <li><strong>Right to Withdraw / Inquire:</strong> You can request clarification or account removal by contacting the administration.</li>
            </ul>
          </section>

          <section class="legal-section">
            <h2>7. Contact & Inquiries</h2>
            <p>
              For privacy-related questions, data rectification, or academic feedback regarding the AWAKEN GymAI system, please reach out via:
            </p>
            <div class="contact-card">
              <span class="contact-email">✉ support&#64;awakengymai.com</span>
              <span class="contact-note">AWAKEN GymAI Academic Prototype Support</span>
            </div>
          </section>

        </article>

        <!-- Navigation Footer Links -->
        <div class="legal-nav-footer">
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
      background: rgba(0, 242, 254, 0.06);
      border: 1px solid rgba(0, 242, 254, 0.2);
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
    .data-grid {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      margin-top: 1.25rem;
    }
    .data-card {
      background: var(--awaken-bg-elevated);
      border: 1px solid var(--awaken-border);
      border-radius: var(--awaken-radius-md);
      padding: 1.25rem 1.5rem;
    }
    .data-card h3 {
      font-size: 1rem;
      color: var(--awaken-cyan);
      margin: 0 0 0.75rem 0;
    }
    .data-card ul {
      margin: 0;
      padding-left: 1.25rem;
    }
    .disclaimer-box {
      background: rgba(245, 158, 11, 0.08);
      border: 1px solid rgba(245, 158, 11, 0.25);
      border-radius: var(--awaken-radius-md);
      padding: 1.25rem;
      margin: 1.25rem 0;
      color: #fde68a;
      font-size: 0.9rem;
    }
    .disclaimer-box p {
      color: #fde68a;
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
    .inline-link {
      color: var(--awaken-cyan);
      text-decoration: underline;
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
export class PrivacyPolicyComponent {}
