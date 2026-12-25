import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import BrandMark from '../../components/ui/BrandMark';
import Footer from '../../components/ui/Footer';

export default function PaymentTermsPage() {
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
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-basil-700">
            <ShieldCheck className="h-4 w-4" />
            <span>Razorpay Secured Billing</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal-900">
            Payment Terms &amp; Refund Policy
          </h1>
          <p className="text-xs text-charcoal-700">
            Effective Date: December 1, 2026 · SliceRush Kitchen Pvt. Ltd.
          </p>
        </div>

        <div className="space-y-8 text-sm text-charcoal-800 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              1. Accepted Payment Methods
            </h2>
            <p>
              All online payments on SliceRush are processed securely via{' '}
              <strong>Razorpay</strong> in Indian Rupees (INR). Supported methods include
              UPI, Credit &amp; Debit Cards (Visa, Mastercard, RuPay), NetBanking, and
              supported digital wallets.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              2. Authoritative Server-Side Pricing &amp; Taxes
            </h2>
            <p>
              Order totals are computed authoritatively on our server at checkout from live
              ingredient pricing, <strong>5% GST</strong>, and the applicable delivery fee.
              The exact payable amount in paise is locked to a unique Razorpay Order ID
              before the checkout modal opens.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              3. Cryptographic Signature Verification
            </h2>
            <p>
              Every completed transaction undergoes HMAC-SHA256 signature verification
              against Razorpay&apos;s order and payment identifiers before your order is
              dispatched to the kitchen. SliceRush never stores raw card numbers, CVV, or
              UPI PINs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              4. Failed or Incomplete Payments
            </h2>
            <p>
              If a payment is declined or interrupted, no kitchen ticket is fired and you
              may retry payment directly from the checkout screen. If an amount is debited
              by your bank on a failed attempt, Razorpay automatically reconciles and
              reverses the hold within 5–7 business days.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              5. Automatic Stock-Out Refunds &amp; Cancellations
            </h2>
            <p>
              In the rare event that an ingredient sells out while your payment is in
              flight, SliceRush automatically cancels the order and triggers an{' '}
              <strong>instant full refund</strong> through Razorpay. Approved refunds
              typically reflect in your original payment method within{' '}
              <strong>5–7 business days</strong>, depending on your issuing bank or UPI
              provider.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-charcoal-900">
              6. Billing Disputes &amp; Chargebacks
            </h2>
            <p>
              For duplicate charges, missing refunds, or invoice requests, please reach out
              to <strong>support@slicerush.kitchen</strong> with your Order Number (e.g.,{' '}
              <code>PZ-...</code>) and Razorpay Payment ID within 7 days of the
              transaction.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
