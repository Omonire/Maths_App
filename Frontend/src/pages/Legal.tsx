import { Nav, Footer } from '../App'

function LegalShell({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: React.ReactNode
}) {
  return (
    <>
      <Nav />
      <main className="legal">
        <div className="container legal-inner">
          <p className="dash-kicker">Legal</p>
          <h1>{title}</h1>
          <p className="legal-updated">Last updated: {updated}</p>
          <div className="legal-body">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export function Terms() {
  return (
    <LegalShell title="Terms of Service" updated="4 December 2026">
      <h2>1. What Calcstep is</h2>
      <p>
        Calcstep is a learning tool. You photograph or type a maths question and
        receive a step-by-step explanation. Calcstep is a study aid, not a
        substitute for your own work, your teacher, or your exam rules.
      </p>
      <h2>2. Your account</h2>
      <p>
        You must provide accurate information and keep your login credentials
        confidential. You are responsible for activity under your account. During
        beta, accounts may be created automatically when you sign in with a new
        email address.
      </p>
      <h2>3. Acceptable use</h2>
      <p>
        Do not use Calcstep to cheat on graded assessments where your institution
        forbids it, to harass others, to upload content you do not have rights
        to, or to attempt to disrupt or reverse engineer the service. We may
        suspend accounts that violate this.
      </p>
      <h2>4. Subscriptions</h2>
      <p>
        The beta is free. Paid plans may be introduced at launch. If a paid plan
        is introduced, you will get clear pricing and the option to cancel before
        being charged. Fees already paid are non-refundable except where required
        by law.
      </p>
      <h2>5. Accuracy and availability</h2>
      <p>
        AI-generated explanations can be wrong. Always check important work
        against your textbook or teacher. The service is provided "as is"
        without warranties of any kind, and we do not guarantee uninterrupted or
        error-free operation.
      </p>
      <h2>6. Our liability</h2>
      <p>
        To the maximum extent permitted by law, Calcstep is not liable for
        indirect, incidental, or consequential damages arising from your use of
        the service. Our total liability is limited to the amount you paid us in
        the last 12 months (nil during free beta).
      </p>
      <h2>7. Changes</h2>
      <p>
        We may update these terms. Material changes will be announced on the
        site. Continued use after changes means you accept them.
      </p>
      <h2>8. Contact</h2>
      <p>Questions: hello@calcstep.app</p>
    </LegalShell>
  )
}

export function Privacy() {
  return (
    <LegalShell title="Privacy Policy" updated="4 December 2026">
      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Account data:</b> name, email, and a securely hashed password when
          you register.
        </li>
        <li>
          <b>Question history:</b> the questions you save, so you can return to
          them.
        </li>
        <li>
          <b>Photos:</b> snapshots you take are processed to generate your
          explanation. They are not sold or shared for advertising.
        </li>
      </ul>
      <h2>What we don't do</h2>
      <ul>
        <li>No selling of personal data.</li>
        <li>No advertising trackers.</li>
        <li>No sharing your questions with your school or third parties, except
          where required by law.</li>
      </ul>
      <h2>AI processing</h2>
      <p>
        Photos and question text are sent to AI providers (including Puter and
        model vendors) solely to generate your explanation. Their handling of
        data is governed by their own policies.
      </p>
      <h2>Retention</h2>
      <p>
        Account data is kept while your account exists. Beta data may be stored
        in temporary server memory and can be lost on system resets — do not rely
        on Calcstep as your only copy of anything.
      </p>
      <h2>Your rights</h2>
      <p>
        You can request deletion of your account data at any time by emailing
        hello@calcstep.app. We will comply within a reasonable period.
      </p>
      <h2>Cookies</h2>
      <p>
        Calcstep uses only essential local storage to keep you signed in. No
        cross-site tracking cookies.
      </p>
      <h2>Contact</h2>
      <p>hello@calcstep.app</p>
    </LegalShell>
  )
}
