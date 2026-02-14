import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Landing.css';

const Landing: React.FC = () => {
    useEffect(() => {
        document.title = 'Pleiadess - Connect with Your Favorite Influencers';
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = 'The bridge between brands and the world\'s most creative influencers. Grow your reach on Instagram, TikTok, and YouTube.';
        document.head.appendChild(meta);
        return () => { document.title = 'Pleiadess'; };
    }, []);

    const topInfluencers = [
        {
            name: 'Sarah Jenkins',
            niche: 'Fashion & Lifestyle',
            followers: '1.2M',
            engagement: '5.4%',
            platforms: ['ig', 'tt'],
            image: '/images/p1.png'
        },
        {
            name: 'Marc Rivera',
            niche: 'Travel & Adventure',
            followers: '850K',
            engagement: '7.2%',
            platforms: ['yt', 'ig'],
            image: '/images/p2.png'
        },
        {
            name: 'Elena Torres',
            niche: 'Tech & Gaming',
            followers: '2.5M',
            engagement: '4.8%',
            platforms: ['yt', 'tt', 'tw'],
            image: '/images/p3.png'
        }
    ];

    return (
        <div className="landing-v2">
            <div className="nav-blur-bg"></div>
            <header className="header-v2 container">
                <Link to="/" className="nav-logo">
                    <img src="/logo.png" alt="Pleiadess" className="logo-img" style={{ height: '80px' }} />
                    <span className="gradient-text">Pleiadess</span>
                </Link>
                <nav className="nav-v2">
                    <a href="#influencers">Influencers</a>
                    <a href="#how-it-works">How it Works</a>
                    <Link to="/login" className="btn-v2-ghost">Login</Link>
                    <Link to="/register" className="btn-v2-primary">Join Now</Link>
                </nav>
            </header>

            <section className="hero-v2 container">
                <div className="hero-content-v2">
                    <div className="badge-v2">New: AI-Powered Discovery 🚀</div>
                    <h1 className="hero-title-v2">
                        Turn Your <span className="highlight">Influence</span> <br />
                        Into <span className="highlight-alt">Impact</span>.
                    </h1>
                    <p className="hero-text-v2">
                        The ultimate platform for creators and brands to collaborate, grow, and monetize.
                        Join 50,000+ verified influencers today.
                    </p>
                    <div className="hero-btns-v2">
                        <Link to="/register" className="btn-v2-primary btn-v2-xl">Start Creating</Link>
                        <button className="btn-v2-outline btn-v2-xl">I'm a Brand</button>
                    </div>
                    <div className="social-proof-v2">
                        <div className="platform-chip ig">Instagram</div>
                        <div className="platform-chip tt">TikTok</div>
                        <div className="platform-chip yt">YouTube</div>
                        <div className="platform-chip tw">Twitter</div>
                    </div>
                </div>
                <div className="hero-image-v2">
                    <div className="hero-img-wrapper">
                        <img src="/images/hero.png" alt="Social Media Community" className="main-hero-img" />
                        <div className="floating-card c1 glass">
                            <span className="f-icon">❤️</span>
                            <div className="f-text">
                                <strong>+12.4K</strong>
                                <span>New Likes</span>
                            </div>
                        </div>
                        <div className="floating-card c2 glass">
                            <span className="f-icon">🚀</span>
                            <div className="f-text">
                                <strong>Trending</strong>
                                <span>In Lifestyle</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section id="influencers" className="influencers-section-v2 container">
                <div className="section-head-v2">
                    <h2>Trending <span className="gradient-text-social">Creators</span></h2>
                    <p>Discover top-performing talent across all platforms.</p>
                </div>
                <div className="influencer-grid-v2">
                    {topInfluencers.map((inf, idx) => (
                        <div key={idx} className="influencer-card-v2 glass">
                            <div className="inf-img-v2">
                                <img src={inf.image} alt={inf.name} />
                                <div className="inf-badge-v2">Verified</div>
                            </div>
                            <div className="inf-info-v2">
                                <h3>{inf.name}</h3>
                                <p className="niche-v2">{inf.niche}</p>
                                <div className="inf-stats-v2">
                                    <div className="stat-v2">
                                        <strong>{inf.followers}</strong>
                                        <span>Followers</span>
                                    </div>
                                    <div className="stat-v2">
                                        <strong>{inf.engagement}</strong>
                                        <span>Engage</span>
                                    </div>
                                </div>
                                <div className="inf-platforms-v2">
                                    {inf.platforms.map(p => <span key={p} className={`p-icon ${p}`}>{p.toUpperCase()}</span>)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section id="how-it-works" className="how-it-works-section container py-2xl">
                <div className="section-head-v2">
                    <h2>How It <span className="highlight-alt">Works</span></h2>
                    <p>The bridge between talent and technology.</p>
                </div>

                <div className="steps-v2-grid">
                    <div className="step-v2-card animate-fade-in">
                        <div className="step-v2-num">01</div>
                        <h3>Create & Verify</h3>
                        <p>Join Pleiadess and complete our rigorous KYC process. We ensure every user on our platform is 100% authentic.</p>
                        <div className="step-v2-visual glass">
                            <span className="visual-icon">🛡️</span>
                        </div>
                    </div>

                    <div className="step-v2-card animate-fade-in" style={{ animationDelay: '0.2s' }}>
                        <div className="step-v2-num">02</div>
                        <h3>Sync Socials</h3>
                        <p>Connect your Instagram, TikTok, and YouTube. Our AI analyzes your metrics to provide deep audience insights.</p>
                        <div className="step-v2-visual glass">
                            <span className="visual-icon">📊</span>
                        </div>
                    </div>

                    <div className="step-v2-card animate-fade-in" style={{ animationDelay: '0.4s' }}>
                        <div className="step-v2-num">03</div>
                        <h3>Scale Fast</h3>
                        <p>Launch campaigns or accept collaborations. Track every click, view, and conversion in real-time.</p>
                        <div className="step-v2-visual glass">
                            <span className="visual-icon">📈</span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="cta-v2 container">
                <div className="cta-box-v2 glass-dark">
                    <div className="cta-content-v2">
                        <h2>Ready to go <span className="viral">viral?</span></h2>
                        <p>Join the next generation of social commerce.</p>
                        <Link to="/register" className="btn-v2-primary btn-v2-lg">Claim Your Profile</Link>
                    </div>
                    <div className="cta-blobs">
                        <div className="c-blob b1"></div>
                        <div className="c-blob b2"></div>
                    </div>
                </div>
            </section>

            <footer className="footer-v2 container">
                <div className="footer-grid-v2">
                    <div className="footer-brand">
                        <Link to="/" className="nav-logo">
                            <img src="/logo.png" alt="Pleiadess" className="logo-img" style={{ height: '64px' }} />
                            <span className="gradient-text">Pleiadess</span>
                        </Link>
                        <p>Empowering the next generation of creators.</p>
                    </div>
                    <div className="footer-col-v2">
                        <h4>Platform</h4>
                        <a href="#">Influencers</a>
                        <a href="#">Brands</a>
                        <a href="#">Case Studies</a>
                    </div>
                    <div className="footer-col-v2">
                        <h4>Company</h4>
                        <a href="#">About Us</a>
                        <a href="#">Careers</a>
                        <a href="#">Contact</a>
                    </div>
                    <div className="footer-col-v2">
                        <h4>Social</h4>
                        <a href="#">Instagram</a>
                        <a href="#">TikTok</a>
                        <a href="#">YouTube</a>
                    </div>
                </div>
                <div className="footer-bottom-v2">
                    © 2025 Pleiadess. Designed for Creators.
                </div>
            </footer>
        </div >
    );
};

export default Landing;
