# TTDL API

API backend chạy trên Cloudflare Workers.

**Base URL**

`https://ttfy-backend.dangdntn8.workers.dev`

## Health check

`GET /api/health`

Trả về trạng thái API và danh sách endpoint.

## TikTok preview

`POST /api/preview`

Header:

`Content-Type: application/json`

Body:

```json
{
  "url": "https://www.tiktok.com/@creator/video/1234567890123456789"
}
```

Ví dụ phản hồi thành công:

```json
{
  "success": true,
  "platform": "tiktok",
  "preview": {
    "video_id": "1234567890123456789",
    "embed_url": "https://www.tiktok.com/player/v1/1234567890123456789?embed_from=oembed&music_info=1&description=1",
    "original_url": "https://www.tiktok.com/@creator/video/1234567890123456789",
    "resolved_url": "https://www.tiktok.com/@creator/video/1234567890123456789",
    "preview_mode": "official_tiktok_player"
  }
}
```

## Giới hạn và bảo vệ

- Chỉ chấp nhận HTTPS và các tên miền TikTok được cho phép.
- Hỗ trợ URL video đầy đủ và link rút gọn `vm.tiktok.com`, `vt.tiktok.com`.
- Giới hạn request body 4 KB và tối đa 5 lần chuyển hướng khi giải link rút gọn.
- CORS chỉ cho phép website GitHub Pages của dự án.
- Không yêu cầu mật khẩu, cookie hoặc mã OTP.
- API chỉ kiểm tra link và cung cấp URL trình phát chính thức; không tải tệp MP4, không gỡ watermark và không vượt cài đặt tải xuống của người đăng.
