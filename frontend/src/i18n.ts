import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Translation resources
const resources = {
    en: {
        translation: {
            // Common
            "welcome": "Welcome to Pleiadess",
            "login": "Login",
            "register": "Register",
            "logout": "Logout",
            "email": "Email",
            "password": "Password",
            "fullName": "Full Name",
            "phone": "Phone",
            "submit": "Submit",
            "cancel": "Cancel",
            "save": "Save",
            "delete": "Delete",
            "edit": "Edit",
            "back": "Back",
            "next": "Next",
            "previous": "Previous",
            "loading": "Loading...",
            "error": "Error",
            "success": "Success",

            // Auth
            "signIn": "Sign In",
            "signUp": "Sign Up",
            "forgotPassword": "Forgot Password?",
            "resetPassword": "Reset Password",
            "createAccount": "Create Account",
            "alreadyHaveAccount": "Already have an account?",
            "dontHaveAccount": "Don't have an account?",
            "emailRequired": "Email is required",
            "passwordRequired": "Password is required",
            "invalidEmail": "Invalid email address",
            "passwordMinLength": "Password must be at least 8 characters",

            // Roles
            "influencer": "Influencer",
            "advertiser": "Advertiser",
            "selectRole": "Select Your Role",
            "iAmInfluencer": "I am an Influencer",
            "iAmAdvertiser": "I am an Advertiser",

            // Dashboard
            "dashboard": "Dashboard",
            "welcomeBack": "Welcome back",
            "influencerWelcome": "Your creator hub awaits",
            "advertiserWelcome": "Manage your campaigns",
            "profile": "Profile",
            "campaigns": "Campaigns",
            "activeCampaigns": "Active Campaigns",
            "totalCampaigns": "Total Campaigns",
            "completedCampaigns": "Completed Campaigns",
            "earnings": "Earnings",
            "totalEarned": "Total Earned",
            "totalSpent": "Total Spent",
            "settings": "Settings",
            "complaints": "Complaints",
            "profileViews": "Profile Views",
            "totalBudget": "Total Budget",
            "avgEngagement": "Avg Engagement",
            "totalApplicants": "Total Applicants",
            "totalReach": "Total Reach",
            "rating": "Rating",
            "influencersHired": "Influencers Hired",

            // Profile
            "myProfile": "My Profile",
            "editProfile": "Edit Profile",
            "aboutMe": "About Me",
            "specialization": "Specialization",
            "portfolio": "Portfolio",
            "pricing": "Pricing",
            "socialMedia": "Social Media",
            "followers": "Followers",
            "verificationBadge": "Verification Badge",

            // Campaigns
            "myCampaigns": "My Campaigns",
            "createCampaign": "Create Campaign",
            "campaignDetails": "Campaign Details",
            "budget": "Budget",
            "timeline": "Timeline",
            "status": "Status",
            "pending": "Pending",
            "active": "Active",
            "completed": "Completed",
            "cancelled": "Cancelled",

            // Payments
            "payments": "Payments",
            "paymentHistory": "Payment History",
            "withdraw": "Withdraw",
            "totalEarnings": "Total Earnings",
            "pendingPayments": "Pending Payments",
            "availableBalance": "Available Balance",

            // Settings
            "languagePreference": "Language Preference",
            "themePreference": "Theme Preference",
            "light": "Light",
            "dark": "Dark",
            "notifications": "Notifications",
            "security": "Security",
            "twoFactorAuth": "Two-Factor Authentication",
            "enable2FA": "Enable 2FA",
            "disable2FA": "Disable 2FA",

            // Messages
            "loginSuccess": "Successfully logged in!",
            "loginError": "Login failed. Please check your credentials.",
            "registerSuccess": "Registration successful! Welcome aboard!",
            "registerError": "Registration failed. Please try again.",
            "profileUpdated": "Profile updated successfully!",
            "settingsSaved": "Settings saved successfully!",
            "errorOccurred": "An error occurred. Please try again.",

            // Influencer Search
            "findInfluencers": "Find Influencers",
            "searchSubtitle": "Discover the perfect influencers for your campaign",
            "searchPlaceholder": "Search by specialization (Tech, Fashion, Lifestyle...)",
            "minFollowers": "Min Followers",
            "maxPrice": "Max Price (₹)",
            "verifiedOnly": "Verified Only",
            "searching": "Searching...",
            "search": "Search Influencers",
            "searchResults": "Influencers",
            "tryDifferentFilters": "Try adjusting your search filters",

            // Social Accounts
            "socialMediaAccounts": "Social Media Accounts",
            "socialSubtitle": "Link your social media accounts to showcase your reach",
            "linkNewAccount": "Link New Account",
            "linkSocialAccount": "Link Social Account",
            "platform": "Platform",
            "accountHandle": "Account Handle",
            "profileUrl": "Profile URL",
            "optional": "Optional",
            "urlHint": "Paste your profile link and we'll try to fetch stats automatically",
            "engagementRate": "Engagement Rate",
            "linkWithInstagram": "Link with Instagram (Official)",
            "linkAccount": "Link Account",
            "linkedAccounts": "Linked Accounts",
            "noAccounts": "No accounts linked yet",
            "linkFirstAccount": "Link your first social media account above",
            "viewProfile": "View Profile",
            "linked": "Linked",
            "unlink": "Unlink",
            "confirmUnlink": "Are you sure you want to unlink this account?",
            "accountUnlinked": "Account unlinked successfully",
            "failedToUnlink": "Failed to unlink account",
            "pleaseEnterHandle": "Please enter account handle",
            "accountLinked": "Account linked successfully!",
            "dataFetched": "Profile data fetched!",
            "loadingAccounts": "Loading accounts...",
            "engagement": "Engagement",
            "connectionError": "Connection error, please try again later",
            "socialProfilePreview": "Social Profile Preview",
            "dataFetchedViaAPI": "✓ Data fetched via official API",
            "fetchingInstagram": "Fetching Instagram data...",
            "fetchingYouTube": "Fetching channel data...",
            "following": "Following",
            "posts": "Posts",
            "videos": "Videos"
        }
    },
    hi: {
        translation: {
            // Common
            "welcome": "Pleiadess में आपका स्वागत है",
            "login": "लॉग इन करें",
            "register": "पंजीकरण करें",
            "logout": "लॉग आउट",
            "email": "ईमेल",
            "password": "पासवर्ड",
            "fullName": "पूरा नाम",
            "phone": "फोन",
            "submit": "जमा करें",
            "cancel": "रद्द करें",
            "save": "सहेजें",
            "delete": "हटाएं",
            "edit": "संपादित करें",
            "back": "वापस",
            "next": "अगला",
            "previous": "पिछला",
            "loading": "लोड हो रहा है...",
            "error": "त्रुटि",
            "success": "सफलता",

            // Auth
            "signIn": "साइन इन करें",
            "signUp": "साइन अप करें",
            "forgotPassword": "पासवर्ड भूल गए?",
            "resetPassword": "पासवर्ड रीसेट करें",
            "createAccount": "खाता बनाएं",
            "alreadyHaveAccount": "क्या आपके पास पहले से एक खाता है?",
            "dontHaveAccount": "खाता नहीं है?",

            // Roles
            "influencer": "इन्फ्लुएंसर",
            "advertiser": "विज्ञापनदाता",
            "selectRole": "अपनी भूमिका चुनें",
            "iAmInfluencer": "मैं एक इन्फ्लुएंसर हूं",
            "iAmAdvertiser": "मैं एक विज्ञापनदाता हूं",

            // Dashboard
            "dashboard": "डैशबोर्ड",
            "profile": "प्रोफाइल",
            "campaigns": "अभियान",
            "earnings": "कमाई",
            "settings": "सेटिंग्स",
            "complaints": "शिकायतें",

            // Messages
            "loginSuccess": "सफलतापूर्वक लॉग इन हो गए!",
            "loginError": "लॉगिन विफल। कृपया अपनी साख जांचें।",
            "registerSuccess": "पंजीकरण सफल! स्वागत है!",
            "registerError": "पंजीकरण विफल। कृपया पुनः प्रयास करें।",

            // Social Accounts (Hindi)
            "socialMediaAccounts": "सोशल मीडिया अकाउंट",
            "socialSubtitle": "अपनी पहुंच दिखाने के लिए अपने सोशल मीडिया अकाउंट लिंक करें",
            "linkNewAccount": "नया अकाउंट लिंक करें",
            "linkSocialAccount": "सोशल अकाउंट लिंक करें",
            "platform": "प्लेटफार्म",
            "accountHandle": "अकाउंट हैंडल",
            "profileUrl": "प्रोफाइल URL",
            "optional": "वैकल्पिक",
            "urlHint": "अपना प्रोफाइल लिंक पेस्ट करें और हम स्वचालित रूप से आंकड़े प्राप्त करने का प्रयास करेंगे",
            "engagementRate": "जुड़ाव दर",
            "linkWithInstagram": "इंस्टाग्राम के साथ लिंक करें (आधिकारिक)",
            "linkAccount": "अकाउंट लिंक करें",
            "linkedAccounts": "लिंक्ड अकाउंट",
            "noAccounts": "अभी तक कोई अकाउंट लिंक नहीं है",
            "linkFirstAccount": "ऊपर अपना पहला सोशल मीडिया अकाउंट लिंक करें",
            "viewProfile": "प्रोफाइल देखें",
            "linked": "लिंक्ड",
            "unlink": "अनलिंक",
            "confirmUnlink": "क्या आप वाकई इस अकाउंट को अनलिंक करना चाहते हैं?",
            "accountUnlinked": "अकाउंट सफलतापूर्वक अनलिंक हो गया",
            "failedToUnlink": "अकाउंट अनलिंक करने में विफल",
            "pleaseEnterHandle": "कृपया अकाउंट हैंडल दर्ज करें",
            "accountLinked": "अकाउंट सफलतापूर्वक लिंक हो गया!",
            "dataFetched": "प्रोफाइल डेटा प्राप्त हुआ!",
            "loadingAccounts": "अकाउंट लोड हो रहे हैं...",
            "engagement": "जुड़ाव",
            "connectionError": "कनेक्शन त्रुटि, कृपया बाद में पुनः प्रयास करें",
            "socialProfilePreview": "सोशल प्रोफाइल प्रीव्यू",
            "dataFetchedViaAPI": "✓ आधिकारिक API के माध्यम से डेटा प्राप्त किया गया",
            "fetchingInstagram": "इंस्टाग्राम डेटा प्राप्त किया जा रहा है...",
            "fetchingYouTube": "चैनल डेटा प्राप्त किया जा रहा है...",
            "following": "फ़ॉलो करना",
            "posts": "पोस्ट",
            "videos": "वीडियो"
        }
    },
    ta: {
        translation: {
            // Common
            "welcome": "Pleiadess-க்கு வரவேற்கிறோம்",
            "login": "உள்நுழைய",
            "register": "பதிவு செய்ய",
            "logout": "வெளியேறு",
            "email": "மின்னஞ்சல்",
            "password": "கடவுச்சொல்",
            "fullName": "முழு பெயர்",
            "phone": "தொலைபேசி",
            "submit": "சமர்ப்பிக்க",
            "cancel": "ரத்து செய்",
            "save": "சேமி",
            "delete": "நீக்கு",
            "edit": "திருத்து",
            "back": "பின்",
            "next": "அடுத்து",
            "previous": "முந்தைய",
            "loading": "ஏற்றுகிறது...",
            "error": "பிழை",
            "success": "வெற்றி",

            // Auth
            "signIn": "உள்நுழைய",
            "signUp": "பதிவு செய்ய",
            "forgotPassword": "கடவுச்சொல்லை மறந்துவிட்டீர்களா?",
            "resetPassword": "கடவுச்சொல்லை மீட்டமை",
            "createAccount": "கணக்கை உருவாக்கு",
            "alreadyHaveAccount": "ஏற்கனவே கணக்கு உள்ளதா?",
            "dontHaveAccount": "கணக்கு இல்லையா?",

            // Roles
            "influencer": "செல்வாக்குடையவர்",
            "advertiser": "விளம்பரதாரர்",
            "selectRole": "உங்கள் பங்கைத் தேர்வுசெய்க",
            "iAmInfluencer": "நான் ஒரு செல்வாக்குடையவர்",
            "iAmAdvertiser": "நான் ஒரு விளம்பரதாரர்",

            // Dashboard
            "dashboard": "டாஷ்போர்டு",
            "profile": "சுயவிவரம்",
            "campaigns": "பிரச்சாரங்கள்",
            "earnings": "வருமானம்",
            "settings": "அமைப்புகள்",
            "complaints": "புகார்கள்",

            // Messages
            "loginSuccess": "வெற்றிகரமாக உள்நுழைந்தீர்கள்!",
            "loginError": "உள்நுழைவு தோல்வியுற்றது. உங்கள் நற்சான்றிதழ்களைச் சரிபார்க்கவும்.",
            "registerSuccess": "பதிவு வெற்றியடைந்தது! வரவேற்கிறோம்!",
            "registerError": "பதிவு தோல்வியடைந்தது. மீண்டும் முயற்சிக்கவும்.",

            // Social Accounts (Tamil)
            "socialMediaAccounts": "சமூக ஊடக கணக்குகள்",
            "socialSubtitle": "உங்கள் செல்வாக்கைக் காட்ட உங்கள் சமூக ஊடக கணக்குகளை இணைக்கவும்",
            "linkNewAccount": "புதிய கணக்கை இணைக்கவும்",
            "linkSocialAccount": "சமூக கணக்கை இணைக்கவும்",
            "platform": "தளமேடை",
            "accountHandle": "கணக்கு ஹேண்டில்",
            "profileUrl": "சுயவிவர URL",
            "optional": "விருப்பமானது",
            "urlHint": "உங்கள் சுயவிவர இணைப்பை ஒட்டவும், தானாகவே விவரங்களை எடுக்க முயற்சிப்போம்",
            "engagementRate": "ஈடுபாடு விகிதம்",
            "linkWithInstagram": "இன்ஸ்டாகிராம் உடன் இணைக்கவும்",
            "linkAccount": "கணக்கை இணைக்கவும்",
            "linkedAccounts": "இணைக்கப்பட்ட கணக்குகள்",
            "noAccounts": "கணக்குகள் இன்னும் இணைக்கப்படவில்லை",
            "linkFirstAccount": "உங்கள் முதல் சமூக ஊடக கணக்கை மேலே இணைக்கவும்",
            "viewProfile": "சுயவிவரத்தைப் பார்க்கவும்",
            "linked": "இணைக்கப்பட்டது",
            "unlink": "துண்டிக்கவும்",
            "confirmUnlink": "இந்த கணக்கைத் துண்டிக்க விரும்புகிறீர்களா?",
            "accountUnlinked": "கணக்கு வெற்றிகரமாகத் துண்டிக்கப்பட்டது",
            "failedToUnlink": "கணக்கைத் துண்டிக்கத் தவறிவிட்டது",
            "pleaseEnterHandle": "கணக்கு ஹேண்டிலை உள்ளிடவும்",
            "accountLinked": "கணக்கு வெற்றிகரமாக இணைக்கப்பட்டது!",
            "dataFetched": "சுயவிவர விவரங்கள் எடுக்கப்பட்டன!",
            "loadingAccounts": "கணக்குகள் ஏற்றப்படுகின்றன...",
            "engagement": "ஈடுபாடு",
            "connectionError": "இணைப்புப் பிழை, பிறகு மீண்டும் முயற்சிக்கவும்",
            "socialProfilePreview": "சமூக சுயவிவர முன்னோட்டம்",
            "dataFetchedViaAPI": "✓ அதிகாரப்பூர்வ API வழியாக விவரங்கள் எடுக்கப்பட்டன",
            "fetchingInstagram": "இன்ஸ்டாகிராம் விவரங்கள் எடுக்கப்படுகின்றன...",
            "fetchingYouTube": "சேனல் விவரங்கள் எடுக்கப்படுகின்றன...",
            "following": "பின்பற்றுபவர்கள்",
            "posts": "பதிவுகள்",
            "videos": "வீடியோக்கள்"
        }
    }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'en',
        debug: false,

        interpolation: {
            escapeValue: false, // React already escapes
        },

        detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage'],
        }
    });

export default i18n;
