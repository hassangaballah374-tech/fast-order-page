import { redirect } from 'next/navigation';

/* /login → شاشة الدخول في صفحة التسجيل */
export const metadata = { robots: { index: false } };
export default function LoginPage() {
  redirect('/register?mode=login');
}
