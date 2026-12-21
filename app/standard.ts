// The shared site standard, taken from Connected Group (docs/SITE-STANDARDS.md in connectedgroup-web).
// One switch per part; false brings back what this site had before. Styles: app/standard.css.
// The footer's part of the standard is not here yet.
export const STANDARD = {
  headerSizes: true, // logo 77, nav pill 47 high with 12px words, growing with the screen like the other sites
  activeTab: true, // the current tab sits on a soft brown pill; hover scales 1.1. false = underline
  navHide: true, // logo and nav stay with you: they leave on scroll down and are back on any scroll up. false = left at the top of the page
  fullMenu: true, // phones: round burger that turns into an X, menu over the whole screen. false = "Menu" button and small card
};
