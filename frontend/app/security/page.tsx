import Link from 'next/link'
import { Shield, Lock, Eye, Key, Server, AlertTriangle, CheckCircle, ArrowLeft } from 'lucide-react'

export default function Security() {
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
            <Lock className="w-8 h-8 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-black dark:text-white">Bảo Mật</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Cam kết bảo vệ dữ liệu và hệ thống của bạn</p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-white/10 p-8 space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Cam Kết Bảo Mật</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Tại SLOG Logistics, bảo mật không chỉ là ưu tiên mà là nền tảng của mọi hoạt động. Chúng tôi hiểu rằng dữ liệu logistics của bạn - từ thông tin chuyến hàng, vị trí GPS, đến dữ liệu tồn kho - là tài sản quan trọng cần được bảo vệ tuyệt đối. Chúng tôi áp dụng các tiêu chuẩn bảo mật cao nhất trong ngành để đảm bảo an toàn cho hệ thống và dữ liệu của bạn.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-6">Các Biện Pháp Bảo Mật</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <Lock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">Mã Hóa Dữ Liệu</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>SSL/TLS 256-bit cho mọi kết nối</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Mã hóa AES-256 cho dữ liệu lưu trữ</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Mã hóa end-to-end cho dữ liệu nhạy cảm</span>
                  </li>
                </ul>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <Key className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">Xác Thực & Phân Quyền</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Xác thực hai yếu tố (2FA)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Role-Based Access Control (RBAC)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>JWT tokens với thời gian hết hạn</span>
                  </li>
                </ul>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <Server className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">Hạ Tầng An Toàn</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Firewall và IDS/IPS</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>DDoS protection</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Isolated network segments</span>
                  </li>
                </ul>
              </div>

              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                    <Eye className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-black dark:text-white">Giám Sát & Audit</h3>
                </div>
                <ul className="space-y-2 text-gray-700 dark:text-gray-300 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Giám sát 24/7 real-time</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Audit logs cho mọi hoạt động</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Cảnh báo bất thường tự động</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Tuân Thủ và Chứng Nhận</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-4 text-center">
                <Shield className="w-10 h-10 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
                <h4 className="font-semibold text-black dark:text-white mb-1">ISO 27001</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Quản lý bảo mật thông tin</p>
              </div>
              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-4 text-center">
                <Shield className="w-10 h-10 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
                <h4 className="font-semibold text-black dark:text-white mb-1">SOC 2 Type II</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Kiểm toán bảo mật</p>
              </div>
              <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-4 text-center">
                <Shield className="w-10 h-10 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
                <h4 className="font-semibold text-black dark:text-white mb-1">GDPR</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Bảo vệ dữ liệu cá nhân</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Sao Lưu và Khôi Phục</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-black dark:text-white mb-2">Sao Lưu Tự Động</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    Dữ liệu được sao lưu tự động mỗi 6 giờ với retention policy 30 ngày. Backup được lưu trữ ở nhiều vị trí địa lý khác nhau để đảm bảo tính sẵn sàng.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-black dark:text-white mb-2">Disaster Recovery</h3>
                  <p className="text-gray-700 dark:text-gray-300">
                    RTO (Recovery Time Objective)  4 giờ và RPO (Recovery Point Objective) 1 giờ. Chúng tôi thường xuyên kiểm tra quy trình khôi phục để đảm bảo hiệu quả.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Bảo Mật Ứng Dụng</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>Kiểm tra bảo mật định kỳ (Penetration Testing)</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>Quét lỗ hổng tự động (Vulnerability Scanning)</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>Code review và security audit trước mỗi release</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>OWASP Top 10 compliance</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>Input validation và sanitization</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                <span>Rate limiting và DDoS protection</span>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Đào Tạo và Nhận Thức</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Nhân viên của chúng tôi được đào tạo thường xuyên về:
            </p>
            <ul className="space-y-2 text-gray-700 dark:text-gray-300 ml-4">
              <li className="flex items-start gap-2">
                <span className="text-purple-600 dark:text-purple-400">•</span>
                <span>Các mối đe dọa bảo mật mới nhất</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-600 dark:text-purple-400">•</span>
                <span>Phishing và social engineering</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-600 dark:text-purple-400">•</span>
                <span>Best practices trong xử lý dữ liệu khách hàng</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-600 dark:text-purple-400">•</span>
                <span>Quy trình ứng phó sự cố bảo mật</span>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Báo Cáo Lỗ Hổng Bảo Mật</h2>
            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-6">
              <div className="flex items-start gap-4">
                <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-semibold text-black dark:text-white mb-2">Responsible Disclosure</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-4">
                    Nếu bạn phát hiện lỗ hổng bảo mật trong hệ thống của chúng tôi, vui lòng báo cáo ngay để chúng tôi có thể khắc phục kịp thời. Chúng tôi cam kết:
                  </p>
                  <ul className="space-y-2 text-gray-700 dark:text-gray-300 text-sm">
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Phản hồi trong vòng 24 giờ</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Bảo mật thông tin người báo cáo</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Ghi nhận công lao (nếu được phép)</span>
                    </li>
                  </ul>
                  <p className="text-gray-700 dark:text-gray-300 mt-4">
                    Email: <a href="mailto:security@slog.vn" className="text-purple-600 dark:text-purple-400 hover:underline font-semibold">security@slog.vn</a>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Ứng Phó Sự Cố</h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
              Chúng tôi có quy trình ứng phó sự cố bảo mật 24/7:
            </p>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-lg font-bold text-red-600 dark:text-red-400">1</span>
                </div>
                <h4 className="font-semibold text-black dark:text-white mb-1">Phát hiện</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Giám sát và cảnh báo</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-lg font-bold text-orange-600 dark:text-orange-400">2</span>
                </div>
                <h4 className="font-semibold text-black dark:text-white mb-1">Phân tích</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Đánh giá mức độ</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-lg font-bold text-blue-600 dark:text-blue-400">3</span>
                </div>
                <h4 className="font-semibold text-black dark:text-white mb-1">Khắc phục</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Xử lý ngay lập tức</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">4</span>
                </div>
                <h4 className="font-semibold text-black dark:text-white mb-1">Báo cáo</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">Thông báo khách hàng</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Liên Hệ Bảo Mật</h2>
            <div className="bg-gray-50 dark:bg-black/50 rounded-lg p-6 space-y-2">
              <p className="text-gray-700 dark:text-gray-300">
                <strong>Security Team - SLOG Logistics</strong>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Email: <a href="mailto:security@slog.vn" className="text-purple-600 dark:text-purple-400 hover:underline">security@slog.vn</a>
              </p>
              <p className="text-gray-700 dark:text-gray-300">
                Hotline khẩn cấp: <a href="tel:1900xxxx" className="text-purple-600 dark:text-purple-400 hover:underline">1900 xxxx (24/7)</a>
              </p>
              <p className="text-gray-700 dark:text-gray-300 text-sm mt-4">
                Thời gian phản hồi: Trong vòng 24 giờ cho các vấn đề thường, ngay lập tức cho sự cố nghiêm trọng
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
          <Link href="/cookie-policy" className="text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400">
            Cookie Policy
          </Link>
        </div>
      </div>
    </div>
  )
}
