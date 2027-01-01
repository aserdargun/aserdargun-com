import Link from "next/link";

import { PublicationLink } from "@/components/publication/publication-link";
import { ResearchDisclaimer } from "@/components/publication/research-disclaimer";
import { SITE_NAVIGATION } from "@/lib/data/navigation";

const REPOSITORY_URL =
  "https://github.com/aserdargun/aserdargun-com/tree/main/apps/itl";

export function SiteFooter() {
  return (
    <footer className="site-footer surface-dark">
      <div className="site-footer__inner">
        <div className="site-footer__statement">
          <p className="site-footer__status">Research / Experimental</p>
          <p className="site-footer__title">Industrial Twin Lab / ITL</p>
          <ResearchDisclaimer label="Publication-wide research disclaimer" />
          <p>
            Part of the aserdargun.com AI Learning System. Published in English
            and Turkish.
          </p>
          <nav
            aria-label="Portfolio navigation"
            className="site-footer__portfolio"
          >
            <PublicationLink href="https://aserdargun.com/" target="_blank">
              AI Learning System / aserdargun.com
            </PublicationLink>
            <PublicationLink
              href="https://aserdargun.com/applications/"
              target="_blank"
            >
              Explore the application catalogue
            </PublicationLink>
          </nav>
          <PublicationLink href={REPOSITORY_URL} target="_blank">
            GitHub repository
          </PublicationLink>
        </div>

        <nav aria-label="Publication index" className="footer-index">
          <p>Publication index</p>
          <ol>
            <li>
              <Link href="/">
                <span aria-hidden="true">00</span>
                <span>Index</span>
              </Link>
            </li>
            {SITE_NAVIGATION.map((item, index) => (
              <li key={item.id}>
                <Link href={item.href}>
                  <span aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </footer>
  );
}
