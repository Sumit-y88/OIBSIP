import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer className="bg-charcoal-950 text-cream-200 border-t border-cream-200/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-10 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 border-b border-cream-200/10 pb-12">
          {/* Brand & Kitchen Info */}
          <div className="lg:col-span-4 space-y-4">
            <BrandMark to="/" theme="dark" />
            <p className="text-xs text-cream-200/65 leading-relaxed max-w-sm">
              Wood-fired 48-hour fermented sourdough pizzas, baked to order at 900°F and
              tracked live from our hearth to your doorstep.
            </p>
            <div className="space-y-2 pt-2 text-xs text-cream-200/70">
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-mustard-400 shrink-0" />
                <span>Open Daily · 11:00 AM – 11:30 PM IST</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-tomato-500 shrink-0" />
                <span>Indiranagar 100ft Rd, Bengaluru 560038</span>
              </p>
            </div>
          </div>

          {/* Menu & Ordering */}
          <div className="lg:col-span-2 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cream-100">
              Menu &amp; Studio
            </p>
            <ul className="space-y-2.5 text-xs text-cream-200/65">
              <li>
                <Link to="/#menu" className="hover:text-mustard-400 transition-colors">
                  Signature Pies
                </Link>
              </li>
              <li>
                <Link to="/#craft" className="hover:text-mustard-400 transition-colors">
                  The Craft
                </Link>
              </li>
              <li>
                <Link to="/build" className="hover:text-mustard-400 transition-colors">
                  Pizza Studio
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-mustard-400 transition-colors">
                  Your Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Account */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cream-100">
              Account &amp; Support
            </p>
            <ul className="space-y-2.5 text-xs text-cream-200/65">
              <li>
                <Link to="/dashboard" className="hover:text-mustard-400 transition-colors">
                  Orders &amp; Live Tracking
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-mustard-400 transition-colors">
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-mustard-400 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-mustard-400 transition-colors">
                  Staff &amp; Kitchen Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cream-100">
              Legal &amp; Billing
            </p>
            <ul className="space-y-2.5 text-xs text-cream-200/65">
              <li>
                <Link to="/terms" className="hover:text-mustard-400 transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/payment-terms" className="hover:text-mustard-400 transition-colors">
                  Payment Terms &amp; Refunds
                </Link>
              </li>
              <li>
                <Link to="/terms#privacy" className="hover:text-mustard-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
            <div className="pt-2 space-y-1.5 text-xs text-cream-200/65">
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-cream-200/50 shrink-0" />
                <span>support@slicerush.kitchen</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-cream-200/50 shrink-0" />
                <span>+91 80 4120 8900</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Compliance & Trust Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-cream-200/55">
          <div className="flex flex-wrap items-center gap-4">
            <span>© {new Date().getFullYear()} SliceRush Kitchen Pvt. Ltd. All rights reserved.</span>
            <span className="hidden sm:inline">·</span>
            <span>GST Compliant Billing (5% GST)</span>
          </div>
          <div className="inline-flex items-center gap-2 border border-cream-200/15 px-3 py-1.5 text-cream-200/75">
            <ShieldCheck className="h-3.5 w-3.5 text-basil-500" />
            <span className="uppercase tracking-wider">Payments Secured by Razorpay</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
