import Link from 'next/link'
import { Shield, ArrowLeft } from 'lucide-react'

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Back Button */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại trang chủ
        </Link>

        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
            <Shield className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-black dark:text-white">Chính Sách Bảo Mật</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Cập nhật lần cuối: 04/01/2026</p>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">1. Giới Thiệu</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              SLOG Logistics ("chúng tôi", "của chúng tôi") cam kết bảo vệ quyền riêng tư và bảo mật thông tin cá nhân của khách hàng, đối tác và người dùng dịch vụ. Chính sách bảo mật này mô tả cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ thông tin cá nhân của bạn khi sử dụng nền tảng quản lý logistics của chúng tôi.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">2. Thông Tin Chúng Tôi Thu Thập</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">2.1. Thông Tin Cá Nhân</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Họ tên, địa chỉ email, số điện thoại</li>
                  <li>Thông tin công ty (tên, địa chỉ, mã số thuế)</li>
                  <li>Thông tin tài khoản (username, mật khẩu đã mã hóa)</li>
                  <li>Thông tin thanh toán và hóa đơn</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">2.2. Thông Tin Vận Hành</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Thông tin chuyến hàng (điểm đi, điểm đến, hàng hóa)</li>
                  <li>Dữ liệu GPS và vị trí xe trong quá trình vận chuyển</li>
                  <li>Thông tin kho hàng và tồn kho</li>
                  <li>Lịch sử giao dịch và hoạt động trên hệ thống</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">2.3. Thông Tin Kỹ Thuật</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li>Địa chỉ IP, loại trình duyệt, hệ điều hành</li>
                  <li>Cookies và dữ liệu phiên làm việc</li>
                  <li>Log truy cập và sử dụng hệ thống</li>
                  <li>Thông tin thiết bị di động (cho ứng dụng mobile)</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">3. Mục Đích Sử Dụng Thông Tin</h2>
            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li>Cung cấp và vận hành dịch vụ quản lý logistics</li>
              <li>Theo dõi và giám sát chuyến hàng theo thời gian thực</li>
              <li>Quản lý kho bãi, tồn kho và xuất nhập hàng</li>
              <li>Xử lý thanh toán và xuất hóa đơn</li>
              <li>Gửi thông báo về trạng thái đơn hàng và cập nhật dịch vụ</li>
              <li>Phân tích và cải thiện chất lượng dịch vụ</li>
              <li>Tuân thủ các yêu cầu pháp lý và quy định</li>
              <li>Phát hiện và ngăn chặn gian lận, lạm dụng</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">4. Chia Sẻ Thông Tin</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Chúng tôi không bán hoặc cho thuê thông tin cá nhân của bạn. Chúng tôi chỉ chia sẻ thông tin trong các trường hợp sau:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li><strong>Với đối tác vận chuyển:</strong> Để thực hiện dịch vụ giao nhận hàng hóa</li>
              <li><strong>Với nhà cung cấp dịch vụ:</strong> Thanh toán, lưu trữ dữ liệu, phân tích</li>
              <li><strong>Theo yêu cầu pháp lý:</strong> Khi được yêu cầu bởi cơ quan có thẩm quyền</li>
              <li><strong>Bảo vệ quyền lợi:</strong> Để bảo vệ quyền, tài sản và an toàn của chúng tôi và người dùng</li>
              <li><strong>Với sự đồng ý:</strong> Khi bạn cho phép chia sẻ thông tin</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">5. Bảo Mật Thông Tin</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Chúng tôi áp dụng các biện pháp bảo mật kỹ thuật và tổ chức phù hợp:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li>Mã hóa dữ liệu truyền tải (SSL/TLS)</li>
              <li>Mã hóa dữ liệu nhạy cảm trong cơ sở dữ liệu</li>
              <li>Kiểm soát truy cập dựa trên vai trò (RBAC)</li>
              <li>Xác thực hai yếu tố (2FA) cho tài khoản quan trọng</li>
              <li>Giám sát và ghi log hoạt động hệ thống</li>
              <li>Sao lưu dữ liệu định kỳ</li>
              <li>Đào tạo nhân viên về bảo mật thông tin</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">6. Quyền Của Bạn</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Bạn có các quyền sau đối với thông tin cá nhân của mình:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li><strong>Quyền truy cập:</strong> Yêu cầu xem thông tin cá nhân chúng tôi lưu trữ</li>
              <li><strong>Quyền chỉnh sửa:</strong> Cập nhật hoặc sửa đổi thông tin không chính xác</li>
              <li><strong>Quyền xóa:</strong> Yêu cầu xóa thông tin cá nhân (trong một số trường hợp)</li>
              <li><strong>Quyền hạn chế:</strong> Yêu cầu hạn chế xử lý thông tin</li>
              <li><strong>Quyền di chuyển:</strong> Nhận bản sao dữ liệu ở định dạng có cấu trúc</li>
              <li><strong>Quyền phản đối:</strong> Phản đối việc xử lý thông tin cho mục đích marketing</li>
            </ul>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mt-4">
              Để thực hiện các quyền này, vui lòng liên hệ: <a href="mailto:privacy@slog.vn" className="text-purple-600 dark:text-purple-400 hover:underline">privacy@slog.vn</a>
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">7. Lưu Trữ Dữ Liệu</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Chúng tôi lưu trữ thông tin cá nhân của bạn trong thời gian cần thiết để cung cấp dịch vụ và tuân thủ nghĩa vụ pháp lý. Dữ liệu vận hành (GPS, chuyến hàng) được lưu trữ tối thiểu 5 năm theo quy định pháp luật về vận tải. Sau thời gian này, dữ liệu sẽ được xóa hoặc ẩn danh hóa.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">8. Cookies và Công Nghệ Theo Dõi</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Chúng tôi sử dụng cookies và công nghệ tương tự để cải thiện trải nghiệm người dùng, phân tích lưu lượng truy cập và cá nhân hóa nội dung. Bạn có thể quản lý cookies thông qua cài đặt trình duyệt. Xem thêm tại <Link href="/cookie-policy" className="text-purple-600 dark:text-purple-400 hover:underline">Chính Sách Cookie</Link>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">9. Chuyển Giao Dữ Liệu Quốc Tế</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Dữ liệu của bạn được lưu trữ chủ yếu tại Việt Nam. Trong một số trường hợp, dữ liệu có thể được chuyển đến các nhà cung cấp dịch vụ ở nước ngoài (ví dụ: dịch vụ cloud). Chúng tôi đảm bảo các biện pháp bảo vệ phù hợp được áp dụng theo tiêu chuẩn quốc tế.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">10. Thay Đổi Chính Sách</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Chúng tôi có thể cập nhật chính sách bảo mật này theo thời gian. Thay đổi quan trọng sẽ được thông báo qua email hoặc thông báo trên hệ thống. Việc bạn tiếp tục sử dụng dịch vụ sau khi thay đổi có hiệu lực đồng nghĩa với việc chấp nhận chính sách mới.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">11. Liên Hệ</h2>
            <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6 space-y-2">
              <p className="text-gray-700 dark:text-gray-300">
                <strong>Công ty TNHH SLOG Logistics</strong>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Địa chỉ: 123 Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Email: <a href="mailto:privacy@slog.vn" className="text-purple-600 dark:text-purple-400 hover:underline">privacy@slog.vn</a>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Hotline: <a href="tel:1900xxxx" className="text-purple-600 dark:text-purple-400 hover:underline">1900 xxxx</a>
              </p>
            </div>
          </section>
        </div>

        {/* Footer Links */}
        <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
          <Link href="/terms" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Điều Khoản Dịch Vụ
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
