import MenuApp from'./menu-app';import{categories,products,siteSettings}from'./seed-data';
export default function Home(){return <MenuApp initialCategories={categories} initialProducts={products} settings={siteSettings}/>}
