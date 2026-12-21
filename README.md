# DisasterWatch — Frontend

[![CI](https://github.com/baobui166/disasterwatch-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/baobui166/disasterwatch-frontend/actions/workflows/ci.yml)

Ứng dụng web của [DisasterWatch](https://github.com/baobui166/disasterwatch-backend): bản đồ thiên tai thời gian thực, gửi yêu cầu cứu trợ (SOS) và bảng điều phối cho admin. Thiết kế cho điện thoại trước, hai ngôn ngữ (tiếng Việt mặc định, tiếng Anh).

> Giới thiệu dự án, tính năng và kiến trúc: xem [README của backend](https://github.com/baobui166/disasterwatch-backend).

<p align="center">
  <img src="docs/images/map-mobile.png" alt="Bản đồ thiên tai trên điện thoại" width="30%">
</p>

## Các trang

| Đường dẫn         | Ai dùng      | Nội dung                                               |
| ----------------- | ------------ | ------------------------------------------------------ |
| `/`               | mọi người    | Bản đồ thiên tai, bộ lọc, sự kiện gần bạn, nút SOS     |
| `/requests/new`   | đã đăng nhập | Gửi yêu cầu hỗ trợ kèm vị trí                          |
| `/requests`       | đã đăng nhập | Yêu cầu của tôi, trạng thái cập nhật realtime          |
| `/me`             | đã đăng nhập | Tài khoản: tên, số điện thoại, đổi mật khẩu            |
| `/admin/requests` | admin        | Bảng điều phối: hàng chờ, bản đồ, xác minh, giao đội   |
| `/admin/teams`    | admin        | Đội cứu trợ: vùng phủ, loại nhu cầu, đang bận hay rảnh |
| `/admin/stats`    | admin        | Thống kê theo 24 giờ, 7 ngày, 30 ngày                  |
| `/admin/users`    | admin        | Người dùng, khoá tài khoản spam                        |

## Công nghệ

| Mảng              | Công cụ                                                                          |
| ----------------- | -------------------------------------------------------------------------------- |
| Build             | Vite, React 19, TypeScript                                                       |
| Giao diện         | Tailwind CSS 4, shadcn/ui (code nằm trong `src/shared/ui`), lucide-react, sonner |
| Bản đồ            | Leaflet                                                                          |
| Dữ liệu từ server | axios, TanStack Query, socket.io-client                                          |
| Định tuyến        | react-router                                                                     |
| Form              | react-hook-form + zod                                                            |
| Đa ngôn ngữ       | i18next                                                                          |
| Kiểm tra          | Vitest + Testing Library, ESLint, Prettier, Steiger (luật FSD)                   |

## Cài đặt và chạy

Cần **Node.js 22.12 trở lên** (khuyên dùng 24 LTS) và backend đang chạy ở cổng 5500 (xem [hướng dẫn phát triển của backend](https://github.com/baobui166/disasterwatch-backend/blob/main/docs/DEVELOPMENT.md)).

```bash
npm install
cp .env.example .env   # VITE_API_URL mặc định trỏ tới backend ở cổng 5500
npm run dev            # http://localhost:5173
```

| Lệnh                                | Việc làm                                         |
| ----------------------------------- | ------------------------------------------------ |
| `npm run dev`                       | Chạy bản phát triển, tự tải lại khi sửa code.    |
| `npm test`                          | Chạy test (358 test).                            |
| `npm run lint` / `npm run lint:fsd` | ESLint / Steiger: kiểm tra quy tắc các tầng FSD. |
| `npm run build`                     | Kiểm tra kiểu rồi build ra `dist/`.              |
| `npm run format`                    | Prettier.                                        |

**Bản Docker** (`Dockerfile`, `nginx.conf`): build với `VITE_API_URL=/api/v1`, rồi nginx phục vụ trang và chuyển `/api`, `/socket.io`, `/health` sang service `backend`. File trong `/assets` được cache 1 năm, `index.html` luôn tải lại bản mới. Build arg `VITE_BASEMAP_URL` và `VITE_BASEMAP_LABELS_URL` đổi bản đồ nền khi deploy (`docker-compose.prod.yml` của repo backend). Không truyền, hoặc để trống, thì dùng bản đồ Esri công khai.

## Cấu trúc: Feature-Sliced Design

```
src/
  app/        khởi động app: providers, router, layouts, styles
  pages/      home, login, register, me, my-requests, new-request,
              admin-dispatch, admin-teams, admin-stats, admin-users, not-found
  widgets/    disaster-map, event-sheet, map-dashboard, header, footer, auth-shell
  features/   filter-events, locate-user, send-help-request, review-request,
              edit-team, ban-user, login, register, ... (13 feature)
  entities/   event, help-request, team, user
  shared/     api (axios, socket), config, i18n, lib, session, ui
```

**Quy tắc import:**

- Mỗi tầng chỉ được import các tầng nằm dưới nó: `app → pages → widgets → features → entities → shared`.
- Hai slice cùng tầng không import lẫn nhau. Ví dụ: `features/login` không được import `features/register`.
- Từ bên ngoài, một slice chỉ được dùng qua `index.ts` của nó: `import { LoginForm } from "@/features/login"`, không import thẳng một file bên trong.
- `npm run lint:fsd` báo lỗi nếu vi phạm.

## Đăng nhập hoạt động thế nào

- **Token:** access token và refresh token nằm trong cookie httpOnly do backend đặt. JavaScript không đọc được chúng.
- **`userId`:** frontend chỉ lưu `userId`, ở `localStorage` với key `dw.userId`, qua `shared/session`.
  - Backend cần `userId` trong header `x-client-id`.
  - Muốn đổi chỗ lưu thì chỉ sửa `shared/session/session.ts`.
  - Trình duyệt không cho dùng `localStorage` thì `userId` giữ trong bộ nhớ.
  - Đăng xuất ở tab này thì các tab khác cũng biết.
- **Access token hết hạn** (lỗi 401): `shared/api/client.ts` gọi `refresh-token` **một lần duy nhất**, kể cả khi nhiều request cùng hỏng hay mở nhiều tab, rồi gửi lại các request đó. Backend coi một refresh token bị dùng lại là bị đánh cắp và huỷ cả phiên, nên tuyệt đối không được refresh hai lần.
- **Refresh cũng thất bại:** client chỉ xoá `userId` (lý do: hết hạn), không tự chuyển trang.
  - Khách đang xem trang công khai vẫn ở lại trang đó.
  - Trang có bảo vệ (`RequireAuth`) tự chuyển sang `/login?returnTo=...`. Đăng nhập xong thì quay lại đúng trang cũ.
  - `returnTo` chỉ nhận đường dẫn nội bộ (`safeReturnTo`).
- **Đăng xuất:** xoá `userId` với lý do "đăng xuất".
  - Đang ở trang có bảo vệ thì `RequireAuth` đưa về `/`.
  - Đang ở trang công khai thì ở yên.
  - Đăng xuất ở tab khác cũng được tính như vậy.
- **Chỉ `RequireAuth` quyết định đi đâu khi phiên kết thúc.** Đừng tự chuyển trang trong nút đăng xuất hay trong interceptor. Hai nơi cùng chuyển trang sẽ đua nhau, và nơi thắng phụ thuộc vào thời điểm React vẽ lại màn hình.

## Đa ngôn ngữ

- **Không viết chữ thẳng trong component.** Mọi chữ hiển thị nằm trong `src/shared/i18n/locales/{vi,en}/<namespace>.json` và được lấy bằng `useTranslation()`.
- **Namespace hiện có:** `common`, `auth`, `errors`, `map`, `request`, `admin`.
- **Ngôn ngữ đã chọn** được nhớ ở `localStorage` (key `dw.lang`). Chưa chọn thì dùng ngôn ngữ của trình duyệt, không hỗ trợ thì dùng tiếng Việt.
- **Lỗi từ backend** hiển thị bằng `errorMessage(error)`:
  - Có câu dịch cho `code` thì dùng câu đó (`errors.json` → `code.<CODE>`).
  - Không có thì dùng câu theo mã HTTP (`status.<số>`). `0` nghĩa là mất mạng.
  - Còn lại dùng câu chung.
  - `message` tiếng Anh của backend không bao giờ hiện cho người dùng.

## Giao diện: màu, bo góc, kính mờ

Phong cách là các thẻ kính mờ nổi trên bản đồ sáng, bo góc lớn. Mẫu nằm ở `docs/design/style-preview.html` (thư mục gốc dự án). Mọi biến nằm trong `src/app/styles/index.css`.

- **Dùng tên vai trò, không dùng mã màu.** Viết `bg-primary`, `text-muted-foreground`, đừng viết `bg-[#186939]`.
- **`primary`** (xanh rừng `#186939`): logo, nút chính, ghim vị trí.
- **`sos`** (`#d9381e`): chỉ dùng cho nút SOS và các số khẩn cấp 113/114/115. Đây là màu duy nhất được nổi bật mạnh trên màn hình.
- **`alert-green` / `alert-orange` / `alert-red`**: chỉ dùng cho mức cảnh báo GDACS (spec A3), không dùng vào việc khác.
- **`highlight`** (xanh neon): chỉ đặt trên nền đen (`bg-foreground`), trên nền trắng gần như không đọc được.
- **`chart-1` … `chart-5`**: màu cho biểu đồ trang admin.
- **Kính mờ:** thêm class `glass` (kèm `rounded-3xl` hoặc `rounded-full`).
  - Trên điện thoại độ mờ được giảm cho nhẹ máy.
  - Trình duyệt không hỗ trợ, hoặc người dùng bật "giảm độ trong suốt", thì thẻ tự chuyển sang nền gần đặc.
- **Font:** Be Vietnam Pro, đóng gói cùng app (`@fontsource/be-vietnam-pro`), không tải từ Google Fonts.

## Trang bản đồ (`/`)

Trang chủ là bản đồ thiên tai, đọc dữ liệu từ API `/events` của backend. Thiết kế: `docs/superpowers/specs/2026-11-20-disaster-map-frontend-design.md` (thư mục gốc dự án).

- **Bố cục riêng:** trang này không dùng `MainLayout`. Bản đồ phủ kín màn hình, các phần sau nổi phía trên:
  - Thanh kính: `Header floating`.
  - Bộ lọc, chip "Cập nhật lúc…", chú thích và nút SOS.
  - Bottom sheet (`widgets/event-sheet`). Disclaimer 113/114/115 luôn nằm ở đáy sheet.
- **Trạng thái nằm trên URL** (`features/filter-events`): `range` (`24h|7d|30d`), `type`, `level` (mặc định `green,orange,red`), `radius` (`100|300|500`), `view=all`, `event=<id>`. Gửi link là người nhận thấy đúng bản đồ đó. Nút "quay lại" đóng được sự kiện đang mở.
- **Dữ liệu:**
  - Chỉ gọi API theo khoảng thời gian, còn lọc loại và mức làm ngay trong trình duyệt.
  - Realtime (`useLiveEvents`): khi server báo `event:new` hoặc `event:updated`, danh sách và chi tiết sự kiện được tải lại, gộp các thông báo đến dồn dập thành một lần tải. Phòng khi mất kết nối, danh sách vẫn tự tải lại mỗi 10 phút; trạng thái đồng bộ mỗi 2 phút.
  - Socket (`shared/api/realtime.ts`): mỗi tab một kết nối, tới cùng host với API. Kết nối gửi `userId` của phiên hiện tại; đăng nhập hay đăng xuất thì kết nối lại. Server từ chối hoặc ngắt vì token hết hạn thì làm mới phiên một lần rồi kết nối lại; làm mới không được thì phiên kết thúc như khi gọi HTTP.
- **Vị trí người dùng** (`features/locate-user`):
  - Xin quyền khi mở trang. Đã bị từ chối thì chỉ hiện nút "Dùng vị trí của tôi".
  - Vị trí chỉ giữ trong bộ nhớ: không lưu, không gửi lên server.
  - Danh sách "Gần bạn" tính theo `isNear` (`entities/event`): tâm sự kiện trong bán kính, hoặc người dùng đứng trong vùng ảnh hưởng, hoặc vùng ảnh hưởng chạm tới bán kính.
  - Sự kiện ngoài bán kính vẫn hiện trên bản đồ.
- **Bản đồ nền:** đọc từ `VITE_BASEMAP_URL` và `VITE_BASEMAP_LABELS_URL`. Mặc định là Esri Light Gray Canvas công khai, dùng khi phát triển.
  - **Trước khi chạy thật:** đổi sang dịch vụ có key (ArcGIS Location Platform), rồi phóng tới Hoàng Sa và Trường Sa kiểm tra nhãn. Bản đồ không bao giờ được ghi tên nước khác cho hai quần đảo này (ví dụ "Sansha 三沙市"). Các nền dựa trên OpenStreetMap như Stadia, OpenFreeMap, CARTO ghi như vậy, nên không dùng.
  - Nhãn "Quần đảo Hoàng Sa (Việt Nam)", "Quần đảo Trường Sa (Việt Nam)" và "Biển Đông" do app tự vẽ (`widgets/disaster-map/lib/view.ts`).

## PWA và offline

App cài được lên màn hình chính và vẫn dùng được khi mất mạng.

- **Service worker** (`vite-plugin-pwa`, cấu hình trong `vite.config.ts`):
  - Lưu sẵn toàn bộ app (HTML, JS, CSS), nên mở lại được khi không có mạng.
  - Ảnh nền bản đồ được cache khi đã xem (`basemap-tiles`, tối đa 1000 ô, 30 ngày).
  - Có bản mới thì hiện thông báo "Có bản mới" với nút Tải lại. App không tự tải lại giữa chừng.
- **Dữ liệu lần cuối:**
  - TanStack Query lưu vào `localStorage` (khoá `dw.queries`): tài khoản, "Yêu cầu của tôi", danh sách sự kiện và giờ đồng bộ.
  - Giữ tối đa 7 ngày, chỉ khôi phục cho cùng bản build và cùng tài khoản (`src/app/usePersistQueries.ts`).
  - Lần tải lại thất bại khi mất mạng không xoá dữ liệu đã lưu.
- **Banner mất mạng** (`widgets/offline-banner`): "Đang mất mạng · dữ liệu lúc HH:MM", kèm số yêu cầu đang chờ gửi. Hiện trên mọi trang.
- **Hàng chờ gửi** (`entities/help-request/model/outbox.ts`, khoá `dw.outbox.<userId>`):
  - Bấm Gửi lúc mất mạng thì yêu cầu được lưu lại. App tự gửi khi có mạng: khi có sự kiện `online`, khi mở lại app, và thử lại sau 15 giây, nhân đôi tới tối đa 5 phút.
  - Mỗi mục có `clientRequestId`, nên server không tạo trùng dù một yêu cầu được gửi nhiều lần.
  - `queuedAt` là lúc bấm Gửi. Admin thấy dòng "Bấm gửi lúc …, khi đang mất mạng".
  - Sửa được khi chưa thử gửi lần nào; huỷ được lúc nào cũng được. Đăng xuất hỏi trước, vì đăng xuất xoá hàng chờ.
- **Bản nháp** (`features/send-help-request/model/draft.ts`, khoá `dw.sosDraft.<userId>`):
  - Form tự lưu khi gõ.
  - Bản nháp **không bao giờ** tự gửi. Nháp cũ hơn 30 phút thì form nhắc kiểm tra lại.
- **Khi mất mạng**, nút Gửi chỉ bật khi có vị trí GPS: bản đồ có thể chưa tải xong, nên ghim tay có thể sai chỗ.

**Thử offline:** service worker tắt khi `npm run dev`. Dùng bản build:

```bash
npm run build
npm run preview -- --port 5173   # cổng 5173 để backend nhận (ALLOWED_ORIGINS)
```

Mở app một lần khi có mạng. Sau đó tắt mạng trong DevTools (Network → Offline) rồi tải lại trang.

## Thêm một module mới

Ví dụ "báo cáo sự cố" (`report`):

1. **Entity** `src/entities/report/`:
   - `model/types.ts` (kiểu `Report`) và `model/queries.ts` (`reportKeys`, `useReports`).
   - `api/` chứa các hàm gọi `api.get` / `api.post`.
   - `ui/ReportCard.tsx`.
   - `index.ts` export những gì tầng trên được dùng.
2. **Feature** cho từng hành động, ví dụ `src/features/create-report/`:
   - `model/schema.ts`: zod, thông báo lỗi là key i18n.
   - `model/useCreateReport.ts`: `useMutation`, xong thì `invalidateQueries(reportKeys...)`.
   - `ui/CreateReportForm.tsx` dùng `FormField` và `errorMessage`.
   - `index.ts`.
3. **Widget** nếu cần ghép nhiều phần, ví dụ bản đồ có danh sách: `src/widgets/report-map/`.
4. **Page** `src/pages/reports/ui/ReportsPage.tsx` cùng `index.ts`, rồi khai báo route trong `src/app/router/router.tsx` (dùng `lazy`; trang cần đăng nhập thì đặt dưới `RequireAuth`) và thêm đường dẫn vào `shared/config/routes.ts`.
5. **Chữ hiển thị:** thêm namespace `report.json` vào **cả** `locales/vi` lẫn `locales/en`, rồi đăng ký trong `shared/i18n/index.ts`.
6. **Test** đặt cạnh file được test (`*.test.ts(x)`). Chạy `npm test`, `npm run lint:fsd`, `npm run build`.

## Ghi chú

- **`dev`, `build`, `preview` và `test` đều chạy qua `scripts/run.mjs`.** Trên Windows, khi thư mục hiện tại có chữ ổ đĩa viết thường (`c:\`, như terminal của VS Code), các công cụ này thấy một file dưới hai tên khác nhau:
  - Vite đóng gói React hai lần, và trang chết với lỗi "Invalid hook call".
  - Vitest nạp chính nó hai lần, và mọi test đều hỏng.

  File này viết hoa chữ ổ đĩa trước khi chạy công cụ, nên hãy dùng `npm run ...`, đừng gọi thẳng `npx vite`.

- **Luật `fsd/insignificant-slice` của Steiger đang tắt.** Lúc này mỗi feature mới có một chỗ dùng, nên luật đó sẽ đòi gộp chúng vào page. Bật lại khi các feature bắt đầu được dùng chung (xem `steiger.config.ts`).
- **Thêm component shadcn:** `npx shadcn@latest add <tên>`. File sinh vào `src/shared/ui`, nhớ export trong `src/shared/ui/index.ts`.
