# Responsive web navigation

- Desktop uses a sticky sidebar. Narrow screens use a menu that opens a modal drawer. The Moderation link is shown to admin profiles.
- Open the same website on a phone browser. See the root README for LAN setup.

## Browser checklist

- [ ] Desktop: sign in, move between destinations, and verify the active item and matching posts.
- [ ] Phone: open the menu, choose a category, reopen it, then dismiss using the close button.
- [ ] Check at 320px width and at 200% zoom. Search, forms and long text should fit.
- [ ] Check Sinhala, Tamil and English labels, light and dark themes, and keyboard focus.
- [ ] Verify Saved, Settings and sign-out. Verify Moderation with an admin account.

## Full-width layout and settings

The authenticated workspace uses the whole window. The expandable desktop sidebar sits flush with the left edge below the header. Food and Stationery & Books are separate destinations in both menus. The Sign out action sits beside the language picker.

Theme supports light, dark and the device setting. It is stored in this browser. Display name updates the signed-in profile through the existing Supabase permission. No new migration is required.

- [ ] At desktop width, expand and collapse the sidebar and check that content fills the remaining width.
- [ ] Open Food and then Stationery & Books. Check that each shows only its own posts.
- [ ] Pick Light, then Dark, then Use device setting. Reload and confirm the last selection persists.
- [ ] Change the display name, reload, and confirm it stays updated.
- [ ] In a narrow browser, confirm the menu and the language/sign-out controls are reachable.
