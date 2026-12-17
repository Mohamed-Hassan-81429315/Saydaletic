export const metadata = {
  title: "Pharmora | Smarter Pharmacy Management",
  description: "Pharmacy management software built for pharmacists.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
