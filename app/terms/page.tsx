import Link from "next/link";
import { Car, ArrowLeft } from "lucide-react";

export default function TermsPage() {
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
            <h1 className="text-3xl font-bold text-slate-900">Terms of Service</h1>
            <p className="mt-2 text-sm text-slate-500">Last updated: June 12, 2026</p>
            <div className="mt-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <p className="text-sm text-indigo-800">
                These Terms of Service govern your use of <strong>FairFare</strong>, a fare transparency and trip monitoring platform operated for the <strong>City of Mati, Davao Oriental, Philippines</strong> in coordination with the City Transport and Traffic Management Office (CTTMO).
              </p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 text-sm leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">1. Acceptance of Terms</h2>
              <p>By accessing or using FairFare — whether through our web application, mobile browser, or any associated interface — you acknowledge that you have read, understood, and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the platform.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">2. Description of Service</h2>
              <p className="mb-2">FairFare is a digital platform designed to promote <strong>fare transparency and accountability</strong> in public utility vehicles (PUVs) operating within the City of Mati. The platform provides:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Real-time fare calculation based on official CTTMO tariff schedules</li>
                <li>Route planning and navigation assistance for commuters</li>
                <li>Trip tracking and trip history recording</li>
                <li>Tools for drivers, operators, franchising officers, police, and CTTMO administrators</li>
                <li>Reporting and monitoring features for transport authorities</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">3. User Accounts</h2>
              <p className="mb-2">To access certain features, you must create an account using a valid email address or a supported social login provider (Google or Facebook). You agree to:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Provide accurate, current, and complete registration information</li>
                <li>Keep your login credentials confidential and not share them with others</li>
                <li>Immediately notify us of any unauthorized use of your account</li>
                <li>Accept responsibility for all activities that occur under your account</li>
              </ul>
              <p className="mt-2">Accounts are assigned roles (commuter, driver, operator, franchising officer, police, or CTTMO officer) by administrators. Attempting to access features beyond your assigned role is prohibited.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">4. Fare Information</h2>
              <p className="mb-2">Fare estimates displayed on FairFare are based on the <strong>official tariff matrix approved by the CTTMO of the City of Mati</strong>. These figures are intended as guidance and reference. Please note:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Fares are calculated based on distance between origin and destination using approved tariff rates</li>
                <li>Actual fares may vary due to surcharges, discounts, or official tariff updates not yet reflected in the system</li>
                <li>Students, senior citizens, and persons with disabilities (PWD) may be entitled to discounts under applicable law</li>
                <li>FairFare is not responsible for overcharging disputes — please report violations to the CTTMO</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">5. Location and GPS Usage</h2>
              <p>When you use trip tracking features, FairFare requests access to your device's GPS location. This is used <strong>solely</strong> to:</p>
              <ul className="list-disc pl-5 space-y-1.5 mt-2">
                <li>Determine your starting location for fare calculation</li>
                <li>Track the route of your trip in real time</li>
                <li>Record trip path data in your trip history</li>
              </ul>
              <p className="mt-2">You may deny location permission, in which case some features (auto-detect current location, live tracking) will be unavailable. Location data is not shared with third parties outside the platform's authorized personnel.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">6. Trip History</h2>
              <p>Trip data — including origin, destination, fare, timestamp, and route path — is stored securely in our database. This information:</p>
              <ul className="list-disc pl-5 space-y-1.5 mt-2">
                <li>Is associated with your account and can be viewed in your Trip History</li>
                <li>May be reviewed by CTTMO and authorized administrators for monitoring and enforcement purposes</li>
                <li>Is retained for a period necessary to fulfill legal and operational obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">7. Prohibited Activities</h2>
              <p>You agree not to:</p>
              <ul className="list-disc pl-5 space-y-1.5 mt-2">
                <li>Use the platform to submit false or fraudulent trip reports</li>
                <li>Attempt to manipulate fare calculations or bypass security measures</li>
                <li>Access other users' data without authorization</li>
                <li>Reverse-engineer, scrape, or copy the platform's code, data, or design</li>
                <li>Use the platform for any purpose that violates Philippine law, including Republic Act No. 10175 (Cybercrime Prevention Act)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">8. Disclaimer of Warranties</h2>
              <p>FairFare is provided <strong>"as is"</strong> and <strong>"as available"</strong> without warranties of any kind, express or implied. We do not guarantee uninterrupted service, error-free operation, or that fare information will always reflect the most current official rates. Use of the platform is at your own risk.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">9. Limitation of Liability</h2>
              <p>To the fullest extent permitted by Philippine law, FairFare and its developers shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform, including reliance on fare estimates or trip data.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">10. Modifications</h2>
              <p>We reserve the right to modify these Terms at any time. Continued use of FairFare after changes are posted constitutes your acceptance of the updated Terms. We will make reasonable efforts to notify users of significant changes.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">11. Governing Law</h2>
              <p>These Terms shall be governed by and construed in accordance with the laws of the <strong>Republic of the Philippines</strong>. Any disputes arising from the use of this platform shall be subject to the jurisdiction of the appropriate courts in <strong>Davao Oriental</strong>.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-900 mb-3">12. Contact</h2>
              <p>For questions regarding these Terms, please contact the CTTMO of the City of Mati or the FairFare system administrator.</p>
            </section>

          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-400">© 2026 FairFare · City of Mati, Davao Oriental</p>
            <Link href="/privacy" className="text-xs text-[#6B46C1] hover:text-[#5A3AA3] font-medium underline">
              Privacy Policy →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
