string solve(string& s) {
    int last[256];
    for (int i = 0; i < (int)s.size(); i++) last[(unsigned char)s[i]] = i;
    bool seen[256] = {false};
    string st;
    for (int i = 0; i < (int)s.size(); i++) {
        unsigned char c = s[i];
        if (seen[c]) continue;
        while (!st.empty() && (unsigned char)st.back() > c && last[(unsigned char)st.back()] > i) {
            seen[(unsigned char)st.back()] = false;
            st.pop_back();
        }
        st += (char)c;
        seen[c] = true;
    }
    return st;
}
