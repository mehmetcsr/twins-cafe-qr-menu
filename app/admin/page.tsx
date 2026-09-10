import{getAdmin,getAllowedAdmin}from'../admin-auth';import{redirect}from'next/navigation';import AdminApp from'./admin-app';import'./admin.css';
export const dynamic='force-dynamic';export const metadata={title:'Yönetim | TWİNS CAFE',robots:{index:false,follow:false}};
export default async function Admin(){const identity=await getAllowedAdmin();if(!identity)redirect('/signin-with-chatgpt?return_to=%2Fadmin');const user=await getAdmin();if(!user)redirect('/admin/login');return <AdminApp user={{name:user.displayName,email:user.email}} signout="/api/admin/logout"/>}
