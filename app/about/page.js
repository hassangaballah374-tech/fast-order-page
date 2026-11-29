import InfoPage, { Sec, kv } from '../../components/InfoPage';
import { getT } from '../../lib/i18n/server';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  const { T } = getT();
  return { title: T('من نحن'), description: T('سبايك منصة مصرية تساعد التاجر على بناء متجر إلكتروني بنظام الدفع عند الاستلام وإدارته من مكان واحد.') };
}

export default async function AboutPage() {
  const o = await kv(['about_text']);
  return (
    <InfoPage title="من نحن" current="/about">
      {o.about_text ? <div className="whitespace-pre-line">{o.about_text}</div> : (
        <>
          <Sec h="سبايك (SPIKE)">{`سبايك منصة مصرية تتيح للتاجر إنشاء متجره الإلكتروني وإدارته بالكامل من مكان واحد، مصممة لطريقة البيع الأشهر في السوق المصري: الدفع عند الاستلام.`}</Sec>
          <Sec h="إيه اللي بنقدّمه؟">{`• متجر جاهز بتصميمات متعددة وطرق عرض للمنتجات.
• طلب سريع بالمحافظة والمركز والقرية، وتتبع للطلب يشوفه العميل.
• لوحة تاجر: الطلبات، المخزون، الشحن، الكوبونات، التقارير، وأدوات التسويق وربط البكسل.
• حماية من الطلبات الوهمية والمكررة، وتأكيد الطلب بواتساب.`}</Sec>
          <Sec h="رسالتنا">{`نخلّي فتح متجر والبيع أونلاين أسهل وأسرع وأقل تكلفة على أي تاجر مصري، من غير تعقيد تقني.`}</Sec>
        </>
      )}
    </InfoPage>
  );
}
