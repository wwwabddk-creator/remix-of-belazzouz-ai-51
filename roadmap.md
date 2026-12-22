# Image analysis
- [ ] Send attached images to the approved chat model with OCR and question-aware analysis instructions.
- [ ] Prepare large images while preserving aspect ratio and text clarity; retain attachment references for follow-up chats.
- [ ] Verify image-only, image questions, follow-ups, invalid payload handling, and large-image preparation.

# Interactive mini apps
- [ ] Hide streaming app code behind a building card and stop per-chunk scrolling during app construction.
- [ ] Show completed apps as live previews with optional code, phone fullscreen, close control, and browser-back handling.
- [ ] Compact previous app code in outgoing chat history and strengthen single-file responsive app generation instructions.
- [ ] Test app stream detection, history compaction, generation instructions, and the phone preview flow.

# Current chat and sign-in request
- [x] Repair chat streaming through the registered Lovable key and approved Gemini 3.8 Flash without UI changes; live Gateway reply succeeded, 20 focused tests passed, browser endpoint returned 401 for unauthenticated callers, build passed.
- [ ] Verify a signed-in chat end-to-end after Lovable Cloud finishes starting; account-session setup is currently blocked by paused/starting auth. Main chat, voice-call chat and lobby AI share the repaired endpoint; shared-room AI uses its separate existing Lovable connection and was left unchanged.
- [ ] Verify signup, real credential rejection and session persistence: component repaired and rule tests pass; pending credential-mode verification and hosted auto-confirm settings; Cloud is now healthy.
- [x] Resolve the existing PDF export build error and verify the preview.
- [x] Inspect outdated Gateway models and obtain approval for the image and memory replacements.
- [x] Migrate approved image and memory models: 14 focused tests passed; live Sunburst generation/edit, Flare generation and Terra extraction passed; authenticated extraction saved and read back through the memory UI after reload.

# VIP presentation
- [x] Enforce 10 daily generated images per VIP account; verified concurrent requests, tenth/eleventh boundary, UTC reset, protected counter, and blocked chat flow; removed test usage.
- [x] Upgrade only the VIP header badges and modal, add regional display prices, and verify monthly/yearly switching on mobile and desktop, including the signed-in active VIP state.

# Custom response style
- [x] Add a user-written tone alongside the existing VIP options, persist it with personas, and verify tone resolution plus signed-in mobile/desktop settings and reload persistence.

# Library
- [x] Save generated images, code and text in the existing library.
- [x] Refresh category views and All immediately without changing the design.
- [x] Test classification, persistence and the signed-in creation flow.

# Initials avatars
- [x] Add deterministic reusable initials and guest badges in the header and user messages.
- [x] Add local color and icon choices to the existing appearance panel only.
- [x] Verify initials rules, signed-in settings, messages and mobile layout.

# Local avatar photos
- [x] Add upload, circular canvas crop, zoom and positioning inside Avatar settings.
- [x] Save compressed 150px JPEGs locally and support removing photos.
- [x] Test crop rules and verify upload, positioning, save, persistence and removal.

# Freemium and VIP personalization
- [ ] Add protected VIP and daily-usage profile fields with atomic daily quota handling.
- [ ] Enforce five total guest messages and 25 daily registered-user messages, with VIP bypass.
- [ ] Add one free persona, unlimited VIP personas, and VIP tone selection in existing settings.
- [ ] Connect the existing crown to the three-perk VIP modal and add history export for VIP.
- [ ] Test quota/persona rules and verify the signed-in chat and settings flow.

# VIP persistent memory
- [x] Grant VIP to the corrected account wwwabddk@gmail.com.
- [x] Add private VIP-only profile memory storage and protected save/append operations.
- [x] Include saved memory in every VIP chat and extract new facts in the background.
- [x] Add a memory editor in profile settings and upgrade gating for non-VIP users.
- [x] Test access rules, persistence, editing, clearing to the original empty memory, and new-chat recall.
