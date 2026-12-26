// index.html ve js/ içindeki sınıflardan css/app.css üretir. Yeni bir Tailwind sınıfı ekleyince:
//   npx -y tailwindcss@3.4.17 -o css/app.css --minify
module.exports = {
  content: ['index.html', 'js/*.js'],
  theme: { extend: {
    colors: { ink: '#0a2530', sea: '#0e7c8a', foam: '#eef5f4', lemon: '#f3d43b' },
    fontFamily: { display: ['Bricolage Grotesque', 'system-ui', 'sans-serif'], body: ['Figtree', 'system-ui', 'sans-serif'] }
  } }
};
