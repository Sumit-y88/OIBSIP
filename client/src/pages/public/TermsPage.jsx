import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandMark from '../../components/ui/BrandMark';
import Footer from '../../components/ui/Footer';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-paper-grain text-charcoal-900">
      <header className="border-b border-cream-200/10 bg-charcoal-950 text-cream-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between">
          <BrandMark to="/" theme="dark" />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cream-200 hover:text-mustard-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-14 space-y-10">
        <div className="border-b border-charcoal-900/15 pb-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-tomato-600">
            Legal Documentation
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal-900">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-charcoal-700">
            Effective Date: December 1, 2026 · SliceRush Kitchen Pvt. Ltd.
          </p>
        </div>

        <div className="space-y-8 text-sm text-charcoal-800 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or placing an order through SliceRush (&quot;Platform&quot;), you
              agree to be bound by these Terms &amp; Conditions and our{' '}
              <Link to="/payment-terms" className="text-tomato-600 font-semibold underline">
                Payment Terms &amp; Refund Policy
              </Link>
              . If you do not agree, please refrain from using our services.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              2. Account Registration &amp; Security
            </h2>
            <p>
              Customers must register with a valid email address and verify their account
              before placing orders. You are responsible for maintaining the
              confidentiality of your credentials and for all activity conducted under your
              account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              3. Menu Availability, Custom Studio &amp; Allergens
            </h2>
            <p>
              All signature pizzas and custom Pizza Studio builds are prepared fresh to
              order using shared kitchen equipment. While we offer gluten-free and plant-based
              cheese options, trace cross-contact with wheat, dairy, nuts, or soy may
              occur. Ingredient availability is tracked in real time; out-of-stock items
              cannot be added to orders.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              4. Pricing, Taxes &amp; Delivery
            </h2>
            <p>
              All prices are listed in Indian Rupees (INR). Applicable Goods &amp; Services
              Tax (5% GST) and standard delivery charges are calculated transparently at
              checkout before payment authorization. Order quantities are capped at 10
              units per line item to ensure kitchen quality and timely delivery.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              5. Order Fulfillment &amp; Live Tracking
            </h2>
            <p>
              Once payment is verified, your order enters our live kitchen queue
              (<em>Order Received → In Kitchen → Sent to Delivery</em>). Because pizzas are
              hand-stretched and baked immediately upon receipt, orders cannot be modified
              once they enter the <em>In Kitchen</em> stage.
            </p>
          </section>

          <section id="privacy" className="space-y-2 pt-2 border-t border-charcoal-900/15">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              6. Privacy Policy &amp; Data Protection
            </h2>
            <p>
              We collect only the information required to fulfill your orders and notify you
              of kitchen status: your name, verified email address, delivery address, and
              contact phone number. Payment card or UPI credentials are processed directly
              by Razorpay and are never stored on SliceRush servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              7. Contact &amp; Grievance Redressal
            </h2>
            <p>
              For order support, billing inquiries, or legal notices, contact us at{' '}
              <strong>support@slicerush.kitchen</strong> or call{' '}
              <strong>+91 80 4120 8900</strong> (Daily, 11:00 AM – 11:30 PM IST).
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
