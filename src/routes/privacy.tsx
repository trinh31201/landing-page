import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy – Ora" }] }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="December 1, 2026">
      <p>
        This policy explains what information Ora collects, how we use it, and the choices you have. “Ora”, “we”,
        and “us” mean the Ora service at oracompanion.com.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Your email address</b>, if you sign up for early access.
        </li>
        <li>
          <b>Your conversations with Ora.</b> This includes what you say by voice or text, and what you tell us
          about your skin, symptoms, routine, and lifestyle. This can be health-related information.
        </li>
        <li>
          <b>Call transcripts and recordings.</b> We store transcripts of your conversations with Ora, and we
          may store audio recordings of calls.
        </li>
        <li>
          <b>Basic technical data</b>, such as your browser and device type, and how you use the site.
        </li>
      </ul>

      <h2>Microphone</h2>
      <p>
        When you start a call, your browser asks for permission to use your microphone. Ora only listens during a
        call you start. You can mute the microphone or end the call at any time.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To run Ora: hear you, respond, and remember what you have told it.</li>
        <li>To look for patterns and possible triggers in your story.</li>
        <li>To contact you about early access.</li>
        <li>To fix problems, keep Ora safe, and improve the service.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Who processes your data</h2>
      <p>
        We use service providers to run Ora. Your voice is processed in real time by our voice AI provider,
        ElevenLabs, and our website is hosted on Vercel. These providers handle data for us under their own
        terms and privacy policies. We share only what is needed to run Ora. We may also share information if the
        law requires it.
      </p>

      <h2>Where your data goes</h2>
      <p>
        Our providers may process data in other countries than yours. By using Ora, you understand that your
        information may be transferred and processed there.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your information for as long as we need it to run Ora, or until you ask us to delete it.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us to access, correct, or delete the information we hold about you, including your
        conversations, transcripts, and recordings, by emailing{" "}
        <a href="mailto:trinh@oracompanion.com">trinh@oracompanion.com</a>. We will respond as soon as we can.
        You can also unsubscribe from early access emails at any time.
      </p>

      <h2>Not medical advice</h2>
      <p>
        Ora is an AI coach, not a doctor. It does not diagnose or treat any condition. Please see our{" "}
        <a href="/terms">Terms of Use</a>.
      </p>

      <h2>Children</h2>
      <p>Ora is for people 18 and older. We do not knowingly collect information from anyone under 18.</p>

      <h2>Security</h2>
      <p>
        We take reasonable steps to protect your information, but no service can be completely secure, so we
        cannot promise absolute security.
      </p>

      <h2>Changes</h2>
      <p>
        We may update this policy. If we make an important change, we will update the date above.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or requests? Email <a href="mailto:trinh@oracompanion.com">trinh@oracompanion.com</a>.
      </p>
    </LegalPage>
  );
}
