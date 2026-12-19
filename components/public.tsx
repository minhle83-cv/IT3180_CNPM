import Link from "next/link";
import {
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BellRing,
  ChartPie,
  Check,
  Goal,
  LayoutGrid,
  Receipt,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Brand, ThemeToggle } from "./ui";

export function PublicNav() {
  return (
    <header className="public-nav">
      <div className="public-wrap public-nav-inner">
        <Brand />
        <div className="landing-links">
          <Link href="/#tinh-nang">Tính năng</Link>
          <Link href="/login">Đăng nhập</Link>
        </div>
        <div className="public-actions">
          <ThemeToggle />
          <Link href="/register" className="btn primary">
            Bắt đầu <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
export function Preview({ compact = false }: { compact?: boolean }) {
  const bars = [
    [51, 38],
    [68, 49],
    [58, 45],
    [82, 57],
    [72, 51],
    [94, 73],
  ];
  return (
    <div
      className={"preview " + (compact ? "preview-compact" : "")}
      aria-label="Minh họa bảng điều khiển FinTrack"
    >
      <div className="preview-window">
        <i />
        <i />
        <i />
        <span>FinTrack · Tổng quan</span>
      </div>
      <div className="preview-body">
        <aside className="preview-side">
          <span className="brand-icon">
            <TrendingUp size={16} />
          </span>
          <LayoutGrid />
          <Receipt />
          <Wallet />
          <Goal />
          <BarChart3 />
        </aside>
        <div className="preview-main">
          <div className="preview-title">
            <div>
              <span>TỔNG QUAN THÁNG</span>
              <strong>Xin chào, Minh Anh!</strong>
            </div>
            <BellRing size={16} />
          </div>
          <div className="preview-stats">
            {[
              [ArrowDownLeft, "Tổng thu", "24.350.000 ₫"],
              [ArrowUpRight, "Tổng chi", "14.820.000 ₫"],
              [Wallet, "Số dư", "9.530.000 ₫"],
            ].map(([Icon, label, value]) => {
              const Symbol = Icon as typeof Wallet;
              return (
                <div key={String(label)}>
                  <Symbol size={14} />
                  <small>{String(label)}</small>
                  <b>{String(value)}</b>
                </div>
              );
            })}
          </div>
          <div className="preview-charts">
            <div>
              <strong>Thu và chi</strong>
              <div className="preview-bars">
                {bars.map(([a, b], i) => (
                  <div key={a}>
                    <span style={{ height: a + "%" }} />
                    <span style={{ height: b + "%" }} />
                    <small>T{i + 1}</small>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <strong>Chi theo danh mục</strong>
              <div className="preview-donut">
                <div>
                  <small>Tổng chi</small>
                  <b>14,8 tr</b>
                </div>
              </div>
              <div className="preview-legend">
                <i /> Ăn uống <i /> Nhà ở
              </div>
            </div>
          </div>
          <div className="preview-bottom">
            <span>
              <Check size={12} /> Tiền lương tháng này
            </span>
            <b>+18.400.000 ₫</b>
          </div>
        </div>
      </div>
    </div>
  );
}
export function Landing() {
  return (
    <>
      <PublicNav />
      <main>
        <section className="hero public-wrap">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span /> TÀI CHÍNH CÁ NHÂN
            </div>
            <h1>
              Hiểu tiền của bạn.
              <br />
              <em>Làm chủ chi tiêu.</em>
            </h1>
            <p>
              Ghi lại thu chi, đặt ngân sách và theo dõi mục tiêu tiết kiệm
              trong một nơi. Mỗi khoản tiền đều có kế hoạch rõ ràng.
            </p>
            <div className="hero-actions">
              <Link href="/register" className="btn primary">
                Tạo tài khoản <ArrowRight size={18} />
              </Link>
              <Link href="/login" className="btn secondary">
                Khám phá bản demo
              </Link>
            </div>
            <div className="hero-trust">
              <ShieldCheck size={16} /> Định dạng VND · Giao diện tiếng Việt
            </div>
          </div>
          <div className="hero-visual">
            <Preview />
            <div className="floating-note">
              <span>
                <TrendingUp size={20} />
              </span>
              <div>
                <b>Quỹ khẩn cấp</b>
                <small>Đã đạt 90% mục tiêu</small>
              </div>
            </div>
          </div>
        </section>
        <section id="tinh-nang" className="features">
          <div className="public-wrap">
            <div className="feature-heading">
              <h2>Mọi khoản tiền, một kế hoạch</h2>
              <p>Biết tiền đi đâu và đang tiến gần mục tiêu nào.</p>
            </div>
            <div className="feature-grid">
              {[
                [
                  Receipt,
                  "Theo dõi giao dịch",
                  "Ghi thu chi nhanh, tra cứu theo danh mục và thời gian.",
                ],
                [
                  ChartPie,
                  "Kiểm soát ngân sách",
                  "Nhận cảnh báo khi mức chi tiến gần hạn mức.",
                ],
                [
                  Goal,
                  "Tiết kiệm có mục tiêu",
                  "Đặt đích đến và theo dõi từng khoản đóng góp.",
                ],
              ].map(([Icon, title, desc]) => {
                const Symbol = Icon as typeof Receipt;
                return (
                  <article className="panel" key={String(title)}>
                    <span className="stat-icon">
                      <Symbol size={23} />
                    </span>
                    <h3>{String(title)}</h3>
                    <p>{String(desc)}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <footer className="public-footer public-wrap">
        <Brand />
        <span>FinTrack · Quản lý tài chính cá nhân</span>
        <Link href="/login">
          Đăng nhập <ArrowRight size={15} />
        </Link>
      </footer>
    </>
  );
}
