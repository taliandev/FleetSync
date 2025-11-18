'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

type Language = 'en' | 'vi'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const translations = {
  en: {
    // Header
    'header.services': 'Services',
    'header.pricing': 'Pricing',
    'header.contact': 'Contact',
    'header.login': 'Login',
    'header.phone': '+84 1900-xxxx',
    
    // Hero
    'hero.badge': 'Trusted by 50+ companies',
    'hero.title1': 'Logistics',
    'hero.title2': 'Reimagined',
    'hero.subtitle': 'Real-time tracking, intelligent routing, and complete fleet visibility. Built for modern logistics companies.',
    'hero.cta1': 'Start Free Trial',
    'hero.cta2': 'Watch Demo',
    'hero.stat1': 'Vehicles Tracked',
    'hero.stat2': 'Companies',
    'hero.stat3': 'Uptime',
    
    // Pain Points
    'pain.badge': 'THE PROBLEM',
    'pain.title': 'Traditional logistics is broken',
    'pain.subtitle': 'Outdated systems cost you time, money, and customers.',
    'pain.1.title': 'No Real-Time Visibility',
    'pain.1.desc': 'Lost vehicles, delayed deliveries, frustrated customers',
    'pain.2.title': 'Manual Processes',
    'pain.2.desc': 'Hours wasted on paperwork instead of strategic work',
    'pain.3.title': 'Route Inefficiency',
    'pain.3.desc': 'Fuel costs skyrocketing, drivers taking wrong routes',
    'pain.4.title': 'Poor Communication',
    'pain.4.desc': 'Drivers unreachable, managers in the dark',
    
    // Solution
    'solution.badge': 'THE SOLUTION',
    'solution.title1': 'One platform.',
    'solution.title2': 'Complete control.',
    'solution.1.title': 'Real-Time GPS',
    'solution.1.desc': 'Track every vehicle, every second',
    'solution.2.title': 'Smart Routing',
    'solution.2.desc': 'AI-powered route optimization',
    'solution.3.title': 'Live Dashboard',
    'solution.3.desc': 'Complete fleet visibility',
    'solution.4.title': 'Auto Reports',
    'solution.4.desc': 'Instant insights, zero effort',
    'solution.5.title': 'Instant Alerts',
    'solution.5.desc': 'Know issues before they happen',
    'solution.6.title': 'Driver App',
    'solution.6.desc': 'Mobile-first experience',
    
    // Demo
    'demo.badge': 'LIVE DEMO',
    'demo.title': 'See it in action',
    'demo.subtitle': 'Real-time tracking with sub-second updates. Watch your fleet move.',
    'demo.live': 'LIVE',
    'demo.active': 'Active',
    'demo.idle': 'Idle',
    'demo.total': 'Total Vehicles',
    'demo.moving': 'Moving',
    'demo.stopped': 'Stopped',
    
    // Manager
    'manager.badge': 'FOR MANAGERS',
    'manager.title1': 'Command center',
    'manager.title2': 'for your fleet',
    'manager.1.title': 'Real-Time Overview',
    'manager.1.desc': 'See every vehicle, every route, every driver. All in one glance.',
    'manager.2.title': 'One-Click Dispatch',
    'manager.2.desc': 'Assign trips instantly. No phone calls, no confusion.',
    'manager.3.title': 'Performance Analytics',
    'manager.3.desc': 'Track KPIs, fuel efficiency, and driver behavior automatically.',
    
    // Driver
    'driver.badge': 'FOR DRIVERS',
    'driver.title1': 'Mobile-first',
    'driver.title2': 'experience',
    'driver.1.title': 'Accept & Start',
    'driver.1.desc': 'Get trip notifications. Accept and start with one tap.',
    'driver.2.title': 'Auto GPS Tracking',
    'driver.2.desc': 'Location updates every 5 seconds. Completely automatic.',
    'driver.3.title': 'Instant Reporting',
    'driver.3.desc': 'Report issues with photos. Managers notified immediately.',
    'driver.users': 'drivers using daily',
    
    // Features
    'features.badge': 'FEATURES',
    'features.title1': 'Everything you need.',
    'features.title2': 'Nothing you don\'t.',
    'features.1.title': 'Fleet Management',
    'features.1.desc': 'Complete vehicle and driver database',
    'features.2.title': 'Route Playback',
    'features.2.desc': 'Replay any trip, anytime',
    'features.3.title': 'Export Reports',
    'features.3.desc': 'PDF, Excel, CSV - your choice',
    'features.4.title': 'Smart Alerts',
    'features.4.desc': 'Speed, route deviation, idle time',
    'features.5.title': 'API Integration',
    'features.5.desc': 'Connect with your ERP system',
    'features.6.title': 'Route Optimization',
    'features.6.desc': 'AI-powered route suggestions',
    
    // Benefits
    'benefits.badge': 'RESULTS',
    'benefits.title1': 'Real impact.',
    'benefits.title2': 'Real numbers.',
    'benefits.stat1': 'Cost Reduction',
    'benefits.stat1.sub': 'Average fuel savings',
    'benefits.stat2': 'Efficiency Gain',
    'benefits.stat2.sub': 'Faster dispatch times',
    'benefits.stat3': 'Satisfaction',
    'benefits.stat3.sub': 'Customer rating',
    'benefits.1': 'Lower operational costs',
    'benefits.2': 'Improved fleet utilization',
    'benefits.3': 'Complete transparency',
    'benefits.4': 'Automated reporting',
    'benefits.5': 'Better driver performance',
    'benefits.6': 'Optimized routes',
    
    // Customers
    'customers.badge': 'WHO WE SERVE',
    'customers.title': 'Built for professionals',
    'customers.1.title': 'Long-Haul Transport',
    'customers.1.sub': 'North-South routes',
    'customers.2.title': 'Container Logistics',
    'customers.2.sub': 'Heavy cargo specialists',
    'customers.3.title': 'Fleet Operators',
    'customers.3.sub': '10+ vehicles',
    'customers.4.title': '3PL & Forwarders',
    'customers.4.sub': 'Full-service logistics',
    'customers.testimonial': 'After implementing SLog, our 45-truck fleet reduced fuel costs by 28% and management became incredibly simple.',
    'customers.testimonial.name': 'Nguyen Van A',
    'customers.testimonial.title': 'Operations Director, ABC Transport',
    
    // Pricing
    'pricing.badge': 'PRICING',
    'pricing.title': 'Simple, transparent pricing',
    'pricing.subtitle': 'Choose the plan that fits your fleet size',
    'pricing.starter': 'Starter',
    'pricing.starter.desc': 'For small fleets',
    'pricing.pro': 'Pro',
    'pricing.pro.desc': 'For growing businesses',
    'pricing.enterprise': 'Enterprise',
    'pricing.enterprise.desc': 'For large operations',
    'pricing.popular': 'POPULAR',
    'pricing.custom': 'Custom',
    'pricing.contact': 'Contact for pricing',
    'pricing.cta': 'Contact Sales',
    'pricing.help': 'Need help choosing?',
    'pricing.talk': 'Talk to our team',
    
    // CTA
    'cta.title': 'Ready to transform your logistics?',
    'cta.subtitle': 'Join hundreds of companies already using SLog to manage their fleets more efficiently.',
    'cta.trial': 'Start Free Trial',
    'cta.demo': 'Schedule Demo',
    'cta.feature1': '30-day free trial',
    'cta.feature2': 'No credit card required',
    'cta.feature3': 'Cancel anytime',
    
    // Footer
    'footer.tagline': 'Modern logistics management for Vietnamese businesses.',
    'footer.product': 'Product',
    'footer.company': 'Company',
    'footer.support': 'Support',
    'footer.copyright': '2024 SLog. All rights reserved.',
    
    // Admin Dashboard
    'admin.title': 'Admin Dashboard',
    'admin.subtitle': 'System Administration',
    'admin.overview': 'System Overview',
    'admin.overview.desc': 'Monitor and manage your entire logistics system',
    'admin.stats.users': 'Total Users',
    'admin.stats.vehicles': 'Active Vehicles',
    'admin.stats.warehouses': 'Warehouses',
    'admin.stats.trips': 'Active Trips',
    'admin.activity': 'System Activity',
    'admin.recent': 'Recent Activities',
    'admin.actions': 'Quick Actions',
    'admin.actions.user': 'Add User',
    'admin.actions.vehicle': 'Add Vehicle',
    'admin.actions.warehouse': 'Add Warehouse',
    'admin.actions.reports': 'View Reports',
    'admin.status': 'System Online',
    
    // Manager Dashboard
    'manager.title': 'Manager Dashboard',
    'manager.subtitle': 'Fleet Operations & Monitoring',
    
    // Sidebar Navigation
    'nav.dashboard': 'Dashboard',
    'nav.users': 'Users',
    'nav.vehicles': 'Vehicles',
    'nav.warehouses': 'Warehouses',
    'nav.config': 'System Config',
    'nav.reports': 'Reports',
    'nav.logs': 'Audit Logs',
    'nav.tracking': 'Live Tracking',
    'nav.trips': 'Trips',
    'nav.routes': 'Route Optimization',
    'nav.fuel': 'Fuel Analytics',
    'nav.vehicle.status': 'Vehicle Status',
    'nav.drivers': 'Driver Performance',
    'nav.incidents': 'Incidents',
  },
  vi: {
    // Header
    'header.services': 'Dịch vụ',
    'header.pricing': 'Bảng giá',
    'header.contact': 'Liên hệ',
    'header.login': 'Đăng nhập',
    'header.phone': '+84 1900-xxxx',
    
    // Hero
    'hero.badge': 'Được tin dùng bởi 50+ doanh nghiệp',
    'hero.title1': 'Logistics',
    'hero.title2': 'Tái tạo',
    'hero.subtitle': 'Theo dõi thời gian thực, định tuyến thông minh và kiểm soát toàn bộ đội xe. Được xây dựng cho các công ty logistics hiện đại.',
    'hero.cta1': 'Dùng thử miễn phí',
    'hero.cta2': 'Xem Demo',
    'hero.stat1': 'Xe được theo dõi',
    'hero.stat2': 'Doanh nghiệp',
    'hero.stat3': 'Thời gian hoạt động',
    
    // Pain Points
    'pain.badge': 'VẤN ĐỀ',
    'pain.title': 'Logistics truyền thống đã lỗi thời',
    'pain.subtitle': 'Hệ thống cũ khiến bạn mất thời gian, tiền bạc và khách hàng.',
    'pain.1.title': 'Không theo dõi thời gian thực',
    'pain.1.desc': 'Xe thất lạc, giao hàng chậm, khách hàng bực bội',
    'pain.2.title': 'Quy trình thủ công',
    'pain.2.desc': 'Lãng phí hàng giờ cho giấy tờ thay vì công việc chiến lược',
    'pain.3.title': 'Tuyến đường không hiệu quả',
    'pain.3.desc': 'Chi phí nhiên liệu tăng vọt, tài xế đi sai đường',
    'pain.4.title': 'Giao tiếp kém',
    'pain.4.desc': 'Không liên lạc được tài xế, quản lý mù mờ',
    
    // Solution
    'solution.badge': 'GIẢI PHÁP',
    'solution.title1': 'Một nền tảng.',
    'solution.title2': 'Kiểm soát hoàn toàn.',
    'solution.1.title': 'GPS Thời gian thực',
    'solution.1.desc': 'Theo dõi mọi xe, mọi giây',
    'solution.2.title': 'Định tuyến thông minh',
    'solution.2.desc': 'Tối ưu hóa tuyến đường bằng AI',
    'solution.3.title': 'Dashboard trực tiếp',
    'solution.3.desc': 'Toàn cảnh đội xe',
    'solution.4.title': 'Báo cáo tự động',
    'solution.4.desc': 'Thông tin tức thì, không cần thao tác',
    'solution.5.title': 'Cảnh báo tức thời',
    'solution.5.desc': 'Biết vấn đề trước khi xảy ra',
    'solution.6.title': 'Ứng dụng tài xế',
    'solution.6.desc': 'Trải nghiệm mobile-first',
    
    // Demo
    'demo.badge': 'DEMO TRỰC TIẾP',
    'demo.title': 'Xem hoạt động thực tế',
    'demo.subtitle': 'Theo dõi thời gian thực với cập nhật dưới giây. Xem đội xe di chuyển.',
    'demo.live': 'TRỰC TIẾP',
    'demo.active': 'Hoạt động',
    'demo.idle': 'Dừng',
    'demo.total': 'Tổng số xe',
    'demo.moving': 'Đang chạy',
    'demo.stopped': 'Đã dừng',
    
    // Manager
    'manager.badge': 'CHO QUẢN LÝ',
    'manager.title1': 'Trung tâm điều khiển',
    'manager.title2': 'cho đội xe của bạn',
    'manager.1.title': 'Tổng quan thời gian thực',
    'manager.1.desc': 'Xem mọi xe, mọi tuyến, mọi tài xế. Tất cả trong một cái nhìn.',
    'manager.2.title': 'Điều phối một cú nhấp',
    'manager.2.desc': 'Gán chuyến ngay lập tức. Không cần gọi điện, không nhầm lẫn.',
    'manager.3.title': 'Phân tích hiệu suất',
    'manager.3.desc': 'Theo dõi KPI, hiệu quả nhiên liệu và hành vi tài xế tự động.',
    
    // Driver
    'driver.badge': 'CHO TÀI XẾ',
    'driver.title1': 'Trải nghiệm',
    'driver.title2': 'mobile-first',
    'driver.1.title': 'Chấp nhận & Bắt đầu',
    'driver.1.desc': 'Nhận thông báo chuyến đi. Chấp nhận và bắt đầu chỉ một chạm.',
    'driver.2.title': 'Theo dõi GPS tự động',
    'driver.2.desc': 'Cập nhật vị trí mỗi 5 giây. Hoàn toàn tự động.',
    'driver.3.title': 'Báo cáo tức thì',
    'driver.3.desc': 'Báo cáo sự cố kèm ảnh. Quản lý được thông báo ngay.',
    'driver.users': 'tài xế sử dụng hàng ngày',
    
    // Features
    'features.badge': 'TÍNH NĂNG',
    'features.title1': 'Mọi thứ bạn cần.',
    'features.title2': 'Không gì thừa.',
    'features.1.title': 'Quản lý đội xe',
    'features.1.desc': 'Cơ sở dữ liệu xe và tài xế hoàn chỉnh',
    'features.2.title': 'Phát lại tuyến đường',
    'features.2.desc': 'Xem lại bất kỳ chuyến nào, bất cứ lúc nào',
    'features.3.title': 'Xuất báo cáo',
    'features.3.desc': 'PDF, Excel, CSV - bạn chọn',
    'features.4.title': 'Cảnh báo thông minh',
    'features.4.desc': 'Tốc độ, lệch tuyến, thời gian dừng',
    'features.5.title': 'Tích hợp API',
    'features.5.desc': 'Kết nối với hệ thống ERP của bạn',
    'features.6.title': 'Tối ưu tuyến đường',
    'features.6.desc': 'Gợi ý tuyến đường bằng AI',
    
    // Benefits
    'benefits.badge': 'KẾT QUẢ',
    'benefits.title1': 'Tác động thực.',
    'benefits.title2': 'Con số thực.',
    'benefits.stat1': 'Giảm chi phí',
    'benefits.stat1.sub': 'Tiết kiệm nhiên liệu trung bình',
    'benefits.stat2': 'Tăng hiệu quả',
    'benefits.stat2.sub': 'Điều phối nhanh hơn',
    'benefits.stat3': 'Hài lòng',
    'benefits.stat3.sub': 'Đánh giá khách hàng',
    'benefits.1': 'Chi phí vận hành thấp hơn',
    'benefits.2': 'Sử dụng đội xe tốt hơn',
    'benefits.3': 'Minh bạch hoàn toàn',
    'benefits.4': 'Báo cáo tự động',
    'benefits.5': 'Hiệu suất tài xế tốt hơn',
    'benefits.6': 'Tuyến đường tối ưu',
    
    // Customers
    'customers.badge': 'KHÁCH HÀNG',
    'customers.title': 'Xây dựng cho chuyên gia',
    'customers.1.title': 'Vận tải đường dài',
    'customers.1.sub': 'Tuyến Bắc-Nam',
    'customers.2.title': 'Logistics Container',
    'customers.2.sub': 'Chuyên gia hàng nặng',
    'customers.3.title': 'Đội xe lớn',
    'customers.3.sub': '10+ xe trở lên',
    'customers.4.title': '3PL & Forwarder',
    'customers.4.sub': 'Logistics toàn diện',
    'customers.testimonial': 'Sau khi triển khai SLog, đội xe 45 xe tải của chúng tôi giảm 28% chi phí nhiên liệu và quản lý trở nên cực kỳ đơn giản.',
    'customers.testimonial.name': 'Nguyễn Văn A',
    'customers.testimonial.title': 'Giám đốc Vận hành, Vận tải ABC',
    
    // Pricing
    'pricing.badge': 'BẢNG GIÁ',
    'pricing.title': 'Giá đơn giản, minh bạch',
    'pricing.subtitle': 'Chọn gói phù hợp với quy mô đội xe',
    'pricing.starter': 'Khởi đầu',
    'pricing.starter.desc': 'Cho đội xe nhỏ',
    'pricing.pro': 'Chuyên nghiệp',
    'pricing.pro.desc': 'Cho doanh nghiệp đang phát triển',
    'pricing.enterprise': 'Doanh nghiệp',
    'pricing.enterprise.desc': 'Cho hoạt động lớn',
    'pricing.popular': 'PHỔ BIẾN',
    'pricing.custom': 'Tùy chỉnh',
    'pricing.contact': 'Liên hệ để biết giá',
    'pricing.cta': 'Liên hệ bán hàng',
    'pricing.help': 'Cần giúp chọn?',
    'pricing.talk': 'Nói chuyện với đội ngũ',
    
    // CTA
    'cta.title': 'Sẵn sàng chuyển đổi logistics?',
    'cta.subtitle': 'Tham gia hàng trăm công ty đang sử dụng SLog để quản lý đội xe hiệu quả hơn.',
    'cta.trial': 'Dùng thử miễn phí',
    'cta.demo': 'Đặt lịch Demo',
    'cta.feature1': 'Dùng thử 30 ngày miễn phí',
    'cta.feature2': 'Không cần thẻ tín dụng',
    'cta.feature3': 'Hủy bất cứ lúc nào',
    
    // Footer
    'footer.tagline': 'Quản lý logistics hiện đại cho doanh nghiệp Việt Nam.',
    'footer.product': 'Sản phẩm',
    'footer.company': 'Công ty',
    'footer.support': 'Hỗ trợ',
    'footer.copyright': '2024 SLog. Bảo lưu mọi quyền.',
    
    // Admin Dashboard
    'admin.title': 'Quản trị hệ thống',
    'admin.subtitle': 'Quản lý toàn hệ thống',
    'admin.overview': 'Tổng quan hệ thống',
    'admin.overview.desc': 'Giám sát và quản lý toàn bộ hệ thống logistics',
    'admin.stats.users': 'Tổng người dùng',
    'admin.stats.vehicles': 'Xe hoạt động',
    'admin.stats.warehouses': 'Kho hàng',
    'admin.stats.trips': 'Chuyến đang chạy',
    'admin.activity': 'Hoạt động hệ thống',
    'admin.recent': 'Hoạt động gần đây',
    'admin.actions': 'Thao tác nhanh',
    'admin.actions.user': 'Thêm người dùng',
    'admin.actions.vehicle': 'Thêm xe',
    'admin.actions.warehouse': 'Thêm kho',
    'admin.actions.reports': 'Xem báo cáo',
    'admin.status': 'Hệ thống hoạt động',
    
    // Manager Dashboard
    'manager.title': 'Quản lý vận hành',
    'manager.subtitle': 'Điều hành & Giám sát đội xe',
    
    // Sidebar Navigation
    'nav.dashboard': 'Tổng quan',
    'nav.users': 'Người dùng',
    'nav.vehicles': 'Xe vận tải',
    'nav.warehouses': 'Kho hàng',
    'nav.config': 'Cấu hình',
    'nav.reports': 'Báo cáo',
    'nav.logs': 'Nhật ký',
    'nav.tracking': 'Theo dõi trực tiếp',
    'nav.trips': 'Chuyến đi',
    'nav.routes': 'Tối ưu tuyến',
    'nav.fuel': 'Phân tích nhiên liệu',
    'nav.vehicle.status': 'Trạng thái xe',
    'nav.drivers': 'Hiệu suất tài xế',
    'nav.incidents': 'Sự cố',
  }
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en')

  const t = (key: string): string => {
    return translations[language][key as keyof typeof translations['en']] || key
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
