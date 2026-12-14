// Helper tao duong dan anh minh hoa.
//
// Vi sao khong dung thang URL tren react.dev? De project chay offline va build
// on dinh: anh duoc tao san trong /public/avatars duoi dang SVG.
// Ten file giu dung quy uoc cua react.dev: <imageId><size>.jpg → o day la .svg
//   's' = thumbnail nho (90px)  — dung khi avatar hien thi nho
//   'b' = anh lon (320px)       — dung khi can do net cao
// Challenge "Adjust the image size based on a prop" dua tren chinh khac biet nay.
export function avatar(imageId, size = 's') {
  return `${import.meta.env.BASE_URL}avatars/${imageId}${size}.svg`;
}

// Dang nhan ca object person (giong src/utils.js trong sandbox cua react.dev).
export function getImageUrl(person, size = 's') {
  return avatar(person.imageId, size);
}
