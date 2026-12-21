import { InquiryPageView } from '@/components/InquiryPageView';
import { isOtpEnabled } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default function InquiryPage() {
  return <InquiryPageView otpEnabled={isOtpEnabled()} />;
}
