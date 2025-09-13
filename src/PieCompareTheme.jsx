// src/PieCompareTheme.jsx
import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const genreColors = ['#1DB954', '#1ed760', '#169c46', '#0d7c2d', '#085d1f'];
const artistColors = ['#8B5CF6', '#A78BFA', '#C4B5FD', '#DDD6FE', '#EDE9FE'];

const getPieData = (data, key) => {
  const counts = {};
  data.forEach((item) => {
    const list = item[key];
    if (Array.isArray(list)) {
      list.forEach((value) => {
        counts[value] = (counts[value] || 0) + 1;
      });
    } else {
      counts[list] = (counts[list] || 0) + 1;
    }
  });
  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, value]) => ({ name, value }));
};

const PieChartSection = ({ title, data, colors }) => (
  <div style={{ height: 300 }}>
    <h3 className="text-xl font-bold mb-2 text-center">{title}</h3>
    <ResponsiveContainer>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={100}
          label
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  </div>
);



const PlaylistCompare = ({ playlistA, playlistB }) => {
  if (!playlistA.length || !playlistB.length) return <p>2개의 플레이리스트를 불러와 비교하세요.</p>;

  const uniqueA = playlistA.filter(
    (trackA) => !playlistB.find((trackB) => trackA.id === trackB.id)
  );
  const uniqueB = playlistB.filter(
    (trackB) => !playlistA.find((trackA) => trackA.id === trackB.id)
  );

  return (
    <div className="content-grid content-grid-2">
      <div className="card">
        <h3 className="text-xl font-bold mb-4">플레이리스트 A에만 있는 트랙</h3>
        <ul>
          {uniqueA.map((t) => (
            <li key={t.id}>{t.name} - {t.artists.map(a => a.name).join(', ')}</li>
          ))}
        </ul>
      </div>
      <div className="card">
        <h3 className="text-xl font-bold mb-4">플레이리스트 B에만 있는 트랙</h3>
        <ul>
          {uniqueB.map((t) => (
            <li key={t.id}>{t.name} - {t.artists.map(a => a.name).join(', ')}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export { PieChartSection, getPieData, genreColors, artistColors, PlaylistCompare };
