import React, { useState, useEffect } from 'react';
import { Music, LogIn, LogOut, User, Shield, CheckCircle, AlertCircle, ExternalLink, Globe, Server } from 'lucide-react';

const NetlifySpotifyAuth = () => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [refreshToken, setRefreshToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authStep, setAuthStep] = useState('initial');

  // Spotify 설정
  const CLIENT_ID = '67fcb546670741fea8a67563f9795e90';
  const REDIRECT_URI = window.location.origin;
  const SCOPES = [
    'user-read-private',
    'user-read-email',
    'playlist-read-private',
    'playlist-read-collaborative',
    'playlist-modify-public',
    'playlist-modify-private',
    'user-library-read',
    'user-top-read'
  ].join(' ');

  // Netlify Functions 엔드포인트
  const NETLIFY_FUNCTIONS_URL = '/.netlify/functions';

  // PKCE 헬퍼 함수들
  const generateRandomString = (length) => {
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const values = crypto.getRandomValues(new Uint8Array(length));
    return values.reduce((acc, x) => acc + possible[x % possible.length], '');
  };

  const sha256 = async (plain) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(plain);
    return window.crypto.subtle.digest('SHA-256', data);
  };

  const base64encode = (input) => {
    return btoa(String.fromCharCode(...new Uint8Array(input)))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  };

  // Spotify 로그인 시작
  const loginWithSpotify = async () => {
    setLoading(true);
    setError('');
    setAuthStep('authorizing');

    try {
      // PKCE code verifier 및 challenge 생성
      const codeVerifier = generateRandomString(128);
      const hashed = await sha256(codeVerifier);
      const codeChallenge = base64encode(hashed);

      // state 파라미터 생성
      const state = generateRandomString(16);

      // sessionStorage에 저장
      sessionStorage.setItem('code_verifier', codeVerifier);
      sessionStorage.setItem('auth_state', state);

      // Spotify 인증 URL 생성
      const authUrl = new URL('https://accounts.spotify.com/authorize');
      const params = {
        client_id: CLIENT_ID,
        response_type: 'code',
        redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256',
        code_challenge: codeChallenge,
        state: state,
        scope: SCOPES,
        show_dialog: 'true'
      };

      authUrl.search = new URLSearchParams(params).toString();
      window.location.href = authUrl.toString();
    } catch (err) {
      setError('로그인 준비 중 오류가 발생했습니다: ' + err.message);
      setLoading(false);
      setAuthStep('initial');
    }
  };

  // Netlify Function을 통한 토큰 교환
  const exchangeCodeForToken = async (code, state) => {
    try {
      const storedState = sessionStorage.getItem('auth_state');
      const codeVerifier = sessionStorage.getItem('code_verifier');

      if (state !== storedState) {
        throw new Error('State 파라미터가 일치하지 않습니다.');
      }

      if (!codeVerifier) {
        throw new Error('Code verifier가 없습니다.');
      }

      const response = await fetch(`${NETLIFY_FUNCTIONS_URL}/spotify-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: code,
          code_verifier: codeVerifier,
          redirect_uri: REDIRECT_URI
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`토큰 교환 실패: ${errorData}`);
      }

      const tokenData = await response.json();
      return tokenData;
    } catch (error) {
      throw new Error('토큰 교환 중 오류: ' + error.message);
    }
  };

  // 토큰 갱신
  const refreshAccessToken = async () => {
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${NETLIFY_FUNCTIONS_URL}/spotify-refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refresh_token: refreshToken
        })
      });

      if (!response.ok) {
        throw new Error('토큰 갱신 실패');
      }

      const tokenData = await response.json();
      
      setToken(tokenData.access_token);
      if (tokenData.refresh_token) {
        setRefreshToken(tokenData.refresh_token);
        localStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
      }
      
      localStorage.setItem('spotify_access_token', tokenData.access_token);
      const expiryTime = Date.now() + (tokenData.expires_in * 1000);
      localStorage.setItem('spotify_token_expiry', expiryTime.toString());

      return tokenData.access_token;
    } catch (error) {
      console.error('토큰 갱신 실패:', error);
      logout();
      return null;
    }
  };

  // 사용자 정보 가져오기
  const fetchUserProfile = async (accessToken) => {
    try {
      const response = await fetch('https://api.spotify.com/v1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.status === 401) {
        // 토큰 만료, 갱신 시도
        const newToken = await refreshAccessToken();
        if (newToken) {
          return fetchUserProfile(newToken);
        }
        throw new Error('토큰이 만료되어 로그아웃됩니다.');
      }

      if (!response.ok) {
        throw new Error('사용자 정보를 가져오는데 실패했습니다.');
      }

      return response.json();
    } catch (error) {
      throw new Error('사용자 정보 로딩 실패: ' + error.message);
    }
  };

  // 로그아웃
  const logout = () => {
    setUser(null);
    setToken('');
    setRefreshToken('');
    localStorage.removeItem('spotify_access_token');
    localStorage.removeItem('spotify_refresh_token');
    localStorage.removeItem('spotify_token_expiry');
    sessionStorage.removeItem('code_verifier');
    sessionStorage.removeItem('auth_state');
    setAuthStep('initial');
    setError('');
  };

  // URL에서 인증 코드 처리
  useEffect(() => {
    const handleCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      const state = urlParams.get('state');
      const error = urlParams.get('error');

      if (error) {
        setError(`인증 오류: ${error}`);
        setLoading(false);
        setAuthStep('initial');
        return;
      }

      if (code && state) {
        try {
          setLoading(true);
          setAuthStep('processing');
          
          const tokenData = await exchangeCodeForToken(code, state);
          const userProfile = await fetchUserProfile(tokenData.access_token);

          setToken(tokenData.access_token);
          setRefreshToken(tokenData.refresh_token);
          setUser(userProfile);
          setAuthStep('success');

          // 토큰 저장
          localStorage.setItem('spotify_access_token', tokenData.access_token);
          localStorage.setItem('spotify_refresh_token', tokenData.refresh_token);
          const expiryTime = Date.now() + (tokenData.expires_in * 1000);
          localStorage.setItem('spotify_token_expiry', expiryTime.toString());

          // URL 정리
          window.history.replaceState({}, document.title, window.location.pathname);
        } catch (err) {
          setError(err.message);
          setAuthStep('initial');
        } finally {
          setLoading(false);
        }
      }
    };

    handleCallback();
  }, []);

  // 저장된 토큰으로 자동 로그인
  useEffect(() => {
    const checkStoredToken = async () => {
      const storedToken = localStorage.getItem('spotify_access_token');
      const storedRefreshToken = localStorage.getItem('spotify_refresh_token');
      const tokenExpiry = localStorage.getItem('spotify_token_expiry');

      if (storedToken && storedRefreshToken) {
        setRefreshToken(storedRefreshToken);
        
        // 토큰 만료 확인
        if (tokenExpiry && Date.now() > parseInt(tokenExpiry)) {
          // 토큰 갱신 시도
          const newToken = await refreshAccessToken();
          if (!newToken) return;
        } else {
          setToken(storedToken);
        }

        try {
          setLoading(true);
          const userProfile = await fetchUserProfile(storedToken);
          setUser(userProfile);
          setAuthStep('success');
        } catch (err) {
          console.error('자동 로그인 실패:', err);
          logout();
        } finally {
          setLoading(false);
        }
      }
    };

    checkStoredToken();
  }, []);

  const getStepContent = () => {
    switch (authStep) {
      case 'authorizing':
        return (
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-500 mx-auto"></div>
            <h3 className="text-xl font-semibold">Spotify 인증 중...</h3>
            <p className="text-gray-400">Spotify 로그인 페이지로 이동합니다</p>
          </div>
        );
      case 'processing':
        return (
          <div className="text-center space-y-4">
            <Server className="h-16 w-16 text-blue-500 mx-auto animate-pulse" />
            <h3 className="text-xl font-semibold">토큰 처리 중...</h3>
            <p className="text-gray-400">Netlify에서 안전하게 처리하고 있습니다</p>
          </div>
        );
      case 'success':
        return user ? (
          <div className="text-center space-y-6">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
            <div>
              <h3 className="text-2xl font-bold text-green-500 mb-2">로그인 성공!</h3>
              <p className="text-gray-400">Netlify + Spotify 연동 완료</p>
            </div>
          </div>
        ) : null;
      default:
        return (
          <div className="text-center space-y-6">
            <div className="bg-gradient-to-r from-green-400 to-green-600 p-6 rounded-full w-24 h-24 mx-auto flex items-center justify-center">
              <Music className="h-12 w-12 text-white" />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-2">Spotify + Netlify</h3>
              <p className="text-gray-400 mb-6">
                안전하고 완전한 Spotify 인증 시스템
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        {/* 메인 카드 */}
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 border border-gray-700">
          {getStepContent()}

          {/* 에러 메시지 */}
          {error && (
            <div className="mt-6 p-4 bg-red-900/50 border border-red-500 rounded-lg flex items-center space-x-3">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <span className="text-red-300 text-sm">{error}</span>
            </div>
          )}

          {/* 로그인/로그아웃 버튼 */}
          <div className="mt-8 space-y-4">
            {!user ? (
              <button
                onClick={loginWithSpotify}
                disabled={loading}
                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center space-x-2 transition-colors duration-200"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <LogIn className="h-5 w-5" />
                    <span>Spotify로 로그인</span>
                    <ExternalLink className="h-4 w-4" />
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={logout}
                className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center space-x-2 transition-colors duration-200"
              >
                <LogOut className="h-5 w-5" />
                <span>로그아웃</span>
              </button>
            )}
          </div>
        </div>

        {/* 사용자 정보 카드 */}
        {user && (
          <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 border border-gray-700">
            <div className="flex items-center space-x-4">
              {user.images && user.images[0] ? (
                <img
                  src={user.images[0].url}
                  alt="Profile"
                  className="w-16 h-16 rounded-full border-2 border-green-500"
                />
              ) : (
                <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center">
                  <User className="h-8 w-8 text-gray-300" />
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white">{user.display_name}</h3>
                <p className="text-gray-400 text-sm">{user.email}</p>
                <div className="flex items-center space-x-2 mt-2">
                  <Shield className="h-4 w-4 text-green-500" />
                  <span className="text-green-400 text-sm capitalize">{user.product} 계정</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-700 grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-white">{user.followers?.total || 0}</p>
                <p className="text-gray-400 text-sm">팔로워</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{user.country}</p>
                <p className="text-gray-400 text-sm">국가</p>
              </div>
            </div>
          </div>
        )}

        {/* Netlify 설정 안내 */}
        <div className="bg-blue-900/20 border border-blue-500/50 rounded-2xl p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Globe className="h-6 w-6 text-blue-400" />
            <h4 className="text-lg font-semibold text-blue-300">Netlify Functions 설정 필요</h4>
          </div>
          <div className="text-blue-200 text-sm space-y-3">
            <p>다음 파일들을 프로젝트에 추가해야 합니다:</p>
            <div className="bg-gray-900 p-3 rounded">
              <code className="text-green-400 text-xs">
                netlify/functions/spotify-token.js<br/>
                netlify/functions/spotify-refresh.js<br/>
                .env (SPOTIFY_CLIENT_SECRET)
              </code>
            </div>
          </div>
        </div>

        {/* 기능 설명 */}
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 border border-gray-700">
          <h4 className="text-lg font-semibold mb-4 text-white">완전한 기능</h4>
          <div className="space-y-3">
            {[
              '개인 플레이리스트 접근',
              '사용자 프로필 정보',
              '플레이리스트 생성/수정',
              '토큰 자동 갱신',
              'PKCE 보안 표준'
            ].map((feature, index) => (
              <div key={index} className="flex items-center space-x-3">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-gray-300">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 보안 정보 */}
        <div className="text-center text-gray-500 text-sm">
          <p>🔒 Authorization Code + PKCE 플로우</p>
          <p>Netlify Functions로 안전한 서버사이드 처리</p>
        </div>
      </div>
    </div>
  );
};

export default NetlifySpotifyAuth;