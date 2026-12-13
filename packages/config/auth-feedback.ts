export const authFeedback = {
  en: {
    emailLimit: "The email limit has been reached. Try again in about an hour.",
    requestLimit: "Too many attempts. Wait a few minutes and try again.",
    emailUnconfirmed: "Check your inbox and confirm your email before signing in.",
    loading: "Loading your account…",
  },
  si: {
    emailLimit: "දැනට යවන්න පුළුවන් ඊමේල් ගණන ඉවරයි. පැයකින් විතර ආයෙත් උත්සාහ කරන්න.",
    requestLimit: "ටික වෙලාවකදී උත්සාහ ගොඩක් කරලා තියෙනවා. විනාඩි කිහිපයක් ඉඳලා ආයෙත් බලන්න.",
    emailUnconfirmed: "ලොග් වෙන්න කලින් ඔයාගේ ඊමේල් එකට ආපු link එකෙන් තහවුරු කරන්න.",
    loading: "ඔයාගේ ගිණුම පූරණය වෙනවා…",
  },
  ta: {
    emailLimit: "இப்போதைக்கு மின்னஞ்சல் அனுப்பும் வரம்பு முடிஞ்சிருக்கு. சுமார் ஒரு மணி நேரம் கழித்து முயற்சி செய்யுங்க.",
    requestLimit: "கொஞ்ச நேரத்துல பல தடவை முயற்சி செய்திருக்கீங்க. சில நிமிடங்கள் கழிச்சு முயற்சி செய்யுங்க.",
    emailUnconfirmed: "உள்நுழைய முன்னாடி உங்க மின்னஞ்சலுக்கு வந்த இணைப்பைத் திறந்து உறுதிப்படுத்துங்க.",
    loading: "உங்க கணக்கு திறக்குது…",
  },
};

export function authFeedbackKey(error: unknown) {
  if (typeof error !== "object" || error === null) return "error";
  if ("code" in error && error.code === "over_email_send_rate_limit") return "emailLimit";
  if ("code" in error && error.code === "email_not_confirmed") return "emailUnconfirmed";
  if ("status" in error && error.status === 429) return "requestLimit";
  return "error";
}
