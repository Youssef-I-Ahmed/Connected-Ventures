// The shared site standard, taken from Connected Group (docs/SITE-STANDARDS.md in connectedgroup-web).
// One switch per part; false brings back what this site had before. Styles: app/standard.css.
export const STANDARD = {
  headerSizes: true, // logo 77, nav pill 47 high with 12px words, growing with the screen like the other sites
  activeTab: true, // the current tab sits on a soft brown pill; hover scales 1.1. false = underline
  navHide: true, // logo and nav stay with you: they leave on scroll down and are back on any scroll up. false = left at the top of the page
  foldMark: 'lines' as 'lines' | 'bars' | 'left' | 'logo', // what the menu button shows: 'lines' = a menu icon of three lines, belts of locked puzzle pieces running for as long as it is open (as the waves run on Connected Flow); 'bars' = a menu icon of three stripes, long puzzle pieces; 'left' = the left side of the logo, its ring of pieces; 'logo' = the whole logo
  navFold: true, // from 768px up: past the top the header folds into one round button in the corner, the pages pour out of it. false = navHide there too
  fullMenu: true, // phones: round burger that turns into an X, menu over the whole screen. false = "Menu" button and small card
  smallMenu: true, // the phone menu is a small card that drops out under the round button, with the language beside the button and the page still in view, as on Connected Flow and Connected Identity. false = the menu over the whole screen (fullMenu)
  menuIcon: true, // the phone's menu button shows the same moving icon as the desktop's (it plays every 8s) and turns into the X when open. false = three plain lines
  footerWord: true, // the big footer name is close to Connected Group's letter size, up to 96% of the screen. false = as wide as it
};
