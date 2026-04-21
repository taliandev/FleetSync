import Link from 'next/link'
import { Cookie, ArrowLeft, Settings, Eye, BarChart3, Target } from 'lucide-react'

export default function CookiePolicy() {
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
            <Cookie className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-black dark:text-white">Chính Sách Cookie</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Cập nhật lần cuối: 04/01/2026</p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Cookie Là Gì?</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Cookies là các tệp văn bản nhỏ được lưu trữ trên thiết bị của bạn (máy tính, điện thoại, tablet) khi bạn truy cập website. Cookies giúp website ghi nhớ thông tin về lượt truy cập của bạn, như ngôn ngữ ưa thích, cài đặt hiển thị, và thông tin đăng nhập, giúp trải nghiệm sử dụng trở nên thuận tiện và cá nhân hóa hơn.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-6">Các Loại Cookie Chúng Tôi Sử Dụng</h2>
            
            <div className="space-y-6">
              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <Settings className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black dark:text-white">Cookies Cần Thiết</h3>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Bắt buộc - Không thể tắt</span>
                  </div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-3">
                  Cookies này cần thiết để website hoạt động và không thể tắt trong hệ thống của chúng tôi. Chúng thường chỉ được thiết lập để phản hồi các hành động của bạn như đăng nhập, điền form, hoặc thiết lập quyền riêng tư.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• auth_token</span>
                    <span className="text-xs">Xác thực người dùng</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• session_id</span>
                    <span className="text-xs">Quản lý phiên làm việc</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• csrf_token</span>
                    <span className="text-xs">Bảo mật form</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <Eye className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black dark:text-white">Cookies Chức Năng</h3>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Tùy chọn</span>
                  </div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-3">
                  Cookies này cho phép website cung cấp chức năng nâng cao và cá nhân hóa. Chúng có thể được thiết lập bởi chúng tôi hoặc bên thứ ba mà dịch vụ của họ được thêm vào trang.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• theme_preference</span>
                    <span className="text-xs">Dark/Light mode</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• language</span>
                    <span className="text-xs">Ngôn ngữ hiển thị</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• dashboard_layout</span>
                    <span className="text-xs">Bố cục dashboard</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black dark:text-white">Cookies Phân Tích</h3>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Tùy chọn</span>
                  </div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-3">
                  Cookies này giúp chúng tôi đếm lượt truy cập và nguồn traffic để đo lường và cải thiện hiệu suất website. Chúng giúp chúng tôi biết trang nào phổ biến nhất và ít phổ biến nhất.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• _ga, _gid</span>
                    <span className="text-xs">Google Analytics</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• _fbp</span>
                    <span className="text-xs">Facebook Pixel</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• analytics_session</span>
                    <span className="text-xs">Phân tích nội bộ</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                    <Target className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black dark:text-white">Cookies Marketing</h3>
                    <span className="text-sm text-gray-500 dark:text-gray-400">Tùy chọn</span>
                  </div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mb-3">
                  Cookies này có thể được thiết lập thông qua website bởi các đối tác quảng cáo. Chúng có thể được sử dụng để xây dựng hồ sơ về sở thích của bạn và hiển thị quảng cáo phù hợp.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• _gcl_au</span>
                    <span className="text-xs">Google Ads</span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>• fr</span>
                    <span className="text-xs">Facebook Ads</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Thời Gian Lưu Trữ Cookie</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-black/50">
                  <tr>
                    <th className="text-left p-3 text-black dark:text-white">Loại Cookie</th>
                    <th className="text-left p-3 text-black dark:text-white">Thời gian lưu trữ</th>
                  </tr>
                </thead>
                <tbody className="text-gray-700 dark:text-gray-300">
                  <tr className="border-t border-gray-200 dark:border-white/10">
                    <td className="p-3">Session Cookies</td>
                    <td className="p-3">Xóa khi đóng trình duyệt</td>
                  </tr>
                  <tr className="border-t border-gray-200 dark:border-white/10">
                    <td className="p-3">Authentication Cookies</td>
                    <td className="p-3">7 ngày (hoặc khi đăng xuất)</td>
                  </tr>
                  <tr className="border-t border-gray-200 dark:border-white/10">
                    <td className="p-3">Preference Cookies</td>
                    <td className="p-3">1 năm</td>
                  </tr>
                  <tr className="border-t border-gray-200 dark:border-white/10">
                    <td className="p-3">Analytics Cookies</td>
                    <td className="p-3">2 năm</td>
                  </tr>
                  <tr className="border-t border-gray-200 dark:border-white/10">
                    <td className="p-3">Marketing Cookies</td>
                    <td className="p-3">90 ngày</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Cookies Bên Thứ Ba</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Chúng tôi sử dụng một số dịch vụ bên thứ ba có thể đặt cookies trên thiết bị của bạn:
            </p>
            <div className="space-y-3">
              <div className="flex items-start gap-3 text-gray-700 dark:text-gray-300">
                <span className="text-purple-600 dark:text-purple-400 font-bold">•</span>
                <div>
                  <strong>Google Analytics:</strong> Phân tích lưu lượng truy cập và hành vi người dùng
                  <br />
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
                    Chính sách bảo mật Google
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 text-gray-700 dark:text-gray-300">
                <span className="text-purple-600 dark:text-purple-400 font-bold">•</span>
                <div>
                  <strong>Google Maps:</strong> Hiển thị bản đồ và vị trí GPS
                  <br />
                  <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
                    Chính sách bảo mật Google
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3 text-gray-700 dark:text-gray-300">
                <span className="text-purple-600 dark:text-purple-400 font-bold">•</span>
                <div>
                  <strong>Cloudflare:</strong> Bảo mật và tăng tốc website
                  <br />
                  <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
                    Chính sách bảo mật Cloudflare
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Quản Lý Cookie</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">Cài Đặt Trình Duyệt</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-3">
                  Hầu hết các trình duyệt cho phép bạn kiểm soát cookies thông qua cài đặt. Bạn có thể:
                </p>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300 ml-4">
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 dark:text-purple-400">•</span>
                    <span>Xem cookies nào đã được lưu và xóa chúng từng cái hoặc tất cả</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 dark:text-purple-400">•</span>
                    <span>Chặn cookies từ các website cụ thể</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 dark:text-purple-400">•</span>
                    <span>Chặn cookies bên thứ ba</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-600 dark:text-purple-400">•</span>
                    <span>Xóa tất cả cookies khi đóng trình duyệt</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-black dark:text-white mb-2">Hướng Dẫn Theo Trình Duyệt</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" 
                     className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg hover:bg-gray-100 dark:hover:bg-black/70 transition-colors">
                    <span className="text-gray-700 dark:text-gray-300">Google Chrome</span>
                    <span className="text-purple-600 dark:text-purple-400">→</span>
                  </a>
                  <a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer"
                     className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg hover:bg-gray-100 dark:hover:bg-black/70 transition-colors">
                    <span className="text-gray-700 dark:text-gray-300">Firefox</span>
                    <span className="text-purple-600 dark:text-purple-400">→</span>
                  </a>
                  <a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer"
                     className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg hover:bg-gray-100 dark:hover:bg-black/70 transition-colors">
                    <span className="text-gray-700 dark:text-gray-300">Safari</span>
                    <span className="text-purple-600 dark:text-purple-400">→</span>
                  </a>
                  <a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer"
                     className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/50 rounded-lg hover:bg-gray-100 dark:hover:bg-black/70 transition-colors">
                    <span className="text-gray-700 dark:text-gray-300">Microsoft Edge</span>
                    <span className="text-purple-600 dark:text-purple-400">→</span>
                  </a>
                </div>
              </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  <strong>Lưu ý:</strong> Nếu bạn chặn hoặc xóa cookies, một số tính năng của website có thể không hoạt động đúng cách. Ví dụ: bạn có thể cần đăng nhập lại mỗi lần truy cập, hoặc cài đặt cá nhân hóa của bạn sẽ bị mất.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Do Not Track (DNT)</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Một số trình duyệt có tính năng "Do Not Track" (DNT) cho phép bạn yêu cầu website không theo dõi hoạt động của bạn. Hiện tại, chúng tôi tôn trọng tín hiệu DNT và sẽ không đặt cookies phân tích hoặc marketing nếu DNT được bật.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Cập Nhật Chính Sách</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Chúng tôi có thể cập nhật chính sách cookie này theo thời gian để phản ánh thay đổi trong công nghệ, pháp luật, hoặc hoạt động kinh doanh. Chúng tôi khuyến khích bạn xem lại chính sách này định kỳ. Ngày "Cập nhật lần cuối" ở đầu trang cho biết lần cập nhật gần nhất.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Liên Hệ</h2>
            <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6 space-y-2">
              <p className="text-gray-700 dark:text-gray-300">
                Nếu bạn có câu hỏi về chính sách cookie của chúng tôi, vui lòng liên hệ:
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                <strong>Công ty TNHH SLOG Logistics</strong>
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

        <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
          <Link href="/privacy" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Chính Sách Bảo Mật
          </Link>
          <span className="text-gray-400">•</span>
          <Link href="/terms" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Điều Khoản Dịch Vụ
          </Link>
          <span className="text-gray-400">•</span>
          <Link href="/security" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Bảo Mật
          </Link>
        </div>
      </div>
    </div>
  )
}
