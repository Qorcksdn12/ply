import React from 'react';
import { Music, Heart, Github, Mail, Globe, Coffee } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer-container">
      <div className="footer-content">
        {/* Main Footer Content */}
        <div className="footer-main">
          <div className="footer-brand">
            <div className="brand-logo">
              <Music className="h-8 w-8" />
              <span className="brand-text">Spotify Searcher</span>
            </div>
            <p className="brand-description">
              플레이리스트 분석을 통해 당신만의 음악 취향을 발견하세요
            </p>
          </div>

          <div className="footer-links">
            <div className="link-group">
              <h4>기능</h4>
              <ul>
                <li><a href="#overview">플레이리스트 개요</a></li>
                <li><a href="#search">트랙 검색</a></li>
                <li><a href="#analytics">상세 분석</a></li>
                <li><a href="#export">데이터 내보내기</a></li>
              </ul>
            </div>

            <div className="link-group">
              <h4>정보</h4>
              <ul>
                <li><a href="#about">서비스 소개</a></li>
                <li><a href="#privacy">개인정보처리방침</a></li>
                <li><a href="#terms">이용약관</a></li>
                <li><a href="#faq">자주 묻는 질문</a></li>
              </ul>
            </div>

            <div className="link-group">
              <h4>연결</h4>
              <ul>
                <li>
                  <a href="https://github.com" className="social-link">
                    <Github className="h-4 w-4" />
                    GitHub
                  </a>
                </li>
                <li>
                  <a href="mailto:contact@example.com" className="social-link">
                    <Mail className="h-4 w-4" />
                    이메일
                  </a>
                </li>
                <li>
                  <a href="https://example.com" className="social-link">
                    <Globe className="h-4 w-4" />
                    웹사이트
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Stats */}
        <div className="footer-stats">
          <div className="stat-item">
            <Music className="h-5 w-5" />
            <span>100K+ 플레이리스트 분석</span>
          </div>
          <div className="stat-item">
            <Heart className="h-5 w-5" />
            <span>50K+ 만족한 사용자</span>
          </div>
          <div className="stat-item">
            <Coffee className="h-5 w-5" />
            <span>음악 애호가들이 제작</span>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <div className="copyright">
            <p>&copy; 2025 Spotify Playlist Analyzer. 모든 권리 보유.</p>
            <p className="disclaimer">
              본 서비스는 Spotify와 공식적으로 제휴되지 않은 독립적인 프로젝트입니다.
            </p>
          </div>
          <div className="footer-actions">
            <div className="language-selector">
              <Globe className="h-4 w-4" />
              <select>
                <option value="ko">한국어</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Decorative Elements */}
      <div className="footer-decoration">
        <div className="music-notes">
          <span className="note">♪</span>
          <span className="note">♫</span>
          <span className="note">♪</span>
          <span className="note">♬</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;