import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Use – Ora" }] }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of Use" updated="December 1, 2026">
      <p>
        These terms apply when you use Ora, including our website at oracompanion.com and our voice and chat
        coach. By using our services, you agree to them. If you don’t agree, please don’t use Ora.
      </p>

      <h2>What Ora is</h2>
      <p>
        Ora is an AI coach for people whose acne keeps coming back. It listens to what you share and looks for
        patterns and possible triggers. Ora is not a doctor and is not a medical service. It does not diagnose,
        treat, or cure any condition, and it does not replace advice from a doctor, dermatologist, or other
        health professional.
      </p>

      <h2>Not for emergencies</h2>
      <p>
        Do not use Ora in a medical emergency. If you think you have a medical emergency, or you have a severe
        or fast-changing skin reaction, contact a doctor or your local emergency number right away.
      </p>

      <h2>AI can make mistakes</h2>
      <p>
        Ora is powered by artificial intelligence. It can be wrong or incomplete. Always double-check what Ora
        says, and talk to a qualified professional before making health decisions.
      </p>

      <h2>Who can use Ora</h2>
      <p>You must be 18 or older to use Ora.</p>

      <h2>Your account and use</h2>
      <ul>
        <li>Give accurate information when you sign up for early access.</li>
        <li>Don’t misuse Ora, try to break it, or use it to harm others or break the law.</li>
        <li>Don’t copy, resell, or reverse engineer Ora.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        What you say to Ora stays yours. You allow us to process it to run Ora, to find patterns for you, and to
        improve our service, as described in our <a href="/privacy">Privacy Policy</a>.
      </p>

      <h2>Early access</h2>
      <p>
        Ora is in early access and is free for now. Features can change, break, or be removed, and we may change
        or end the service at any time.
      </p>

      <h2>No guarantees and limits of liability</h2>
      <p>
        Ora is provided “as is”, without promises about results, accuracy, or availability. To the extent the
        law allows, we are not responsible for losses that come from using Ora or relying on what it says. Some
        places don’t allow these limits, so they may not apply to you.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms. If we make an important change, we will update the date above. Using Ora after
        a change means you accept the new terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions? Email <a href="mailto:trinh@oracompanion.com">trinh@oracompanion.com</a>.
      </p>
    </LegalPage>
  );
}
