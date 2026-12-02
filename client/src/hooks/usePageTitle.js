import { useEffect } from 'react';

const SITE_NAME = 'GradStudio';

/**
 * Sets document.title for one screen and puts the site name back when the screen closes,
 * so a screen's title never stays on the next screen.
 */
function usePageTitle(title) {
  useEffect(() => {
    document.title = `${title} | ${SITE_NAME}`;
    return () => {
      document.title = SITE_NAME;
    };
  }, [title]);
}

export default usePageTitle;
