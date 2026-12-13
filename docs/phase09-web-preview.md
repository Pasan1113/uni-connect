# Phase 09 web UI update

මේ update එකට අලුත් SQL migration එකක් අවශ්‍ය නැහැ. පෙර පරිදි web .env.local එක සකස් කරලා project root එකෙන් npm.cmd ci සහ npm.cmd run web run කරන්න.

## Web checklist

- [ ] Phone සහ desktop widths වල header සහ language picker පහසුවෙන් භාවිත කළ හැක.
- [ ] Keyboard එකෙන් fields සහ buttons අතර යද්දී focus පැහැදිලියි.
- [ ] System light සහ dark modes දෙකේම text පැහැදිලියි.
- [ ] සිංහල, தமிழ் සහ English තේරීම page reload කිරීමෙන් පසුවත් තියෙනවා.
- [ ] Auth error එක 429 නම් retry guidance එක පෙන්වනවා. Test එකේදී email quota ඉවර කරන්න සැබෑ requests නැවත නැවත යවන්න අවශ්‍ය නැහැ.
- [ ] කලින් confirm කළ test account එකෙන් login, browse සහ logout වැඩ කරනවා.

## Release checks still open

- Live account confirmation and recovery, student verification and sensitive-data handling.
- Complete remaining listing features and administrative screens.
- Verify desktop and phone browser flows.
- Verify cross-account isolation against the actual hosted Supabase configuration.
- Run deployment smoke tests on the final web origin.

Suggested commit: `feat: polish web layout and explain Supabase auth rate limits`
