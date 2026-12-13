import { Link } from 'react-router-dom'
import { NavigationArrowIcon } from '@phosphor-icons/react/dist/csr/NavigationArrow'

export default function Brand() {
  return (
    <Link to="/" className="site-brand" aria-label="OfferPilot 首页">
      <span className="site-brand-mark">
        <NavigationArrowIcon size={22} weight="fill" aria-hidden />
      </span>
      <span>
        Offer<span className="site-brand-pilot">Pilot</span>
      </span>
    </Link>
  )
}
