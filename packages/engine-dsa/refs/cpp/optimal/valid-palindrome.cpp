static bool alnumC(char c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9');
}

bool solve(string& s) {
    int lo = 0, hi = (int)s.size() - 1;
    while (lo < hi) {
        if (!alnumC(s[lo])) lo++;
        else if (!alnumC(s[hi])) hi--;
        else if (tolower(s[lo]) != tolower(s[hi])) return false;
        else { lo++; hi--; }
    }
    return true;
}
