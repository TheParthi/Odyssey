vector<int> solve(string& s) {
    const string vows = "aeiouAEIOU";
    int vowels = 0;
    for (size_t i = 0; i < s.size(); i++) if (vows.find(s[i]) != string::npos) vowels++;
    int consonants = 0;
    for (size_t i = 0; i < s.size(); i++) {
        char ch = s[i];
        bool letter = (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
        if (letter && vows.find(ch) == string::npos) consonants++;
    }
    int spaces = 0;
    for (size_t i = 0; i < s.size(); i++) if (s[i] == ' ') spaces++;
    return {vowels, consonants, spaces};
}
