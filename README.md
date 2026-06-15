# Galaxy Tarot — Celestial Observatory

Galaxy Tarot là một trải nghiệm Tarot tương tác được art-direct theo hướng editorial, cosmic observatory và digital ritual. Dự án sử dụng HTML, CSS, JavaScript thuần, GSAP và Web Audio API.

## Trải nghiệm chính

- **Portal:** màn mở đầu giàu tính điện ảnh với artwork The Fool, foil light và orbital motion.
- **Observatory:** khám phá 22 lá Major Arcana qua một lá focus lớn và rail quỹ đạo có drag/wheel.
- **Three-body ritual:** đặt ý niệm, chọn ba lá và nhận bản đồ Quá khứ / Hiện tại / Tương lai.
- **Celestial Atlas:** thư viện dạng editorial index, hỗ trợ tìm kiếm và lọc theo nguyên tố.
- **Card detail:** dialog responsive, focus trap, Escape-to-close và nội dung xuôi/ngược đầy đủ.
- **Soundscape:** ambient drone và interaction sound được tạo bằng Web Audio API.

## Design system

- **Display:** Cormorant Garamond
- **UI/body:** Be Vietnam Pro
- **Metadata:** IBM Plex Mono
- **Palette:** Obsidian, Celestial Bone, Antique Gold và Ultraviolet
- **Motion:** GSAP, transform/opacity first, có hỗ trợ `prefers-reduced-motion`

Những lá chưa có artwork riêng sử dụng một hệ procedural sigil thống nhất theo nguyên tố. Các artwork hiện có trong `assets/` được giữ nguyên.

## Chạy dự án

Vì dữ liệu được import bằng ES module, hãy chạy qua local HTTP server:

```powershell
npm start
```

Sau đó mở địa chỉ được in trong terminal. Mặc định là `http://127.0.0.1:8000`.
Nếu Galaxy Tarot đã chạy trên port 8000, lệnh sẽ thông báo và thoát bình thường thay vì gây lỗi `EADDRINUSE`.

## Cấu trúc

- `index.html`: semantic structure, portal, views, ritual và dialog.
- `styles.css`: design tokens, layout, card system, responsive và reduced motion.
- `script.js`: navigation, observatory rail, ritual flow, atlas, dialog và canvas stars.
- `data.js`: dữ liệu 22 lá Major Arcana.
- `music.js`: soundscape Web Audio API.
- `assets/`: card back và artwork hiện có.
