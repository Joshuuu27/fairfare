import Link from "next/link";
import { Car, ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F8F8FA]">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-[#1e3a8a] flex items-center justify-center">
              <Car className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">FairFare</span>
          </Link>
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-[#6B46C1] hover:text-[#5A3AA3] font-medium">
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] border border-slate-100 p-8 sm:p-10">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
            <p className="mt-2 text-sm text-slate-500">Last updated: June 12, 2026</p>
            <div className="mt-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <p className="text-sm text-indigo-800">
                FairFare is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you use our platform, which operates in support of public transport management in the <strong>City of Mati, Davao Oriental, Philippines</strong>.
              </p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 text-sm leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">1. Information We Collect</h2>
              <p className="mb-3">We collect information necessary to provide FairFare's services. This includes:</p>

              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-semibold text-slate-800 mb-1.5">Account Information</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Email address (for email/password login)</li>
                    <li>Display name and profile photo (from Google or Facebook social login)</li>
                    <li>User role assigned by the system administrator (e.g., commuter, driver, operator)</li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-semibold text-slate-800 mb-1.5">Location Data</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Your GPS coordinates when you activate trip tracking or request your current location</li>
                    <li>Origin and destination coordinates selected on the map or from dropdown</li>
                    <li>Route path recorded during active trip tracking</li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-semibold text-slate-800 mb-1.5">Trip Data</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Starting point and destination (address labels and coordinates)</li>
                    <li>Calculated fare amount</li>
                    <li>Trip start timestamp and duration</li>
                    <li>Trip status (ongoing or completed)</li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <h3 className="font-semibold text-slate-800 mb-1.5">Usage Data</h3>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Pages visited and features used within the platform</li>
                    <li>Device type and browser information</li>
                    <li>Error logs for platform improvement</li>
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">2. How We Use Your Information</h2>
              <p className="mb-2">We use collected data to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Authenticate your identity and manage your account</li>
                <li>Calculate accurate fare estimates based on CTTMO-approved tariff rates</li>
                <li>Record and display your trip history</li>
                <li>Enable trip tracking features and show your position on the map</li>
                <li>Allow CTTMO officers and authorized administrators to monitor transport activity and enforce fare regulations</li>
                <li>Improve the accuracy and reliability of the platform</li>
                <li>Communicate important service updates or security notices</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">3. Data Storage and Security</h2>
              <p className="mb-2">Your data is stored using <strong>Google Firebase</strong> (Firestore and Firebase Authentication), a cloud platform with industry-standard security measures including:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Encryption of data in transit (TLS/HTTPS)</li>
                <li>Encryption of data at rest within Firebase infrastructure</li>
                <li>Role-based access control — only authorized personnel can access specific data</li>
                <li>Secure authentication tokens that expire and are rotated regularly</li>
              </ul>
              <p className="mt-2">While we take reasonable precautions, no system is 100% secure. We encourage you to use a strong password and not share your credentials.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">4. Location Data and GPS</h2>
              <p className="mb-2">FairFare requests location access only when you actively use features that require it. Specifically:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Current Location button:</strong> Requests your GPS coordinates once to auto-fill the FROM field</li>
                <li><strong>Start Your Ride / Trip Tracking:</strong> Continuously accesses GPS to record your route and track movement until you stop the trip</li>
              </ul>
              <p className="mt-2">You can deny location permission in your browser or device settings at any time. Location data collected during trips is stored as part of your trip record and is not sold or shared with third-party advertisers.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">5. Who Can Access Your Data</h2>
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-700 border-b border-slate-200">Role</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-700 border-b border-slate-200">Access Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr><td className="px-4 py-2.5 font-medium">You (Commuter)</td><td className="px-4 py-2.5 text-slate-600">Your own account info, trip history, and fare calculations</td></tr>
                    <tr className="bg-slate-50/50"><td className="px-4 py-2.5 font-medium">Driver</td><td className="px-4 py-2.5 text-slate-600">Their own assigned routes and trip records</td></tr>
                    <tr><td className="px-4 py-2.5 font-medium">Operator</td><td className="px-4 py-2.5 text-slate-600">Trip and fare data for their registered vehicles</td></tr>
                    <tr className="bg-slate-50/50"><td className="px-4 py-2.5 font-medium">CTTMO Officer</td><td className="px-4 py-2.5 text-slate-600">System-wide trip monitoring, tariff management</td></tr>
                    <tr><td className="px-4 py-2.5 font-medium">Police</td><td className="px-4 py-2.5 text-slate-600">Incident reports and transport violation monitoring</td></tr>
                    <tr className="bg-slate-50/50"><td className="px-4 py-2.5 font-medium">Admin</td><td className="px-4 py-2.5 text-slate-600">Full platform access for system management</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">6. Third-Party Services</h2>
              <p className="mb-2">FairFare uses the following third-party services:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Google Firebase</strong> — authentication, database, and hosting</li>
                <li><strong>Google OAuth / Facebook OAuth</strong> — optional social sign-in (your social provider's privacy policy also applies)</li>
                <li><strong>OpenStreetMap / Nominatim</strong> — map tiles and geocoding (no personal data is sent beyond coordinates)</li>
                <li><strong>OSRM (Open Source Routing Machine)</strong> — route calculation (coordinates only, no personal identifiers)</li>
              </ul>
              <p className="mt-2">We do not sell your personal data to any third parties.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">7. Data Retention</h2>
              <p>Your account data is retained as long as your account is active. Trip history records are kept for a minimum of <strong>1 year</strong> for operational and compliance purposes, after which they may be anonymized or deleted. You may request deletion of your account and associated data by contacting the system administrator.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">8. Your Rights</h2>
              <p className="mb-2">Under Republic Act No. 10173 (Data Privacy Act of 2012), you have the right to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Access</strong> — request a copy of the personal data we hold about you</li>
                <li><strong>Correction</strong> — request correction of inaccurate or outdated data</li>
                <li><strong>Erasure</strong> — request deletion of your personal data, subject to legal retention requirements</li>
                <li><strong>Object</strong> — object to the processing of your data in certain circumstances</li>
                <li><strong>Portability</strong> — request a copy of your data in a structured, machine-readable format</li>
              </ul>
              <p className="mt-2">To exercise these rights, contact the FairFare system administrator or the designated Data Protection Officer.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">9. Children's Privacy</h2>
              <p>FairFare is not directed at children under 13 years of age. We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us for its immediate removal.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">10. Changes to This Policy</h2>
              <p>We may update this Privacy Policy periodically to reflect changes in our practices or legal requirements. The "Last updated" date at the top of this page will be revised accordingly. Continued use of FairFare after updates constitutes acceptance of the revised policy.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">11. Governing Law</h2>
              <p>This Privacy Policy is governed by <strong>Republic Act No. 10173 (Data Privacy Act of 2012)</strong> and other applicable laws of the Republic of the Philippines. Any disputes shall fall under the jurisdiction of the National Privacy Commission and/or appropriate courts in Davao Oriental.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">12. Contact Us</h2>
              <p>For privacy-related concerns, requests, or questions, please reach out to:</p>
              <div className="mt-3 p-4 bg-slate-50 rounded-xl border border-slate-100 text-slate-700 space-y-1">
                <p className="font-semibold">FairFare — City Transport and Traffic Management Office (CTTMO)</p>
                <p>City of Mati, Davao Oriental, Philippines</p>
              </div>
            </section>

          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-400">© 2026 FairFare · City of Mati, Davao Oriental</p>
            <Link href="/terms" className="text-xs text-[#6B46C1] hover:text-[#5A3AA3] font-medium underline">
              Terms of Service →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
