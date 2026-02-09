import Link from 'next/link'
import { FileText, ArrowLeft } from 'lucide-react'

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại trang chủ
        </Link>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
            <FileText className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-black dark:text-white">Điều Khoản Dịch Vụ</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Cập nhật lần cuối: 04/01/2026</p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">1. Chấp Nhận Điều Khoản</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Bằng việc truy cập và sử dụng nền tảng SLOG Logistics, bạn đồng ý tuân thủ các điều khoản và điều kiện được nêu trong tài liệu này. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản này, vui lòng không sử dụng dịch vụ của chúng tôi.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">2. Định Nghĩa Dịch Vụ</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              SLOG Logistics cung cấp nền tảng quản lý logistics toàn diện bao gồm:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li>Hệ thống quản lý vận tải (TMS) - theo dõi chuyến hàng, xe, tài xế</li>
              <li>Hệ thống quản lý kho (WMS) - quản lý tồn kho, xuất nhập hàng</li>
              <li>Theo dõi GPS thời gian thực</li>
              <li>Quản lý tài liệu vận chuyển và POD</li>
              <li>Báo cáo và phân tích dữ liệu</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">3. Đăng Ký và Tài Khoản</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">3.1. Yêu Cầu Đăng Ký</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Bạn phải từ 18 tuổi trở lên hoặc có sự đồng ý của người giám hộ</li>
                  <li>Cung cấp thông tin chính xác, đầy đủ và cập nhật</li>
                  <li>Duy trì bảo mật thông tin đăng nhập</li>
                  <li>Chịu trách nhiệm về mọi hoạt động dưới tài khoản của bạn</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">3.2. Bảo Mật Tài Khoản</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Bạn cam kết không chia sẻ thông tin đăng nhập với bên thứ ba và thông báo ngay cho chúng tôi nếu phát hiện truy cập trái phép.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">4. Sử Dụng Dịch Vụ</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">4.1. Quyền Sử Dụng</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Chúng tôi cấp cho bạn quyền sử dụng giới hạn, không độc quyền, không thể chuyển nhượng để truy cập và sử dụng dịch vụ cho mục đích kinh doanh hợp pháp.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">4.2. Hành Vi Bị Cấm</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Sử dụng dịch vụ cho mục đích bất hợp pháp</li>
                  <li>Can thiệp hoặc phá hoại hệ thống</li>
                  <li>Sao chép, sửa đổi hoặc phân phối nội dung mà không được phép</li>
                  <li>Sử dụng bot, script hoặc công cụ tự động không được phép</li>
                  <li>Thu thập thông tin người dùng khác</li>
                  <li>Giả mạo danh tính hoặc nguồn gốc thông tin</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">5. Phí và Thanh Toán</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">5.1. Gói Dịch Vụ</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Chúng tôi cung cấp nhiều gói dịch vụ với mức phí khác nhau. Chi tiết về giá cả và tính năng được công bố trên website và có thể thay đổi theo thời gian.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">5.2. Thanh Toán</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Thanh toán được thực hiện theo chu kỳ đã thỏa thuận (tháng/năm)</li>
                  <li>Phí dịch vụ không bao gồm thuế VAT</li>
                  <li>Thanh toán chậm có thể dẫn đến tạm ngưng dịch vụ</li>
                  <li>Không hoàn tiền cho thời gian dịch vụ chưa sử dụng khi hủy</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">6. Quyền Sở Hữu Trí Tuệ</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Tất cả quyền sở hữu trí tuệ liên quan đến nền tảng SLOG Logistics (bao gồm nhưng không giới hạn: mã nguồn, thiết kế, logo, nội dung) thuộc về chúng tôi hoặc các bên cấp phép. Bạn không được sao chép, sửa đổi, phân phối hoặc tạo sản phẩm phái sinh mà không có sự cho phép bằng văn bản.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">7. Dữ Liệu Khách Hàng</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">7.1. Quyền Sở Hữu Dữ Liệu</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Bạn giữ quyền sở hữu đối với dữ liệu mà bạn tải lên hệ thống. Chúng tôi chỉ sử dụng dữ liệu này để cung cấp dịch vụ và cải thiện chất lượng.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">7.2. Sao Lưu và Bảo Mật</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Chúng tôi thực hiện sao lưu dữ liệu định kỳ và áp dụng các biện pháp bảo mật phù hợp. Tuy nhiên, bạn nên duy trì bản sao lưu riêng của dữ liệu quan trọng.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">8. Giới Hạn Trách Nhiệm</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">8.1. Tính Khả Dụng</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Chúng tôi nỗ lực duy trì dịch vụ 24/7 nhưng không đảm bảo hoạt động liên tục không gián đoạn. Chúng tôi có quyền tạm ngưng dịch vụ để bảo trì hoặc nâng cấp.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">8.2. Giới Hạn Bồi Thường</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Trách nhiệm của chúng tôi đối với bất kỳ khiếu nại nào liên quan đến dịch vụ sẽ không vượt quá tổng số tiền bạn đã thanh toán trong 12 tháng gần nhất.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">9. Chấm Dứt Dịch Vụ</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">9.1. Chấm Dứt Bởi Khách Hàng</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Bạn có thể hủy dịch vụ bất kỳ lúc nào bằng cách thông báo trước 30 ngày. Phí đã thanh toán sẽ không được hoàn lại.
                </p>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">9.2. Chấm Dứt Bởi SLOG</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                  Chúng tôi có quyền tạm ngưng hoặc chấm dứt tài khoản của bạn nếu vi phạm điều khoản, thanh toán chậm, hoặc sử dụng dịch vụ không phù hợp.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">10. Bảo Mật và Quyền Riêng Tư</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Việc thu thập, sử dụng và bảo vệ thông tin cá nhân của bạn được quy định trong <Link href="/privacy" className="text-purple-600 dark:text-purple-400 hover:underline">Chính Sách Bảo Mật</Link> của chúng tôi.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">11. Thay Đổi Điều Khoản</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Chúng tôi có quyền sửa đổi các điều khoản này bất kỳ lúc nào. Thay đổi quan trọng sẽ được thông báo qua email hoặc thông báo trên hệ thống ít nhất 30 ngày trước khi có hiệu lực. Việc tiếp tục sử dụng dịch vụ sau khi thay đổi có hiệu lực đồng nghĩa với việc chấp nhận điều khoản mới.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">12. Luật Áp Dụng và Giải Quyết Tranh Chấp</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Các điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp phát sinh sẽ được giải quyết thông qua thương lượng. Nếu không đạt được thỏa thuận, tranh chấp sẽ được đưa ra Trung tâm Trọng tài Quốc tế Việt Nam (VIAC) để giải quyết.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">13. Liên Hệ</h2>
            <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6 space-y-2">
              <p className="text-gray-700 dark:text-gray-300">
                <strong>Công ty TNHH SLOG Logistics</strong>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Địa chỉ: 123 Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Email: <a href="mailto:legal@slog.vn" className="text-purple-600 dark:text-purple-400 hover:underline">legal@slog.vn</a>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Hotline: <a href="tel:1900xxxx" className="text-purple-600 dark:text-purple-400 hover:underline">1900 xxxx</a>
              </p>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
          <Link href="/privacy" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Chính Sách Bảo Mật
          </Link>
          <span className="text-gray-400">•</span>
          <Link href="/security" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Bảo Mật
          </Link>
          <span className="text-gray-400">•</span>
          <Link href="/cookie-policy" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Cookie Policy
          </Link>
        </div>
      </div>
    </div>
  )
}
