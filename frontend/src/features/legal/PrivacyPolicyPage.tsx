const EFFECTIVE_DATE = "17 December 2026";

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10 text-sm leading-relaxed text-soliflex-gray-700">
      <h1 className="mb-1 text-2xl font-bold text-soliflex-ink">Privacy Policy</h1>
      <p className="mb-6 text-xs text-soliflex-gray-400">Soliflex Ticketing &amp; Asset Management System · Effective {EFFECTIVE_DATE}</p>

      <p className="mb-4">
        This app ("Soliflex TMS") is an internal tool built and operated by Soliflex Packaging for its own
        employees, to raise and track maintenance and IT support tickets and manage company assets. It is not
        offered to the general public, and accounts are only created for people associated with Soliflex
        Packaging.
      </p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Information we collect</h2>
      <ul className="mb-4 list-disc space-y-1 pl-5">
        <li>Account details you or your admin provide: name, employee ID, email address and/or mobile number, role, department and designation.</li>
        <li>Content you create while using the app: tickets, comments, status updates, and photos you attach to a ticket or asset (via your device's camera or photo library).</li>
        <li>Basic technical data needed to operate the app: your sign-in session token, and standard server logs (timestamps, request paths) for security and troubleshooting.</li>
      </ul>
      <p className="mb-4">We do not collect device location, contacts, or browsing history, and the app contains no advertising or analytics SDKs.</p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">How we use this information</h2>
      <ul className="mb-4 list-disc space-y-1 pl-5">
        <li>To operate the ticketing and asset-management workflow: creating, assigning, tracking and closing tickets, and maintaining asset records.</li>
        <li>To notify you about activity on tickets you raised or are assigned.</li>
        <li>To generate internal reports (e.g. ticket volume, downtime, asset status) for Soliflex Packaging's own management use.</li>
      </ul>
      <p className="mb-4">We do not sell this information, and we do not share it with third parties for advertising or marketing.</p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Where this data is stored</h2>
      <p className="mb-4">
        Data is stored on a managed PostgreSQL database and application servers operated for Soliflex Packaging,
        accessed only over encrypted (HTTPS) connections. Photos are stored on the same infrastructure.
      </p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Your choices</h2>
      <p className="mb-4">
        You can review and update your own contact details from within the app. To request correction or
        deletion of your account data, contact your Soliflex Packaging administrator or IT Support using the
        details below.
      </p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Children's privacy</h2>
      <p className="mb-4">This app is for use by Soliflex Packaging employees and is not directed at children.</p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Changes to this policy</h2>
      <p className="mb-4">We may update this policy as the app changes. The effective date above reflects the latest revision.</p>

      <h2 className="mb-2 mt-6 text-base font-bold text-soliflex-ink">Contact</h2>
      <p>
        Soliflex Packaging IT Support
        <br />
        Email: itsupport@soliflexpackaging.com
      </p>
    </div>
  );
}
