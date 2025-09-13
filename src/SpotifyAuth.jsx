// src/SpotifyAuth.jsx
import React, { useEffect, useState } from 'react'; // Add this import
import axios from 'axios';

const CLIENT_ID = '67fcb546670741fea8a67563f9795e90'; // Spotify Developer Dashboard에서 얻은 Client ID
const REDIRECT_URI = 'http://localhost:5173/callback'; // 설정한 Redirect URI
const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
const RESPONSE_TYPE = 'token';
const SCOPES = ['playlist-read-private', 'playlist-read-collaborative', 'user-read-private', 'user-read-email'];

const SpotifyAuth = ({ onAuth }) => {
  const [token, setToken] = useState('');

  useEffect(() => {
    const hash = window.location.hash;
    let token = window.localStorage.getItem('spotify_token');

    if (hash) {
      token = hash
        .substring(1)
        .split('&')
        .find((elem) => elem.startsWith('access_token'))
        .split('=')[1];

      window.location.hash = '';
      window.localStorage.setItem('spotify_token', token);
      setToken(token);
      onAuth(token); // 부모 컴포넌트로 토큰 전달
    }
  }, [onAuth]);

  const login = () => {
    window.location = `${AUTH_ENDPOINT}?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=${SCOPES.join('%20')}&response_type=${RESPONSE_TYPE}&show_dialog=true`;
  };

  const logout = () => {
    setToken('');
    window.localStorage.removeItem('spotify_token');
  };

  return (
    <div className="bg-gray-900 p-6 rounded-lg text-center">
      {!token ? (
        <button
          onClick={login}
          className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-semibold transition-colors"
        >
          Spotify로 로그인
        </button>
      ) : (
        <button
          onClick={logout}
          className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-semibold transition-colors"
        >
          로그아웃
        </button>
      )}
    </div>
  );
};

export default SpotifyAuth;