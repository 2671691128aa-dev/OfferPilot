import { Link } from 'react-router-dom'
import Brand from './Brand'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-width site-footer-inner">
        <Brand />
        <nav aria-label="页脚导航">
          <Link to="/create">创建简历</Link>
          <Link to="/analyze">岗位分析</Link>
          <Link to="/interview">模拟面试</Link>
        </nav>
        <span>© {new Date().getFullYear()} OfferPilot</span>
      </div>
    </footer>
  )
}
