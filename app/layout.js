import './globals.css';

export const metadata = {
  title: 'Проверка ФЛ',
  description: 'Мини-приложение для создания заказа проверки физического лица'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
