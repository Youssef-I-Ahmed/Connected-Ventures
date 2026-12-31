// The shared site standard, taken from Connected Group (docs/SITE-STANDARDS.md in connectedgroup-web).
// One switch per part; false brings back what this site had before. Styles: app/standard.css.
export const STANDARD = {
  headerSizes: true, // logo 77, nav pill 47 high with 12px words, growing with the screen like the other sites
  activeTab: true, // the current tab sits on a soft brown pill; hover scales 1.1. false = underline
  navHide: true, // logo and nav stay with you: they leave on scroll down and are back on any scroll up. false = left at the top of the page
  foldMark: 'lines' as 'lines' | 'bars' | 'left' | 'logo', // what the menu button shows: 'lines' = a menu icon of three lines, belts of locked puzzle pieces running for as long as it is open (as the waves run on Connected Flow); 'bars' = a menu icon of three stripes, long puzzle pieces; 'left' = the left side of the logo, its ring of pieces; 'logo' = the whole logo
  navFold: true, // from 768px up: past the top the header folds into one round button in the corner, the pages pour out of it. false = navHide there too
  iphoneLight: true, // iPhones only: the 3D is drawn with 2 points for each of the screen's own from the start, with the desktop's shadow size. false = as on every other phone, 3 and down to 2 when frames come late
  fullMenu: true, // phones: round burger that turns into an X, menu over the whole screen. false = "Menu" button and small card
  smallMenu: true, // the phone menu is a small card that drops out under the round button, with the language beside the button and the page still in view, as on Connected Flow and Connected Identity. false = the menu over the whole screen (fullMenu)
  menuStays: true, // phones: on scroll only the logo leaves, the menu button stays in its corner on every page. false = both leave
  oneScroll: true, // one scroll, swipe or arrow press = one scene, on every page with pinned scenes (app/one-scroll.ts). false = free scrolling
  sideExit: true, // phones, Subsidiaries: the piece that leaves goes out sideways, clear of the words. false = up, across them
  menuIcon: true, // the phone's menu button shows the same moving icon as the desktop's (it plays by itself, see EVERY_TOUCH) and turns into the X when open. false = three plain lines
  menuRail: true, // a moving drawing beside the links of the small phone menu: one puzzle piece for each page, their joints opening and locking again every EVERY_TOUCH seconds (app/menu-rail.ts). false = links only
  footerWord: true, // the big footer name is close to Connected Group's letter size, up to 96% of the screen. false = as wide as it
};

/** Seconds from one play to the next. Touch screens have no hover, so there every effect runs by itself, and all of them share EVERY_TOUCH. */
export const EVERY_TOUCH = 3, EVERY_MOUSE = 8;
/** Every browser on an iPhone runs on Safari's engine, so all of them count. */
export const iphoneLight = () => STANDARD.iphoneLight && /iP(hone|od)/.test(navigator.userAgent);
export const noHover = () => matchMedia('(hover: none)').matches;
export const every = () => noHover() ? EVERY_TOUCH : EVERY_MOUSE;
