import './globals.css';

export const metadata = {
  title: 'Проверка ФЛ',
  description: 'Веб-приложение для подачи заявки на проверку физического лица'
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
