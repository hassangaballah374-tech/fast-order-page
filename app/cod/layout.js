import './fonts.css';
import './cod.css';

export const metadata = {
  title: 'متتبع إعلانات COD',
  description: 'أداة تتبع إعلانات الدفع عند الاستلام: الصرف، الطلبات، المرتجع، والربح الصافي.',
  robots: { index: false, follow: false },
};

export default function CodLayout({ children }) {
  return (
    <div className="cod" dir="rtl" lang="ar" data-nofx>
      {children}
    </div>
  );
}
