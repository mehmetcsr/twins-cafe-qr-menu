# TWINS CAFE teslim ve yayın kontrolü

## Adresler

- Hedef public adres: `https://twinscafe.csrqrmenu.com`
- Yönetim paneli: `https://twinscafe.csrqrmenu.com/admin`
- Yerel demo: `http://localhost:3002`
- Yerel yönetim: `http://localhost:3002/admin`

## Yayından önce zorunlu ayarlar

Sites proje ayarlarına aşağıdaki değişkenleri ekleyin:

- `NEXT_PUBLIC_PRODUCTION_URL=https://twinscafe.csrqrmenu.com`
- `ADMIN_ALLOWED_EMAILS=yonetici@email.com`
- `ADMIN_PASSWORD_HASH=` (`npm run admin:secrets` çıktısından)
- `ADMIN_SESSION_SECRET=` (`npm run admin:secrets` çıktısından)
- `GOOGLE_PLACES_API_KEY=` (isteğe bağlı entegrasyon)
- `GOOGLE_PLACE_ID=` (isteğe bağlı entegrasyon)
- `GOOGLE_REVIEW_URL=`
- `INSTAGRAM_ACCESS_TOKEN=` (isteğe bağlı entegrasyon)
- `INSTAGRAM_USER_ID=` (isteğe bağlı entegrasyon)
- `WHATSAPP_ORDERING_ENABLED=false`

`ADMIN_ALLOWED_EMAILS` alanına yönetim panelini kullanacak ChatGPT hesabının e-posta adresini yazın. Birden fazla yönetici virgülle ayrılabilir. Kod içinde üretim şifresi yoktur; panel Sites güvenli oturum sistemi ve izinli e-posta listesiyle korunur.

Yayın öncesinde `npm run admin:secrets` komutunu çalıştırın, en az 12 karakterli şifrenizi girin ve üretilen iki değeri Sites ortam sırlarına ekleyin. Admin oturumu sekiz saat geçerlidir; cookie HttpOnly, Secure ve SameSite Strict olarak ayarlanır. Beş hatalı denemeden sonra IP adresi 15 dakika sınırlandırılır.

## Alan adı

Yayın tamamlandıktan sonra `twinscafe.csrqrmenu.com` için Sites ekranında gösterilen DNS kaydını alan adı sağlayıcısına ekleyin. SSL etkinleşmeden basılı QR dağıtmayın. Admin panelindeki QR sayfasının hedefi hazırdır.

## Veri ve dosyalar

- Kalıcı menü verisi D1 `DB` bağlantısında tutulur.
- Yönetim panelinden yüklenen görseller R2 `FILES` bağlantısında tutulur.
- İlk açılışta 10 kategori ve 88 ürün otomatik seed edilir.
- Görsel kaynakları `ASSET_CREDITS.md`, `PRODUCT_IMAGE_CREDITS.json` ve `OPENVERSE_CREDITS.json` dosyalarındadır.

## Son doğrulama

- `npx tsc --noEmit`
- `npx eslint app`
- `npm run build`
- Public API: 10 kategori, 88 ürün
- Ürün adları: 88 benzersiz kayıt
- Ürün görselleri: 88 benzersiz yol ve 88 başarılı HTTP yanıtı
- Yetkisiz admin GET/POST/PATCH ve görsel yükleme: 401
- Admin robots ayarı: index ve follow kapalı

Canlı yayın sonrasında gerçek telefonda QR kodu bir kez okutun; alan adı ve SSL doğrulandıktan sonra baskıya geçin.
