'use client';
import { useT } from '../I18n';
import React from 'react';
import dynamic from 'next/dynamic';
import { PageHead, Empty } from './ui';

const Loading = () => { const tx = useT(); return <div className="card"><p className="mut">{tx('جاري التحميل...')}</p></div>; };
const L = (loader, name) => dynamic(() => loader().then((m) => m[name]), { ssr: false, loading: Loading });

function Soon() {
  const tx = useT();
  return (
    <>
      <PageHead title={tx('قريباً')} sub={tx('هذه الشاشة قيد التجهيز')} />
      <div className="card"><Empty icon="🛠️" t={tx('هذه الشاشة قيد التجهيز')} /></div>
    </>
  );
}

const BlockedOrders = dynamic(() => import('./screens/Orders').then((m) => function B() { return <m.BlockedScreen kind="order" />; }), { ssr: false, loading: Loading });
const BlockedOtp = dynamic(() => import('./screens/Orders').then((m) => function B() { return <m.BlockedScreen kind="otp" />; }), { ssr: false, loading: Loading });

const O = () => import('./screens/Orders');
const P = () => import('./screens/Products');
const D = () => import('./screens/Design');
const T = () => import('./screens/Tracking');
const M = () => import('./screens/Marketing');
const G = () => import('./screens/Growth');
const A = () => import('./screens/Account');
const B = () => import('./screens/Billing');

const base = {
  stats: L(() => import('./screens/Stats'), 'StatsScreen'),
  orders: L(O, 'OrdersScreen'),
  confirm: L(() => import('./screens/Confirm'), 'ConfirmScreen'),
  abandoned: L(O, 'AbandonedScreen'),
  blocked_orders: BlockedOrders,
  blocked_otp: BlockedOtp,
  customers: L(O, 'CustomersScreen'),
  newsletter: L(O, 'NewsletterScreen'),

  products: L(P, 'ProductsScreen'),
  bundles: L(() => import('./screens/Bundles'), 'BundlesScreen'),
  product_stats: L(() => import('./screens/ProductStats'), 'ProductStatsScreen'),
  inventory: L(P, 'InventoryScreen'),
  stockalerts: L(() => import('./screens/StockAlerts'), 'StockAlertsScreen'),
  flash: L(P, 'FlashScreen'),
  categories: L(P, 'CategoriesScreen'),
  reviews: L(P, 'ReviewsScreen'),
  feed: L(P, 'FeedScreen'),
  catalog: L(P, 'CatalogScreen'),

  themes: L(D, 'ThemesScreen'),
  browse: L(() => import('./screens/Browse'), 'BrowseScreen'),
  looks: L(() => import('./screens/Looks'), 'LooksScreen'),
  fitting: L(() => import('./screens/Fitting'), 'FittingScreen'),
  spin360: L(() => import('./screens/Spin360'), 'Spin360Screen'),
  showcases: L(() => import('./screens/Showcases'), 'ShowcasesScreen'),
  sizing: L(() => import('./screens/Sizing'), 'SizingScreen'),
  home: L(D, 'HomeScreen'),
  pages: L(D, 'PagesScreen'),
  checkout: L(D, 'CheckoutScreen'),
  thankyou: L(D, 'ThankYouScreen'),
  blocks: L(D, 'BlocksScreen'),
  assets: L(D, 'AssetsScreen'),

  funnels: L(G, 'FunnelsScreen'),
  landing: L(() => import('./screens/Landing'), 'LandingScreen'),
  flows: L(() => import('./screens/Flows'), 'FlowsScreen'),
  ab: L(() => import('./screens/Ab'), 'AbScreen'),
  campaigns: L(G, 'CampaignsScreen'),
  referrals: L(G, 'ReferralsScreen'),
  reports: L(G, 'ReportsScreen'),

  pixels: L(T, 'PixelsScreen'),
  capi: L(T, 'CapiScreen'),
  gtm: L(T, 'GtmScreen'),
  utm: L(T, 'UtmScreen'),

  cross: L(M, 'CrossScreen'),
  bump: L(M, 'BumpScreen'),
  offers: L(M, 'OffersScreen'),
  coupons: L(M, 'CouponsScreen'),
  retarget: L(M, 'RetargetScreen'),
  wa: L(M, 'WaScreen'),
  verify: L(M, 'VerifyScreen'),
  merchant: L(M, 'MerchantScreen'),
  popup: L(M, 'PopupScreen'),
  freeship: L(M, 'FreeShipScreen'),
  numbers: L(() => import('./screens/Numbers'), 'NumbersScreen'),
  downsell: L(M, 'DownsellScreen'),
  scarcity: L(M, 'ScarcityScreen'),

   balance: L(B, 'BalanceScreen'),
  tx: L(B, 'TxScreen'),
  plans: L(B, 'PlansScreen'),
  notifs: L(B, 'NotifsScreen'),
  shipping: L(A, 'ShippingScreen'),
  apps: L(() => import('./screens/Apps'), 'AppsScreen'),
  services: L(A, 'ServicesScreen'),
  mservices: L(A, 'MServicesScreen'),
  affiliate: L(A, 'AffiliateScreen'),
  team: L(() => import('./screens/Team'), 'TeamScreen'),
  backup: L(() => import('./screens/Backup'), 'BackupScreen'),
  settings: L(A, 'SettingsScreen'),
  domains: L(() => import('./screens/Domains'), 'DomainsScreen'),
  payments: L(() => import('./screens/Payments'), 'PaymentsScreen'),
};

/* أي شاشة غير موجودة تعرض "قريباً" بدل ما الصفحة تقع */
export const SCREENS = new Proxy(base, { get: (t, k) => (k in t ? t[k] : Soon) });
