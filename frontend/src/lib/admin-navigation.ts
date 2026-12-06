export const adminSections=[
 ['/admin/ho-so','Hồ sơ CLB'],
 ['/admin/su-kien','Sự kiện'],
 ['/admin/tin-tuc','Tin tức'],
 ['/admin/nguoi-dung','Người dùng'],
 ['/admin/thanh-vien','Công bố thành viên'],
] as const;
export function adminSectionFor(route:string){
 if(['/admin/su-kien','/admin/dien-dan','/admin/ho-so-su-kien'].some(path=>route.startsWith(path)))return '/admin/su-kien';
 if(['/admin/bang-tin','/admin/tin-tuc'].some(path=>route.startsWith(path)))return '/admin/tin-tuc';
 return route.startsWith('/admin/nguoi-dung')?'/admin/nguoi-dung':route.startsWith('/admin/thanh-vien')?'/admin/thanh-vien':'/admin/ho-so';
}
